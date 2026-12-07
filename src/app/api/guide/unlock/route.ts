import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildPublicGuidePayload,
  checkPinRateLimit,
  createGuideSessionToken,
  GUIDE_PIN_SESSION_TTL_SECONDS,
  GUIDE_SESSION_COOKIE_NAME,
  isBookingEligibleForGuide,
  recordFailedPinAttempt,
  verifyGuideBookingToken,
  verifyHousePin,
} from "@/lib/guide-auth";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const NO_INDEX_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

const unlockSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("pin"),
    pin: z.string().trim().min(4, "PIN is required").max(16),
  }),
  z.object({
    method: z.literal("token"),
    bookingId: z.string().trim().min(3).max(80),
    token: z.string().trim().min(8).max(120),
  }),
  z.object({
    method: z.literal("booking"),
    confirmationCode: z.string().trim().min(4).max(30),
    email: z.string().trim().email("Valid email is required").max(160),
  }),
]);

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = unlockSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid unlock credentials.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400, headers: NO_INDEX_HEADERS }
      );
    }

    const input = parsed.data;
    const store = getStore();
    const config = await store.getGuestGuideConfig();
    const ip = getClientIp(request);

    if (input.method === "pin") {
      const rateCheck = checkPinRateLimit(ip);
      if (!rateCheck.allowed) {
        return NextResponse.json(
          {
            error: "Too many incorrect PIN attempts. Please try again later.",
            code: "RATE_LIMITED",
            retryAfterSeconds: rateCheck.retryAfterSeconds,
          },
          {
            status: 429,
            headers: {
              ...NO_INDEX_HEADERS,
              "Retry-After": String(rateCheck.retryAfterSeconds),
            },
          }
        );
      }

      if (!verifyHousePin(input.pin, config.accessPin)) {
        recordFailedPinAttempt(ip);
        return NextResponse.json(
          {
            error: "Incorrect House PIN. Please check your arrival message.",
            code: "INVALID_PIN",
          },
          { status: 401, headers: NO_INDEX_HEADERS }
        );
      }

      const exp = Date.now() + GUIDE_PIN_SESSION_TTL_SECONDS * 1000;
      const cookieToken = createGuideSessionToken({
        mode: "pin",
        pinVersion: config.pinVersion,
        exp,
      });

      const res = NextResponse.json(
        buildPublicGuidePayload(config, {
          unlocked: true,
          unlockMethod: "pin",
        }),
        { status: 200, headers: NO_INDEX_HEADERS }
      );
      res.cookies.set({
        name: GUIDE_SESSION_COOKIE_NAME,
        value: cookieToken,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: GUIDE_PIN_SESSION_TTL_SECONDS,
      });
      return res;
    }

    if (input.method === "token") {
      const booking = await store.getBookingById(input.bookingId);
      if (
        !booking ||
        !verifyGuideBookingToken(booking.id, booking.confirmationCode, input.token)
      ) {
        return NextResponse.json(
          {
            error: "This guest guide link is invalid.",
            code: "INVALID_TOKEN",
          },
          { status: 401, headers: NO_INDEX_HEADERS }
        );
      }

      if (!isBookingEligibleForGuide(booking)) {
        return NextResponse.json(
          {
            error: "This booking is either not confirmed or has already ended.",
            code: "BOOKING_NOT_ELIGIBLE",
          },
          { status: 403, headers: NO_INDEX_HEADERS }
        );
      }

      const checkoutEndMs =
        Date.parse(`${booking.checkOut}T23:59:59.999Z`) +
        3 * 24 * 60 * 60 * 1000;
      const maxAgeSeconds = Math.max(
        3600,
        Math.min(
          GUIDE_PIN_SESSION_TTL_SECONDS * 4,
          Math.floor((checkoutEndMs - Date.now()) / 1000)
        )
      );

      const cookieToken = createGuideSessionToken({
        mode: "booking",
        bookingId: booking.id,
        exp: Date.now() + maxAgeSeconds * 1000,
      });

      const res = NextResponse.json(
        buildPublicGuidePayload(config, {
          unlocked: true,
          unlockMethod: "booking",
          booking,
        }),
        { status: 200, headers: NO_INDEX_HEADERS }
      );
      res.cookies.set({
        name: GUIDE_SESSION_COOKIE_NAME,
        value: cookieToken,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: maxAgeSeconds,
      });
      return res;
    }

    // method === "booking" (confirmationCode + email lookup)
    const rateCheck = checkPinRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: "Too many failed lookup attempts. Please try again later.",
          code: "RATE_LIMITED",
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            ...NO_INDEX_HEADERS,
            "Retry-After": String(rateCheck.retryAfterSeconds),
          },
        }
      );
    }

    const normalizedCode = input.confirmationCode.trim().toUpperCase();
    const normalizedEmail = input.email.trim().toLowerCase();
    const bookings = await store.getBookings();
    const matched = bookings.find(
      (b) =>
        b.confirmationCode.toUpperCase() === normalizedCode &&
        b.guestEmail.trim().toLowerCase() === normalizedEmail
    );

    if (!matched || !isBookingEligibleForGuide(matched)) {
      recordFailedPinAttempt(ip);
      return NextResponse.json(
        {
          error:
            "We couldn't find an active confirmed booking matching that code and email.",
          code: "BOOKING_NOT_FOUND",
        },
        { status: 401, headers: NO_INDEX_HEADERS }
      );
    }

    const checkoutEndMs =
      Date.parse(`${matched.checkOut}T23:59:59.999Z`) + 3 * 24 * 60 * 60 * 1000;
    const maxAgeSeconds = Math.max(
      3600,
      Math.min(
        GUIDE_PIN_SESSION_TTL_SECONDS * 4,
        Math.floor((checkoutEndMs - Date.now()) / 1000)
      )
    );

    const cookieToken = createGuideSessionToken({
      mode: "booking",
      bookingId: matched.id,
      exp: Date.now() + maxAgeSeconds * 1000,
    });

    const res = NextResponse.json(
      buildPublicGuidePayload(config, {
        unlocked: true,
        unlockMethod: "booking",
        booking: matched,
      }),
      { status: 200, headers: NO_INDEX_HEADERS }
    );
    res.cookies.set({
      name: GUIDE_SESSION_COOKIE_NAME,
      value: cookieToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maxAgeSeconds,
    });
    return res;
  } catch (err) {
    console.error("[POST /api/guide/unlock] Error:", err);
    return NextResponse.json(
      { error: "Unable to verify guide access." },
      { status: 500, headers: NO_INDEX_HEADERS }
    );
  }
}
