import { NextResponse } from "next/server";
import {
  createGuideBookingToken,
  isBookingEligibleForGuide,
} from "@/lib/guide-auth";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || id.length > 80) {
      return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
    }

    const store = getStore();
    const booking = await store.getBookingById(id);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    // Sanitized public payload: never expose Stripe IDs/secrets or submitted passport numbers
    const sanitized = {
      id: booking.id,
      confirmationCode: booking.confirmationCode,
      status: booking.status,
      source: booking.source,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      nights: booking.nights,
      guests: booking.guests,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      guestNotes: booking.guestNotes,
      locale: booking.locale,
      displayCurrency: booking.displayCurrency,
      houseRulesAccepted: booking.houseRulesAccepted,
      houseRulesAcceptedAt: booking.houseRulesAcceptedAt,
      quote: booking.quote,
      depositStatus: booking.depositStatus,
      depositRefundedAt: booking.depositRefundedAt,
      sesCheckinCompleted: booking.sesCheckinCompleted,
      sesCheckinSubmittedAt: booking.sesCheckinSubmittedAt,
      sesGuestCount: booking.sesGuests?.length ?? 0,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    };

    const guideUrl = isBookingEligibleForGuide(booking)
      ? `/guide?booking=${encodeURIComponent(
          booking.id
        )}&token=${encodeURIComponent(
          createGuideBookingToken(booking.id, booking.confirmationCode)
        )}`
      : undefined;

    return NextResponse.json(
      { booking: sanitized, ...(guideUrl ? { guideUrl } : {}) },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    console.error("[GET /api/bookings/[id]] Error:", err);
    return NextResponse.json(
      { error: "Unable to load booking." },
      { status: 500 }
    );
  }
}
