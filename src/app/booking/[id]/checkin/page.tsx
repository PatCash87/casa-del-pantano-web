"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  Home,
  Info,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { BookingStatus, Locale, SesGuestEntry } from "@/types/booking";

interface SanitizedBookingSummary {
  id: string;
  confirmationCode: string;
  status: BookingStatus;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  sesCheckinCompleted: boolean;
  sesCheckinSubmittedAt?: string;
  sesGuestCount: number;
}

interface GuestFormDraft {
  fullName: string;
  firstSurname: string;
  secondSurname: string;
  documentType: "DNI" | "NIE" | "PASSPORT";
  documentNumber: string;
  documentSupportNumber: string;
  documentIssueDate: string;
  dateOfBirth: string;
  nationality: string;
  sex: "M" | "F" | "O";
  address: string;
  postalCode: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  relationshipToMinors: string;
}

function createEmptyGuest(
  prefill?: Partial<Pick<GuestFormDraft, "fullName" | "firstSurname" | "secondSurname" | "email" | "phone">>
): GuestFormDraft {
  return {
    fullName: prefill?.fullName ?? "",
    firstSurname: prefill?.firstSurname ?? "",
    secondSurname: prefill?.secondSurname ?? "",
    documentType: "PASSPORT",
    documentNumber: "",
    documentSupportNumber: "",
    documentIssueDate: "",
    dateOfBirth: "",
    nationality: "",
    sex: "O",
    address: "",
    postalCode: "",
    city: "",
    country: "",
    email: prefill?.email ?? "",
    phone: prefill?.phone ?? "",
    relationshipToMinors: "",
  };
}

function splitFullName(rawName: string): {
  fullName: string;
  firstSurname: string;
  secondSurname: string;
} {
  const parts = rawName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { fullName: "", firstSurname: "", secondSurname: "" };
  }
  if (parts.length === 1) {
    return { fullName: parts[0], firstSurname: "", secondSurname: "" };
  }
  if (parts.length === 2) {
    return { fullName: parts[0], firstSurname: parts[1], secondSurname: "" };
  }
  return {
    fullName: parts.slice(0, parts.length - 2).join(" "),
    firstSurname: parts[parts.length - 2],
    secondSurname: parts[parts.length - 1],
  };
}

function formatDateDisplay(isoDate: string, locale: Locale): string {
  try {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

const INPUT_CLASS =
  "mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#9AA09A] transition-colors focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15";

const LABEL_CLASS = "block text-xs font-semibold tracking-wide text-[#233B2E]";

export default function SesCheckinPage() {
  const params = useParams<{ id: string }>();
  const bookingId = typeof params?.id === "string" ? params.id : "";

  const { locale, setLocale, t } = usePreferences();
  const copy = t.sesCheckin;

  const [booking, setBooking] = useState<SanitizedBookingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [guests, setGuests] = useState<GuestFormDraft[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [submittedInfo, setSubmittedInfo] = useState<{
    submittedAt: string;
    guestCount: number;
  } | null>(null);

  const loadBooking = useCallback(async () => {
    if (!bookingId) {
      setLoading(false);
      setLoadError(
        locale === "es" ? "Identificador de reserva no válido." : "Invalid booking ID."
      );
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        cache: "no-store",
      });
      if (res.status === 404 || res.status === 400) {
        setLoadError(
          locale === "es"
            ? "No encontramos ninguna reserva con este enlace. Revisa tu correo de confirmación."
            : "We couldn't find a reservation for this link. Please check your confirmation email."
        );
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { booking?: SanitizedBookingSummary };
      if (!data.booking) {
        setLoadError(
          locale === "es" ? "Reserva no encontrada." : "Booking not found."
        );
        return;
      }

      const fetchedBooking = data.booking;
      setBooking(fetchedBooking);

      // Pre-populate lead traveler from booking data
      const nameParts = splitFullName(fetchedBooking.guestName);
      setGuests((prev) =>
        prev.length > 0
          ? prev
          : [
              createEmptyGuest({
                fullName: nameParts.fullName,
                firstSurname: nameParts.firstSurname,
                secondSurname: nameParts.secondSurname,
                email: fetchedBooking.guestEmail,
                phone: fetchedBooking.guestPhone,
              }),
            ]
      );
    } catch {
      setLoadError(
        locale === "es"
          ? "Error de conexión al cargar tu reserva. Inténtalo de nuevo."
          : "Unable to load your reservation right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [bookingId, locale]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const updateGuest = <K extends keyof GuestFormDraft>(
    index: number,
    field: K,
    value: GuestFormDraft[K]
  ) => {
    setGuests((prev) =>
      prev.map((guest, idx) =>
        idx === index ? { ...guest, [field]: value } : guest
      )
    );
  };

  const addGuest = () => {
    if (!booking || guests.length >= booking.guests) return;
    // Pre-fill lead guest's email/phone/residence optionally as a helpful default? Keep empty except contact hint
    const lead = guests[0];
    setGuests((prev) => [
      ...prev,
      createEmptyGuest({
        email: lead?.email ?? booking.guestEmail,
        phone: lead?.phone ?? booking.guestPhone,
      }),
    ]);
  };

  const removeGuest = (index: number) => {
    if (guests.length <= 1) return;
    setGuests((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateClient = (): string[] => {
    const errors: string[] = [];
    const isoRe = /^\d{4}-\d{2}-\d{2}$/;

    guests.forEach((g, idx) => {
      const prefix =
        locale === "es" ? `Viajero ${idx + 1}` : `Traveler ${idx + 1}`;
      if (!g.fullName.trim()) {
        errors.push(`${prefix}: ${copy.fields.fullName}`);
      }
      if (!g.firstSurname.trim()) {
        errors.push(`${prefix}: ${copy.fields.firstSurname}`);
      }
      if (g.documentNumber.trim().length < 4) {
        errors.push(`${prefix}: ${copy.fields.documentNumber}`);
      }
      if (!isoRe.test(g.documentIssueDate.trim())) {
        errors.push(`${prefix}: ${copy.fields.documentIssueDate}`);
      }
      if (!isoRe.test(g.dateOfBirth.trim())) {
        errors.push(`${prefix}: ${copy.fields.dateOfBirth}`);
      }
      if (g.nationality.trim().length < 2) {
        errors.push(`${prefix}: ${copy.fields.nationality}`);
      }
      if (g.address.trim().length < 3) {
        errors.push(`${prefix}: ${copy.fields.address}`);
      }
      if (g.postalCode.trim().length < 2) {
        errors.push(`${prefix}: ${copy.fields.postalCode}`);
      }
      if (!g.city.trim()) {
        errors.push(`${prefix}: ${copy.fields.city}`);
      }
      if (g.country.trim().length < 2) {
        errors.push(`${prefix}: ${copy.fields.country}`);
      }
      if (!g.email.trim().includes("@")) {
        errors.push(`${prefix}: ${copy.fields.email}`);
      }
      if (g.phone.trim().length < 6) {
        errors.push(`${prefix}: ${copy.fields.phone}`);
      }
    });

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;

    setSubmitError(null);
    setFieldErrors([]);

    const clientIssues = validateClient();
    if (clientIssues.length > 0) {
      setSubmitError(
        locale === "es"
          ? "Por favor, completa todos los campos obligatorios marcados antes de enviar."
          : "Please complete all required fields highlighted below before submitting."
      );
      setFieldErrors(clientIssues);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payloadGuests: SesGuestEntry[] = guests.map((g) => ({
      fullName: g.fullName.trim(),
      firstSurname: g.firstSurname.trim(),
      ...(g.secondSurname.trim() ? { secondSurname: g.secondSurname.trim() } : {}),
      documentType: g.documentType,
      documentNumber: g.documentNumber.trim().toUpperCase(),
      ...(g.documentSupportNumber.trim()
        ? { documentSupportNumber: g.documentSupportNumber.trim().toUpperCase() }
        : {}),
      documentIssueDate: g.documentIssueDate.trim(),
      dateOfBirth: g.dateOfBirth.trim(),
      nationality: g.nationality.trim(),
      sex: g.sex,
      address: g.address.trim(),
      postalCode: g.postalCode.trim(),
      city: g.city.trim(),
      country: g.country.trim(),
      email: g.email.trim(),
      phone: g.phone.trim(),
      ...(g.relationshipToMinors.trim()
        ? { relationshipToMinors: g.relationshipToMinors.trim() }
        : {}),
    }));

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/bookings/${encodeURIComponent(booking.id)}/checkin`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guests: payloadGuests }),
        }
      );

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        sesCheckinSubmittedAt?: string;
        guestCount?: number;
        details?: {
          formErrors?: string[];
          fieldErrors?: Record<string, string[]>;
        };
      };

      if (!res.ok) {
        const serverMessages: string[] = [];
        if (data.details?.formErrors) {
          serverMessages.push(...data.details.formErrors);
        }
        if (data.details?.fieldErrors) {
          Object.values(data.details.fieldErrors).forEach((arr) => {
            if (Array.isArray(arr)) serverMessages.push(...arr);
          });
        }
        setSubmitError(
          data.error ||
            (locale === "es"
              ? "No pudimos guardar el registro. Revisa los campos e inténtalo de nuevo."
              : "Could not save your registration. Please check the fields and try again.")
        );
        setFieldErrors(serverMessages);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setSubmittedInfo({
        submittedAt: data.sesCheckinSubmittedAt ?? new Date().toISOString(),
        guestCount: data.guestCount ?? payloadGuests.length,
      });
      setBooking((prev) =>
        prev
          ? {
              ...prev,
              sesCheckinCompleted: true,
              sesCheckinSubmittedAt:
                data.sesCheckinSubmittedAt ?? new Date().toISOString(),
              sesGuestCount: data.guestCount ?? payloadGuests.length,
            }
          : prev
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError(
        locale === "es"
          ? "Error de red al enviar el formulario. Inténtalo de nuevo."
          : "Network error while submitting your check-in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] font-sans text-[#1C1E1C]">
      {/* Brand Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-[#F7F4EE]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-[#1C1E1C] transition-colors hover:text-[#233B2E]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E] shadow-xs transition-transform group-hover:-translate-x-0.5">
              <ArrowLeft className="h-4 w-4" />
            </span>
            <div>
              <span className="block font-serif text-xl font-semibold tracking-tight text-[#1C1E1C]">
                Casa del Pantano
              </span>
              <span className="block text-[11px] tracking-wide text-[#5A625A] uppercase">
                SES.Hospedajes · VUT VT-15396
              </span>
            </div>
          </Link>

          <div
            className="inline-flex rounded-full border border-[#E5DFD3] bg-white p-0.5 text-xs font-medium"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-full px-3 py-1 transition-colors ${
                locale === "en"
                  ? "bg-[#233B2E] text-white"
                  : "text-[#5A625A] hover:text-[#1C1E1C]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("es")}
              className={`rounded-full px-3 py-1 transition-colors ${
                locale === "es"
                  ? "bg-[#233B2E] text-white"
                  : "text-[#5A625A] hover:text-[#1C1E1C]"
              }`}
            >
              ES
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <p className="mt-4 font-serif text-2xl text-[#1C1E1C]">
              {copy.lookingUp}
            </p>
          </div>
        ) : loadError || !booking ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-[#E5DFD3] bg-white p-8 text-center shadow-sm sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEAE0] text-[#B86346]">
              <Info className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-[#1C1E1C]">
              {locale === "es" ? "Reserva no encontrada" : "Reservation Not Found"}
            </h1>
            <p className="mt-2 text-sm text-[#5A625A]">{loadError}</p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#233B2E] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B2F24]"
            >
              <Home className="h-4 w-4" />
              {copy.backHome}
            </Link>
          </div>
        ) : booking.status !== "CONFIRMED" ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-[#E5DFD3] bg-white p-8 text-center shadow-sm sm:p-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-[#1C1E1C]">
              {locale === "es"
                ? "Reserva Pendiente de Confirmación"
                : "Reservation Not Yet Confirmed"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
              {locale === "es"
                ? `El check-in online SES.Hospedajes está disponible únicamente para reservas confirmadas (estado actual: ${booking.status}).`
                : `Online SES.Hospedajes check-in is only available once your booking is confirmed (current status: ${booking.status}).`}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`/booking/success?bookingId=${encodeURIComponent(booking.id)}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#233B2E] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1B2F24]"
              >
                {locale === "es" ? "Ver resumen de reserva" : "View Booking Summary"}
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD3] bg-white px-6 py-2.5 text-sm font-medium text-[#1C1E1C] hover:border-[#233B2E]"
              >
                {copy.backHome}
              </Link>
            </div>
          </div>
        ) : submittedInfo || booking.sesCheckinCompleted ? (
          /* Completed State */
          <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-sm">
            <div className="bg-[#233B2E] px-6 py-10 text-center text-white sm:px-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-[#D8E7DC]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <span className="mt-4 inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium tracking-wide text-[#F7F4EE]">
                SES.Hospedajes · RD 933/2021
              </span>
              <h1 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">
                {submittedInfo ? copy.successTitle : copy.alreadyCompletedTitle}
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#E4ECE6]">
                {submittedInfo ? copy.successBody : copy.alreadyCompletedBody}
              </p>
            </div>

            <div className="p-6 sm:p-10">
              <div className="grid gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-5 text-sm sm:grid-cols-3">
                <div>
                  <span className="text-xs text-[#5A625A]">
                    {t.checkoutStatus.success.confirmationCode}
                  </span>
                  <p className="mt-0.5 font-mono font-semibold text-[#1C1E1C]">
                    {booking.confirmationCode}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#5A625A]">
                    {t.checkoutStatus.success.dates}
                  </span>
                  <p className="mt-0.5 font-medium text-[#1C1E1C]">
                    {formatDateDisplay(booking.checkIn, locale)} →{" "}
                    {formatDateDisplay(booking.checkOut, locale)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#5A625A]">
                    {locale === "es"
                      ? "Viajeros registrados"
                      : "Registered Travelers"}
                  </span>
                  <p className="mt-0.5 font-semibold text-[#233B2E]">
                    {submittedInfo?.guestCount ?? booking.sesGuestCount}{" "}
                    {locale === "es" ? "de" : "of"} {booking.guests}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2.5 text-xs leading-relaxed text-[#5A625A]">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#233B2E]" />
                <p>{copy.privacyNote}</p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/booking/success?bookingId=${encodeURIComponent(booking.id)}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#233B2E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B2F24]"
                >
                  <FileCheck2 className="h-4 w-4" />
                  {locale === "es"
                    ? "Volver a mi confirmación"
                    : "Back to Booking Confirmation"}
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD3] bg-white px-6 py-3 text-sm font-medium text-[#1C1E1C] transition-colors hover:border-[#233B2E]"
                >
                  <Home className="h-4 w-4" />
                  {copy.backHome}
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* Active SES.Hospedajes Form */
          <div>
            {/* Heading & Reservation Summary Banner */}
            <div className="mb-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEAE0] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#233B2E]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B86346]" />
                {copy.eyebrow}
              </span>
              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[#1C1E1C] sm:text-5xl">
                {copy.title}
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#5A625A] sm:text-base">
                {copy.subtitle}
              </p>
            </div>

            {/* Verified Booking Pill Strip */}
            <div className="mb-6 grid gap-3 rounded-2xl border border-[#E5DFD3] bg-white p-5 shadow-xs sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#233B2E]/10 text-[#233B2E]">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#5A625A] uppercase">
                    {copy.bookingFoundTitle}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#1C1E1C]">
                    {booking.confirmationCode}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E]">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#5A625A] uppercase">
                    {t.checkoutStatus.success.dates}
                  </span>
                  <span className="text-sm font-medium text-[#1C1E1C]">
                    {formatDateDisplay(booking.checkIn, locale)} –{" "}
                    {formatDateDisplay(booking.checkOut, locale)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#5A625A] uppercase">
                    {t.checkoutStatus.success.guests}
                  </span>
                  <span className="text-sm font-medium text-[#1C1E1C]">
                    {booking.guests}{" "}
                    {booking.guests === 1
                      ? t.booking.guestSingular
                      : t.booking.guestPlural}{" "}
                    ({booking.nights}{" "}
                    {booking.nights === 1
                      ? t.booking.nightSingular
                      : t.booking.nightPlural}
                    )
                  </span>
                </div>
              </div>
            </div>

            {/* Legal RD 933/2021 Explanation */}
            <div className="mb-8 flex items-start gap-3 rounded-2xl border border-[#233B2E]/15 bg-[#EFEAE0]/60 px-5 py-4 text-xs leading-relaxed text-[#5A625A]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#233B2E]" />
              <div>
                <p>{copy.legalNotice}</p>
                <p className="mt-1 font-medium text-[#1C1E1C]">
                  {locale === "es"
                    ? `Por favor, registra a todos los viajeros de tu grupo (hasta ${booking.guests} huéspedes; obligatorio para mayores de 14 años y relación de parentesco para menores acompañantes).`
                    : `Please register all travelers in your party (up to ${booking.guests} guests; ID required for travelers aged 14+ and relationship noted if traveling with minors).`}
                </p>
              </div>
            </div>

            {/* Validation Error Banner */}
            {submitError && (
              <div
                role="alert"
                className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <p className="font-semibold">{submitError}</p>
                    {fieldErrors.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-red-800">
                        {fieldErrors.slice(0, 8).map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                        {fieldErrors.length > 8 && (
                          <li>
                            {locale === "es"
                              ? `...y ${fieldErrors.length - 8} campo(s) adicional(es).`
                              : `...and ${fieldErrors.length - 8} more field(s).`}
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {guests.map((guest, idx) => (
                <section
                  key={idx}
                  className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-xs"
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] bg-[#EFEAE0]/50 px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#233B2E] text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                          {locale === "es"
                            ? `Viajero ${idx + 1}`
                            : `Traveler ${idx + 1}`}
                          {idx === 0 && (
                            <span className="ml-2 rounded-full bg-[#233B2E]/10 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#233B2E]">
                              {locale === "es" ? "Titular" : "Lead Guest"}
                            </span>
                          )}
                        </h2>
                      </div>
                    </div>

                    {guests.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeGuest(idx)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {copy.removeGuestButton}
                      </button>
                    )}
                  </div>

                  {/* Card Form Fields */}
                  <div className="space-y-6 p-6 sm:p-8">
                    {/* Group 1: Identity */}
                    <div>
                      <h3 className="text-xs font-semibold tracking-wider text-[#5A625A] uppercase">
                        {locale === "es"
                          ? "1. Datos Personales"
                          : "1. Personal Identity"}
                      </h3>
                      <div className="mt-3 grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.fullName} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.fullName}
                            onChange={(e) =>
                              updateGuest(idx, "fullName", e.target.value)
                            }
                            placeholder={locale === "es" ? "Ej. Laura" : "e.g. Laura"}
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.firstSurname} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.firstSurname}
                            onChange={(e) =>
                              updateGuest(idx, "firstSurname", e.target.value)
                            }
                            placeholder={locale === "es" ? "Ej. García" : "e.g. Smith"}
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.secondSurname}
                          </label>
                          <input
                            type="text"
                            value={guest.secondSurname}
                            onChange={(e) =>
                              updateGuest(idx, "secondSurname", e.target.value)
                            }
                            placeholder={
                              locale === "es" ? "Ej. López (si aplica)" : "Optional"
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.dateOfBirth} *
                          </label>
                          <input
                            type="date"
                            required
                            value={guest.dateOfBirth}
                            onChange={(e) =>
                              updateGuest(idx, "dateOfBirth", e.target.value)
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.nationality} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.nationality}
                            onChange={(e) =>
                              updateGuest(idx, "nationality", e.target.value)
                            }
                            placeholder={
                              locale === "es" ? "Ej. España / ESP" : "e.g. Spain / UK / USA"
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>{copy.fields.sex} *</label>
                          <select
                            value={guest.sex}
                            onChange={(e) =>
                              updateGuest(
                                idx,
                                "sex",
                                e.target.value as "M" | "F" | "O"
                              )
                            }
                            className={INPUT_CLASS}
                          >
                            <option value="M">{copy.sexOptions.M}</option>
                            <option value="F">{copy.sexOptions.F}</option>
                            <option value="O">{copy.sexOptions.O}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Group 2: ID Document */}
                    <div className="border-t border-[#EFEAE0] pt-6">
                      <h3 className="text-xs font-semibold tracking-wider text-[#5A625A] uppercase">
                        {locale === "es"
                          ? "2. Documento de Identidad"
                          : "2. Identification Document"}
                      </h3>
                      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.documentType} *
                          </label>
                          <select
                            value={guest.documentType}
                            onChange={(e) =>
                              updateGuest(
                                idx,
                                "documentType",
                                e.target.value as "DNI" | "NIE" | "PASSPORT"
                              )
                            }
                            className={INPUT_CLASS}
                          >
                            <option value="DNI">{copy.documentTypes.DNI}</option>
                            <option value="NIE">{copy.documentTypes.NIE}</option>
                            <option value="PASSPORT">
                              {copy.documentTypes.PASSPORT}
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.documentNumber} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.documentNumber}
                            onChange={(e) =>
                              updateGuest(idx, "documentNumber", e.target.value)
                            }
                            placeholder={
                              guest.documentType === "DNI"
                                ? "12345678A"
                                : guest.documentType === "NIE"
                                  ? "X1234567L"
                                  : "AB1234567"
                            }
                            className={`${INPUT_CLASS} font-mono uppercase`}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.documentSupportNumber}
                          </label>
                          <input
                            type="text"
                            value={guest.documentSupportNumber}
                            onChange={(e) =>
                              updateGuest(
                                idx,
                                "documentSupportNumber",
                                e.target.value
                              )
                            }
                            placeholder={
                              guest.documentType === "PASSPORT"
                                ? locale === "es"
                                  ? "No aplica para pasaporte"
                                  : "Not needed for passport"
                                : "ABC123456"
                            }
                            className={`${INPUT_CLASS} font-mono uppercase`}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.documentIssueDate} *
                          </label>
                          <input
                            type="date"
                            required
                            value={guest.documentIssueDate}
                            onChange={(e) =>
                              updateGuest(
                                idx,
                                "documentIssueDate",
                                e.target.value
                              )
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group 3: Residence Address */}
                    <div className="border-t border-[#EFEAE0] pt-6">
                      <h3 className="text-xs font-semibold tracking-wider text-[#5A625A] uppercase">
                        {locale === "es"
                          ? "3. Domicilio Habitual"
                          : "3. Residence Address"}
                      </h3>
                      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>
                            {copy.fields.address} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.address}
                            onChange={(e) =>
                              updateGuest(idx, "address", e.target.value)
                            }
                            placeholder={
                              locale === "es"
                                ? "Calle, número, piso..."
                                : "Street name & number"
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.postalCode} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.postalCode}
                            onChange={(e) =>
                              updateGuest(idx, "postalCode", e.target.value)
                            }
                            placeholder="28001"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>{copy.fields.city} *</label>
                          <input
                            type="text"
                            required
                            value={guest.city}
                            onChange={(e) =>
                              updateGuest(idx, "city", e.target.value)
                            }
                            placeholder="Madrid"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={LABEL_CLASS}>
                            {copy.fields.country} *
                          </label>
                          <input
                            type="text"
                            required
                            value={guest.country}
                            onChange={(e) =>
                              updateGuest(idx, "country", e.target.value)
                            }
                            placeholder={locale === "es" ? "España" : "Spain"}
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Group 4: Contact & Minors Relationship */}
                    <div className="border-t border-[#EFEAE0] pt-6">
                      <h3 className="text-xs font-semibold tracking-wider text-[#5A625A] uppercase">
                        {locale === "es"
                          ? "4. Contacto y Relación con Menores"
                          : "4. Contact & Accompanying Minors"}
                      </h3>
                      <div className="mt-3 grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.email} *
                          </label>
                          <input
                            type="email"
                            required
                            value={guest.email}
                            onChange={(e) =>
                              updateGuest(idx, "email", e.target.value)
                            }
                            placeholder="guest@example.com"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.phone} *
                          </label>
                          <input
                            type="tel"
                            required
                            value={guest.phone}
                            onChange={(e) =>
                              updateGuest(idx, "phone", e.target.value)
                            }
                            placeholder="+34 600 000 000"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className={LABEL_CLASS}>
                            {copy.fields.relationshipToMinors}
                          </label>
                          <input
                            type="text"
                            value={guest.relationshipToMinors}
                            onChange={(e) =>
                              updateGuest(
                                idx,
                                "relationshipToMinors",
                                e.target.value
                              )
                            }
                            placeholder={
                              locale === "es"
                                ? "Ej. Padre / Madre / Tutor"
                                : "e.g. Parent / Legal Guardian"
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              ))}

              {/* Add Traveler + Submit Bar */}
              <div className="flex flex-col items-stretch justify-between gap-4 rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs sm:flex-row sm:items-center">
                <div>
                  {guests.length < booking.guests ? (
                    <button
                      type="button"
                      onClick={addGuest}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#233B2E] bg-[#F7F4EE] px-5 py-2.5 text-sm font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-white"
                    >
                      <Plus className="h-4 w-4" />
                      {copy.addGuestButton.replace(/^\+\s*/, "")} (
                      {guests.length}/{booking.guests})
                    </button>
                  ) : (
                    <p className="text-xs font-medium text-[#5A625A]">
                      {locale === "es"
                        ? `Máximo de ${booking.guests} viajeros añadidos para esta reserva.`
                        : `Maximum of ${booking.guests} travelers added for this booking.`}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#233B2E] px-8 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1B2F24] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {copy.submitting}
                    </>
                  ) : (
                    <>
                      <FileCheck2 className="h-4 w-4" />
                      {copy.submitButton}
                    </>
                  )}
                </button>
              </div>

              <p className="flex items-center justify-center gap-2 text-center text-xs text-[#5A625A]">
                <Lock className="h-3.5 w-3.5 text-[#233B2E]" />
                {copy.privacyNote}
              </p>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
