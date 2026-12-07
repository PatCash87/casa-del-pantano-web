import type { PricingConfig } from "@/types/booking";

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  directDiscountPct: 0.1,
  airbnbReference: {
    midweekEur: 320,
    weekendEur: 400,
    highSeasonEur: 450,
  },
  floorDirectRatesEur: {
    midweekEur: 240,
    weekendEur: 310,
    highSeasonEur: 360,
  },
  dateOverridesEur: {},
  cleaningFeeEur: 120,
  securityDepositEur: 100,
  baseIncludedGuests: 8,
  maxGuests: 14,
  extraGuestFeePerNightEur: 25,
  weeklyDiscountPct: 0.08,
  minNightsMidweek: 1,
  minNightsWeekend: 2,
  minNightsHighSeason: 2,
  highSeasonMonths: [6, 7, 8, 9],
  lastAirbnbSyncAt: "2026-12-05T12:00:00.000Z",
  lastSyncNotes: "Dec 2026 Casa del Pantano Airbnb reference baseline",
};
