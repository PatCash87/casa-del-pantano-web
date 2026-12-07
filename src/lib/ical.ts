import icalGenerator, {
  ICalEventBusyStatus,
  ICalEventTransparency,
} from "ical-generator";
import * as nodeIcal from "node-ical";
import { formatIsoDateUtc, parseIsoDateUtc } from "@/lib/pricing";
import type {
  BookingRecord,
  ExternalCalendarBlock,
  OwnerBlock,
} from "@/types/booking";

const AIRBNB_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const AIRBNB_FETCH_TIMEOUT_MS = 8000;

export interface AirbnbCalendarResult {
  configured: boolean;
  lastSyncedAt: string | null;
  events: ExternalCalendarBlock[];
  error?: string;
}

interface AirbnbCacheEntry {
  url: string;
  lastSyncedAt: string;
  events: ExternalCalendarBlock[];
  expiresAt: number;
}

let airbnbCache: AirbnbCacheEntry | null = null;

/**
 * Expands a stay/block range [startDate, endDate) into individual YYYY-MM-DD night strings.
 * Checkout day (endDate) is excluded to allow same-day checkout/check-in turnover.
 */
export function expandRangeToNights(
  startDate: string,
  endDate: string
): string[] {
  const start = parseIsoDateUtc(startDate);
  const end = parseIsoDateUtc(endDate);
  if (end.getTime() <= start.getTime()) {
    return [];
  }

  const nights: string[] = [];
  const cursor = new Date(start.getTime());
  while (cursor.getTime() < end.getTime()) {
    nights.push(formatIsoDateUtc(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return nights;
}

/**
 * Half-open range overlap test for [aStart, aEnd) and [bStart, bEnd).
 * Allows same-day turnover (e.g., [2026-07-01, 2026-07-05) and [2026-07-05, 2026-07-08) do NOT overlap).
 */
export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function formatIcalDateValue(
  date: Date,
  datetype?: string
): string {
  // node-ical constructs VALUE=DATE entries in local calendar time, so local
  // getters preserve the intended YYYY-MM-DD regardless of server timezone.
  if (datetype === "date") {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return formatIsoDateUtc(date);
}

/**
 * Pure parser for .ics calendar strings into normalized ExternalCalendarBlock items.
 */
export function parseIcalString(icsText: string): ExternalCalendarBlock[] {
  if (!icsText || !icsText.trim()) {
    return [];
  }

  const parsed = nodeIcal.sync.parseICS(icsText);
  const blocks: ExternalCalendarBlock[] = [];

  for (const [key, item] of Object.entries(parsed)) {
    if (!item || item.type !== "VEVENT") {
      continue;
    }

    const vevent = item as nodeIcal.VEvent & { datetype?: string };
    if (!(vevent.start instanceof Date) || Number.isNaN(vevent.start.getTime())) {
      continue;
    }

    const startDate = formatIcalDateValue(vevent.start, vevent.datetype);
    let endDate: string;

    if (vevent.end instanceof Date && !Number.isNaN(vevent.end.getTime())) {
      endDate = formatIcalDateValue(vevent.end, vevent.datetype);
    } else {
      // Single-day fallback: +1 day
      const next = parseIsoDateUtc(startDate);
      next.setUTCDate(next.getUTCDate() + 1);
      endDate = formatIsoDateUtc(next);
    }

    if (endDate <= startDate) {
      const next = parseIsoDateUtc(startDate);
      next.setUTCDate(next.getUTCDate() + 1);
      endDate = formatIsoDateUtc(next);
    }

    const summaryRaw =
      typeof vevent.summary === "string"
        ? vevent.summary
        : vevent.summary && typeof vevent.summary === "object" && "val" in vevent.summary
          ? String((vevent.summary as { val: unknown }).val)
          : "Airbnb Blocked";

    blocks.push({
      uid: vevent.uid || key,
      startDate,
      endDate,
      summary: summaryRaw.trim() || "Airbnb Blocked",
      source: "airbnb",
    });
  }

  blocks.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return blocks;
}

/**
 * Fetches and parses the configured Airbnb iCal feed.
 * Uses a 5-minute in-memory cache unless `bypassCache: true` is passed (required inside POST /api/checkout).
 * Never throws if unconfigured or network fails.
 */
export async function fetchAirbnbCalendar(options?: {
  bypassCache?: boolean;
}): Promise<AirbnbCalendarResult> {
  const url = process.env.AIRBNB_ICAL_URL?.trim();
  if (!url) {
    return {
      configured: false,
      lastSyncedAt: null,
      events: [],
    };
  }

  const now = Date.now();
  if (
    !options?.bypassCache &&
    airbnbCache &&
    airbnbCache.url === url &&
    airbnbCache.expiresAt > now
  ) {
    return {
      configured: true,
      lastSyncedAt: airbnbCache.lastSyncedAt,
      events: airbnbCache.events,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AIRBNB_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        Accept: "text/calendar, text/plain;q=0.9, */*;q=0.8",
        "User-Agent": "CasaDelPantano-CalendarSync/1.0",
      },
    });

    if (!res.ok) {
      throw new Error(`Airbnb iCal fetch returned HTTP ${res.status}`);
    }

    const icsText = await res.text();
    const events = parseIcalString(icsText);
    const lastSyncedAt = new Date().toISOString();

    airbnbCache = {
      url,
      lastSyncedAt,
      events,
      expiresAt: now + AIRBNB_CACHE_TTL_MS,
    };

    return {
      configured: true,
      lastSyncedAt,
      events,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch Airbnb iCal feed";
    return {
      configured: true,
      lastSyncedAt: airbnbCache?.url === url ? airbnbCache.lastSyncedAt : null,
      events: airbnbCache?.url === url ? airbnbCache.events : [],
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function clearAirbnbCalendarCache(): void {
  airbnbCache = null;
}

/**
 * Generates an RFC 5545 .ics feed containing ONLY confirmed bookings and owner blocks.
 * Strictly strips all guest PII (names, emails, phones, notes, prices, confirmation codes).
 */
export function generateOutboundIcal(
  bookings: BookingRecord[],
  ownerBlocks: OwnerBlock[]
): string {
  const calendar = icalGenerator({
    name: "Casa del Pantano — Availability",
    prodId: {
      company: "Casa del Pantano",
      product: "Direct Booking Calendar",
      language: "EN",
    },
  });

  for (const booking of bookings) {
    if (booking.status !== "CONFIRMED") {
      continue;
    }

    const start = parseIsoDateUtc(booking.checkIn);
    const end = parseIsoDateUtc(booking.checkOut);

    calendar.createEvent({
      id: `booking-${booking.id}@casadelpantanoes.com`,
      start,
      end,
      allDay: true,
      summary: "Casa del Pantano — Reserved",
      description: "Reserved",
      busystatus: ICalEventBusyStatus.BUSY,
      transparency: ICalEventTransparency.OPAQUE,
    });
  }

  for (const block of ownerBlocks) {
    const start = parseIsoDateUtc(block.startDate);
    const end = parseIsoDateUtc(block.endDate);

    calendar.createEvent({
      id: `owner-block-${block.id}@casadelpantanoes.com`,
      start,
      end,
      allDay: true,
      summary: "Casa del Pantano — Owner Block",
      description: "Owner Block",
      busystatus: ICalEventBusyStatus.BUSY,
      transparency: ICalEventTransparency.OPAQUE,
    });
  }

  return calendar.toString();
}
