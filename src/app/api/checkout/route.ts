import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendBookingConfirmationEmails } from "@/lib/email";
import { fetchAirbnbCalendar, rangesOverlap } from "@/lib/ical";
import { calculateQuote, formatIsoDateUtc, parseIsoDateUtc } from "@/lib/pricing";
import { getStore } from "@/lib/store";
import { createCheckoutSession, isStripeConfigured } from "@/lib/stripe";
import type { BookingRecord } from "@/types/booking";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HOLD_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const checkoutSchema = z.object({
  checkIn: z.string().regex(ISO_DATE_RE, "checkIn must be YYYY-MM-DD"),
  checkOut: z.string().regex(ISO_DATE_RE, "checkOut must be YYYY-MM-DD"),
  guests: z.coerce.number().int().min(1).max(14),
  guestName: z.string().trim().min(2, "Guest name is required").max(120),
  guestEmail: z.string().trim().email("Valid email is required").max(160),
  guestPhone: z.string().trim().min(6, "Phone number is required").max(40),
  guestNotes: z.string().trim().max(1000).optional(),
  locale: z.enum(["en", "es"]).default("en"),
  displayCurrency: z.enum(["EUR", "GBP", "USD"]).default("EUR"),
  houseRulesAccepted: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the house rules and cancellation policy.",
    }),
  }),
});

function resolveSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid checkout request.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Validate calendar dates and ensure checkIn is not in the past
    try {
      const start = parseIsoDateUtc(input.checkIn);
      const end = parseIsoDateUtc(input.checkOut);
      if (end.getTime() <= start.getTime()) {
        return NextResponse.json(
          { error: "Check-out date must be after check-in date." },
          { status: 400 }
        );
      }
      const todayIso = formatIsoDateUtc(new Date());
      if (input.checkIn < todayIso) {
        return NextResponse.json(
          { error: "Check-in date cannot be in the past." },
          { status: 400 }
        );
      }
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error ? err.message : "Invalid check-in/out dates.",
        },
        { status: 400 }
      );
    }

    const store = getStore();
    await store.expireStaleHolds();

    const pricingConfig = await store.getPricingConfig();
    if (input.guests > pricingConfig.maxGuests) {
      return NextResponse.json(
        { error: `Maximum occupancy is ${pricingConfig.maxGuests} guests.` },
        { status: 400 }
      );
    }

    const quote = calculateQuote(
      input.checkIn,
      input.checkOut,
      input.guests,
      pricingConfig
    );

    if (!quote.meetsMinNights) {
      return NextResponse.json(
        {
          error: `Minimum stay for these dates is ${quote.minNightsRequired} nights.`,
          code: "MIN_NIGHTS_NOT_MET",
          minNightsRequired: quote.minNightsRequired,
        },
        { status: 400 }
      );
    }

    // Force live uncached Airbnb iCal check before creating a hold or Stripe session
    const [airbnb, bookings, ownerBlocks] = await Promise.all([
      fetchAirbnbCalendar({ bypassCache: true }),
      store.getBookings(),
      store.getOwnerBlocks(),
    ]);

    if (airbnb.configured && airbnb.error) {
      return NextResponse.json(
        {
          error:
            "Unable to verify live Airbnb calendar availability right now. Please try again in a moment.",
          code: "AIRBNB_SYNC_UNAVAILABLE",
        },
        { status: 503 }
      );
    }

    const nowMs = Date.now();

    const hasAirbnbConflict = airbnb.events.some((ev) =>
      rangesOverlap(input.checkIn, input.checkOut, ev.startDate, ev.endDate)
    );
    const hasBookingConflict = bookings.some((b) => {
      const isBlocking =
        b.status === "CONFIRMED" ||
        (b.status === "PENDING_HOLD" &&
          (!b.holdExpiresAt || Date.parse(b.holdExpiresAt) > nowMs));
      return (
        isBlocking &&
        rangesOverlap(input.checkIn, input.checkOut, b.checkIn, b.checkOut)
      );
    });
    const hasOwnerConflict = ownerBlocks.some((block) =>
      rangesOverlap(
        input.checkIn,
        input.checkOut,
        block.startDate,
        block.endDate
      )
    );

    if (hasAirbnbConflict || hasBookingConflict || hasOwnerConflict) {
      return NextResponse.json(
        {
          error:
            "One or more selected dates are no longer available. Please choose different dates.",
          code: "DATES_UNAVAILABLE",
        },
        { status: 409 }
      );
    }

    const nowIso = new Date(nowMs).toISOString();
    const bookingId = `cdp_${crypto.randomBytes(8).toString("hex")}`;
    const confirmationCode = `CDP-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const stripeReady = isStripeConfigured();

    if (stripeReady) {
      const booking: BookingRecord = {
        id: bookingId,
        confirmationCode,
        status: "PENDING_HOLD",
        source: "direct",
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights: quote.nights,
        guests: input.guests,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        guestPhone: input.guestPhone,
        guestNotes: input.guestNotes || undefined,
        locale: input.locale,
        displayCurrency: input.displayCurrency,
        houseRulesAccepted: true,
        houseRulesAcceptedAt: nowIso,
        quote,
        depositStatus: "PENDING",
        sesCheckinCompleted: false,
        createdAt: nowIso,
        updatedAt: nowIso,
        holdExpiresAt: new Date(nowMs + HOLD_DURATION_MS).toISOString(),
      };

      await store.saveBooking(booking);

      try {
        const siteUrl = resolveSiteUrl(request);
        const session = await createCheckoutSession({ booking, siteUrl });
        await store.updateBooking(booking.id, {
          stripeSessionId: session.sessionId,
        });

        return NextResponse.json(
          {
            checkoutUrl: session.checkoutUrl,
            bookingId: booking.id,
            confirmationCode: booking.confirmationCode,
            mode: "stripe",
          },
          { status: 200 }
        );
      } catch (stripeErr) {
        console.error("[POST /api/checkout] Stripe session error:", stripeErr);
        await store.updateBooking(booking.id, { status: "CANCELLED" });
        return NextResponse.json(
          { error: "Unable to initialize Stripe Checkout. Please try again." },
          { status: 502 }
        );
      }
    }

    // Demo Stripe Checkout Mode when STRIPE_SECRET_KEY is unset locally
    if (
      (process.env.VERCEL === "1" || Boolean(process.env.K_SERVICE?.trim())) &&
      process.env.ALLOW_DEMO_CHECKOUT !== "true"
    ) {
      return NextResponse.json(
        {
          error:
            "Online payments are temporarily unavailable (Stripe not configured).",
          code: "STRIPE_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const demoBooking: BookingRecord = {
      id: bookingId,
      confirmationCode,
      status: "CONFIRMED",
      source: "demo",
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: quote.nights,
      guests: input.guests,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      guestPhone: input.guestPhone,
      guestNotes: input.guestNotes || undefined,
      locale: input.locale,
      displayCurrency: input.displayCurrency,
      houseRulesAccepted: true,
      houseRulesAcceptedAt: nowIso,
      quote,
      depositStatus: "HELD_UPFRONT",
      sesCheckinCompleted: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await store.saveBooking(demoBooking);
    await sendBookingConfirmationEmails(demoBooking);

    return NextResponse.json(
      {
        checkoutUrl: `/booking/success?bookingId=${encodeURIComponent(demoBooking.id)}&demo=1`,
        bookingId: demoBooking.id,
        confirmationCode: demoBooking.confirmationCode,
        mode: "demo",
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/checkout] Error:", err);
    return NextResponse.json(
      { error: "Checkout failed. Please try again." },
      { status: 500 }
    );
  }
}
