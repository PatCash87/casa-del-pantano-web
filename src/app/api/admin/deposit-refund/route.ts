import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { sendDepositRefundEmail } from "@/lib/email";
import { getStore } from "@/lib/store";
import { isStripeConfigured, refundSecurityDeposit } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const refundSchema = z.object({
  bookingId: z.string().trim().min(1, "bookingId is required").max(80),
});

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Valid bookingId is required." },
        { status: 400 }
      );
    }

    const store = getStore();
    const booking = await store.getBookingById(parsed.data.bookingId);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (booking.status !== "CONFIRMED") {
      return NextResponse.json(
        { error: "Deposit refund is only available for confirmed bookings." },
        { status: 400 }
      );
    }

    if (booking.depositStatus === "REFUNDED") {
      return NextResponse.json(
        { error: "Security deposit has already been refunded for this booking." },
        { status: 409 }
      );
    }

    const depositEur = booking.quote.securityDepositEur;
    if (depositEur <= 0) {
      return NextResponse.json(
        { error: "This booking has no security deposit to refund." },
        { status: 400 }
      );
    }

    let refundId: string;
    let mode: "stripe" | "demo";

    if (booking.stripePaymentIntentId && isStripeConfigured()) {
      const result = await refundSecurityDeposit(
        booking.stripePaymentIntentId,
        depositEur
      );
      refundId = result.refundId;
      mode = "stripe";
    } else {
      refundId = `demo_re_${crypto.randomBytes(6).toString("hex")}`;
      mode = "demo";
    }

    const refundedAt = new Date().toISOString();
    const updated = await store.updateBooking(booking.id, {
      depositStatus: "REFUNDED",
      depositRefundId: refundId,
      depositRefundedAt: refundedAt,
    });

    if (updated) {
      await sendDepositRefundEmail(updated);
    }

    return NextResponse.json(
      {
        ok: true,
        booking: updated,
        refundId,
        refundedAt,
        amountEur: depositEur,
        mode,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/admin/deposit-refund] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to refund security deposit.",
      },
      { status: 500 }
    );
  }
}
