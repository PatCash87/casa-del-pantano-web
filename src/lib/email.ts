import { buildPersonalizedGuideUrl } from "@/lib/guide-auth";
import type { BookingRecord, GuestInquiry } from "@/types/booking";

const RESEND_API_URL = "https://api.resend.com/emails";

function getEmailFrom(): string {
  return (
    process.env.EMAIL_FROM?.trim() ||
    "Casa del Pantano <bookings@casadelpantanoes.com>"
  );
}

function getHostRecipients(): string[] {
  const raw =
    process.env.HOST_NOTIFICATION_EMAILS ||
    "patricke@gmail.com,clarabauza@hotmail.com";
  const emails = raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  const localManager = process.env.LOCAL_MANAGER_EMAIL?.trim();
  if (localManager && !emails.includes(localManager)) {
    emails.push(localManager);
  }
  return emails;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000"
  ).replace(/\/+$/, "");
}

interface EmailPayload {
  to: string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

async function dispatchEmail(payload: EmailPayload): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.info("[Email Preview — RESEND_API_KEY unset]", {
      from: getEmailFrom(),
      to: payload.to,
      subject: payload.subject,
      replyTo: payload.replyTo,
      preview: payload.text.slice(0, 400),
    });
    return;
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: getEmailFrom(),
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(
        `[Email Error] Resend returned HTTP ${res.status}: ${body}`
      );
    }
  } catch (err) {
    console.error("[Email Error] Failed to send email via Resend:", err);
  }
}

export async function sendBookingConfirmationEmails(
  booking: BookingRecord
): Promise<void> {
  const siteUrl = getSiteUrl();
  const checkinUrl = `${siteUrl}/booking/${booking.id}/checkin`;
  const guideUrl = buildPersonalizedGuideUrl(siteUrl, booking);
  const isSpanish = booking.locale === "es";

  const guestSubject = isSpanish
    ? `Reserva confirmada — Casa del Pantano (${booking.confirmationCode})`
    : `Booking Confirmed — Casa del Pantano (${booking.confirmationCode})`;

  const guestText = isSpanish
    ? [
        `Hola ${booking.guestName},`,
        "",
        `¡Tu reserva directa en Casa del Pantano (Embalse de San Juan, Madrid) está confirmada!`,
        `Código de confirmación: ${booking.confirmationCode}`,
        `Dirección exacta: Av. de los Pinos 8, Urb. Costa de Madrid (Virgen de la Nueva), 28680 San Martín de Valdeiglesias, Madrid`,
        `Entrada: ${booking.checkIn} (desde las 15:00)`,
        `Salida: ${booking.checkOut} (antes de las 11:00)`,
        `Huéspedes: ${booking.guests}`,
        `Total abonado: €${booking.quote.totalDueNowEur} (incluye fianza reembolsable de €${booking.quote.securityDepositEur}, reembolsada en 48h tras la salida)`,
        "",
        `Registro obligatorio de viajeros (RD 933/2021): ${checkinUrl}`,
        `Tu Guía Digital de la Casa (Wi-Fi, llegada, chimenea, piscina y recomendaciones): ${guideUrl}`,
        "",
        `Gracias por reservar directamente con nosotros,`,
        `Casa del Pantano`,
      ].join("\n")
    : [
        `Hi ${booking.guestName},`,
        "",
        `Your direct booking at Casa del Pantano (Embalse de San Juan, Madrid) is confirmed!`,
        `Confirmation Code: ${booking.confirmationCode}`,
        `Exact Property Address: Av. de los Pinos 8, Urb. Costa de Madrid (Virgen de la Nueva), 28680 San Martín de Valdeiglesias, Madrid`,
        `Check-in: ${booking.checkIn} (from 15:00)`,
        `Check-out: ${booking.checkOut} (by 11:00)`,
        `Guests: ${booking.guests}`,
        `Total Paid: €${booking.quote.totalDueNowEur} (includes €${booking.quote.securityDepositEur} refundable security deposit, returned within 48h of checkout)`,
        "",
        `Complete mandatory Spanish guest check-in (RD 933/2021): ${checkinUrl}`,
        `Your Private Digital House Guide (Wi-Fi, arrival, fireplace, pool & local tips): ${guideUrl}`,
        "",
        `Warm regards,`,
        `Casa del Pantano`,
      ].join("\n");

  const guestHtml = `<div style="font-family:Georgia,serif;color:#1f2933;line-height:1.6;max-width:600px;margin:0 auto;">
    <h2 style="color:#8c4a2f;">${escapeHtml(guestSubject)}</h2>
    <p>${escapeHtml(guestText).replace(/\n/g, "<br/>")}</p>
    <p style="margin-top:20px;">
      <a href="${escapeHtml(checkinUrl)}" style="display:inline-block;padding:12px 20px;background:#8c4a2f;color:#ffffff;text-decoration:none;border-radius:6px;margin-right:10px;margin-bottom:8px;">${
        isSpanish ? "Completar Registro de Viajeros" : "Complete Guest Check-In"
      }</a>
      <a href="${escapeHtml(guideUrl)}" style="display:inline-block;padding:12px 20px;background:#233B2E;color:#ffffff;text-decoration:none;border-radius:6px;margin-bottom:8px;">${
        isSpanish ? "Abrir Guía Digital de la Casa" : "Open Digital House Guide"
      }</a>
    </p>
  </div>`;

  // Send to guest
  await dispatchEmail({
    to: [booking.guestEmail],
    subject: guestSubject,
    text: guestText,
    html: guestHtml,
  });

  // Send to hosts + optional local manager
  const hostRecipients = getHostRecipients();
  if (hostRecipients.length > 0) {
    const hostSubject = `New Direct Booking ${booking.confirmationCode} — ${booking.checkIn} to ${booking.checkOut} (${booking.guests} guests)`;
    const hostText = [
      `New ${booking.source === "demo" ? "DEMO " : ""}direct booking confirmed at Casa del Pantano.`,
      "",
      `Confirmation: ${booking.confirmationCode}`,
      `Guest: ${booking.guestName} (${booking.guestEmail}, ${booking.guestPhone})`,
      `Dates: ${booking.checkIn} → ${booking.checkOut} (${booking.nights} nights)`,
      `Guests: ${booking.guests}`,
      `Stay Total: €${booking.quote.stayTotalEur}`,
      `Refundable Security Deposit: €${booking.quote.securityDepositEur}`,
      `Total Charged: €${booking.quote.totalDueNowEur}`,
      booking.guestNotes ? `Guest Notes: ${booking.guestNotes}` : "",
      "",
      `Admin Dashboard: ${siteUrl}/admin`,
    ]
      .filter(Boolean)
      .join("\n");

    await dispatchEmail({
      to: hostRecipients,
      subject: hostSubject,
      text: hostText,
      html: `<pre style="font-family:ui-monospace,Menlo,monospace;white-space:pre-wrap;">${escapeHtml(hostText)}</pre>`,
      replyTo: booking.guestEmail,
    });
  }
}

export async function sendDepositRefundEmail(
  booking: BookingRecord
): Promise<void> {
  const isSpanish = booking.locale === "es";
  const amount = booking.quote.securityDepositEur;
  const subject = isSpanish
    ? `Fianza de €${amount} reembolsada — Casa del Pantano (${booking.confirmationCode})`
    : `€${amount} Security Deposit Refunded — Casa del Pantano (${booking.confirmationCode})`;

  const text = isSpanish
    ? [
        `Hola ${booking.guestName},`,
        "",
        `Hemos procesado el reembolso completo de tu fianza de €${amount} correspondiente a tu estancia del ${booking.checkIn} al ${booking.checkOut} (${booking.confirmationCode}).`,
        `El importe aparecerá en tu método de pago original en un plazo habitual de 3 a 5 días laborables.`,
        "",
        `¡Gracias por alojarte en Casa del Pantano!`,
      ].join("\n")
    : [
        `Hi ${booking.guestName},`,
        "",
        `We have issued a full refund of your €${amount} refundable security deposit for your stay from ${booking.checkIn} to ${booking.checkOut} (${booking.confirmationCode}).`,
        `Funds typically appear on your original payment method within 3–5 business days.`,
        "",
        `Thank you for staying at Casa del Pantano!`,
      ].join("\n");

  await dispatchEmail({
    to: [booking.guestEmail],
    subject,
    text,
    html: `<div style="font-family:Georgia,serif;color:#1f2933;line-height:1.6;"><p>${escapeHtml(text).replace(/\n/g, "<br/>")}</p></div>`,
  });
}

export async function sendInquiryNotificationEmail(
  inquiry: GuestInquiry
): Promise<void> {
  const hostRecipients = getHostRecipients();
  if (hostRecipients.length === 0) return;

  const subject = `New Guest Inquiry — ${inquiry.name}${
    inquiry.checkIn && inquiry.checkOut
      ? ` (${inquiry.checkIn} → ${inquiry.checkOut})`
      : ""
  }`;

  const text = [
    `New inquiry submitted via Casa del Pantano website:`,
    "",
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    inquiry.phone ? `Phone: ${inquiry.phone}` : "",
    inquiry.checkIn ? `Check-in: ${inquiry.checkIn}` : "",
    inquiry.checkOut ? `Check-out: ${inquiry.checkOut}` : "",
    inquiry.guests ? `Guests: ${inquiry.guests}` : "",
    `Locale: ${inquiry.locale}`,
    "",
    `Message:`,
    inquiry.message,
  ]
    .filter(Boolean)
    .join("\n");

  await dispatchEmail({
    to: hostRecipients,
    subject,
    text,
    html: `<pre style="font-family:ui-monospace,Menlo,monospace;white-space:pre-wrap;">${escapeHtml(text)}</pre>`,
    replyTo: inquiry.email,
  });
}
