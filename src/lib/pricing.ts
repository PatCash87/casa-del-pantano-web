import { DEFAULT_PRICING_CONFIG } from "@/config/pricing";
import type {
  Currency,
  FxRates,
  NightlyRateBreakdown,
  PriceQuote,
  PricingConfig,
} from "@/types/booking";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export function parseIsoDateUtc(dateStr: string): Date {
  if (!ISO_DATE_RE.test(dateStr)) {
    throw new Error(`Invalid ISO date format: "${dateStr}". Expected YYYY-MM-DD.`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw new Error(`Invalid calendar date: "${dateStr}".`);
  }
  return dt;
}

export function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function calculateQuote(
  checkIn: string,
  checkOut: string,
  guests: number,
  config: PricingConfig = DEFAULT_PRICING_CONFIG
): PriceQuote {
  const startDate = parseIsoDateUtc(checkIn);
  const endDate = parseIsoDateUtc(checkOut);

  if (endDate.getTime() <= startDate.getTime()) {
    throw new Error("Check-out date must be after check-in date.");
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > config.maxGuests) {
    throw new Error(
      `Guest count must be an integer between 1 and ${config.maxGuests}.`
    );
  }

  const nightlyBreakdown: NightlyRateBreakdown[] = [];
  let minNightsRequired = 1;

  const cursor = new Date(startDate.getTime());
  while (cursor.getTime() < endDate.getTime()) {
    const dateStr = formatIsoDateUtc(cursor);
    const month = cursor.getUTCMonth() + 1; // 1-12
    const dayOfWeek = cursor.getUTCDay(); // 0=Sun..6=Sat

    const isHighSeason = config.highSeasonMonths.includes(month);
    const isWeekend = dayOfWeek === 5 || dayOfWeek === 6; // Fri or Sat
    const hasOverride =
      Object.prototype.hasOwnProperty.call(config.dateOverridesEur, dateStr) &&
      typeof config.dateOverridesEur[dateStr] === "number" &&
      Number.isFinite(config.dateOverridesEur[dateStr]);

    let tier: NightlyRateBreakdown["tier"];
    let airbnbReferenceEur: number;
    let floorEur: number;
    let nightMinNights: number;

    if (isHighSeason) {
      floorEur = config.floorDirectRatesEur.highSeasonEur;
      nightMinNights = config.minNightsHighSeason;
    } else if (isWeekend) {
      floorEur = config.floorDirectRatesEur.weekendEur;
      nightMinNights = config.minNightsWeekend;
    } else {
      floorEur = config.floorDirectRatesEur.midweekEur;
      nightMinNights = config.minNightsMidweek;
    }

    if (hasOverride) {
      tier = "override";
      airbnbReferenceEur = config.dateOverridesEur[dateStr];
    } else if (isHighSeason) {
      tier = "highSeason";
      airbnbReferenceEur = config.airbnbReference.highSeasonEur;
    } else if (isWeekend) {
      tier = "weekend";
      airbnbReferenceEur = config.airbnbReference.weekendEur;
    } else {
      tier = "midweek";
      airbnbReferenceEur = config.airbnbReference.midweekEur;
    }

    const rawDirect = Math.round(
      airbnbReferenceEur * (1 - config.directDiscountPct)
    );
    const floorApplied = rawDirect < floorEur;
    const directRateEur = floorApplied ? floorEur : rawDirect;

    if (nightMinNights > minNightsRequired) {
      minNightsRequired = nightMinNights;
    }

    nightlyBreakdown.push({
      date: dateStr,
      tier,
      airbnbReferenceEur,
      directRateEur,
      floorApplied,
    });

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const nights = nightlyBreakdown.length;
  const airbnbAccommodationEur = nightlyBreakdown.reduce(
    (sum, n) => sum + n.airbnbReferenceEur,
    0
  );
  const directAccommodationEur = nightlyBreakdown.reduce(
    (sum, n) => sum + n.directRateEur,
    0
  );
  const weeklyDiscountEur =
    nights >= 7
      ? Math.round(directAccommodationEur * config.weeklyDiscountPct)
      : 0;
  const extraGuests = Math.max(0, guests - config.baseIncludedGuests);
  const extraGuestTotalEur =
    extraGuests * config.extraGuestFeePerNightEur * nights;
  const cleaningFeeEur = config.cleaningFeeEur;

  // IVA-exempt VUT VT-15396 stay total
  const stayTotalEur =
    directAccommodationEur -
    weeklyDiscountEur +
    extraGuestTotalEur +
    cleaningFeeEur;

  const airbnbEstimatedTotalEur =
    airbnbAccommodationEur + extraGuestTotalEur + cleaningFeeEur;

  const savingsVsAirbnbEur = Math.max(0, airbnbEstimatedTotalEur - stayTotalEur);
  const securityDepositEur = config.securityDepositEur;
  const totalDueNowEur = stayTotalEur + securityDepositEur;

  return {
    checkIn,
    checkOut,
    nights,
    guests,
    extraGuests,
    nightlyBreakdown,
    airbnbAccommodationEur,
    directAccommodationEur,
    weeklyDiscountEur,
    extraGuestTotalEur,
    cleaningFeeEur,
    stayTotalEur,
    airbnbEstimatedTotalEur,
    savingsVsAirbnbEur,
    securityDepositEur,
    totalDueNowEur,
    minNightsRequired,
    meetsMinNights: nights >= minNightsRequired,
  };
}

export function isPricingStale(
  config: PricingConfig,
  now: Date = new Date()
): boolean {
  const syncedMs = Date.parse(config.lastAirbnbSyncAt);
  if (Number.isNaN(syncedMs)) {
    return true;
  }
  return now.getTime() - syncedMs > FOURTEEN_DAYS_MS;
}

export function convertEur(
  eur: number,
  currency: Currency,
  fxRates: FxRates
): number {
  const rate = fxRates.rates[currency] ?? 1;
  return Math.round(eur * rate * 100) / 100;
}
