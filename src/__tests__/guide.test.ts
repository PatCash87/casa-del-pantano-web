import fs from "fs/promises";
import os from "os";
import path from "path";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

// Dynamic cookie jar for simulating guide & admin cookies across Next.js route handlers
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

import {
  GET as adminGuideGet,
  PUT as adminGuidePut,
} from "@/app/api/admin/guide/route";
import {
  DELETE as guideDelete,
  GET as guideGet,
} from "@/app/api/guide/route";
import { POST as guideUnlockPost } from "@/app/api/guide/unlock/route";
import { DEFAULT_GUEST_GUIDE_CONFIG } from "@/config/guide";
import { createDevAdminToken, DEV_ADMIN_COOKIE_NAME } from "@/lib/admin-auth";
import {
  buildPublicGuidePayload,
  checkPinRateLimit,
  clearPinRateLimit,
  createGuideBookingToken,
  createGuideSessionToken,
  GUIDE_SESSION_COOKIE_NAME,
  isBookingEligibleForGuide,
  recordFailedPinAttempt,
  verifyGuideBookingToken,
  verifyGuideSessionToken,
  verifyHousePin,
} from "@/lib/guide-auth";
import { calculateQuote } from "@/lib/pricing";
import * as storeModule from "@/lib/store";
import { JsonFileBookingStore } from "@/lib/store";
import { buildWhatsappUrl, buildWifiQrPayload } from "@/lib/wifi-qr";
import type { BookingRecord, GuestGuideConfig } from "@/types/booking";

function jsonRequest(
  url: string,
  body: unknown,
  method = "POST",
  extraHeaders: Record<string, string> = {}
): Request {
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
}

function extractCookieValue(
  setCookieHeader: string | null,
  cookieName: string
): string | null {
  if (!setCookieHeader) return null;
  const regex = new RegExp(`${cookieName}=([^;]+)`);
  const match = setCookieHeader.match(regex);
  return match ? match[1] : null;
}

function makeBooking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  const checkIn = overrides.checkIn ?? "2027-07-10";
  const checkOut = overrides.checkOut ?? "2027-07-14";
  const quote = calculateQuote(checkIn, checkOut, overrides.guests ?? 6);
  return {
    id: "cdp_guide_test_1",
    confirmationCode: "CDP-GUIDE1",
    status: "CONFIRMED",
    source: "direct",
    checkIn,
    checkOut,
    nights: quote.nights,
    guests: 6,
    guestName: "Lucia Morales",
    guestEmail: "lucia.morales@example.com",
    guestPhone: "+34 611 222 333",
    locale: "es",
    displayCurrency: "EUR",
    houseRulesAccepted: true,
    houseRulesAcceptedAt: "2027-01-01T10:00:00.000Z",
    quote,
    depositStatus: "HELD_UPFRONT",
    sesCheckinCompleted: false,
    createdAt: "2027-01-01T10:00:00.000Z",
    updatedAt: "2027-01-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("Phase 2 — Digital Guest Guidebook Security, Helpers & API Routes", () => {
  // -------------------------------------------------------------------------
  // 1. Pure Client-Safe Helpers: Wi-Fi QR & WhatsApp URL
  // -------------------------------------------------------------------------
  describe("buildWifiQrPayload()", () => {
    it("escapes backslash, semicolon, comma, colon, and double-quote characters cleanly for WPA", () => {
      const payload = buildWifiQrPayload(
        'Starlink\\Casa;Pinos,8:"Main"',
        'P@ss\\;,: "word"'
      );
      expect(payload).toBe(
        'WIFI:T:WPA;S:Starlink\\\\Casa\\;Pinos\\,8\\:\\"Main\\";P:P@ss\\\\\\;\\,\\: \\"word\\";;'
      );
    });

    it("supports open (nopass) networks when password is empty", () => {
      const payload = buildWifiQrPayload("  Casa_Guest_Open  ", "");
      expect(payload).toBe("WIFI:T:nopass;S:Casa_Guest_Open;;");
    });

    it("formats standard WPA network payloads", () => {
      const payload = buildWifiQrPayload("Starlink_Casa_Pinos8", "PineForest2026");
      expect(payload).toBe("WIFI:T:WPA;S:Starlink_Casa_Pinos8;P:PineForest2026;;");
    });
  });

  describe("buildWhatsappUrl()", () => {
    it("normalizes international phone numbers and URL-encodes message text", () => {
      const url = buildWhatsappUrl(
        "+34 648 404 421",
        "Hi! Need help with Wi-Fi & pool"
      );
      expect(url).toBe(
        "https://wa.me/34648404421?text=Hi!%20Need%20help%20with%20Wi-Fi%20%26%20pool"
      );
    });

    it("strips parentheses, hyphens, and spaces cleanly", () => {
      const url = buildWhatsappUrl("(+34) 648-404-421", "Hola");
      expect(url).toBe("https://wa.me/34648404421?text=Hola");
    });

    it("handles empty phone gracefully", () => {
      const url = buildWhatsappUrl("", "Hello");
      expect(url).toBe("https://wa.me/?text=Hello");
    });
  });

  // -------------------------------------------------------------------------
  // 2. HMAC Booking Token & Booking Eligibility Window
  // -------------------------------------------------------------------------
  describe("Booking HMAC tokens & eligibility window", () => {
    it("round-trips createGuideBookingToken / verifyGuideBookingToken and rejects mismatches", () => {
      const token = createGuideBookingToken("cdp_abc123", "cdp-99xyz");
      expect(token).toHaveLength(32);

      // Case-insensitive confirmationCode handling
      expect(verifyGuideBookingToken("cdp_abc123", "CDP-99XYZ", token)).toBe(true);
      expect(verifyGuideBookingToken("cdp_abc123", "cdp-99xyz", `  ${token}  `)).toBe(
        true
      );

      // Tampered token (same length, 1 char flipped)
      const flippedChar = token[0] === "A" ? "B" : "A";
      const tampered = `${flippedChar}${token.slice(1)}`;
      expect(verifyGuideBookingToken("cdp_abc123", "CDP-99XYZ", tampered)).toBe(
        false
      );

      // Wrong length, wrong bookingId, wrong confirmationCode, empty strings
      expect(verifyGuideBookingToken("cdp_abc123", "CDP-99XYZ", "short")).toBe(
        false
      );
      expect(verifyGuideBookingToken("cdp_other", "CDP-99XYZ", token)).toBe(false);
      expect(verifyGuideBookingToken("cdp_abc123", "CDP-OTHER", token)).toBe(false);
      expect(verifyGuideBookingToken("", "CDP-99XYZ", token)).toBe(false);
      expect(verifyGuideBookingToken("cdp_abc123", "CDP-99XYZ", "")).toBe(false);
    });

    it("enforces isBookingEligibleForGuide() status and checkOut + 3 days grace window", () => {
      const checkOut = "2026-07-10";

      // CONFIRMED before checkout -> valid
      expect(
        isBookingEligibleForGuide(
          { status: "CONFIRMED", checkOut },
          new Date("2026-07-08T12:00:00Z")
        )
      ).toBe(true);

      // CONFIRMED at checkOut + 2 days -> accepted
      expect(
        isBookingEligibleForGuide(
          { status: "CONFIRMED", checkOut },
          new Date("2026-07-12T12:00:00Z")
        )
      ).toBe(true);

      // CONFIRMED at checkOut + 4 days -> expired / rejected
      expect(
        isBookingEligibleForGuide(
          { status: "CONFIRMED", checkOut },
          new Date("2026-07-14T12:00:00Z")
        )
      ).toBe(false);

      // PENDING_HOLD -> rejected even if future
      expect(
        isBookingEligibleForGuide(
          { status: "PENDING_HOLD", checkOut },
          new Date("2026-07-08T12:00:00Z")
        )
      ).toBe(false);

      // CANCELLED -> rejected even if future
      expect(
        isBookingEligibleForGuide(
          { status: "CANCELLED", checkOut },
          new Date("2026-07-08T12:00:00Z")
        )
      ).toBe(false);

      // EXPIRED -> rejected
      expect(
        isBookingEligibleForGuide(
          { status: "EXPIRED", checkOut },
          new Date("2026-07-08T12:00:00Z")
        )
      ).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Session Cookie Verification & Immediate PIN Rotation Revocation
  // -------------------------------------------------------------------------
  describe("verifyGuideSessionToken() & PIN rotation revocation", () => {
    it("accepts valid PIN sessions matching currentPinVersion and IMMEDIATELY rejects when pinVersion increments", () => {
      const now = Date.now();
      const tokenV1 = createGuideSessionToken({
        mode: "pin",
        pinVersion: 1,
        exp: now + 60_000,
      });

      // Valid when currentPinVersion === 1
      const verified = verifyGuideSessionToken(tokenV1, 1, now);
      expect(verified).not.toBeNull();
      expect(verified?.mode).toBe("pin");
      expect(verified?.pinVersion).toBe(1);

      // IMMEDIATELY revoked when admin rotates PIN (pinVersion -> 2)
      expect(verifyGuideSessionToken(tokenV1, 2, now)).toBeNull();

      // Expired token rejected
      expect(verifyGuideSessionToken(tokenV1, 1, now + 60_001)).toBeNull();

      // Tampered signature rejected
      const tampered = `${tokenV1.split(".")[0]}.tamperedSignatureValue`;
      expect(verifyGuideSessionToken(tampered, 1, now)).toBeNull();
    });

    it("verifies booking sessions independently of pinVersion and validates PIN constant-time", () => {
      const now = Date.now();
      const bookingSession = createGuideSessionToken({
        mode: "booking",
        bookingId: "cdp_test_99",
        exp: now + 60_000,
      });

      const verified = verifyGuideSessionToken(bookingSession, 99, now);
      expect(verified?.mode).toBe("booking");
      expect(verified?.bookingId).toBe("cdp_test_99");

      expect(verifyHousePin("2868", "2868")).toBe(true);
      expect(verifyHousePin(" 2868 ", "2868")).toBe(true);
      expect(verifyHousePin("2869", "2868")).toBe(false);
      expect(verifyHousePin("286", "2868")).toBe(false);
      expect(verifyHousePin("", "2868")).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // 4. PIN Brute-Force Sliding-Window Rate Limiting
  // -------------------------------------------------------------------------
  describe("checkPinRateLimit() & recordFailedPinAttempt()", () => {
    afterEach(() => {
      clearPinRateLimit();
    });

    it("allows up to 10 failed attempts and blocks the 11th with positive retryAfterSeconds", () => {
      const ip = "203.0.113.42";
      const baseMs = 1_700_000_000_000;

      for (let i = 0; i < 10; i++) {
        const before = checkPinRateLimit(ip, baseMs + i * 1000);
        expect(before.allowed).toBe(true);
        expect(before.retryAfterSeconds).toBe(0);
        recordFailedPinAttempt(ip, baseMs + i * 1000);
      }

      // 11th check is blocked
      const blocked = checkPinRateLimit(ip, baseMs + 10_000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

      // Different IP is unaffected
      expect(checkPinRateLimit("203.0.113.99", baseMs + 10_000).allowed).toBe(
        true
      );

      // After 15-minute window expires, IP is allowed again
      const afterWindow = checkPinRateLimit(ip, baseMs + 16 * 60 * 1000);
      expect(afterWindow.allowed).toBe(true);
      expect(afterWindow.retryAfterSeconds).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // 5. JsonFileBookingStore Deep Merge & Atomic Persistence
  // -------------------------------------------------------------------------
  describe("JsonFileBookingStore.getGuestGuideConfig() / saveGuestGuideConfig()", () => {
    let tempDir: string;
    let store: JsonFileBookingStore;

    beforeAll(async () => {
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "cdp-guide-store-"));
      store = new JsonFileBookingStore(tempDir);
    });

    afterAll(async () => {
      await fs.rm(tempDir, { recursive: true, force: true });
    });

    it("returns full default config when file is missing, deep-merges partial files, and persists atomically", async () => {
      const defaults = await store.getGuestGuideConfig();
      expect(defaults.accessPin).toBe(DEFAULT_GUEST_GUIDE_CONFIG.accessPin);
      expect(defaults.pinVersion).toBe(1);
      expect(defaults.manualSections.length).toBeGreaterThan(0);
      expect(defaults.localSpots.length).toBeGreaterThan(0);

      // Simulate partial legacy JSON on disk -> deepMergeGuideConfig fills missing nested fields
      await fs.writeFile(
        path.join(tempDir, "guest-guide.json"),
        JSON.stringify({
          accessPin: "7744",
          pinVersion: 3,
          secrets: {
            wifi: {
              ssid: "Custom_Starlink_Test",
            },
          },
        }),
        "utf8"
      );

      const merged = await store.getGuestGuideConfig();
      expect(merged.accessPin).toBe("7744");
      expect(merged.pinVersion).toBe(3);
      expect(merged.secrets.wifi.ssid).toBe("Custom_Starlink_Test");
      expect(merged.secrets.wifi.password).toBe(
        DEFAULT_GUEST_GUIDE_CONFIG.secrets.wifi.password
      );
      expect(merged.secrets.arrival.exactAddress).toBe(
        DEFAULT_GUEST_GUIDE_CONFIG.secrets.arrival.exactAddress
      );
      expect(merged.manualSections.length).toBe(
        DEFAULT_GUEST_GUIDE_CONFIG.manualSections.length
      );

      // Atomic save & reload
      const updated: GuestGuideConfig = {
        ...merged,
        accessPin: "9090",
        pinVersion: 4,
        secrets: {
          ...merged.secrets,
          wifi: {
            ...merged.secrets.wifi,
            password: "FreshPinePassword2026!",
          },
        },
      };
      await store.saveGuestGuideConfig(updated);

      const reloaded = await store.getGuestGuideConfig();
      expect(reloaded.accessPin).toBe("9090");
      expect(reloaded.pinVersion).toBe(4);
      expect(reloaded.secrets.wifi.password).toBe("FreshPinePassword2026!");

      // No leftover .tmp files
      const files = await fs.readdir(tempDir);
      expect(files.filter((f) => f.endsWith(".tmp"))).toHaveLength(0);
    });
  });

  // -------------------------------------------------------------------------
  // 6. buildPublicGuidePayload() Strict Privacy Stripping
  // -------------------------------------------------------------------------
  describe("buildPublicGuidePayload()", () => {
    it("strips ALL content (guide === undefined) when locked", () => {
      const payload = buildPublicGuidePayload(DEFAULT_GUEST_GUIDE_CONFIG, {
        unlocked: false,
      });

      expect(payload).toEqual({ unlocked: false });
      expect(payload.guide).toBeUndefined();
      expect(payload.bookingContext).toBeUndefined();
      const raw = JSON.stringify(payload);
      expect(raw).not.toContain("Starlink_Casa_Pinos8");
      expect(raw).not.toContain("2868");
      expect(raw).not.toContain("Av. de los Pinos 8");
      expect(raw).not.toContain("manualSections");
      expect(raw).not.toContain("localSpots");
    });

    it("strips accessPin and pinVersion even when unlocked", () => {
      const booking = makeBooking();
      const payload = buildPublicGuidePayload(DEFAULT_GUEST_GUIDE_CONFIG, {
        unlocked: true,
        unlockMethod: "booking",
        booking,
      });

      expect(payload.unlocked).toBe(true);
      expect(payload.unlockMethod).toBe("booking");
      expect(payload.guide).toBeDefined();
      expect(payload.bookingContext?.guestFirstName).toBe("Lucia");
      expect(payload.bookingContext?.confirmationCode).toBe("CDP-GUIDE1");
      expect(payload.bookingContext?.checkinUrl).toBe(
        `/booking/${booking.id}/checkin`
      );
      expect(
        "accessPin" in (payload.guide as Record<string, unknown>)
      ).toBe(false);
      expect(
        "pinVersion" in (payload.guide as Record<string, unknown>)
      ).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // 7. Route Handler Integration Tests (Isolated Temp Store)
  // -------------------------------------------------------------------------
  describe("Route Handlers: /api/guide, /api/guide/unlock, /api/admin/guide", () => {
    const originalEnv = { ...process.env };
    let tempDir: string;
    let isolatedStore: JsonFileBookingStore;
    let getStoreSpy: ReturnType<typeof vi.spyOn>;

    beforeAll(async () => {
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "cdp-guide-routes-"));
      isolatedStore = new JsonFileBookingStore(tempDir);
      getStoreSpy = vi
        .spyOn(storeModule, "getStore")
        .mockReturnValue(isolatedStore);
    });

    beforeEach(async () => {
      mockCookieJar.clear();
      clearPinRateLimit();
      // Reset isolated store files cleanly between tests
      await fs.rm(path.join(tempDir, "guest-guide.json"), { force: true });
      await fs.rm(path.join(tempDir, "bookings.json"), { force: true });
      delete process.env.VERCEL;
      delete process.env.GOOGLE_CLIENT_ID;
      (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    });

    afterEach(() => {
      mockCookieJar.clear();
      clearPinRateLimit();
      for (const key of Object.keys(process.env)) {
        if (!(key in originalEnv)) {
          delete process.env[key];
        }
      }
      Object.assign(process.env, originalEnv);
    });

    afterAll(async () => {
      getStoreSpy.mockRestore();
      await fs.rm(tempDir, { recursive: true, force: true });
    });

    it("unauthenticated GET /api/guide returns ONLY { unlocked: false }, X-Robots-Tag noindex, and zero leaked secrets", async () => {
      const res = await guideGet();
      expect(res.status).toBe(200);
      expect(res.headers.get("x-robots-tag")).toBe(
        "noindex, nofollow, noarchive"
      );
      expect(res.headers.get("cache-control")).toContain("no-store");

      const data = await res.json();
      expect(data).toEqual({ unlocked: false });

      const rawBody = JSON.stringify(data);
      expect(rawBody).not.toContain("Starlink_Casa_Pinos8");
      expect(rawBody).not.toContain("2868");
      expect(rawBody).not.toContain("Av. de los Pinos 8");
      expect(rawBody).not.toContain("648 404 421");
      expect(rawBody).not.toContain("manualSections");
      expect(rawBody).not.toContain("localSpots");
      expect(rawBody).not.toContain("Set-Your-WiFi-Password-In-Admin");
    });

    it("POST /api/guide/unlock rejects wrong PIN (401), unlocks with valid PIN + HttpOnly cookie (200), and rate-limits after 10 failures (429)", async () => {
      const ipHeader = { "x-forwarded-for": "198.51.100.25" };

      // Wrong PIN -> 401
      const wrongRes = await guideUnlockPost(
        jsonRequest(
          "http://localhost:3000/api/guide/unlock",
          { method: "pin", pin: "0000" },
          "POST",
          ipHeader
        )
      );
      expect(wrongRes.status).toBe(401);
      const wrongJson = await wrongRes.json();
      expect(wrongJson.code).toBe("INVALID_PIN");
      expect(wrongJson.guide).toBeUndefined();

      // Correct PIN -> 200 + Set-Cookie HttpOnly + unlocked payload without accessPin / pinVersion
      const okRes = await guideUnlockPost(
        jsonRequest(
          "http://localhost:3000/api/guide/unlock",
          { method: "pin", pin: DEFAULT_GUEST_GUIDE_CONFIG.accessPin },
          "POST",
          { "x-forwarded-for": "198.51.100.26" }
        )
      );
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("x-robots-tag")).toBe(
        "noindex, nofollow, noarchive"
      );
      const setCookie = okRes.headers.get("set-cookie");
      expect(setCookie).toContain(`${GUIDE_SESSION_COOKIE_NAME}=`);
      expect(setCookie?.toLowerCase()).toContain("httponly");

      const okJson = await okRes.json();
      expect(okJson.unlocked).toBe(true);
      expect(okJson.unlockMethod).toBe("pin");
      expect(okJson.guide).toBeDefined();
      expect(okJson.guide.accessPin).toBeUndefined();
      expect(okJson.guide.pinVersion).toBeUndefined();
      expect(okJson.guide.secrets.wifi.ssid).toBe("Starlink_Casa_Pinos8");

      // Subsequent GET /api/guide using issued cookie returns unlocked guide
      const cookieVal = extractCookieValue(setCookie, GUIDE_SESSION_COOKIE_NAME);
      expect(cookieVal).toBeTruthy();
      mockCookieJar.set(GUIDE_SESSION_COOKIE_NAME, cookieVal!);

      const sessionGetRes = await guideGet();
      expect(sessionGetRes.status).toBe(200);
      const sessionGetJson = await sessionGetRes.json();
      expect(sessionGetJson.unlocked).toBe(true);
      expect(sessionGetJson.guide.accessPin).toBeUndefined();
      expect(sessionGetJson.guide.pinVersion).toBeUndefined();

      // DELETE /api/guide clears session
      const delRes = await guideDelete();
      expect(delRes.status).toBe(200);
      expect(delRes.headers.get("set-cookie")).toContain("Max-Age=0");
      expect(await delRes.json()).toEqual({ unlocked: false });

      // Brute-force rate limit: 10 failures on a dedicated IP -> 11th returns 429 RATE_LIMITED
      const bruteIp = { "x-forwarded-for": "198.51.100.77" };
      for (let i = 0; i < 10; i++) {
        const failRes = await guideUnlockPost(
          jsonRequest(
            "http://localhost:3000/api/guide/unlock",
            { method: "pin", pin: "9999" },
            "POST",
            bruteIp
          )
        );
        expect(failRes.status).toBe(401);
      }

      const rateLimitedRes = await guideUnlockPost(
        jsonRequest(
          "http://localhost:3000/api/guide/unlock",
          { method: "pin", pin: DEFAULT_GUEST_GUIDE_CONFIG.accessPin },
          "POST",
          bruteIp
        )
      );
      expect(rateLimitedRes.status).toBe(429);
      const rateLimitedJson = await rateLimitedRes.json();
      expect(rateLimitedJson.code).toBe("RATE_LIMITED");
      expect(rateLimitedJson.retryAfterSeconds).toBeGreaterThan(0);
      expect(Number(rateLimitedRes.headers.get("retry-after"))).toBeGreaterThan(
        0
      );
    });

    it("POST /api/guide/unlock with valid HMAC booking token returns personalized bookingContext; tampered token returns 401; expired/unconfirmed returns 403", async () => {
      const activeBooking = makeBooking({
        id: "cdp_active_token_1",
        confirmationCode: "CDP-TOKEN1",
        status: "CONFIRMED",
        guestName: "Carlos Herrera",
        guestEmail: "carlos.herrera@example.com",
        checkIn: "2027-08-10",
        checkOut: "2027-08-14",
      });
      await isolatedStore.saveBooking(activeBooking);

      const validToken = createGuideBookingToken(
        activeBooking.id,
        activeBooking.confirmationCode
      );

      // Valid token -> 200 with personalized bookingContext
      const okRes = await guideUnlockPost(
        jsonRequest("http://localhost:3000/api/guide/unlock", {
          method: "token",
          bookingId: activeBooking.id,
          token: validToken,
        })
      );
      expect(okRes.status).toBe(200);
      const okJson = await okRes.json();
      expect(okJson.unlocked).toBe(true);
      expect(okJson.unlockMethod).toBe("booking");
      expect(okJson.bookingContext).toEqual({
        bookingId: activeBooking.id,
        confirmationCode: "CDP-TOKEN1",
        guestFirstName: "Carlos",
        checkIn: "2027-08-10",
        checkOut: "2027-08-14",
        guests: 6,
        sesCheckinCompleted: false,
        checkinUrl: `/booking/${activeBooking.id}/checkin`,
      });
      expect(okJson.guide.accessPin).toBeUndefined();
      expect(okJson.guide.pinVersion).toBeUndefined();

      // Tampered token -> 401
      const tamperedRes = await guideUnlockPost(
        jsonRequest("http://localhost:3000/api/guide/unlock", {
          method: "token",
          bookingId: activeBooking.id,
          token: `${validToken.slice(0, -1)}${validToken.endsWith("A") ? "B" : "A"}`,
        })
      );
      expect(tamperedRes.status).toBe(401);
      expect((await tamperedRes.json()).code).toBe("INVALID_TOKEN");

      // Expired booking (checkOut years ago) -> 403
      const expiredBooking = makeBooking({
        id: "cdp_expired_token_1",
        confirmationCode: "CDP-OLD99",
        status: "CONFIRMED",
        checkIn: "2024-06-01",
        checkOut: "2024-06-05",
      });
      await isolatedStore.saveBooking(expiredBooking);
      const expiredToken = createGuideBookingToken(
        expiredBooking.id,
        expiredBooking.confirmationCode
      );

      const expiredRes = await guideUnlockPost(
        jsonRequest("http://localhost:3000/api/guide/unlock", {
          method: "token",
          bookingId: expiredBooking.id,
          token: expiredToken,
        })
      );
      expect(expiredRes.status).toBe(403);
      expect((await expiredRes.json()).code).toBe("BOOKING_NOT_ELIGIBLE");
    });

    it("protects GET and PUT /api/admin/guide with 401 when unauthenticated, validates payloads, and revokes old PIN cookies on rotation", async () => {
      // Unauthenticated GET -> 401
      const unauthGet = await adminGuideGet();
      expect(unauthGet.status).toBe(401);

      // Unauthenticated PUT -> 401
      const unauthPut = await adminGuidePut(
        jsonRequest(
          "http://localhost:3000/api/admin/guide",
          { accessPin: "5555" },
          "PUT"
        )
      );
      expect(unauthPut.status).toBe(401);

      // First issue a guest PIN cookie under default PIN v1 ("2868")
      const guestUnlockRes = await guideUnlockPost(
        jsonRequest(
          "http://localhost:3000/api/guide/unlock",
          { method: "pin", pin: "2868" },
          "POST",
          { "x-forwarded-for": "198.51.100.88" }
        )
      );
      expect(guestUnlockRes.status).toBe(200);
      const oldGuestCookie = extractCookieValue(
        guestUnlockRes.headers.get("set-cookie"),
        GUIDE_SESSION_COOKIE_NAME
      );
      expect(oldGuestCookie).toBeTruthy();

      // Authenticate as allowlisted host
      const adminToken = createDevAdminToken("patricke@gmail.com", "Patrick");
      mockCookieJar.set(DEV_ADMIN_COOKIE_NAME, adminToken);

      // Authenticated GET returns full config including accessPin & pinVersion
      const authGet = await adminGuideGet();
      expect(authGet.status).toBe(200);
      const authGetJson = await authGet.json();
      expect(authGetJson.guide.accessPin).toBe("2868");
      expect(authGetJson.guide.pinVersion).toBe(1);

      // PUT rejects invalid accessPin (<4 digits or non-numeric)
      const badPinRes = await adminGuidePut(
        jsonRequest(
          "http://localhost:3000/api/admin/guide",
          { accessPin: "12a" },
          "PUT"
        )
      );
      expect(badPinRes.status).toBe(400);

      // PUT rejects javascript: XSS URL in localSpots.mapsUrl
      const xssSpotRes = await adminGuidePut(
        jsonRequest(
          "http://localhost:3000/api/admin/guide",
          {
            localSpots: [
              {
                id: "evil-spot",
                category: "dining",
                name: "Evil Spot",
                distanceLabel: { en: "5 min", es: "5 min" },
                description: { en: "desc", es: "desc" },
                mapsUrl: "javascript:alert(1)",
                enabled: true,
              },
            ],
          },
          "PUT"
        )
      );
      expect(xssSpotRes.status).toBe(400);

      // PUT rotates accessPin -> increments pinVersion to 2 and returns pinRotated: true
      const rotateRes = await adminGuidePut(
        jsonRequest(
          "http://localhost:3000/api/admin/guide",
          {
            accessPin: "4321",
            localSpots: [
              {
                id: "safe-spot",
                category: "dining",
                name: "Safe Tapas Spot",
                distanceLabel: { en: "10 min", es: "10 min" },
                description: { en: "Great food", es: "Buena comida" },
                mapsUrl: "",
                enabled: true,
              },
            ],
          },
          "PUT"
        )
      );
      expect(rotateRes.status).toBe(200);
      const rotateJson = await rotateRes.json();
      expect(rotateJson.pinRotated).toBe(true);
      expect(rotateJson.guide.accessPin).toBe("4321");
      expect(rotateJson.guide.pinVersion).toBe(2);

      // Old guest PIN cookie (pinVersion 1) is IMMEDIATELY revoked on GET /api/guide!
      mockCookieJar.clear();
      mockCookieJar.set(GUIDE_SESSION_COOKIE_NAME, oldGuestCookie!);

      const revokedRes = await guideGet();
      expect(revokedRes.status).toBe(200);
      const revokedJson = await revokedRes.json();
      expect(revokedJson).toEqual({ unlocked: false });
      expect(revokedJson.guide).toBeUndefined();
    });
  });
});
