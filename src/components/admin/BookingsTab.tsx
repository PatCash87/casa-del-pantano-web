"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { BookingRecord, BookingStatus, SesGuestEntry } from "@/types/booking";
import { formatDateTime, formatEur, formatShortDate } from "./types";

interface BookingsTabProps {
  bookings: BookingRecord[];
  onBookingUpdated: (updated: BookingRecord) => void;
}

type StatusFilter = "ALL" | "CONFIRMED" | "PENDING_HOLD" | "OTHER";

function statusBadgeStyle(status: BookingStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-100 text-emerald-900 border-emerald-200";
    case "PENDING_HOLD":
      return "bg-amber-100 text-amber-900 border-amber-200";
    case "CANCELLED":
      return "bg-red-100 text-red-900 border-red-200";
    case "EXPIRED":
      return "bg-[#EFEAE0] text-[#5A625A] border-[#E5DFD3]";
  }
}

function formatSesCopyText(booking: BookingRecord): string {
  const header = [
    `CASA DEL PANTANO (VUT VT-15396) — SES.HOSPEDAJES`,
    `Reservation: ${booking.confirmationCode} | Check-in: ${booking.checkIn} | Check-out: ${booking.checkOut} | Guests: ${booking.guests}`,
    `------------------------------------------------------------`,
  ];
  const entries = (booking.sesGuests ?? []).map((g, idx) =>
    [
      `Traveler #${idx + 1}: ${g.fullName} ${g.firstSurname}${g.secondSurname ? ` ${g.secondSurname}` : ""}`,
      `  Document: ${g.documentType} ${g.documentNumber}${g.documentSupportNumber ? ` (Support: ${g.documentSupportNumber})` : ""} | Issued: ${g.documentIssueDate}`,
      `  DOB: ${g.dateOfBirth} | Sex: ${g.sex} | Nationality: ${g.nationality}`,
      `  Address: ${g.address}, ${g.postalCode} ${g.city}, ${g.country}`,
      `  Contact: ${g.email} | ${g.phone}${g.relationshipToMinors ? ` | Minors rel: ${g.relationshipToMinors}` : ""}`,
    ].join("\n")
  );
  return [...header, ...entries].join("\n");
}

function escapeCsvCell(val: string | undefined): string {
  let s = val ?? "";
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadSesCsv(booking: BookingRecord) {
  const guests: SesGuestEntry[] = booking.sesGuests ?? [];
  const headers = [
    "confirmationCode",
    "checkIn",
    "checkOut",
    "fullName",
    "firstSurname",
    "secondSurname",
    "documentType",
    "documentNumber",
    "documentSupportNumber",
    "documentIssueDate",
    "dateOfBirth",
    "nationality",
    "sex",
    "address",
    "postalCode",
    "city",
    "country",
    "email",
    "phone",
    "relationshipToMinors",
  ];
  const rows = guests.map((g) =>
    [
      booking.confirmationCode,
      booking.checkIn,
      booking.checkOut,
      g.fullName,
      g.firstSurname,
      g.secondSurname,
      g.documentType,
      g.documentNumber,
      g.documentSupportNumber,
      g.documentIssueDate,
      g.dateOfBirth,
      g.nationality,
      g.sex,
      g.address,
      g.postalCode,
      g.city,
      g.country,
      g.email,
      g.phone,
      g.relationshipToMinors,
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `SES_${booking.confirmationCode}_${booking.checkIn}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BookingsTab({ bookings, onBookingUpdated }: BookingsTabProps) {
  const { locale, t } = usePreferences();
  const copy = t.admin.bookings;

  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [expandedSesId, setExpandedSesId] = useState<string | null>(null);
  const [confirmRefundId, setConfirmRefundId] = useState<string | null>(null);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [refundError, setRefundError] = useState<{
    bookingId: string;
    message: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sortedBookings = useMemo(() => {
    const filtered = bookings.filter((b) => {
      if (filter === "ALL") return true;
      if (filter === "CONFIRMED") return b.status === "CONFIRMED";
      if (filter === "PENDING_HOLD") return b.status === "PENDING_HOLD";
      return b.status === "CANCELLED" || b.status === "EXPIRED";
    });
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bookings, filter]);

  const counts = useMemo(
    () => ({
      ALL: bookings.length,
      CONFIRMED: bookings.filter((b) => b.status === "CONFIRMED").length,
      PENDING_HOLD: bookings.filter((b) => b.status === "PENDING_HOLD").length,
      OTHER: bookings.filter(
        (b) => b.status === "CANCELLED" || b.status === "EXPIRED"
      ).length,
    }),
    [bookings]
  );

  const handleRefundDeposit = async (bookingId: string) => {
    setRefundingId(bookingId);
    setRefundError(null);
    try {
      const res = await fetch("/api/admin/deposit-refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        booking?: BookingRecord;
        error?: string;
      };
      if (!res.ok || !data.booking) {
        setRefundError({
          bookingId,
          message:
            data.error ||
            (locale === "es"
              ? "No se pudo procesar la devolución de la fianza."
              : "Could not process the security deposit refund."),
        });
        return;
      }
      onBookingUpdated(data.booking);
      setConfirmRefundId(null);
    } catch {
      setRefundError({
        bookingId,
        message:
          locale === "es"
            ? "Error de conexión al devolver la fianza."
            : "Network error while refunding deposit.",
      });
    } finally {
      setRefundingId(null);
    }
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Filter Pills */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
            {copy.title}
          </h2>
          <p className="mt-1 text-xs text-[#5A625A]">
            {locale === "es"
              ? "Gestiona reservas directas y demo, revisa los datos SES.Hospedajes y devuelve fianzas de 100 € en un clic."
              : "Review direct & demo reservations, inspect SES.Hospedajes traveler IDs, and refund €100 deposits in 1 click."}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-full border border-[#E5DFD3] bg-white p-1 text-xs font-medium">
          {(
            [
              { id: "ALL", label: locale === "es" ? "Todas" : "All" },
              { id: "CONFIRMED", label: copy.statusLabels.CONFIRMED },
              { id: "PENDING_HOLD", label: copy.statusLabels.PENDING_HOLD },
              {
                id: "OTHER",
                label: locale === "es" ? "Canceladas" : "Cancelled / Expired",
              },
            ] as Array<{ id: StatusFilter; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-full px-3 py-1.5 transition-colors ${
                filter === item.id
                  ? "bg-[#233B2E] text-white"
                  : "text-[#5A625A] hover:text-[#1C1E1C]"
              }`}
            >
              {item.label}{" "}
              <span className="ml-1 opacity-75">({counts[item.id]})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {sortedBookings.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DFD3] bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEAE0] text-[#5A625A]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <p className="mt-4 font-serif text-xl text-[#1C1E1C]">{copy.empty}</p>
          <p className="mt-1 text-xs text-[#5A625A]">
            {locale === "es"
              ? "Las reservas confirmadas desde la web directa aparecerán aquí automáticamente."
              : "Reservations booked on the direct website will appear here automatically."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedBookings.map((booking) => {
            const isExpanded = expandedSesId === booking.id;
            const isConfirmingRefund = confirmRefundId === booking.id;
            const isRefunding = refundingId === booking.id;
            const canRefundDeposit =
              booking.status === "CONFIRMED" &&
              booking.depositStatus !== "REFUNDED" &&
              booking.quote.securityDepositEur > 0;
            const checkinUrl =
              typeof window !== "undefined"
                ? `${window.location.origin}/booking/${booking.id}/checkin`
                : `/booking/${booking.id}/checkin`;

            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-xs"
              >
                {/* Top Summary Strip */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    {/* Left: Code, Status, Dates & Guest */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold tracking-wide text-[#1C1E1C]">
                          {booking.confirmationCode}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeStyle(
                            booking.status
                          )}`}
                        >
                          {copy.statusLabels[booking.status]}
                        </span>
                        {booking.source === "demo" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#B86346]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#8E472F]">
                            <Sparkles className="h-3 w-3" />
                            DEMO
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            booking.sesCheckinCompleted
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          <FileCheck2 className="h-3 w-3" />
                          {booking.sesCheckinCompleted
                            ? `${copy.sesDone} (${booking.sesGuests?.length ?? 0})`
                            : copy.sesPending}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1E1C]">
                          <CalendarDays className="h-4 w-4 text-[#233B2E]" />
                          {formatShortDate(booking.checkIn, locale)} →{" "}
                          {formatShortDate(booking.checkOut, locale)}
                          <span className="font-normal text-[#5A625A]">
                            ({booking.nights}{" "}
                            {booking.nights === 1 ? "night" : "nights"})
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#5A625A]">
                          <Users className="h-4 w-4 text-[#233B2E]" />
                          {booking.guests}{" "}
                          {locale === "es" ? "huéspedes" : "guests"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A625A]">
                        <span className="font-semibold text-[#1C1E1C]">
                          {booking.guestName}
                        </span>
                        <a
                          href={`mailto:${booking.guestEmail}`}
                          className="inline-flex items-center gap-1 hover:text-[#233B2E]"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {booking.guestEmail}
                        </a>
                        <a
                          href={`tel:${booking.guestPhone}`}
                          className="inline-flex items-center gap-1 hover:text-[#233B2E]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {booking.guestPhone}
                        </a>
                      </div>

                      {booking.guestNotes && (
                        <p className="rounded-xl bg-[#F7F4EE] px-3.5 py-2 text-xs text-[#5A625A]">
                          <span className="font-semibold text-[#1C1E1C]">
                            {locale === "es" ? "Nota del huésped:" : "Guest note:"}
                          </span>{" "}
                          {booking.guestNotes}
                        </p>
                      )}
                    </div>

                    {/* Right: Money + Deposit Refund Action */}
                    <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#EFEAE0] bg-[#F7F4EE]/80 p-4 lg:min-w-[260px] lg:items-end">
                      <div className="w-full space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[#5A625A]">
                            {locale === "es" ? "Total estancia" : "Stay total"}
                          </span>
                          <span className="font-semibold text-[#1C1E1C]">
                            {formatEur(booking.quote.stayTotalEur, locale)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[#5A625A]">
                            {locale === "es" ? "Fianza" : "Deposit"}
                          </span>
                          <span
                            className={`font-semibold ${
                              booking.depositStatus === "REFUNDED"
                                ? "text-emerald-700"
                                : "text-[#233B2E]"
                            }`}
                          >
                            {formatEur(booking.quote.securityDepositEur, locale)} ·{" "}
                            {copy.depositLabels[booking.depositStatus]}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-[#E5DFD3] pt-1.5 text-sm">
                          <span className="font-medium text-[#1C1E1C]">
                            {locale === "es" ? "Total cobrado" : "Total paid"}
                          </span>
                          <span className="font-serif text-lg font-bold text-[#233B2E]">
                            {formatEur(booking.quote.totalDueNowEur, locale)}
                          </span>
                        </div>
                      </div>

                      {/* Deposit Refund Control */}
                      {booking.depositStatus === "REFUNDED" ? (
                        <div className="w-full rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            {copy.depositRefunded}
                          </div>
                          {booking.depositRefundedAt && (
                            <p className="mt-0.5 text-[11px] text-emerald-800">
                              {formatDateTime(booking.depositRefundedAt, locale)}
                            </p>
                          )}
                        </div>
                      ) : canRefundDeposit ? (
                        <div className="w-full">
                          {isConfirmingRefund ? (
                            <div className="space-y-2 rounded-xl border border-[#B86346]/40 bg-white p-3">
                              <p className="text-[11px] font-medium text-[#1C1E1C]">
                                {locale === "es"
                                  ? `¿Confirmas devolver ${formatEur(booking.quote.securityDepositEur, locale)} al huésped?`
                                  : `Confirm refunding ${formatEur(booking.quote.securityDepositEur, locale)} to ${booking.guestName}?`}
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isRefunding}
                                  onClick={() => void handleRefundDeposit(booking.id)}
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#B86346] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#A2543A] disabled:opacity-60"
                                >
                                  {isRefunding ? (
                                    <>
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                      {copy.refunding}
                                    </>
                                  ) : locale === "es" ? (
                                    "Sí, devolver"
                                  ) : (
                                    "Confirm Refund"
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isRefunding}
                                  onClick={() => setConfirmRefundId(null)}
                                  className="rounded-full border border-[#E5DFD3] px-3 py-1.5 text-xs font-medium text-[#5A625A] hover:text-[#1C1E1C]"
                                >
                                  {locale === "es" ? "Cancelar" : "Cancel"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRefundError(null);
                                setConfirmRefundId(booking.id);
                              }}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#233B2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B2F24]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {copy.refundDeposit}
                            </button>
                          )}
                        </div>
                      ) : null}

                      {refundError?.bookingId === booking.id && (
                        <p className="flex items-center gap-1.5 text-xs text-red-700">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          {refundError.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Footer Row for SES Drawer & Check-in Link */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-4 text-xs">
                    <span className="text-[#5A625A]">
                      {locale === "es" ? "Reservado el " : "Booked "}
                      {formatDateTime(booking.createdAt, locale)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {!booking.sesCheckinCompleted && booking.status === "CONFIRMED" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText(`link_${booking.id}`, checkinUrl)
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-3 py-1.5 font-medium text-[#233B2E] transition-colors hover:border-[#233B2E]"
                          >
                            {copiedId === `link_${booking.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                                {locale === "es" ? "Enlace copiado" : "Link Copied"}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                {locale === "es"
                                  ? "Copiar enlace Check-In"
                                  : "Copy Check-In Link"}
                              </>
                            )}
                          </button>
                          <a
                            href={`/booking/${encodeURIComponent(booking.id)}/checkin`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5DFD3] bg-white px-3 py-1.5 font-medium text-[#5A625A] hover:text-[#1C1E1C]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {locale === "es" ? "Abrir formulario" : "Open Form"}
                          </a>
                        </>
                      )}

                      {booking.sesCheckinCompleted &&
                        booking.sesGuests &&
                        booking.sesGuests.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSesId(isExpanded ? null : booking.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#233B2E]/25 bg-[#F7F4EE] px-3.5 py-1.5 font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-white"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {locale === "es"
                              ? `Datos SES.Hospedajes (${booking.sesGuests.length})`
                              : `View SES.Hospedajes IDs (${booking.sesGuests.length})`}
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                    </div>
                  </div>
                </div>

                {/* Expandable SES.Hospedajes Guest IDs Drawer */}
                {isExpanded && booking.sesGuests && booking.sesGuests.length > 0 && (
                  <div className="border-t border-[#E5DFD3] bg-[#F7F4EE]/90 px-5 py-5 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-[#1C1E1C]">
                          SES.Hospedajes Traveler Registry (RD 933/2021)
                        </h4>
                        {booking.sesCheckinSubmittedAt && (
                          <p className="text-xs text-[#5A625A]">
                            {locale === "es" ? "Enviado el " : "Submitted "}
                            {formatDateTime(booking.sesCheckinSubmittedAt, locale)}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyText(
                              `ses_${booking.id}`,
                              formatSesCopyText(booking)
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#233B2E] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-white"
                        >
                          {copiedId === `ses_${booking.id}` ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              {locale === "es" ? "¡Copiado!" : "Copied!"}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              {locale === "es"
                                ? "Copiar para Portal SES"
                                : "Copy for SES Portal"}
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadSesCsv(booking)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#233B2E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B2F24]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {copy.exportSes}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {booking.sesGuests.map((guest, gIdx) => (
                        <div
                          key={gIdx}
                          className="rounded-2xl border border-[#E5DFD3] bg-white p-4 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-[#EFEAE0] pb-2">
                            <span className="font-serif text-base font-semibold text-[#1C1E1C]">
                              {gIdx + 1}. {guest.fullName} {guest.firstSurname}
                              {guest.secondSurname ? ` ${guest.secondSurname}` : ""}
                            </span>
                            <span className="rounded-full bg-[#EFEAE0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#233B2E]">
                              {guest.documentType}
                            </span>
                          </div>

                          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
                            <div>
                              <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                Doc Number
                              </dt>
                              <dd className="font-mono font-semibold text-[#1C1E1C]">
                                {guest.documentNumber}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                Support / Issue
                              </dt>
                              <dd className="text-[#1C1E1C]">
                                {guest.documentSupportNumber || "—"} ·{" "}
                                {guest.documentIssueDate}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                DOB / Sex
                              </dt>
                              <dd className="text-[#1C1E1C]">
                                {guest.dateOfBirth} ({guest.sex})
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                Nationality
                              </dt>
                              <dd className="text-[#1C1E1C]">{guest.nationality}</dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                Residence Address
                              </dt>
                              <dd className="text-[#1C1E1C]">
                                {guest.address}, {guest.postalCode} {guest.city},{" "}
                                {guest.country}
                              </dd>
                            </div>
                            <div className="col-span-2">
                              <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                Contact
                              </dt>
                              <dd className="text-[#1C1E1C]">
                                {guest.email} · {guest.phone}
                              </dd>
                            </div>
                            {guest.relationshipToMinors && (
                              <div className="col-span-2">
                                <dt className="text-[10px] font-semibold text-[#5A625A] uppercase">
                                  Minors Relationship
                                </dt>
                                <dd className="text-[#1C1E1C]">
                                  {guest.relationshipToMinors}
                                </dd>
                              </div>
                            )}
                          </dl>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
