import Stripe from "stripe";
import type { BookingRecord } from "@/types/booking";

let stripeClient: Stripe | null = null;

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  if (!stripeClient) {
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

export interface CreateCheckoutSessionResult {
  sessionId: string;
  checkoutUrl: string;
}

export async function createCheckoutSession(params: {
  booking: BookingRecord;
  siteUrl: string;
}): Promise<CreateCheckoutSessionResult> {
  const stripe = getStripeClient();
  const { booking, siteUrl } = params;
  const { quote } = booking;

  const baseUrl = siteUrl.replace(/\/+$/, "");
  const accommodationNetEur =
    quote.directAccommodationEur - quote.weeklyDiscountEur;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: Math.round(accommodationNetEur * 100),
        product_data: {
          name: `Casa del Pantano — ${quote.nights} ${quote.nights === 1 ? "night" : "nights"} (${booking.checkIn} → ${booking.checkOut})`,
          description:
            quote.weeklyDiscountEur > 0
              ? `Direct booking rate (includes €${quote.weeklyDiscountEur} weekly stay discount · IVA-exempt VUT VT-15396)`
              : "Direct booking rate · IVA-exempt VUT VT-15396",
        },
      },
    },
  ];

  if (quote.extraGuestTotalEur > 0 && quote.extraGuests > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: Math.round(quote.extraGuestTotalEur * 100),
        product_data: {
          name: `Extra Guests (${quote.extraGuests} extra × ${quote.nights} ${quote.nights === 1 ? "night" : "nights"})`,
          description: "Additional guest fee above base occupancy",
        },
      },
    });
  }

  if (quote.cleaningFeeEur > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: Math.round(quote.cleaningFeeEur * 100),
        product_data: {
          name: "Cleaning & Turnover Fee",
          description: "Full villa linen, pool & turnover preparation",
        },
      },
    });
  }

  if (quote.securityDepositEur > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: Math.round(quote.securityDepositEur * 100),
        product_data: {
          name: "Refundable Security Deposit",
          description:
            "Charged upfront and refunded within 48 hours of checkout after property inspection",
        },
      },
    });
  }

  // Omitting `payment_method_types` enables Stripe Dashboard Dynamic Payment Methods,
  // supporting Apple Pay, Google Pay, Cards, and Bizum automatically.
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: booking.guestEmail,
    locale: booking.locale === "es" ? "es" : "en",
    line_items: lineItems,
    payment_intent_data: {
      capture_method: "automatic",
      description: `Casa del Pantano ${booking.confirmationCode} (${booking.checkIn} to ${booking.checkOut})`,
      metadata: {
        bookingId: booking.id,
        confirmationCode: booking.confirmationCode,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
      },
    },
    metadata: {
      bookingId: booking.id,
      confirmationCode: booking.confirmationCode,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
    },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    success_url: `${baseUrl}/booking/success?bookingId=${encodeURIComponent(booking.id)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/booking/cancel?bookingId=${encodeURIComponent(booking.id)}`,
  });

  if (!session.url) {
    throw new Error("Stripe Checkout Session did not return a checkout URL.");
  }

  return {
    sessionId: session.id,
    checkoutUrl: session.url,
  };
}

export async function refundSecurityDeposit(
  paymentIntentId: string,
  amountEur: number
): Promise<{ refundId: string; status: string; amountEur: number }> {
  const stripe = getStripeClient();
  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: Math.round(amountEur * 100),
    reason: "requested_by_customer",
    metadata: {
      type: "security_deposit_refund",
    },
  });

  return {
    refundId: refund.id,
    status: refund.status ?? "succeeded",
    amountEur,
  };
}

export function verifyStripeWebhookEvent(
  rawBody: string,
  signature: string
): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured.");
  }
  const stripe = getStripeClient();
  return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
}
