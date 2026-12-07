import fs from "fs/promises";
import path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// Dynamic cookie jar for simulating admin cookie auth across route handlers
const mockCookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const value = mockCookieJar.get(name);
      return value ? { name, value } : undefined;
    },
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

// Silence expected console logs during tests while preserving errors if debugging
import { POST as depositRefundPost } from "@/app/api/admin/deposit-refund/route";
import { POST as devLoginPost } from "@/app/api/admin/dev-login/route";
import { GET as adminOverviewGet } from "@/app/api/admin/overview/route";
import { GET as availabilityGet } from "@/app/api/availability/route";
import { POST as checkinPost } from "@/app/api/bookings/[id]/checkin/route";
import { GET as bookingByIdGet } from "@/app/api/bookings/[id]/route";
import { POST as checkoutPost } from "@/app/api/checkout/route";
import { GET as icalExportGet } from "@/app/api/ical/export.ics/route";
import { POST as inquiriesPost } from "@/app/api/inquiries/route";
import { createDevAdminToken, DEV_ADMIN_COOKIE_NAME } from "@/lib/admin-auth";

const DATA_DIR = path.join(process.cwd(), "data");
const BOOKINGS_FILE = path.join(DATA_DIR, "bookings.json");
const PRICING_FILE = path.join(DATA_DIR, "pricing.json");

function jsonRequest(url: string, body: unknown, method = "POST"): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("API Route Handlers & End-to-End Booking Lifecycle", () => {
  const originalEnv = { ...process.env };
  let dataDirExistedBefore = false;
  let bookingsBackup: string | null = null;
  let pricingBackup: string | null = null;

  beforeAll(async () => {
    // Snapshot existing local data files so tests never leave junk in web/data/
    try {
      await fs.access(DATA_DIR);
      dataDirExistedBefore = true;
    } catch {
      dataDirExistedBefore = false;
    }
    bookingsBackup = await fs.readFile(BOOKINGS_FILE, "utf8").catch(() => null);
    pricingBackup = await fs.readFile(PRICING_FILE, "utf8").catch(() => null);

    // Start from a clean store for route tests
    await fs.rm(BOOKINGS_FILE, { force: true });
    await fs.rm(PRICING_FILE, { force: true });
  });

  afterEach(() => {
    mockCookieJar.clear();
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, originalEnv);
  });

  afterAll(async () => {
    // Restore original web/data state cleanly
    if (bookingsBackup !== null) {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(BOOKINGS_FILE, bookingsBackup, "utf8");
    } else {
      await fs.rm(BOOKINGS_FILE, { force: true });
    }

    if (pricingBackup !== null) {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(PRICING_FILE, pricingBackup, "utf8");
    } else {
      await fs.rm(PRICING_FILE, { force: true });
    }

    if (!dataDirExistedBefore) {
      await fs.rm(DATA_DIR, { recursive: true, force: true });
    }
  });

  describe("Admin Auth & Dev Login Route Protection", () => {
    it("returns 401 for unauthenticated GET /api/admin/overview", async () => {
      const res = await adminOverviewGet(
        new Request("http://localhost:3000/api/admin/overview")
      );
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Unauthorized");
    });

    it("blocks POST /api/admin/dev-login with 403 in production and on Vercel", async () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      const prodRes = await devLoginPost(
        jsonRequest("http://localhost:3000/api/admin/dev-login", {
          email: "patricke@gmail.com",
        })
      );
      expect(prodRes.status).toBe(403);

      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      process.env.VERCEL = "1";
      const vercelRes = await devLoginPost(
        jsonRequest("http://localhost:3000/api/admin/dev-login", {
          email: "patricke@gmail.com",
        })
      );
      expect(vercelRes.status).toBe(403);
    });

    it("rejects non-allowlisted email on POST /api/admin/dev-login with 403", async () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";
      delete process.env.VERCEL;
      delete process.env.GOOGLE_CLIENT_ID;

      const res = await devLoginPost(
        jsonRequest("http://localhost:3000/api/admin/dev-login", {
          email: "attacker@gmail.com",
        })
      );
      expect(res.status).toBe(403);
    });

    it("issues dev cookie for allowlisted host locally", async () => {
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";
      delete process.env.VERCEL;
      delete process.env.GOOGLE_CLIENT_ID;

      const res = await devLoginPost(
        jsonRequest("http://localhost:3000/api/admin/dev-login", {
          email: "clara.elliott.bauza@gmail.com",
        })
      );
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.user.email).toBe("clara.elliott.bauza@gmail.com");
      expect(res.headers.get("set-cookie")).toContain(DEV_ADMIN_COOKIE_NAME);
    });
  });

  describe("POST /api/checkout validation", () => {
    const validBasePayload = {
      checkIn: "2027-04-12", // Monday
      checkOut: "2027-04-15", // Thursday (3 midweek nights)
      guests: 6,
      guestName: "Elena Navarro",
      guestEmail: "elena.navarro@example.com",
      guestPhone: "+34 612 345 678",
      locale: "es",
      displayCurrency: "EUR",
      houseRulesAccepted: true,
    };

    it("rejects houseRulesAccepted: false with 400", async () => {
      const res = await checkoutPost(
        jsonRequest("http://localhost:3000/api/checkout", {
          ...validBasePayload,
          houseRulesAccepted: false,
        })
      );
      expect(res.status).toBe(400);
    });

    it("rejects guests: 15 (exceeds max occupancy 14) with 400", async () => {
      const res = await checkoutPost(
        jsonRequest("http://localhost:3000/api/checkout", {
          ...validBasePayload,
          guests: 15,
        })
      );
      expect(res.status).toBe(400);
    });

    it("rejects weekend 1-night stay violating min-nights with 400", async () => {
      // 2027-04-02 is Friday -> 2027-04-03 is Saturday (1 weekend night, min 2 required)
      const res = await checkoutPost(
        jsonRequest("http://localhost:3000/api/checkout", {
          ...validBasePayload,
          checkIn: "2027-04-02",
          checkOut: "2027-04-03",
        })
      );
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.code).toBe("MIN_NIGHTS_NOT_MET");
      expect(data.minNightsRequired).toBe(2);
    });
  });

  describe("Full Lifecycle: Demo Checkout -> Overlap 409 -> Availability & iCal -> SES Check-in -> Deposit Refund", () => {
    it("completes the entire booking lifecycle cleanly and enforces conflict/PII/refund invariants", async () => {
      // Ensure Demo Mode (no Stripe key, no external Airbnb iCal, no Resend key)
      delete process.env.STRIPE_SECRET_KEY;
      delete process.env.AIRBNB_ICAL_URL;
      delete process.env.RESEND_API_KEY;
      delete process.env.VERCEL;
      delete process.env.GOOGLE_CLIENT_ID;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";

      // 1. Create booking via Demo Checkout on 2027-04-12 -> 2027-04-15
      const checkoutRes = await checkoutPost(
        jsonRequest("http://localhost:3000/api/checkout", {
          checkIn: "2027-04-12",
          checkOut: "2027-04-15",
          guests: 4,
          guestName: "Sofia Mendoza",
          guestEmail: "sofia.mendoza@example.com",
          guestPhone: "+34 655 444 333",
          guestNotes: "Bringing a travel crib",
          locale: "en",
          displayCurrency: "EUR",
          houseRulesAccepted: true,
        })
      );
      expect(checkoutRes.status).toBe(200);
      const checkoutData = await checkoutRes.json();
      expect(checkoutData.mode).toBe("demo");
      expect(checkoutData.bookingId).toMatch(/^cdp_/);
      expect(checkoutData.confirmationCode).toMatch(/^CDP-/);
      expect(checkoutData.checkoutUrl).toContain("/booking/success?bookingId=");

      const bookingId: string = checkoutData.bookingId;

      // 2. Overlapping booking on those exact dates MUST be rejected with 409
      const overlapRes = await checkoutPost(
        jsonRequest("http://localhost:3000/api/checkout", {
          checkIn: "2027-04-12",
          checkOut: "2027-04-15",
          guests: 2,
          guestName: "Overlap Attacker",
          guestEmail: "overlap@example.com",
          guestPhone: "+34 600 000 001",
          locale: "en",
          displayCurrency: "EUR",
          houseRulesAccepted: true,
        })
      );
      expect(overlapRes.status).toBe(409);
      const overlapData = await overlapRes.json();
      expect(overlapData.code).toBe("DATES_UNAVAILABLE");

      // 3. Same-day turnover booking starting on checkout day (2027-04-15 -> 2027-04-17) MUST succeed
      const turnoverRes = await checkoutPost(
        jsonRequest("http://localhost:3000/api/checkout", {
          checkIn: "2027-04-15",
          checkOut: "2027-04-17",
          guests: 2,
          guestName: "Turnover Guest",
          guestEmail: "turnover@example.com",
          guestPhone: "+34 600 000 002",
          locale: "en",
          displayCurrency: "EUR",
          houseRulesAccepted: true,
        })
      );
      expect(turnoverRes.status).toBe(200);

      // 4. GET /api/bookings/[id] returns sanitized booking summary
      const bookingRes = await bookingByIdGet(
        new Request(`http://localhost:3000/api/bookings/${bookingId}`),
        { params: Promise.resolve({ id: bookingId }) }
      );
      expect(bookingRes.status).toBe(200);
      const bookingJson = await bookingRes.json();
      expect(bookingJson.booking.status).toBe("CONFIRMED");
      expect(bookingJson.booking.depositStatus).toBe("HELD_UPFRONT");
      expect(bookingJson.booking.sesCheckinCompleted).toBe(false);
      expect(bookingJson.booking.sesGuests).toBeUndefined();

      // 5. GET /api/availability reflects booked nights
      const availRes = await availabilityGet();
      expect(availRes.status).toBe(200);
      const availData = await availRes.json();
      expect(availData.unavailableNights).toEqual(
        expect.arrayContaining([
          "2027-04-12",
          "2027-04-13",
          "2027-04-14",
          "2027-04-15",
          "2027-04-16",
        ])
      );
      expect(availData.unavailableNights).not.toContain("2027-04-17");

      // 6. GET /api/ical/export.ics includes confirmed bookings with ZERO PII
      const icalRes = await icalExportGet();
      expect(icalRes.status).toBe(200);
      expect(icalRes.headers.get("content-type")).toContain("text/calendar");
      const icsText = await icalRes.text();
      expect(icsText).toContain("BEGIN:VCALENDAR");
      expect(icsText).toContain(`booking-${bookingId}@casadelpantanoes.com`);
      expect(icsText).not.toContain("Sofia Mendoza");
      expect(icsText).not.toContain("sofia.mendoza@example.com");
      expect(icsText).not.toContain("+34 655 444 333");
      expect(icsText).not.toContain("travel crib");

      // 7. POST /api/bookings/[id]/checkin — RD 933/2021 SES.Hospedajes submission
      const invalidCheckinRes = await checkinPost(
        jsonRequest(`http://localhost:3000/api/bookings/${bookingId}/checkin`, {
          guests: [],
        }),
        { params: Promise.resolve({ id: bookingId }) }
      );
      expect(invalidCheckinRes.status).toBe(400);

      const checkinRes = await checkinPost(
        jsonRequest(`http://localhost:3000/api/bookings/${bookingId}/checkin`, {
          guests: [
            {
              fullName: "Sofia",
              firstSurname: "Mendoza",
              documentType: "PASSPORT",
              documentNumber: "ESP889900",
              documentIssueDate: "2021-06-15",
              dateOfBirth: "1990-02-20",
              nationality: "Spanish",
              sex: "F",
              address: "Paseo de la Castellana 100",
              postalCode: "28046",
              city: "Madrid",
              country: "Spain",
              email: "sofia.mendoza@example.com",
              phone: "+34 655 444 333",
            },
          ],
        }),
        { params: Promise.resolve({ id: bookingId }) }
      );
      expect(checkinRes.status).toBe(200);
      const checkinData = await checkinRes.json();
      expect(checkinData.ok).toBe(true);
      expect(checkinData.sesCheckinCompleted).toBe(true);
      expect(checkinData.guestCount).toBe(1);

      // Verify passport number is STILL NOT leaked via public GET /api/bookings/[id] or iCal
      const postCheckinBookingRes = await bookingByIdGet(
        new Request(`http://localhost:3000/api/bookings/${bookingId}`),
        { params: Promise.resolve({ id: bookingId }) }
      );
      const postCheckinJson = await postCheckinBookingRes.json();
      expect(postCheckinJson.booking.sesCheckinCompleted).toBe(true);
      expect(postCheckinJson.booking.sesGuestCount).toBe(1);
      expect(JSON.stringify(postCheckinJson)).not.toContain("ESP889900");

      // 8. POST /api/admin/deposit-refund — unauthenticated fails (401), authenticated succeeds (200), repeat fails (409)
      const unauthRefundRes = await depositRefundPost(
        jsonRequest("http://localhost:3000/api/admin/deposit-refund", {
          bookingId,
        })
      );
      expect(unauthRefundRes.status).toBe(401);

      const devToken = createDevAdminToken("patricke@gmail.com", "Patrick");
      mockCookieJar.set(DEV_ADMIN_COOKIE_NAME, devToken);

      const refundRes = await depositRefundPost(
        jsonRequest("http://localhost:3000/api/admin/deposit-refund", {
          bookingId,
        })
      );
      expect(refundRes.status).toBe(200);
      const refundData = await refundRes.json();
      expect(refundData.ok).toBe(true);
      expect(refundData.amountEur).toBe(100);
      expect(refundData.mode).toBe("demo");
      expect(refundData.booking.depositStatus).toBe("REFUNDED");

      // Duplicate refund attempt MUST be blocked with 409
      const duplicateRefundRes = await depositRefundPost(
        jsonRequest("http://localhost:3000/api/admin/deposit-refund", {
          bookingId,
        })
      );
      expect(duplicateRefundRes.status).toBe(409);

      // Authenticated admin overview returns full bookings & inquiries
      const overviewRes = await adminOverviewGet(
        new Request("http://localhost:3000/api/admin/overview")
      );
      expect(overviewRes.status).toBe(200);
      const overviewData = await overviewRes.json();
      expect(overviewData.user.email).toBe("patricke@gmail.com");
      expect(overviewData.bookings.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("POST /api/inquiries", () => {
    it("rejects invalid inquiry payload with 400 and persists valid inquiry with 201", async () => {
      delete process.env.RESEND_API_KEY;
      delete process.env.VERCEL;

      const badRes = await inquiriesPost(
        jsonRequest("http://localhost:3000/api/inquiries", {
          name: "A",
          email: "not-an-email",
          message: "hi",
        })
      );
      expect(badRes.status).toBe(400);

      const goodRes = await inquiriesPost(
        jsonRequest("http://localhost:3000/api/inquiries", {
          name: "David Clarke",
          email: "david.clarke@example.com",
          phone: "+44 7700 900123",
          checkIn: "2027-06-01",
          checkOut: "2027-06-05",
          guests: 8,
          message: "Can we bring our well-behaved Labrador for the June stay?",
          locale: "en",
        })
      );
      expect(goodRes.status).toBe(201);
      const goodData = await goodRes.json();
      expect(goodData.ok).toBe(true);
      expect(goodData.inquiryId).toMatch(/^inq_/);
    });
  });
});
