"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { calculateQuote, formatIsoDateUtc, parseIsoDateUtc } from "@/lib/pricing";
import { usePreferences } from "@/context/PreferencesContext";
import type { PricingConfig } from "@/types/booking";

export interface BookingWidgetProps {
  checkIn: string;
  checkOut: string;
  guests: number;
  onChangeCheckIn: (date: string) => void;
  onChangeCheckOut: (date: string) => void;
  onChangeGuests: (guests: number) => void;
  unavailableNights: string[];
  pricing: PricingConfig;
  airbnbSyncConfigured?: boolean;
  isLoadingAvailability?: boolean;
  onRefreshAvailability?: () => Promise<void> | void;
  onOpenInquiry: () => void;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addMonths(year: number, monthIndex: number, delta: number) {
  const dt = new Date(Date.UTC(year, monthIndex + delta, 1));
  return { year: dt.getUTCFullYear(), monthIndex: dt.getUTCMonth() };
}

function formatMonthYear(year: number, monthIndex: number, locale: "en" | "es") {
  const dt = new Date(Date.UTC(year, monthIndex, 1));
  const formatted = new Intl.DateTimeFormat(
    locale === "es" ? "es-ES" : "en-US",
    { month: "long", year: "numeric", timeZone: "UTC" },
  ).format(dt);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function formatShortDate(iso: string, locale: "en" | "es"): string {
  if (!iso) return "";
  try {
    const dt = parseIsoDateUtc(iso);
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return iso;
  }
}

function getCalendarCells(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(formatIsoDateUtc(new Date(Date.UTC(year, monthIndex, day))));
  }
  return cells;
}

export function BookingWidget({
  checkIn,
  checkOut,
  guests,
  onChangeCheckIn,
  onChangeCheckOut,
  onChangeGuests,
  unavailableNights,
  pricing,
  airbnbSyncConfigured = false,
  isLoadingAvailability = false,
  onRefreshAvailability,
  onOpenInquiry,
}: BookingWidgetProps) {
  const { locale, currency, formatPrice, t } = usePreferences();

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const initialDate = useMemo(() => {
    const base = checkIn && checkIn >= todayIso ? checkIn : todayIso;
    const [y, m] = base.split("-").map(Number);
    return { year: y, monthIndex: m - 1 };
  }, [checkIn, todayIso]);

  const [viewMonth, setViewMonth] = useState(initialDate);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  // Guest checkout details
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestNotes, setGuestNotes] = useState("");
  const [houseRulesAccepted, setHouseRulesAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Jump calendar to checkIn month when selected via Hero Quick-Search
  useEffect(() => {
    if (checkIn && /^\d{4}-\d{2}-\d{2}$/.test(checkIn)) {
      const [y, m] = checkIn.split("-").map(Number);
      setViewMonth({ year: y, monthIndex: m - 1 });
    }
  }, [checkIn]);

  const unavailableSet = useMemo(
    () => new Set(unavailableNights),
    [unavailableNights],
  );

  // Check if any STAY night in [startIso, endIso) is unavailable (supports same-day checkout/check-in turnover)
  function hasUnavailableStayNight(startIso: string, endIso: string): boolean {
    if (!startIso || !endIso || endIso <= startIso) return false;
    try {
      const cursor = parseIsoDateUtc(startIso);
      const end = parseIsoDateUtc(endIso);
      while (cursor.getTime() < end.getTime()) {
        const iso = formatIsoDateUtc(cursor);
        if (unavailableSet.has(iso)) return true;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      return false;
    } catch {
      return true;
    }
  }

  // Clear invalid range if availability updates and conflicts
  const rangeHasConflict = useMemo(() => {
    if (!checkIn || !checkOut) return false;
    return hasUnavailableStayNight(checkIn, checkOut);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkIn, checkOut, unavailableSet]);

  const quote = useMemo(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn || rangeHasConflict) {
      return null;
    }
    try {
      return calculateQuote(checkIn, checkOut, guests, pricing);
    } catch {
      return null;
    }
  }, [checkIn, checkOut, guests, pricing, rangeHasConflict]);

  // Displayed headline nightly rates
  const defaultMidweekDirectEur = Math.max(
    pricing.floorDirectRatesEur.midweekEur,
    Math.round(
      pricing.airbnbReference.midweekEur * (1 - pricing.directDiscountPct),
    ),
  );
  const displayDirectNightlyEur = quote
    ? Math.round(quote.directAccommodationEur / quote.nights)
    : defaultMidweekDirectEur;
  const displayAirbnbNightlyEur = quote
    ? Math.round(quote.airbnbAccommodationEur / quote.nights)
    : pricing.airbnbReference.midweekEur;
  const discountPctLabel = Math.round(pricing.directDiscountPct * 100);

  const calendarCells = useMemo(
    () => getCalendarCells(viewMonth.year, viewMonth.monthIndex),
    [viewMonth.year, viewMonth.monthIndex],
  );

  const weekdayHeaders =
    locale === "es"
      ? ["L", "M", "X", "J", "V", "S", "D"]
      : ["M", "T", "W", "T", "F", "S", "S"];

  const canGoPrevMonth = useMemo(() => {
    const [ty, tm] = todayIso.split("-").map(Number);
    return (
      viewMonth.year > ty ||
      (viewMonth.year === ty && viewMonth.monthIndex > tm - 1)
    );
  }, [todayIso, viewMonth.year, viewMonth.monthIndex]);

  const selectingCheckout = Boolean(checkIn && !checkOut);

  function isDateSelectable(iso: string): boolean {
    if (iso < todayIso) return false;
    if (selectingCheckout && iso > checkIn) {
      // Valid checkout date if every night in [checkIn, iso) is available (even if iso itself is booked for next guest's check-in!)
      return !hasUnavailableStayNight(checkIn, iso);
    }
    return !unavailableSet.has(iso);
  }

  function handleDayClick(iso: string) {
    setErrorMsg(null);
    if (!isDateSelectable(iso)) return;

    if (!checkIn || (checkIn && checkOut)) {
      if (unavailableSet.has(iso)) return;
      onChangeCheckIn(iso);
      onChangeCheckOut("");
      return;
    }

    // checkIn is set and checkOut is empty
    if (iso <= checkIn) {
      if (unavailableSet.has(iso)) return;
      onChangeCheckIn(iso);
      onChangeCheckOut("");
      return;
    }

    if (hasUnavailableStayNight(checkIn, iso)) {
      if (!unavailableSet.has(iso)) {
        onChangeCheckIn(iso);
        onChangeCheckOut("");
      }
      return;
    }

    onChangeCheckOut(iso);
  }

  async function handleReserve(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setErrorMsg(t.booking.errors.selectDates);
      return;
    }
    if (rangeHasConflict) {
      setErrorMsg(t.booking.errors.unavailableDates);
      return;
    }
    if (!quote) {
      setErrorMsg(t.booking.errors.selectDates);
      return;
    }
    if (!quote.meetsMinNights) {
      setErrorMsg(
        t.booking.errors.minNights.replace(
          "{nights}",
          String(quote.minNightsRequired),
        ),
      );
      return;
    }
    if (
      guestName.trim().length < 2 ||
      !guestEmail.trim().includes("@") ||
      guestPhone.trim().length < 6
    ) {
      setErrorMsg(t.booking.errors.missingFields);
      return;
    }
    if (!houseRulesAccepted) {
      setErrorMsg(t.booking.errors.acceptHouseRules);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkIn,
          checkOut,
          guests,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          guestPhone: guestPhone.trim(),
          guestNotes: guestNotes.trim() || undefined,
          locale,
          displayCurrency: currency,
          houseRulesAccepted: true,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        checkoutUrl?: string;
        error?: string;
        code?: string;
      } | null;

      if (!res.ok || !data?.checkoutUrl) {
        if (data?.code === "DATES_UNAVAILABLE") {
          await onRefreshAvailability?.();
          setErrorMsg(t.booking.errors.unavailableDates);
        } else {
          setErrorMsg(data?.error || t.booking.errors.generic);
        }
        setSubmitting(false);
        return;
      }

      window.location.href = data.checkoutUrl;
    } catch {
      setErrorMsg(t.booking.errors.generic);
      setSubmitting(false);
    }
  }

  const reserveLabel =
    locale === "es" ? "Reservar al Instante" : "Reserve Instantly";
  const savePillLabel =
    locale === "es"
      ? `Ahorra ${discountPctLabel}% Directo`
      : `Save ${discountPctLabel}% Direct`;
  const onAirbnbLabel = locale === "es" ? "en Airbnb" : "on Airbnb";

  return (
    <aside
      id="book"
      aria-label={t.booking.title}
      className="scroll-mt-24 rounded-[24px] border border-[#E5DFD3] bg-white p-5 shadow-[0_24px_60px_-20px_rgba(28,30,28,0.12)] sm:p-7 lg:sticky lg:top-24"
    >
      {/* Rate Header matching Booking Mockup */}
      <div className="border-b border-[#E5DFD3] pb-5">
        <div className="flex items-baseline gap-1.5">
          <span className="font-serif text-[38px] font-semibold leading-none tracking-[-0.01em] text-[#1C1E1C]">
            {formatPrice(displayDirectNightlyEur)}
          </span>
          <span className="text-sm font-medium text-[#5A625A]">
            {t.booking.perNight}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#5A625A]">
            <span className="line-through opacity-80">
              {formatPrice(displayAirbnbNightlyEur)} {onAirbnbLabel}
            </span>
          </p>
          <span className="inline-flex items-center rounded-full bg-[#B86346] px-3 py-1 text-[11px] font-semibold tracking-wide text-white">
            {savePillLabel}
          </span>
        </div>
      </div>

      {/* Selected Dates Summary Pills */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/70 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
            {t.booking.checkInLabel}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-[#1C1E1C]">
            {checkIn ? formatShortDate(checkIn, locale) : t.booking.selectDate}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/70 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
            {t.booking.checkOutLabel}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-[#1C1E1C]">
            {checkOut
              ? formatShortDate(checkOut, locale)
              : t.booking.selectDate}
          </p>
        </div>
      </div>

      {/* Interactive Calendar */}
      <div className="mt-5">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            disabled={!canGoPrevMonth}
            onClick={() =>
              setViewMonth((curr) =>
                addMonths(curr.year, curr.monthIndex, -1),
              )
            }
            aria-label={locale === "es" ? "Mes anterior" : "Previous month"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD3] text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <p className="text-sm font-semibold tracking-wide text-[#1C1E1C]">
            {formatMonthYear(viewMonth.year, viewMonth.monthIndex, locale)}
          </p>

          <button
            type="button"
            onClick={() =>
              setViewMonth((curr) =>
                addMonths(curr.year, curr.monthIndex, 1),
              )
            }
            aria-label={locale === "es" ? "Mes siguiente" : "Next month"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD3] text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#5A625A]">
          {weekdayHeaders.map((day, idx) => (
            <div key={`${day}-${idx}`} className="py-1.5">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div
          className="mt-1 grid grid-cols-7 gap-y-1 text-center"
          onMouseLeave={() => setHoveredDate(null)}
        >
          {calendarCells.map((iso, idx) => {
            if (!iso) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const dayNumber = Number(iso.slice(8, 10));
            const isPast = iso < todayIso;
            const isUnavailableNight = unavailableSet.has(iso);
            const selectable = isDateSelectable(iso);
            const isTurnoverCheckout =
              selectingCheckout &&
              iso > checkIn &&
              isUnavailableNight &&
              selectable;

            const isStart = Boolean(checkIn && iso === checkIn);
            const isEnd = Boolean(checkOut && iso === checkOut);
            const isInRange = Boolean(
              checkIn && checkOut && iso > checkIn && iso < checkOut,
            );

            // Soft preview while hovering checkout date
            const isHoverInRange = Boolean(
              selectingCheckout &&
                hoveredDate &&
                hoveredDate > checkIn &&
                iso > checkIn &&
                iso <= hoveredDate &&
                !hasUnavailableStayNight(checkIn, hoveredDate),
            );

            let cellClasses =
              "relative mx-auto flex h-9 w-full items-center justify-center text-[13px] font-medium transition-colors ";

            if (isStart && isEnd) {
              cellClasses += "cal-day-selected-single font-semibold";
            } else if (isStart && checkOut) {
              cellClasses += "cal-day-selected-start font-semibold";
            } else if (isStart) {
              cellClasses += "cal-day-selected-single font-semibold";
            } else if (isEnd) {
              cellClasses += "cal-day-selected-end font-semibold";
            } else if (isInRange) {
              cellClasses += "cal-day-in-range";
            } else if (isHoverInRange) {
              cellClasses +=
                "bg-[#233B2E]/15 text-[#233B2E] font-semibold " +
                (iso === hoveredDate ? "rounded-r-full" : "");
            } else if (isTurnoverCheckout) {
              cellClasses +=
                "rounded-full border border-dashed border-[#233B2E]/50 bg-[#EFEAE0]/60 text-[#1C1E1C] hover:bg-[#233B2E] hover:text-[#F7F4EE]";
            } else if (isPast) {
              cellClasses += "cursor-not-allowed text-[#C2BEB5]";
            } else if (isUnavailableNight) {
              cellClasses += "cal-day-unavailable cursor-not-allowed rounded-full mx-0.5";
            } else {
              cellClasses +=
                "rounded-full text-[#1C1E1C] hover:bg-[#EFEAE0] cursor-pointer";
            }

            return (
              <button
                key={iso}
                type="button"
                disabled={!selectable}
                onClick={() => handleDayClick(iso)}
                onMouseEnter={() => {
                  if (selectingCheckout && selectable && iso > checkIn) {
                    setHoveredDate(iso);
                  }
                }}
                title={
                  isTurnoverCheckout
                    ? locale === "es"
                      ? "Salida disponible (hasta las 11:00)"
                      : "Check-out available (by 11:00)"
                    : undefined
                }
                aria-label={`${formatShortDate(iso, locale)}${
                  isUnavailableNight && !isTurnoverCheckout
                    ? ` - ${t.booking.calendarLegend.unavailable}`
                    : ""
                }`}
                aria-pressed={isStart || isEnd || isInRange}
                className={cellClasses}
              >
                <span>{dayNumber}</span>
              </button>
            );
          })}
        </div>

        {/* Calendar Legend & Clear Dates */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD3]/70 pt-3 text-[11px] text-[#5A625A]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#233B2E]" />
              {t.booking.calendarLegend.selected}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#CFC7B8] bg-[#EFEAE0]" />
              {t.booking.calendarLegend.unavailable}
            </span>
          </div>

          {(checkIn || checkOut) && (
            <button
              type="button"
              onClick={() => {
                onChangeCheckIn("");
                onChangeCheckOut("");
                setErrorMsg(null);
              }}
              className="font-semibold text-[#233B2E] underline-offset-2 hover:underline"
            >
              {t.booking.clearDates}
            </button>
          )}
        </div>

        {/* Live Sync Indicator */}
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#5A625A]">
          <RefreshCw
            className={`h-3 w-3 text-[#233B2E] ${
              isLoadingAvailability ? "animate-spin" : ""
            }`}
          />
          <span>
            {airbnbSyncConfigured
              ? t.booking.calendarSyncNote
              : locale === "es"
                ? "Disponibilidad directa actualizada al instante"
                : "Real-time direct availability calendar"}
          </span>
        </div>
      </div>

      {/* Guest Selector */}
      <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE]/65 px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-[#1C1E1C]">
            {t.booking.guestsLabel}
          </p>
          <p className="text-[11px] text-[#5A625A]">
            {guests > pricing.baseIncludedGuests
              ? locale === "es"
                ? `+${formatPrice(pricing.extraGuestFeePerNightEur)}/noche por huésped extra (> ${pricing.baseIncludedGuests})`
                : `+${formatPrice(pricing.extraGuestFeePerNightEur)}/night per guest above ${pricing.baseIncludedGuests}`
              : locale === "es"
                ? `Hasta ${pricing.maxGuests} huéspedes (base ${pricing.baseIncludedGuests} incluidos)`
                : `Up to ${pricing.maxGuests} guests (${pricing.baseIncludedGuests} included)`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={guests <= 1}
            onClick={() => onChangeGuests(Math.max(1, guests - 1))}
            aria-label={locale === "es" ? "Menos huéspedes" : "Decrease guests"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#1C1E1C] transition-colors hover:border-[#233B2E] disabled:opacity-35"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center text-sm font-semibold text-[#1C1E1C]">
            {guests}
          </span>
          <button
            type="button"
            disabled={guests >= pricing.maxGuests}
            onClick={() =>
              onChangeGuests(Math.min(pricing.maxGuests, guests + 1))
            }
            aria-label={locale === "es" ? "Más huéspedes" : "Increase guests"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#1C1E1C] transition-colors hover:border-[#233B2E] disabled:opacity-35"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Conflict or Minimum Nights Warning */}
      {rangeHasConflict && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B86346]/35 bg-[#F3E4DE] px-3.5 py-2.5 text-xs text-[#8E432B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.booking.errors.unavailableDates}</span>
        </div>
      )}

      {quote && !quote.meetsMinNights && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B86346]/35 bg-[#F3E4DE] px-3.5 py-2.5 text-xs text-[#8E432B]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {t.booking.minStayNotice.replace(
              "{nights}",
              String(quote.minNightsRequired),
            )}
          </span>
        </div>
      )}

      {/* Live Itemized Price Breakdown */}
      {quote && (
        <div className="animate-fade-soft mt-5 space-y-2.5 border-t border-[#E5DFD3] pt-4 text-[13.5px]">
          <div className="flex items-center justify-between text-[#1C1E1C]">
            <span>
              {t.booking.breakdown.accommodation.replace(
                "{nights}",
                `${quote.nights} ${
                  quote.nights === 1
                    ? t.booking.nightSingular
                    : t.booking.nightPlural
                }`,
              )}
            </span>
            <span className="font-medium">
              {formatPrice(quote.directAccommodationEur)}
            </span>
          </div>

          {quote.weeklyDiscountEur > 0 && (
            <div className="flex items-center justify-between text-[#233B2E]">
              <span>
                {t.booking.breakdown.weeklyDiscount} (
                {Math.round(pricing.weeklyDiscountPct * 100)}%)
              </span>
              <span className="font-medium">
                −{formatPrice(quote.weeklyDiscountEur)}
              </span>
            </div>
          )}

          {quote.extraGuestTotalEur > 0 && (
            <div className="flex items-center justify-between text-[#1C1E1C]">
              <span>
                {t.booking.breakdown.extraGuests.replace(
                  "{count}",
                  String(quote.extraGuests),
                )}
              </span>
              <span className="font-medium">
                {formatPrice(quote.extraGuestTotalEur)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[#1C1E1C]">
            <span>{t.booking.breakdown.cleaningFee}</span>
            <span className="font-medium">
              {formatPrice(quote.cleaningFeeEur)}
            </span>
          </div>

          {/* Transparent Direct Savings Callout */}
          {quote.savingsVsAirbnbEur > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-[#F3E4DE]/70 px-3 py-2 text-xs font-semibold text-[#9C4A2F]">
              <span>
                {locale === "es"
                  ? `Ahorro directo (−${discountPctLabel}% vs Airbnb)`
                  : `Direct savings (−${discountPctLabel}% vs Airbnb)`}
              </span>
              <span>−{formatPrice(quote.savingsVsAirbnbEur)}</span>
            </div>
          )}

          {/* Stay Subtotal */}
          <div className="flex items-center justify-between border-t border-[#E5DFD3] pt-2.5 text-sm font-semibold text-[#1C1E1C]">
            <span>{t.booking.breakdown.stayTotal}</span>
            <span>{formatPrice(quote.stayTotalEur)}</span>
          </div>

          {/* €100 Refundable Security Deposit */}
          <div className="rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/80 px-3 py-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#1C1E1C]">
              <span>{t.booking.breakdown.depositLabel}</span>
              <span>{formatPrice(quote.securityDepositEur)}</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#5A625A]">
              {locale === "es"
                ? "Fianza de 100 € devuelta automáticamente en un máximo de 48 h tras la salida."
                : "€100 refundable deposit returned automatically within 48h post-checkout."}
            </p>
          </div>

          {/* Total Due Now */}
          <div className="flex items-baseline justify-between border-t border-[#1C1E1C]/15 pt-3">
            <span className="text-sm font-bold text-[#1C1E1C]">
              {t.booking.breakdown.totalDueNow}
            </span>
            <span className="font-serif text-2xl font-bold text-[#1C1E1C]">
              {formatPrice(quote.totalDueNowEur)}
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-[#5A625A]">
            {t.booking.breakdown.ivaExemptNote}
          </p>

          {currency !== "EUR" && (
            <p className="rounded-lg bg-[#EFEAE0]/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-[#5A625A]">
              {t.booking.breakdown.currencyReferenceNote.replace(
                "{currency}",
                currency,
              )}{" "}
              <strong className="text-[#1C1E1C]">
                ({formatPrice(quote.totalDueNowEur, { currencyOverride: "EUR" })})
              </strong>
            </p>
          )}
        </div>
      )}

      {/* Checkout Form */}
      <form onSubmit={handleReserve} className="mt-5 space-y-3.5">
        {quote && quote.meetsMinNights && (
          <div className="animate-fade-soft space-y-3 border-t border-[#E5DFD3] pt-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
              {t.booking.guestForm.title}
            </p>

            <div>
              <label className="sr-only">{t.booking.guestForm.fullName}</label>
              <input
                type="text"
                required
                autoComplete="name"
                placeholder={`${t.booking.guestForm.fullName} *`}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/45 px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#8A8E86] focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
              />
            </div>

            <div>
              <label className="sr-only">{t.booking.guestForm.email}</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder={`${t.booking.guestForm.email} *`}
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/45 px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#8A8E86] focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
              />
            </div>

            <div>
              <label className="sr-only">{t.booking.guestForm.phone}</label>
              <input
                type="tel"
                required
                autoComplete="tel"
                placeholder={`${t.booking.guestForm.phone} *`}
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/45 px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#8A8E86] focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
              />
            </div>

            <div>
              <label className="sr-only">{t.booking.guestForm.notes}</label>
              <textarea
                rows={2}
                placeholder={t.booking.guestForm.notesPlaceholder}
                value={guestNotes}
                onChange={(e) => setGuestNotes(e.target.value)}
                className="w-full resize-none rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/45 px-3.5 py-2 text-xs text-[#1C1E1C] placeholder:text-[#8A8E86] focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
              />
            </div>

            {/* Required House Rules Acceptance Checkbox */}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/60 p-3 text-[11.5px] leading-relaxed text-[#5A625A]">
              <input
                type="checkbox"
                checked={houseRulesAccepted}
                onChange={(e) => setHouseRulesAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CFC7B8] accent-[#233B2E]"
              />
              <span>
                {t.booking.houseRulesCheckbox}{" "}
                <Link
                  href="/legal"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#233B2E] underline underline-offset-2"
                >
                  {locale === "es" ? "Ver normas y aviso legal" : "Read full terms"}
                </Link>
              </span>
            </label>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#B86346]/35 bg-[#F3E4DE] px-3.5 py-2.5 text-xs font-medium text-[#8E432B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Reserve Instantly CTA */}
        <button
          type="submit"
          disabled={submitting || !quote || !quote.meetsMinNights}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#233B2E] px-5 py-3.5 text-sm font-semibold tracking-[0.02em] text-[#F7F4EE] shadow-sm transition-all hover:bg-[#192C22] disabled:cursor-not-allowed disabled:bg-[#233B2E]/50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.booking.ctaLoading}</span>
            </>
          ) : !quote ? (
            <>
              <CalendarCheck className="h-4 w-4" />
              <span>{t.booking.ctaSelectDates}</span>
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span>{reserveLabel}</span>
            </>
          )}
        </button>

        {/* Payment Method Badges Strip matching Mockup */}
        <div
          aria-label="Accepted payment methods"
          className="flex flex-wrap items-center justify-center gap-1.5 pt-1"
        >
          <span className="inline-flex h-7 items-center rounded-md border border-[#E5DFD3] bg-[#F7F4EE]/60 px-2.5 text-[11px] font-semibold tracking-tight text-[#1C1E1C]">
             Pay
          </span>
          <span className="inline-flex h-7 items-center rounded-md border border-[#E5DFD3] bg-[#F7F4EE]/60 px-2.5 text-[11px] font-semibold text-[#1C1E1C]">
            <span className="text-[#4285F4]">G</span>&nbsp;Pay
          </span>
          <span className="inline-flex h-7 items-center rounded-md border border-[#E5DFD3] bg-[#F7F4EE]/60 px-2.5 text-[11px] font-extrabold italic tracking-wider text-[#1A1F71]">
            VISA
          </span>
          <span className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E5DFD3] bg-[#F7F4EE]/60 px-2 text-[10px] font-semibold text-[#1C1E1C]">
            <span className="inline-flex">
              <span className="h-3 w-3 rounded-full bg-[#EB001B]" />
              <span className="-ml-1.5 h-3 w-3 rounded-full bg-[#F79E1B]/90" />
            </span>
          </span>
          <span className="inline-flex h-7 items-center rounded-md border border-[#E5DFD3] bg-[#F7F4EE]/60 px-2.5 text-[11px] font-bold tracking-tight text-[#05A8AA]">
            bizum
          </span>
        </div>

        {/* Free Cancellation Micro-Trust Pill */}
        <div className="flex items-center justify-center gap-1.5 text-[11.5px] text-[#5A625A]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#233B2E]" />
          <span>{t.booking.cancellationPill}</span>
        </div>

        {/* Secondary Ask a Question Button */}
        <button
          type="button"
          onClick={onOpenInquiry}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#CFC7B8] bg-white px-5 py-3 text-sm font-medium text-[#1C1E1C] transition-colors hover:border-[#233B2E] hover:bg-[#F7F4EE]"
        >
          <MessageCircle className="h-4 w-4 text-[#233B2E]" />
          <span>{t.inquiry.triggerButton}</span>
        </button>
      </form>
    </aside>
  );
}
