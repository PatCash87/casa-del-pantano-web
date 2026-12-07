import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sendInquiryNotificationEmail } from "@/lib/email";
import { getStore } from "@/lib/store";
import type { GuestInquiry } from "@/types/booking";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const inquirySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(160),
  phone: z.string().trim().max(40).optional(),
  checkIn: z.string().regex(ISO_DATE_RE).optional().or(z.literal("")),
  checkOut: z.string().regex(ISO_DATE_RE).optional().or(z.literal("")),
  guests: z.coerce.number().int().min(1).max(14).optional(),
  message: z.string().trim().min(5, "Message is required").max(2000),
  locale: z.enum(["en", "es"]).default("en"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = inquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid inquiry submission.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const inquiry: GuestInquiry = {
      id: `inq_${crypto.randomBytes(6).toString("hex")}`,
      name: input.name,
      email: input.email,
      phone: input.phone || undefined,
      checkIn: input.checkIn || undefined,
      checkOut: input.checkOut || undefined,
      guests: input.guests,
      message: input.message,
      locale: input.locale,
      createdAt: new Date().toISOString(),
      status: "NEW",
    };

    const store = getStore();
    await store.saveInquiry(inquiry);
    await sendInquiryNotificationEmail(inquiry);

    return NextResponse.json(
      { ok: true, inquiryId: inquiry.id },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/inquiries] Error:", err);
    return NextResponse.json(
      { error: "Unable to submit inquiry." },
      { status: 500 }
    );
  }
}
