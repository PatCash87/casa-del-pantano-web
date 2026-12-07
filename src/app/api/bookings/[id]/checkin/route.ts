import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const sesGuestSchema = z.object({
  fullName: z.string().trim().min(1, "First name is required").max(120),
  firstSurname: z.string().trim().min(1, "First surname is required").max(120),
  secondSurname: z.string().trim().max(120).optional(),
  documentType: z.enum(["DNI", "NIE", "PASSPORT"]),
  documentNumber: z.string().trim().min(4, "Document number is required").max(40),
  documentSupportNumber: z.string().trim().max(40).optional(),
  documentIssueDate: z
    .string()
    .regex(ISO_DATE_RE, "Document issue date must be YYYY-MM-DD"),
  dateOfBirth: z
    .string()
    .regex(ISO_DATE_RE, "Date of birth must be YYYY-MM-DD"),
  nationality: z.string().trim().min(2, "Nationality is required").max(80),
  sex: z.enum(["M", "F", "O"]),
  address: z.string().trim().min(3, "Address is required").max(200),
  postalCode: z.string().trim().min(2, "Postal code is required").max(20),
  city: z.string().trim().min(1, "City is required").max(100),
  country: z.string().trim().min(2, "Country is required").max(80),
  email: z.string().trim().email("Valid email is required").max(160),
  phone: z.string().trim().min(6, "Phone number is required").max(40),
  relationshipToMinors: z.string().trim().max(120).optional(),
});

const checkinPayloadSchema = z.object({
  guests: z.array(sesGuestSchema).min(1, "At least one traveler is required").max(14),
});

export async function POST(
  request: Request,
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

    if (booking.status !== "CONFIRMED") {
      return NextResponse.json(
        { error: "Guest check-in is only available for confirmed bookings." },
        { status: 400 }
      );
    }

    if (booking.sesCheckinCompleted) {
      return NextResponse.json(
        {
          error:
            "SES.Hospedajes check-in has already been submitted for this booking. Contact the hosts if you need to amend guest details.",
          code: "CHECKIN_ALREADY_SUBMITTED",
        },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = checkinPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid SES.Hospedajes traveler data.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    if (parsed.data.guests.length > booking.guests) {
      return NextResponse.json(
        {
          error: `Submitted ${parsed.data.guests.length} travelers, but this booking is for ${booking.guests} guests.`,
        },
        { status: 400 }
      );
    }

    const submittedAt = new Date().toISOString();
    const updated = await store.updateBooking(booking.id, {
      sesGuests: parsed.data.guests,
      sesCheckinCompleted: true,
      sesCheckinSubmittedAt: submittedAt,
    });

    return NextResponse.json(
      {
        ok: true,
        bookingId: booking.id,
        sesCheckinCompleted: updated?.sesCheckinCompleted ?? true,
        sesCheckinSubmittedAt: submittedAt,
        guestCount: parsed.data.guests.length,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/bookings/[id]/checkin] Error:", err);
    return NextResponse.json(
      { error: "Unable to save traveler check-in." },
      { status: 500 }
    );
  }
}
