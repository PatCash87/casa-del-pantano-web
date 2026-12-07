import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// Mock next/headers & next-auth so admin-auth pure helpers can run cleanly in Vitest node env
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

vi.mock("next-auth", () => ({
  default: () => ({
    handlers: { GET: vi.fn(), POST: vi.fn() },
    auth: vi.fn(async () => null),
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("next-auth/providers/google", () => ({
  default: vi.fn(() => ({ id: "google", name: "Google" })),
}));

import { DEFAULT_PRICING_CONFIG } from "@/config/pricing";
import {
  createDevAdminToken,
  isAdminEmailAllowed,
  isDevAuthBypassEnabled,
  isValidPricingSyncToken,
  verifyDevAdminToken,
} from "@/lib/admin-auth";
import { calculateQuote } from "@/lib/pricing";
import { getStore, JsonFileBookingStore } from "@/lib/store";
import type { BookingRecord, GuestInquiry, OwnerBlock } from "@/types/booking";

describe("Security Guards & Persistence Store", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, originalEnv);
  });

  describe("Serverless ephemeral-disk guard (getStore)", () => {
    it("throws an explicit CRITICAL error when VERCEL=1 and Firestore env vars are unset", () => {
      process.env.VERCEL = "1";
      delete process.env.K_SERVICE;
      delete process.env.FIREBASE_PROJECT_ID;
      delete process.env.FIREBASE_CLIENT_EMAIL;
      delete process.env.FIREBASE_PRIVATE_KEY;

      expect(() => getStore()).toThrow(
        /Refusing to boot ephemeral JsonFileBookingStore in serverless production/
      );
    });

    it("throws an explicit CRITICAL error when K_SERVICE (Cloud Run / App Hosting) is set without Firestore config", () => {
      delete process.env.VERCEL;
      process.env.K_SERVICE = "casa-del-pantano";
      delete process.env.FIREBASE_CONFIG;
      delete process.env.GOOGLE_CLOUD_PROJECT;
      delete process.env.GCLOUD_PROJECT;
      delete process.env.FIREBASE_PROJECT_ID;
      delete process.env.FIREBASE_CLIENT_EMAIL;
      delete process.env.FIREBASE_PRIVATE_KEY;

      expect(() => getStore()).toThrow(
        /Refusing to boot ephemeral JsonFileBookingStore in serverless production/
      );
    });
  });

  describe("Admin allowlist (isAdminEmailAllowed)", () => {
    it("allows patricke@gmail.com and clara.elliott.bauza@gmail.com (case-insensitive)", () => {
      delete process.env.ADMIN_ALLOWED_EMAILS;

      expect(isAdminEmailAllowed("patricke@gmail.com")).toBe(true);
      expect(isAdminEmailAllowed("clara.elliott.bauza@gmail.com")).toBe(true);
      expect(isAdminEmailAllowed("PATRICKE@GMAIL.COM")).toBe(true);
      expect(isAdminEmailAllowed("  Clara.Elliott.Bauza@Gmail.com  ")).toBe(true);
    });

    it("rejects arbitrary, empty, and nullish emails", () => {
      delete process.env.ADMIN_ALLOWED_EMAILS;

      expect(isAdminEmailAllowed("attacker@gmail.com")).toBe(false);
      expect(isAdminEmailAllowed("patricke@gmail.com.evil.com")).toBe(false);
      expect(isAdminEmailAllowed("")).toBe(false);
      expect(isAdminEmailAllowed("   ")).toBe(false);
      expect(isAdminEmailAllowed(null)).toBe(false);
      expect(isAdminEmailAllowed(undefined)).toBe(false);
    });
  });

  describe("Dev auth bypass guard (isDevAuthBypassEnabled & token verification)", () => {
    it("returns false when NODE_ENV === 'production'", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.VERCEL;
      delete process.env.GOOGLE_CLIENT_ID;

      expect(isDevAuthBypassEnabled()).toBe(false);
    });

    it("returns false when VERCEL === '1'", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      process.env.VERCEL = "1";
      delete process.env.GOOGLE_CLIENT_ID;

      expect(isDevAuthBypassEnabled()).toBe(false);
    });

    it("returns false when GOOGLE_CLIENT_ID is set", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      delete process.env.VERCEL;
      process.env.GOOGLE_CLIENT_ID = "12345.apps.googleusercontent.com";

      expect(isDevAuthBypassEnabled()).toBe(false);
    });

    it("returns true only in local non-production without Vercel or Google OAuth", () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";
      delete process.env.VERCEL;
      delete process.env.GOOGLE_CLIENT_ID;

      expect(isDevAuthBypassEnabled()).toBe(true);

      const token = createDevAdminToken("patricke@gmail.com", "Patrick");
      const session = verifyDevAdminToken(token);
      expect(session).toEqual({
        email: "patricke@gmail.com",
        name: "Patrick",
        mode: "dev",
      });

      // Tampered signature must fail
      const tampered = `${token.split(".")[0]}.invalid-signature`;
      expect(verifyDevAdminToken(tampered)).toBeNull();

      // Non-allowlisted email token must fail even with valid HMAC
      const rogueToken = createDevAdminToken("attacker@gmail.com", "Rogue");
      expect(verifyDevAdminToken(rogueToken)).toBeNull();

      // Token immediately fails verification if VERCEL=1 is enabled
      process.env.VERCEL = "1";
      expect(verifyDevAdminToken(token)).toBeNull();
    });
  });

  describe("JsonFileBookingStore isolated CRUD", () => {
    let tempDir: string;
    let store: JsonFileBookingStore;

    beforeAll(async () => {
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "cdp-store-test-"));
      store = new JsonFileBookingStore(tempDir);
    });

    afterAll(async () => {
      await fs.rm(tempDir, { recursive: true, force: true });
    });

    it("supports full booking save, read, lookup by stripeSessionId, and update", async () => {
      const quote = calculateQuote("2027-05-10", "2027-05-13", 6);
      const booking: BookingRecord = {
        id: "cdp_unit_1",
        confirmationCode: "CDP-UNIT01",
        status: "PENDING_HOLD",
        source: "direct",
        checkIn: "2027-05-10",
        checkOut: "2027-05-13",
        nights: quote.nights,
        guests: 6,
        guestName: "Alice Tester",
        guestEmail: "alice@example.com",
        guestPhone: "+44 7700 900077",
        locale: "en",
        displayCurrency: "GBP",
        houseRulesAccepted: true,
        houseRulesAcceptedAt: "2027-01-01T10:00:00.000Z",
        quote,
        stripeSessionId: "cs_unit_1",
        depositStatus: "PENDING",
        sesCheckinCompleted: false,
        createdAt: "2027-01-01T10:00:00.000Z",
        updatedAt: "2027-01-01T10:00:00.000Z",
        holdExpiresAt: "2027-01-01T10:15:00.000Z",
      };

      await store.saveBooking(booking);

      const byId = await store.getBookingById("cdp_unit_1");
      expect(byId?.confirmationCode).toBe("CDP-UNIT01");

      const bySession = await store.getBookingByStripeSession("cs_unit_1");
      expect(bySession?.id).toBe("cdp_unit_1");

      const updated = await store.updateBooking("cdp_unit_1", {
        status: "CONFIRMED",
        depositStatus: "HELD_UPFRONT",
        holdExpiresAt: undefined,
      });
      expect(updated?.status).toBe("CONFIRMED");
      expect(updated?.depositStatus).toBe("HELD_UPFRONT");

      const missingUpdate = await store.updateBooking("cdp_nonexistent", {
        status: "CANCELLED",
      });
      expect(missingUpdate).toBeNull();
    });

    it("expires stale PENDING_HOLD bookings while keeping active holds", async () => {
      const quote = calculateQuote("2027-05-18", "2027-05-20", 4);
      const staleHold: BookingRecord = {
        id: "cdp_stale_hold",
        confirmationCode: "CDP-STALE1",
        status: "PENDING_HOLD",
        source: "direct",
        checkIn: "2027-05-18",
        checkOut: "2027-05-20",
        nights: 2,
        guests: 4,
        guestName: "Stale Hold",
        guestEmail: "stale@example.com",
        guestPhone: "+34 600 111 222",
        locale: "en",
        displayCurrency: "EUR",
        houseRulesAccepted: true,
        houseRulesAcceptedAt: "2027-01-01T09:00:00.000Z",
        quote,
        depositStatus: "PENDING",
        sesCheckinCompleted: false,
        createdAt: "2027-01-01T09:00:00.000Z",
        updatedAt: "2027-01-01T09:00:00.000Z",
        holdExpiresAt: "2027-01-01T09:15:00.000Z",
      };

      const freshHold: BookingRecord = {
        ...staleHold,
        id: "cdp_fresh_hold",
        confirmationCode: "CDP-FRESH1",
        checkIn: "2027-05-22",
        checkOut: "2027-05-24",
        holdExpiresAt: "2027-01-01T10:30:00.000Z",
      };

      await store.saveBooking(staleHold);
      await store.saveBooking(freshHold);

      const now = new Date("2027-01-01T10:00:00.000Z");
      const activeBefore = await store.getActiveHolds(now);
      expect(activeBefore.map((b) => b.id)).toEqual(["cdp_fresh_hold"]);

      const expiredCount = await store.expireStaleHolds(now);
      expect(expiredCount).toBe(1);

      const reloadedStale = await store.getBookingById("cdp_stale_hold");
      const reloadedFresh = await store.getBookingById("cdp_fresh_hold");
      expect(reloadedStale?.status).toBe("EXPIRED");
      expect(reloadedFresh?.status).toBe("PENDING_HOLD");
    });

    it("supports owner blocks CRUD", async () => {
      const block: OwnerBlock = {
        id: "blk_test_1",
        startDate: "2027-09-01",
        endDate: "2027-09-05",
        reason: "Pool maintenance",
        createdBy: "patricke@gmail.com",
        createdAt: "2027-01-02T10:00:00.000Z",
      };

      await store.addOwnerBlock(block);
      const blocks = await store.getOwnerBlocks();
      expect(blocks).toHaveLength(1);
      expect(blocks[0].reason).toBe("Pool maintenance");

      expect(await store.deleteOwnerBlock("blk_test_1")).toBe(true);
      expect(await store.deleteOwnerBlock("blk_test_1")).toBe(false);
      expect(await store.getOwnerBlocks()).toHaveLength(0);
    });

    it("supports pricing config defaults and persistence", async () => {
      const initial = await store.getPricingConfig();
      expect(initial.directDiscountPct).toBe(DEFAULT_PRICING_CONFIG.directDiscountPct);
      expect(initial.securityDepositEur).toBe(100);

      const updated = {
        ...initial,
        airbnbReference: {
          ...initial.airbnbReference,
          midweekEur: 350,
        },
        dateOverridesEur: { "2027-12-31": 650 },
      };
      await store.savePricingConfig(updated);

      const reloaded = await store.getPricingConfig();
      expect(reloaded.airbnbReference.midweekEur).toBe(350);
      expect(reloaded.dateOverridesEur["2027-12-31"]).toBe(650);
    });

    it("supports guest inquiries persistence", async () => {
      const inquiry: GuestInquiry = {
        id: "inq_unit_1",
        name: "Carlos Ruiz",
        email: "carlos@example.com",
        message: "Is the saltwater pool heated in May?",
        locale: "es",
        createdAt: "2027-01-03T12:00:00.000Z",
        status: "NEW",
      };

      await store.saveInquiry(inquiry);
      const inquiries = await store.getInquiries();
      expect(inquiries).toHaveLength(1);
      expect(inquiries[0].id).toBe("inq_unit_1");
    });
  });

  describe("Automated Pricing Sync Bearer Token (PRICING_SYNC_TOKEN)", () => {
    it("rejects missing, short (<16 chars), or mismatched tokens and accepts exact match", () => {
      const prev = process.env.PRICING_SYNC_TOKEN;
      try {
        delete process.env.PRICING_SYNC_TOKEN;
        const reqWithHeader = new Request("http://localhost:3000/api/admin/pricing", {
          headers: { Authorization: "Bearer super-secret-token-1234567890" },
        });
        expect(isValidPricingSyncToken(reqWithHeader)).toBe(false);

        process.env.PRICING_SYNC_TOKEN = "too-short";
        expect(
          isValidPricingSyncToken(
            new Request("http://localhost:3000/api/admin/pricing", {
              headers: { Authorization: "Bearer too-short" },
            })
          )
        ).toBe(false);

        process.env.PRICING_SYNC_TOKEN = "super-secret-token-1234567890";
        expect(isValidPricingSyncToken(reqWithHeader)).toBe(true);
        expect(
          isValidPricingSyncToken(
            new Request("http://localhost:3000/api/admin/pricing", {
              headers: { Authorization: "Bearer wrong-secret-token-1234567890" },
            })
          )
        ).toBe(false);
        expect(
          isValidPricingSyncToken(
            new Request("http://localhost:3000/api/admin/pricing")
          )
        ).toBe(false);
      } finally {
        if (prev === undefined) delete process.env.PRICING_SYNC_TOKEN;
        else process.env.PRICING_SYNC_TOKEN = prev;
      }
    });
  });
});
