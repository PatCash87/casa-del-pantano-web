import crypto from "crypto";
import { DEFAULT_GUEST_GUIDE_CONFIG } from "@/config/guide";
import { buildWifiQrPayload, escapeWifiQrField } from "@/lib/wifi-qr";
import type {
  BookingRecord,
  GuestGuideConfig,
  GuideBookingContext,
  PublicGuestGuidePayload,
} from "@/types/booking";

export const GUIDE_SESSION_COOKIE_NAME = "cdp_guide_session";
export const GUIDE_PIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days
const BOOKING_GRACE_DAYS_AFTER_CHECKOUT = 3;

const PIN_RATE_LIMIT_MAX_FAILURES = 10;
const PIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// In-memory sliding-window tracker for failed PIN attempts per IP
const failedPinAttempts = new Map<string, number[]>();

function getGuideSigningSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    "dev-secret-change-in-production-casa-del-pantano"
  );
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createGuideBookingToken(
  bookingId: string,
  confirmationCode: string
): string {
  return crypto
    .createHmac("sha256", getGuideSigningSecret())
    .update(`guide-booking:${bookingId}:${confirmationCode.toUpperCase()}`)
    .digest("base64url")
    .slice(0, 32);
}

export function verifyGuideBookingToken(
  bookingId: string,
  confirmationCode: string,
  providedToken: string
): boolean {
  if (!bookingId || !confirmationCode || !providedToken) return false;
  const expected = createGuideBookingToken(bookingId, confirmationCode);
  return timingSafeStringEqual(providedToken.trim(), expected);
}

export function buildPersonalizedGuideUrl(
  siteUrl: string,
  booking: Pick<BookingRecord, "id" | "confirmationCode">
): string {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const token = createGuideBookingToken(booking.id, booking.confirmationCode);
  return `${cleanSiteUrl}/guide?booking=${encodeURIComponent(
    booking.id
  )}&token=${encodeURIComponent(token)}`;
}

export function isBookingEligibleForGuide(
  booking: Pick<BookingRecord, "status" | "checkOut">,
  now: Date = new Date()
): boolean {
  if (booking.status !== "CONFIRMED") return false;
  const checkoutMs = Date.parse(`${booking.checkOut}T23:59:59.999Z`);
  if (Number.isNaN(checkoutMs)) return false;
  const graceMs = BOOKING_GRACE_DAYS_AFTER_CHECKOUT * 24 * 60 * 60 * 1000;
  return now.getTime() <= checkoutMs + graceMs;
}

export interface GuideSessionCookiePayload {
  mode: "pin" | "booking";
  pinVersion?: number;
  bookingId?: string;
  iat: number;
  exp: number;
}

export function createGuideSessionToken(
  payload: Omit<GuideSessionCookiePayload, "iat">
): string {
  const fullPayload: GuideSessionCookiePayload = {
    ...payload,
    iat: Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getGuideSigningSecret())
    .update(`guide-session:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyGuideSessionToken(
  rawToken: string | undefined | null,
  currentPinVersion: number,
  nowMs: number = Date.now()
): GuideSessionCookiePayload | null {
  if (!rawToken) return null;
  const parts = rawToken.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getGuideSigningSecret())
    .update(`guide-session:${encoded}`)
    .digest("base64url");

  if (!timingSafeStringEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<GuideSessionCookiePayload>;

    if (
      (parsed.mode !== "pin" && parsed.mode !== "booking") ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= nowMs
    ) {
      return null;
    }

    if (parsed.mode === "pin") {
      if (parsed.pinVersion !== currentPinVersion) {
        return null;
      }
      return {
        mode: "pin",
        pinVersion: parsed.pinVersion,
        iat: typeof parsed.iat === "number" ? parsed.iat : nowMs,
        exp: parsed.exp,
      };
    }

    if (typeof parsed.bookingId !== "string" || !parsed.bookingId.trim()) {
      return null;
    }

    return {
      mode: "booking",
      bookingId: parsed.bookingId,
      iat: typeof parsed.iat === "number" ? parsed.iat : nowMs,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function verifyHousePin(providedPin: string, actualPin: string): boolean {
  const cleanProvided = providedPin.trim();
  const cleanActual = actualPin.trim();
  if (!cleanProvided || !cleanActual) return false;
  return timingSafeStringEqual(cleanProvided, cleanActual);
}

export function checkPinRateLimit(
  ip: string,
  nowMs: number = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const key = ip || "unknown";
  const existing = failedPinAttempts.get(key) ?? [];
  const fresh = existing.filter((ts) => nowMs - ts < PIN_RATE_LIMIT_WINDOW_MS);
  if (fresh.length === 0) {
    failedPinAttempts.delete(key);
  } else {
    failedPinAttempts.set(key, fresh);
  }

  if (fresh.length >= PIN_RATE_LIMIT_MAX_FAILURES) {
    const oldest = fresh[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + PIN_RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedPinAttempt(
  ip: string,
  nowMs: number = Date.now()
): void {
  const key = ip || "unknown";
  const existing = failedPinAttempts.get(key) ?? [];
  const fresh = existing.filter((ts) => nowMs - ts < PIN_RATE_LIMIT_WINDOW_MS);
  fresh.push(nowMs);
  failedPinAttempts.set(key, fresh);
}

export function clearPinRateLimit(ip?: string): void {
  if (ip) {
    failedPinAttempts.delete(ip);
  } else {
    failedPinAttempts.clear();
  }
}

export { buildWifiQrPayload, escapeWifiQrField };

export function buildGuideBookingContext(
  booking: BookingRecord
): GuideBookingContext {
  const firstName = booking.guestName.trim().split(/\s+/)[0] || booking.guestName;
  return {
    bookingId: booking.id,
    confirmationCode: booking.confirmationCode,
    guestFirstName: firstName,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests,
    sesCheckinCompleted: booking.sesCheckinCompleted,
    checkinUrl: `/booking/${booking.id}/checkin`,
  };
}

/**
 * Builds the sanitized public guide payload.
 * When locked, strips ALL guidebook content (hidden confirmed-guests-only page).
 * When unlocked, strips only `accessPin` and `pinVersion`.
 */
export function buildPublicGuidePayload(
  config: GuestGuideConfig,
  unlockState:
    | { unlocked: false }
    | {
        unlocked: true;
        unlockMethod: "pin" | "booking";
        booking?: BookingRecord;
      }
): PublicGuestGuidePayload {
  if (!unlockState.unlocked) {
    return { unlocked: false };
  }

  const { accessPin: _pin, pinVersion: _ver, ...guideWithoutPin } = config;
  void _pin;
  void _ver;

  return {
    unlocked: true,
    unlockMethod: unlockState.unlockMethod,
    ...(unlockState.booking
      ? { bookingContext: buildGuideBookingContext(unlockState.booking) }
      : {}),
    guide: guideWithoutPin,
  };
}

export function deepMergeGuideConfig(
  parsed?: Partial<GuestGuideConfig> | null
): GuestGuideConfig {
  const base = structuredClone(DEFAULT_GUEST_GUIDE_CONFIG);
  if (!parsed || typeof parsed !== "object") {
    return base;
  }

  return {
    ...base,
    ...parsed,
    seasonalBanner: {
      ...base.seasonalBanner,
      ...(parsed.seasonalBanner ?? {}),
      title: {
        ...base.seasonalBanner.title,
        ...(parsed.seasonalBanner?.title ?? {}),
      },
      body: {
        ...base.seasonalBanner.body,
        ...(parsed.seasonalBanner?.body ?? {}),
      },
    },
    secrets: {
      ...base.secrets,
      ...(parsed.secrets ?? {}),
      wifi: {
        ...base.secrets.wifi,
        ...(parsed.secrets?.wifi ?? {}),
        routerLocation: {
          ...base.secrets.wifi.routerLocation,
          ...(parsed.secrets?.wifi?.routerLocation ?? {}),
        },
        speedNote: {
          ...base.secrets.wifi.speedNote,
          ...(parsed.secrets?.wifi?.speedNote ?? {}),
        },
      },
      arrival: {
        ...base.secrets.arrival,
        ...(parsed.secrets?.arrival ?? {}),
        lastMileTip: {
          ...base.secrets.arrival.lastMileTip,
          ...(parsed.secrets?.arrival?.lastMileTip ?? {}),
        },
        gateInstructions: {
          ...base.secrets.arrival.gateInstructions,
          ...(parsed.secrets?.arrival?.gateInstructions ?? {}),
        },
        keyHandoverNotes: {
          ...base.secrets.arrival.keyHandoverNotes,
          ...(parsed.secrets?.arrival?.keyHandoverNotes ?? {}),
        },
        parkingNotes: {
          ...base.secrets.arrival.parkingNotes,
          ...(parsed.secrets?.arrival?.parkingNotes ?? {}),
        },
        alarmNotes: {
          ...base.secrets.arrival.alarmNotes,
          ...(parsed.secrets?.arrival?.alarmNotes ?? {}),
        },
      },
      contacts: {
        ...base.secrets.contacts,
        ...(parsed.secrets?.contacts ?? {}),
      },
      rubbishLocation: {
        ...base.secrets.rubbishLocation,
        ...(parsed.secrets?.rubbishLocation ?? {}),
      },
      storageLocations: {
        ...base.secrets.storageLocations,
        ...(parsed.secrets?.storageLocations ?? {}),
      },
    },
    manualSections: Array.isArray(parsed.manualSections)
      ? parsed.manualSections
      : base.manualSections,
    localSpots: Array.isArray(parsed.localSpots)
      ? parsed.localSpots
      : base.localSpots,
    checkoutChecklist: Array.isArray(parsed.checkoutChecklist)
      ? parsed.checkoutChecklist
      : base.checkoutChecklist,
    emergencyContacts: Array.isArray(parsed.emergencyContacts)
      ? parsed.emergencyContacts
      : base.emergencyContacts,
  };
}
