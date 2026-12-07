"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  Home,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type {
  BookingStatus,
  Currency,
  DepositStatus,
  Locale,
  PriceQuote,
} from "@/types/booking";

interface SanitizedBooking {
  id: string;
  confirmationCode: string;
  status: BookingStatus;
  source: "direct" | "demo";
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestNotes?: string;
  locale: Locale;
  displayCurrency: Currency;
  houseRulesAccepted: boolean;
  houseRulesAcceptedAt: string;
  quote: PriceQuote;
  depositStatus: DepositStatus;
  depositRefundedAt?: string;
  sesCheckinCompleted: boolean;
  sesCheckinSubmittedAt?: string;
  sesGuestCount: number;
  createdAt: string;
  updatedAt: string;
}

function formatStayDate(isoDate: string, locale: Locale): string {
  try {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

function SubpageHeader() {
  const { locale, setLocale } = usePreferences();

  return (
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
              VUT VT-15396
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
  );
}

function BookingSuccessContent() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId")?.trim() ?? "";
  const demoParam = searchParams.get("demo") === "1";

  const { locale, formatPrice, t } = usePreferences();
  const copy = t.checkoutStatus.success;

  const [booking, setBooking] = useState<SanitizedBooking | null>(null);
  const [guideUrl, setGuideUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!bookingId) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setNotFound(false);

    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
        cache: "no-store",
      });
      if (res.status === 404 || res.status === 400) {
        setNotFound(true);
        setBooking(null);
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        booking?: SanitizedBooking;
        guideUrl?: string;
      };
      if (!data.booking) {
        setNotFound(true);
        return;
      }
      setBooking(data.booking);
      setGuideUrl(data.guideUrl ?? null);
    } catch {
      setErrorMessage(
        locale === "es"
          ? "No pudimos cargar tu reserva en este momento. Inténtalo de nuevo."
          : "We couldn't load your reservation right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [bookingId, locale]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="mt-5 font-serif text-2xl text-[#1C1E1C]">{copy.loading}</p>
      </div>
    );
  }

  if (notFound || !booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-[#E5DFD3] bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFEAE0] text-[#B86346]">
            <Info className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-[#1C1E1C]">
            {copy.notFoundTitle}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5A625A]">
            {errorMessage || copy.notFoundBody}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {bookingId && (
              <button
                type="button"
                onClick={() => void loadBooking()}
                className="inline-flex items-center gap-2 rounded-full border border-[#233B2E] px-5 py-2.5 text-sm font-medium text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-white"
              >
                <RefreshCw className="h-4 w-4" />
                {locale === "es" ? "Volver a comprobar" : "Refresh status"}
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-[#233B2E] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B2F24]"
            >
              <Home className="h-4 w-4" />
              {copy.backHome}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDemo = demoParam || booking.source === "demo";
  const isPendingWebhook = booking.status === "PENDING_HOLD";
  const q = booking.quote;
  const nightsLabel = `${booking.nights} ${
    booking.nights === 1 ? t.booking.nightSingular : t.booking.nightPlural
  }`;
  const guestsLabel = `${booking.guests} ${
    booking.guests === 1 ? t.booking.guestSingular : t.booking.guestPlural
  }`;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Demo Mode Banner */}
      {isDemo && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#B86346]/30 bg-[#B86346]/10 px-5 py-4 text-sm text-[#1C1E1C]">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#B86346]" />
          <div>
            <p className="font-semibold text-[#8E472F]">{copy.demoBadge}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#5A625A]">
              {locale === "es"
                ? "Esta reserva se ha generado en modo demostración sin cargo real en tarjeta. Puedes probar el formulario completo de Check-In SES.Hospedajes y verla en el Panel de Propietarios."
                : "This reservation was confirmed in interactive demo mode with no real card charge. You can complete the full SES.Hospedajes check-in flow below and view it in the Host Portal."}
            </p>
          </div>
        </div>
      )}

      {/* Pending Webhook Notice (live Stripe edge case right after redirect) */}
      {isPendingWebhook && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                {locale === "es"
                  ? "Confirmando tu pago con Stripe..."
                  : "Finalizing your Stripe payment confirmation..."}
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                {locale === "es"
                  ? "Tu pago se está procesando. Actualiza en unos segundos si el estado aún aparece pendiente."
                  : "Your payment webhook is finishing up. Refresh in a few seconds if the status is still pending."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadBooking()}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-white px-4 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {locale === "es" ? "Actualizar" : "Refresh"}
          </button>
        </div>
      )}

      {/* Primary Confirmation Card */}
      <section className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-sm">
        {/* Serene Pine Forest Hero Banner */}
        <div className="bg-[#233B2E] px-6 py-9 text-white sm:px-10 sm:py-11">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#F7F4EE]">
              <CheckCircle2 className="h-4 w-4 text-[#D8E7DC]" />
              {copy.badge}
            </span>

            <button
              type="button"
              onClick={() => void handleCopyCode(booking.confirmationCode)}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wider text-white transition-colors hover:bg-white/20"
              title={locale === "es" ? "Copiar código" : "Copy code"}
            >
              <span className="text-white/75">{copy.confirmationCode}:</span>
              <span className="font-mono text-sm">{booking.confirmationCode}</span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-white/80" />
              )}
            </button>
          </div>

          <h1 className="mt-5 font-serif text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {copy.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#E4ECE6] sm:text-base">
            {copy.subtitle}
          </p>
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-10">
          {/* Mandatory SES.Hospedajes CTA Highlight */}
          <div
            className={`mb-8 rounded-2xl border p-5 sm:p-6 ${
              booking.sesCheckinCompleted
                ? "border-emerald-200 bg-emerald-50/70"
                : "border-[#B86346]/35 bg-[#FBF6F3]"
            }`}
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    booking.sesCheckinCompleted
                      ? "bg-emerald-700 text-white"
                      : "bg-[#B86346] text-white"
                  }`}
                >
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                      {booking.sesCheckinCompleted
                        ? locale === "es"
                          ? "Check-In SES.Hospedajes Completado"
                          : "SES.Hospedajes Check-In Complete"
                        : locale === "es"
                          ? "Paso Obligatorio: Registro de Viajeros (SES.Hospedajes)"
                          : "Mandatory Next Step: Pre-Arrival Check-In (SES.Hospedajes)"}
                    </h2>
                    {booking.sesCheckinCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {booking.sesGuestCount}{" "}
                        {locale === "es" ? "viajero(s)" : "traveler(s)"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A625A] sm:text-sm">
                    {booking.sesCheckinCompleted
                      ? locale === "es"
                        ? "Hemos recibido los datos de registro conforme al RD 933/2021. ¡Todo listo para una llegada sin esperas!"
                        : "We have received your traveler registration under Spanish Royal Decree 933/2021. Everything is ready for a smooth key handover."
                      : locale === "es"
                        ? "Conforme al Real Decreto 933/2021, todos los alojamientos turísticos (VUT VT-15396) deben registrar a los viajeros antes de la entrada."
                        : "Under Spanish Royal Decree 933/2021, all registered tourist dwellings (VUT VT-15396) must collect guest IDs prior to arrival."}
                  </p>
                </div>
              </div>

              {!booking.sesCheckinCompleted ? (
                <Link
                  href={`/booking/${encodeURIComponent(booking.id)}/checkin`}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#B86346] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#A2543A]"
                >
                  {copy.sesCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  href={`/booking/${encodeURIComponent(booking.id)}/checkin`}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-emerald-700/30 bg-white px-5 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                >
                  {locale === "es" ? "Ver estado del check-in" : "View Check-In Status"}
                </Link>
              )}
            </div>
          </div>

          {/* Private Digital Guest Guide CTA (Confirmed Bookings Only) */}
          {booking.status === "CONFIRMED" && guideUrl && (
            <div className="mb-8 rounded-2xl border border-[#233B2E]/20 bg-[#233B2E] p-5 text-[#F7F4EE] sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#F7F4EE]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-white">
                      {locale === "es"
                        ? "Tu Guía Digital Privada de la Casa"
                        : "Your Private Digital House Guide"}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#F7F4EE]/80 sm:text-sm">
                      {locale === "es"
                        ? "Accede ya a la contraseña Wi-Fi Starlink, indicaciones exactas de llegada, guía de la chimenea, piscina salada y nuestras playas y restaurantes favoritos."
                        : "Unlock Starlink Wi-Fi credentials, last-mile arrival directions, fireplace 101, saltwater pool notes, and our favorite local beaches & dining."}
                    </p>
                  </div>
                </div>

                <Link
                  href={guideUrl}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#F7F4EE] px-6 py-3 text-sm font-semibold text-[#233B2E] shadow-xs transition-colors hover:bg-white"
                >
                  {locale === "es" ? "Abrir Guía Digital" : "Open Guest Guide"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Stay Overview Grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#5A625A] uppercase">
                <CalendarDays className="h-4 w-4 text-[#233B2E]" />
                {t.booking.checkInLabel}
              </div>
              <p className="mt-2 font-serif text-lg font-semibold text-[#1C1E1C]">
                {formatStayDate(booking.checkIn, locale)}
              </p>
              <p className="mt-0.5 text-xs text-[#5A625A]">
                {locale === "es" ? "A partir de las 15:00" : "From 15:00"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#5A625A] uppercase">
                <CalendarDays className="h-4 w-4 text-[#233B2E]" />
                {t.booking.checkOutLabel}
              </div>
              <p className="mt-2 font-serif text-lg font-semibold text-[#1C1E1C]">
                {formatStayDate(booking.checkOut, locale)}
              </p>
              <p className="mt-0.5 text-xs text-[#5A625A]">
                {locale === "es" ? "Antes de las 11:00" : "By 11:00"} · {nightsLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4">
              <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[#5A625A] uppercase">
                <Users className="h-4 w-4 text-[#233B2E]" />
                {copy.guests}
              </div>
              <p className="mt-2 font-serif text-lg font-semibold text-[#1C1E1C]">
                {guestsLabel}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#5A625A]">
                {booking.guestName} · {booking.guestEmail}
              </p>
            </div>
          </div>

          {/* Itemized Paid Total & Refundable Deposit */}
          <div className="mt-8 grid gap-6 lg:grid-cols-5">
            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 lg:col-span-3">
              <h3 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
                {locale === "es" ? "Resumen del Pago" : "Payment Breakdown"}
              </h3>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between text-[#1C1E1C]">
                  <dt className="text-[#5A625A]">
                    {t.booking.breakdown.accommodation.replace("{nights}", nightsLabel)}
                  </dt>
                  <dd className="font-medium">
                    {formatPrice(q.directAccommodationEur, { currencyOverride: "EUR" })}
                  </dd>
                </div>

                {q.weeklyDiscountEur > 0 && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <dt>{t.booking.breakdown.weeklyDiscount}</dt>
                    <dd className="font-medium">
                      -{formatPrice(q.weeklyDiscountEur, { currencyOverride: "EUR" })}
                    </dd>
                  </div>
                )}

                {q.extraGuestTotalEur > 0 && (
                  <div className="flex items-center justify-between text-[#1C1E1C]">
                    <dt className="text-[#5A625A]">
                      {t.booking.breakdown.extraGuests.replace(
                        "{count}",
                        String(q.extraGuests)
                      )}
                    </dt>
                    <dd className="font-medium">
                      {formatPrice(q.extraGuestTotalEur, { currencyOverride: "EUR" })}
                    </dd>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#1C1E1C]">
                  <dt className="text-[#5A625A]">{t.booking.breakdown.cleaningFee}</dt>
                  <dd className="font-medium">
                    {formatPrice(q.cleaningFeeEur, { currencyOverride: "EUR" })}
                  </dd>
                </div>

                <div className="flex items-center justify-between border-t border-[#E5DFD3] pt-3 text-[#1C1E1C]">
                  <dt className="font-medium">{copy.stayTotal}</dt>
                  <dd className="font-semibold">
                    {formatPrice(q.stayTotalEur, { currencyOverride: "EUR" })}
                  </dd>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-[#EFEAE0]/75 px-3.5 py-2.5 text-[#1C1E1C]">
                  <dt className="flex items-center gap-2 font-medium text-[#233B2E]">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    {copy.depositHeld}
                  </dt>
                  <dd className="font-semibold text-[#233B2E]">
                    {formatPrice(q.securityDepositEur, { currencyOverride: "EUR" })}
                  </dd>
                </div>

                <div className="flex items-baseline justify-between border-t border-[#E5DFD3] pt-4">
                  <dt className="font-serif text-xl font-semibold text-[#1C1E1C]">
                    {copy.totalCharged}
                  </dt>
                  <dd className="font-serif text-2xl font-bold text-[#233B2E]">
                    {formatPrice(q.totalDueNowEur, { currencyOverride: "EUR" })}
                  </dd>
                </div>
              </dl>

              {/* Transparent Deposit Refund Note */}
              <div className="mt-4 rounded-xl border border-[#233B2E]/15 bg-[#F7F4EE] p-3.5 text-xs leading-relaxed text-[#5A625A]">
                <strong className="font-semibold text-[#233B2E]">
                  {locale === "es"
                    ? "Fianza reembolsable de 100 €: "
                    : "€100 Refundable Security Deposit: "}
                </strong>
                {copy.depositNote}
              </div>

              {q.savingsVsAirbnbEur > 0 && (
                <p className="mt-3 text-xs font-medium text-emerald-800">
                  ✓{" "}
                  {t.booking.breakdown.savingsCallout.replace(
                    "{amount}",
                    formatPrice(q.savingsVsAirbnbEur, { currencyOverride: "EUR" })
                  )}
                </p>
              )}
            </div>

            {/* Arrival & House Rules Summary */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-6 lg:col-span-2">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
                  {copy.nextStepsTitle}
                </h3>
                <ol className="mt-4 space-y-3 text-xs leading-relaxed text-[#5A625A]">
                  {copy.nextSteps.map((step, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#233B2E] text-[11px] font-semibold text-white">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                <div className="mt-6 border-t border-[#E5DFD3] pt-5">
                  <h4 className="text-xs font-semibold tracking-wider text-[#233B2E] uppercase">
                    {locale === "es"
                      ? "Llegada y Normas Clave"
                      : "Arrival & Key House Rules"}
                  </h4>
                  <ul className="mt-3 space-y-2 text-xs text-[#5A625A]">
                    <li className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-[#B86346]" />
                      {locale === "es"
                        ? "Entrada 15:00 · Salida 11:00"
                        : "Check-in 15:00 · Check-out 11:00"}
                    </li>
                    <li className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B86346]" />
                      <span>
                        {booking.status === "CONFIRMED"
                          ? "Av. de los Pinos 8, Urb. Costa de Madrid (Virgen de la Nueva), 28680 San Martín de Valdeiglesias, Madrid"
                          : locale === "es"
                            ? "Urb. Costa de Madrid, San Martín de Valdeiglesias (la dirección exacta aparece al confirmarse el pago)"
                            : "Urb. Costa de Madrid, San Martín de Valdeiglesias (exact address revealed once payment is confirmed)"}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#B86346]" />
                      {t.meta.vutFull}
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-4">
                <Link
                  href="/"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#233B2E]/25 bg-white px-5 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-white"
                >
                  <Home className="h-3.5 w-3.5" />
                  {copy.backHome}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function BookingSuccessPage() {
  return (
    <div className="min-h-screen bg-[#F7F4EE] font-sans text-[#1C1E1C]">
      <SubpageHeader />
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          </div>
        }
      >
        <BookingSuccessContent />
      </Suspense>
    </div>
  );
}
