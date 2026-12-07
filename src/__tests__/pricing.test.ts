import { describe, expect, it } from "vitest";
import { DEFAULT_PRICING_CONFIG } from "@/config/pricing";
import {
  calculateQuote,
  convertEur,
  formatIsoDateUtc,
  isPricingStale,
  parseIsoDateUtc,
} from "@/lib/pricing";
import type { FxRates, PricingConfig } from "@/types/booking";

describe("Pricing Engine (src/lib/pricing.ts)", () => {
  describe("date helpers & input validation", () => {
    it("parses and formats valid ISO dates in UTC", () => {
      const dt = parseIsoDateUtc("2027-03-10");
      expect(dt.getUTCFullYear()).toBe(2027);
      expect(dt.getUTCMonth()).toBe(2);
      expect(dt.getUTCDate()).toBe(10);
      expect(formatIsoDateUtc(dt)).toBe("2027-03-10");
    });

    it("rejects malformed or impossible calendar dates", () => {
      expect(() => parseIsoDateUtc("2027/03/10")).toThrow(/Invalid ISO date/);
      expect(() => parseIsoDateUtc("2027-02-30")).toThrow(/Invalid calendar date/);
      expect(() => parseIsoDateUtc("not-a-date")).toThrow(/Invalid ISO date/);
    });

    it("rejects check-out on or before check-in", () => {
      expect(() => calculateQuote("2027-03-10", "2027-03-10", 4)).toThrow(
        /after check-in/
      );
      expect(() => calculateQuote("2027-03-12", "2027-03-10", 4)).toThrow(
        /after check-in/
      );
    });

    it("rejects invalid guest counts (<1, >maxGuests, non-integer)", () => {
      expect(() => calculateQuote("2027-03-10", "2027-03-12", 0)).toThrow(
        /Guest count/
      );
      expect(() => calculateQuote("2027-03-10", "2027-03-12", 15)).toThrow(
        /Guest count/
      );
      expect(() => calculateQuote("2027-03-10", "2027-03-12", 2.5)).toThrow(
        /Guest count/
      );
    });
  });

  describe("10% below Airbnb peg across tiers & date overrides", () => {
    it("prices midweek nights (Sun–Thu) 10% below Airbnb reference", () => {
      // 2027-03-08 is Monday, 2027-03-10 is Wednesday (2 midweek nights)
      const quote = calculateQuote("2027-03-08", "2027-03-10", 4);

      expect(quote.nights).toBe(2);
      expect(quote.nightlyBreakdown).toEqual([
        {
          date: "2027-03-08",
          tier: "midweek",
          airbnbReferenceEur: 320,
          directRateEur: 288,
          floorApplied: false,
        },
        {
          date: "2027-03-09",
          tier: "midweek",
          airbnbReferenceEur: 320,
          directRateEur: 288,
          floorApplied: false,
        },
      ]);
      expect(quote.airbnbAccommodationEur).toBe(640);
      expect(quote.directAccommodationEur).toBe(576);
      expect(quote.cleaningFeeEur).toBe(120);
      expect(quote.stayTotalEur).toBe(696);
      expect(quote.airbnbEstimatedTotalEur).toBe(760);
      expect(quote.savingsVsAirbnbEur).toBe(64);
      expect(quote.securityDepositEur).toBe(100);
      expect(quote.totalDueNowEur).toBe(quote.stayTotalEur + 100);
      expect(quote.minNightsRequired).toBe(1);
      expect(quote.meetsMinNights).toBe(true);
    });

    it("prices weekend nights (Fri–Sat) 10% below Airbnb reference", () => {
      // 2027-03-12 is Friday, 2027-03-13 is Saturday
      const quote = calculateQuote("2027-03-12", "2027-03-14", 6);

      expect(quote.nights).toBe(2);
      expect(quote.nightlyBreakdown.map((n) => n.tier)).toEqual([
        "weekend",
        "weekend",
      ]);
      expect(quote.nightlyBreakdown.map((n) => n.directRateEur)).toEqual([
        360,
        360,
      ]);
      expect(quote.directAccommodationEur).toBe(720);
      expect(quote.stayTotalEur).toBe(720 + 120);
      expect(quote.totalDueNowEur).toBe(840 + 100);
      expect(quote.minNightsRequired).toBe(2);
      expect(quote.meetsMinNights).toBe(true);
    });

    it("prices high-season nights (Jun–Sep) 10% below Airbnb reference", () => {
      // 2027-07-05 (Mon) -> 2027-07-07 (Wed) in July (high season)
      const quote = calculateQuote("2027-07-05", "2027-07-07", 8);

      expect(quote.nightlyBreakdown).toEqual([
        {
          date: "2027-07-05",
          tier: "highSeason",
          airbnbReferenceEur: 450,
          directRateEur: 405,
          floorApplied: false,
        },
        {
          date: "2027-07-06",
          tier: "highSeason",
          airbnbReferenceEur: 450,
          directRateEur: 405,
          floorApplied: false,
        },
      ]);
      expect(quote.directAccommodationEur).toBe(810);
      expect(quote.extraGuests).toBe(0);
      expect(quote.extraGuestTotalEur).toBe(0);
      expect(quote.stayTotalEur).toBe(930);
      expect(quote.totalDueNowEur).toBe(1030);
      expect(quote.minNightsRequired).toBe(2);
      expect(quote.meetsMinNights).toBe(true);
    });

    it("applies per-date overrides pegged 10% below the override Airbnb reference", () => {
      const config: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        dateOverridesEur: {
          "2027-03-10": 500, // Wed holiday override
        },
      };

      const quote = calculateQuote("2027-03-09", "2027-03-11", 4, config);
      expect(quote.nightlyBreakdown[0]).toMatchObject({
        date: "2027-03-09",
        tier: "midweek",
        airbnbReferenceEur: 320,
        directRateEur: 288,
        floorApplied: false,
      });
      expect(quote.nightlyBreakdown[1]).toMatchObject({
        date: "2027-03-10",
        tier: "override",
        airbnbReferenceEur: 500,
        directRateEur: 450,
        floorApplied: false,
      });
      expect(quote.directAccommodationEur).toBe(738);
    });
  });

  describe("floor price protection", () => {
    it("enforces floorDirectRatesEur and sets floorApplied=true when Airbnb ref minus discount falls below floor", () => {
      const config: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        directDiscountPct: 0.25,
        airbnbReference: {
          midweekEur: 280, // 280 * 0.75 = 210 < 240 floor
          weekendEur: 360, // 360 * 0.75 = 270 < 310 floor
          highSeasonEur: 420, // 420 * 0.75 = 315 < 360 floor
        },
      };

      // Midweek + Weekend combined (2027-03-11 Thu + 2027-03-12 Fri)
      const springQuote = calculateQuote("2027-03-11", "2027-03-13", 4, config);
      expect(springQuote.nightlyBreakdown[0]).toMatchObject({
        tier: "midweek",
        directRateEur: 240,
        floorApplied: true,
      });
      expect(springQuote.nightlyBreakdown[1]).toMatchObject({
        tier: "weekend",
        directRateEur: 310,
        floorApplied: true,
      });

      // High season (July)
      const summerQuote = calculateQuote("2027-07-05", "2027-07-07", 4, config);
      expect(summerQuote.nightlyBreakdown[0]).toMatchObject({
        tier: "highSeason",
        directRateEur: 360,
        floorApplied: true,
      });
    });

    it("also enforces tier floor when a date override drops below the tier floor", () => {
      const config: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        dateOverridesEur: {
          "2027-03-10": 200, // 200 * 0.90 = 180 < 240 midweek floor
        },
      };
      const quote = calculateQuote("2027-03-10", "2027-03-11", 4, config);
      expect(quote.nightlyBreakdown[0]).toMatchObject({
        tier: "override",
        airbnbReferenceEur: 200,
        directRateEur: 240,
        floorApplied: true,
      });
    });
  });

  describe("minimum-night enforcement", () => {
    it("allows 1-night midweek stay", () => {
      // 2027-03-09 is Tuesday
      const quote = calculateQuote("2027-03-09", "2027-03-10", 4);
      expect(quote.nights).toBe(1);
      expect(quote.minNightsRequired).toBe(1);
      expect(quote.meetsMinNights).toBe(true);
    });

    it("flags 1-night weekend stay as meetsMinNights=false", () => {
      // 2027-03-12 is Friday
      const quote = calculateQuote("2027-03-12", "2027-03-13", 4);
      expect(quote.nights).toBe(1);
      expect(quote.minNightsRequired).toBe(2);
      expect(quote.meetsMinNights).toBe(false);
    });

    it("flags 1-night high-season stay as meetsMinNights=false and 2-night as true", () => {
      const oneNight = calculateQuote("2027-08-03", "2027-08-04", 4);
      expect(oneNight.minNightsRequired).toBe(2);
      expect(oneNight.meetsMinNights).toBe(false);

      const twoNights = calculateQuote("2027-08-03", "2027-08-05", 4);
      expect(twoNights.minNightsRequired).toBe(2);
      expect(twoNights.meetsMinNights).toBe(true);
    });
  });

  describe("extra guest fees, weekly discount, cleaning fee & €100 deposit", () => {
    it("charges €25/night per guest above 8 up to 14", () => {
      const eightGuests = calculateQuote("2027-03-08", "2027-03-11", 8);
      expect(eightGuests.extraGuests).toBe(0);
      expect(eightGuests.extraGuestTotalEur).toBe(0);

      const tenGuests = calculateQuote("2027-03-08", "2027-03-11", 10);
      expect(tenGuests.extraGuests).toBe(2);
      expect(tenGuests.extraGuestTotalEur).toBe(2 * 25 * 3); // €150

      const fourteenGuests = calculateQuote("2027-03-08", "2027-03-11", 14);
      expect(fourteenGuests.extraGuests).toBe(6);
      expect(fourteenGuests.extraGuestTotalEur).toBe(6 * 25 * 3); // €450
      expect(fourteenGuests.stayTotalEur).toBe(
        fourteenGuests.directAccommodationEur + 450 + 120
      );
      expect(fourteenGuests.totalDueNowEur).toBe(fourteenGuests.stayTotalEur + 100);
    });

    it("applies 8% weekly discount on 7+ nights and none on 6 nights", () => {
      // 6 nights: Mon 2027-03-08 -> Sun 2027-03-14 (4 midweek + 2 weekend)
      const sixNights = calculateQuote("2027-03-08", "2027-03-14", 6);
      expect(sixNights.nights).toBe(6);
      expect(sixNights.weeklyDiscountEur).toBe(0);

      // 7 nights: Mon 2027-03-08 -> Mon 2027-03-15 (5 midweek @ 288 + 2 weekend @ 360 = 1440 + 720 = 2160)
      const sevenNights = calculateQuote("2027-03-08", "2027-03-15", 10);
      expect(sevenNights.nights).toBe(7);
      expect(sevenNights.directAccommodationEur).toBe(2160);
      expect(sevenNights.weeklyDiscountEur).toBe(Math.round(2160 * 0.08)); // 173
      expect(sevenNights.extraGuestTotalEur).toBe(2 * 25 * 7); // 350
      expect(sevenNights.cleaningFeeEur).toBe(120);
      expect(sevenNights.stayTotalEur).toBe(2160 - 173 + 350 + 120); // 2457
      expect(sevenNights.securityDepositEur).toBe(100);
      expect(sevenNights.totalDueNowEur).toBe(2557);
    });
  });

  describe("pricing staleness & FX conversion", () => {
    it("detects stale pricing (>14 days) vs fresh pricing (<=14 days)", () => {
      const base = new Date("2027-05-20T12:00:00.000Z");

      const freshConfig: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        lastAirbnbSyncAt: "2027-05-10T12:00:00.000Z", // 10 days ago
      };
      expect(isPricingStale(freshConfig, base)).toBe(false);

      const exactBoundaryConfig: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        lastAirbnbSyncAt: "2027-05-06T12:00:00.000Z", // exactly 14 days ago
      };
      expect(isPricingStale(exactBoundaryConfig, base)).toBe(false);

      const staleConfig: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        lastAirbnbSyncAt: "2027-05-06T11:59:59.000Z", // 14 days + 1s ago
      };
      expect(isPricingStale(staleConfig, base)).toBe(true);

      const invalidDateConfig: PricingConfig = {
        ...structuredClone(DEFAULT_PRICING_CONFIG),
        lastAirbnbSyncAt: "invalid-timestamp",
      };
      expect(isPricingStale(invalidDateConfig, base)).toBe(true);
    });

    it("converts EUR across EUR, GBP, and USD with 2-decimal precision", () => {
      const fx: FxRates = {
        base: "EUR",
        rates: {
          EUR: 1,
          GBP: 0.855,
          USD: 1.0875,
        },
        updatedAt: "2027-05-20T00:00:00.000Z",
        source: "ecb",
      };

      expect(convertEur(1000, "EUR", fx)).toBe(1000);
      expect(convertEur(1000, "GBP", fx)).toBe(855);
      expect(convertEur(1000, "USD", fx)).toBe(1087.5);
      expect(convertEur(288, "GBP", fx)).toBe(246.24);
      expect(convertEur(288, "USD", fx)).toBe(313.2);
    });
  });
});
