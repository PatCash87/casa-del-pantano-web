import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { sendBookingConfirmationEmails } from "@/lib/email";
import { getStore } from "@/lib/store";
import { verifyStripeWebhookEvent } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    event = verifyStripeWebhookEvent(rawBody, signature);
  } catch (err) {
    console.error("[POST /api/webhooks/stripe] Signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid Stripe webhook signature." },
      { status: 400 }
    );
  }

  try {
    const store = getStore();

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;

      const booking = bookingId
        ? await store.getBookingById(bookingId)
        : await store.getBookingByStripeSession(session.id);

      if (!booking) {
        console.warn(
          `[Stripe Webhook] checkout.session.completed: booking not found for session ${session.id}`
        );
        return NextResponse.json({ received: true }, { status: 200 });
      }

      if (booking.status === "CONFIRMED") {
        return NextResponse.json(
          { received: true, alreadyConfirmed: true },
          { status: 200 }
        );
      }

      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;

      const updated = await store.updateBooking(booking.id, {
        status: "CONFIRMED",
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
        depositStatus: "HELD_UPFRONT",
        holdExpiresAt: undefined,
      });

      if (updated) {
        await sendBookingConfirmationEmails(updated);
      }
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;

      const booking = bookingId
        ? await store.getBookingById(bookingId)
        : await store.getBookingByStripeSession(session.id);

      if (booking && booking.status === "PENDING_HOLD") {
        await store.updateBooking(booking.id, {
          status: "EXPIRED",
        });
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    console.error("[POST /api/webhooks/stripe] Handler error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
