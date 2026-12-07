"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CalendarOff,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { BookingRecord, OwnerBlock } from "@/types/booking";
import {
  formatDateTime,
  formatShortDate,
  type AdminAirbnbSyncStatus,
} from "./types";

interface BlocksTabProps {
  bookings: BookingRecord[];
  ownerBlocks: OwnerBlock[];
  airbnbSync: AdminAirbnbSyncStatus;
  icalExportUrl: string;
  onBlockAdded: (block: OwnerBlock) => void;
  onBlockDeleted: (blockId: string) => void;
  onRefreshAirbnb: () => Promise<void>;
}

interface CalendarDayEvent {
  type: "direct" | "airbnb" | "owner";
  label: string;
  sublabel: string;
}

function toIsoDateLocal(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDateLocal(now.getFullYear(), now.getMonth(), now.getDate());
}

function buildMonthGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startOffset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toIsoDateLocal(year, monthIndex, d));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function nightsBetween(startIso: string, endIso: string): number {
  const start = Date.parse(`${startIso}T00:00:00Z`);
  const end = Date.parse(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function BlocksTab({
  bookings,
  ownerBlocks,
  airbnbSync,
  icalExportUrl,
  onBlockAdded,
  onBlockDeleted,
  onRefreshAirbnb,
}: BlocksTabProps) {
  const { locale, t } = usePreferences();
  const copy = t.admin.calendar;

  const todayIso = useMemo(() => getTodayIso(), []);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedIcal, setCopiedIcal] = useState(false);
  const [refreshingAirbnb, setRefreshingAirbnb] = useState(false);

  const resolvedIcalUrl = useMemo(() => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/api/ical/export.ics`;
    }
    return icalExportUrl;
  }, [icalExportUrl]);

  const sortedBlocks = useMemo(
    () => [...ownerBlocks].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [ownerBlocks]
  );

  const sortedAirbnbEvents = useMemo(
    () =>
      [...airbnbSync.events].sort((a, b) =>
        a.startDate.localeCompare(b.startDate)
      ),
    [airbnbSync.events]
  );

  const activeBookings = useMemo(
    () =>
      bookings.filter(
        (b) => b.status === "CONFIRMED" || b.status === "PENDING_HOLD"
      ),
    [bookings]
  );

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarDayEvent[]>();
    const addEvent = (iso: string, ev: CalendarDayEvent) => {
      const list = map.get(iso);
      if (list) list.push(ev);
      else map.set(iso, [ev]);
    };

    for (const iso of monthCells) {
      if (!iso) continue;

      for (const b of activeBookings) {
        if (b.checkIn <= iso && iso < b.checkOut) {
          addEvent(iso, {
            type: "direct",
            label: `${b.guestName} (${b.confirmationCode})`,
            sublabel: `${formatShortDate(b.checkIn, locale)} → ${formatShortDate(b.checkOut, locale)} · ${b.guests} ${locale === "es" ? "huésp." : "guests"} · ${b.status === "PENDING_HOLD" ? (locale === "es" ? "Retención" : "Hold") : locale === "es" ? "Directa" : "Direct"}`,
          });
        }
      }

      for (const ev of airbnbSync.events) {
        if (ev.startDate <= iso && iso < ev.endDate) {
          addEvent(iso, {
            type: "airbnb",
            label: ev.summary || "Airbnb",
            sublabel: `${formatShortDate(ev.startDate, locale)} → ${formatShortDate(ev.endDate, locale)} · Airbnb iCal`,
          });
        }
      }

      for (const blk of ownerBlocks) {
        if (blk.startDate <= iso && iso < blk.endDate) {
          addEvent(iso, {
            type: "owner",
            label: blk.reason,
            sublabel: `${formatShortDate(blk.startDate, locale)} → ${formatShortDate(blk.endDate, locale)} · ${locale === "es" ? "Bloqueo familiar" : "Owner block"}`,
          });
        }
      }
    }

    return map;
  }, [monthCells, activeBookings, airbnbSync.events, ownerBlocks, locale]);

  const monthTitle = useMemo(() => {
    const dt = new Date(Date.UTC(viewYear, viewMonth, 1));
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  }, [viewYear, viewMonth, locale]);

  const weekdayHeaders =
    locale === "es"
      ? ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(todayIso);
  };

  const selectedDayEvents = selectedDay ? eventsByDay.get(selectedDay) ?? [] : [];

  const handleCopyIcal = async () => {
    try {
      await navigator.clipboard.writeText(resolvedIcalUrl);
      setCopiedIcal(true);
      setTimeout(() => setCopiedIcal(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleRefreshAirbnb = async () => {
    setRefreshingAirbnb(true);
    try {
      await onRefreshAirbnb();
    } finally {
      setRefreshingAirbnb(false);
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!startDate || !endDate) {
      setFormError(
        locale === "es"
          ? "Selecciona fecha de inicio y fecha de fin."
          : "Please choose both start and end dates."
      );
      return;
    }

    if (endDate <= startDate) {
      setFormError(
        locale === "es"
          ? "La fecha de fin debe ser posterior a la fecha de inicio."
          : "End date must be after start date."
      );
      return;
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setFormError(
        locale === "es"
          ? "Indica un motivo (ej. Uso familiar, mantenimiento)."
          : "Please enter a reason (e.g. Family holiday, pool servicing)."
      );
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate,
          endDate,
          reason: trimmedReason,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        block?: OwnerBlock;
        error?: string;
      };
      if (!res.ok || !data.block) {
        setFormError(
          data.error ||
            (locale === "es"
              ? "No se pudo guardar el bloqueo."
              : "Could not create owner block.")
        );
        return;
      }

      onBlockAdded(data.block);
      setStartDate("");
      setEndDate("");
      setReason("");
      setFormSuccess(
        locale === "es"
          ? "Bloqueo añadido. Las fechas ya están bloqueadas en la web y en el feed iCal."
          : "Dates blocked. Availability and the outbound Airbnb iCal feed have been updated."
      );
    } catch {
      setFormError(
        locale === "es"
          ? "Error de conexión al crear el bloqueo."
          : "Network error while creating block."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBlock = async (id: string) => {
    setDeletingId(id);
    setFormError(null);
    try {
      const res = await fetch(
        `/api/admin/blocks?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setFormError(
          data.error ||
            (locale === "es"
              ? "No se pudo eliminar el bloqueo."
              : "Could not delete owner block.")
        );
        return;
      }
      onBlockDeleted(id);
    } catch {
      setFormError(
        locale === "es"
          ? "Error de conexión al eliminar el bloqueo."
          : "Network error while removing block."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
          {copy.title}
        </h2>
        <p className="mt-1 text-xs text-[#5A625A]">
          {locale === "es"
            ? "Bloquea fechas para uso familiar o mantenimiento y gestiona la sincronización bidireccional con Airbnb."
            : "Block personal family dates or maintenance windows and manage your two-way Airbnb iCal synchronization."}
        </p>
      </div>

      {/* Unified Availability Month Calendar */}
      <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE0] pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {locale === "es"
                ? "Calendario Unificado de Ocupación"
                : "Unified Occupancy Calendar"}
            </h3>
            <p className="mt-0.5 text-xs text-[#5A625A]">
              {locale === "es"
                ? "Reservas directas, fechas sincronizadas de Airbnb y bloqueos familiares en una sola vista."
                : "Direct bookings, Airbnb-synced stays, and owner family blocks on one calendar."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label={locale === "es" ? "Mes anterior" : "Previous month"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D1C4] text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[140px] text-center text-sm font-semibold capitalize text-[#1C1E1C]">
              {monthTitle}
            </span>
            <button
              type="button"
              onClick={goToNextMonth}
              aria-label={locale === "es" ? "Mes siguiente" : "Next month"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D1C4] text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToToday}
              className="ml-1 rounded-full border border-[#D8D1C4] px-3 py-1 text-xs font-medium text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
            >
              {locale === "es" ? "Hoy" : "Today"}
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#5A625A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#233B2E]" />
            {locale === "es" ? "Reserva Directa" : "Direct Booking"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B86346]" />
            {locale === "es" ? "Airbnb (iCal)" : "Airbnb (iCal)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            {locale === "es" ? "Bloqueo Familiar / Propietario" : "Family / Owner Block"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#D8D1C4] bg-white" />
            {locale === "es" ? "Disponible" : "Available"}
          </span>
        </div>

        {/* Month Grid */}
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
          {weekdayHeaders.map((day) => (
            <div
              key={day}
              className="py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5A625A]"
            >
              {day}
            </div>
          ))}

          {monthCells.map((iso, idx) => {
            if (!iso) {
              return <div key={`empty-${idx}`} className="min-h-[62px]" />;
            }

            const dayNum = Number(iso.slice(8, 10));
            const dayEvents = eventsByDay.get(iso) ?? [];
            const hasDirect = dayEvents.some((e) => e.type === "direct");
            const hasAirbnb = dayEvents.some((e) => e.type === "airbnb");
            const hasOwner = dayEvents.some((e) => e.type === "owner");
            const isToday = iso === todayIso;
            const isSelected = iso === selectedDay;
            const isPast = iso < todayIso;

            let bgClass = "bg-[#F7F4EE]/55 hover:bg-[#EFEAE0]";
            if (hasDirect) {
              bgClass = "bg-[#233B2E]/12 hover:bg-[#233B2E]/18 border-[#233B2E]/30";
            } else if (hasAirbnb) {
              bgClass = "bg-[#B86346]/12 hover:bg-[#B86346]/18 border-[#B86346]/30";
            } else if (hasOwner) {
              bgClass = "bg-amber-50 hover:bg-amber-100/80 border-amber-300/70";
            }

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDay(iso)}
                className={`flex min-h-[62px] flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-all ${bgClass} ${
                  isSelected
                    ? "ring-2 ring-[#233B2E] ring-offset-1"
                    : "border-[#E5DFD3]"
                } ${isPast && dayEvents.length === 0 ? "opacity-55" : ""}`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? "bg-[#233B2E] text-white"
                        : "text-[#1C1E1C]"
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="flex items-center gap-0.5">
                      {hasDirect && (
                        <span className="h-2 w-2 rounded-full bg-[#233B2E]" />
                      )}
                      {hasAirbnb && (
                        <span className="h-2 w-2 rounded-full bg-[#B86346]" />
                      )}
                      {hasOwner && (
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                      )}
                    </span>
                  )}
                </div>

                {dayEvents.length > 0 && (
                  <p className="mt-1 line-clamp-1 w-full truncate text-[10px] font-medium text-[#1C1E1C]">
                    {dayEvents[0].label}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Date Detail Drawer */}
        {selectedDay && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#233B2E]">
                {formatShortDate(selectedDay, locale)}
              </p>
              {selectedDayEvents.length === 0 ? (
                <p className="text-xs text-[#5A625A]">
                  {locale === "es"
                    ? "Fecha disponible para reservas directas y Airbnb."
                    : "Open date — available for direct bookings and Airbnb."}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {selectedDayEvents.map((ev, i) => (
                    <li key={`${ev.type}-${i}`} className="flex items-center gap-2 text-xs">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          ev.type === "direct"
                            ? "bg-[#233B2E]"
                            : ev.type === "airbnb"
                              ? "bg-[#B86346]"
                              : "bg-amber-500"
                        }`}
                      />
                      <span className="font-semibold text-[#1C1E1C]">
                        {ev.label}
                      </span>
                      <span className="text-[#5A625A]">— {ev.sublabel}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedDay >= todayIso && (
              <button
                type="button"
                onClick={() => {
                  setStartDate(selectedDay);
                  if (!endDate || endDate <= selectedDay) {
                    const dt = new Date(`${selectedDay}T00:00:00Z`);
                    dt.setUTCDate(dt.getUTCDate() + 2);
                    setEndDate(dt.toISOString().slice(0, 10));
                  }
                }}
                className="shrink-0 rounded-full border border-[#233B2E]/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-white"
              >
                {locale === "es"
                  ? "Bloquear desde esta fecha"
                  : "Block from this date"}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Airbnb Two-Way iCal Sync Card */}
      <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE0] pb-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#233B2E] text-white">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Sincronización Bidireccional iCal con Airbnb"
                  : "Airbnb Two-Way iCal Sync"}
              </h3>
              <p className="mt-0.5 text-xs text-[#5A625A]">
                {locale === "es"
                  ? "Evita dobles reservas compartiendo automáticamente tus reservas directas y bloqueos con Airbnb."
                  : "Prevent double bookings by syncing direct stays and owner blocks automatically with Airbnb."}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshingAirbnb}
            onClick={() => void handleRefreshAirbnb()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#233B2E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B2F24] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshingAirbnb ? "animate-spin" : ""}`}
            />
            {refreshingAirbnb
              ? locale === "es"
                ? "Sincronizando..."
                : "Refreshing..."
              : locale === "es"
                ? "Actualizar Calendario Airbnb Ahora"
                : "Refresh Airbnb Calendar Now"}
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {/* Outbound Export URL */}
          <div className="rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4">
            <span className="text-[11px] font-semibold tracking-wider text-[#233B2E] uppercase">
              {copy.icalExportTitle}
            </span>
            <p className="mt-1 text-xs text-[#5A625A]">
              {locale === "es"
                ? "Pega esta URL en Airbnb → Calendario → Disponibilidad → Conectar calendarios → Importar calendario."
                : "Paste this URL into Airbnb → Calendar → Availability → Connect Calendars → Import Calendar."}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={resolvedIcalUrl}
                aria-label="Outbound iCal export URL"
                className="min-w-0 flex-1 rounded-xl border border-[#D8D1C4] bg-white px-3 py-2 font-mono text-xs text-[#1C1E1C] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCopyIcal()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#233B2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B2F24]"
              >
                {copiedIcal ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    {copy.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {copy.copyUrl}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Inbound Airbnb Status */}
          <div className="rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-[#233B2E] uppercase">
                {copy.airbnbSyncTitle}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  airbnbSync.configured && !airbnbSync.error
                    ? "bg-emerald-100 text-emerald-900"
                    : airbnbSync.error
                      ? "bg-red-100 text-red-900"
                      : "bg-amber-100 text-amber-900"
                }`}
              >
                {airbnbSync.configured && !airbnbSync.error
                  ? copy.configured
                  : airbnbSync.error
                    ? locale === "es"
                      ? "Error de sincronización"
                      : "Sync Error"
                    : copy.notConfigured}
              </span>
            </div>

            <div className="mt-3 space-y-1 text-xs text-[#5A625A]">
              <p>
                <strong className="text-[#1C1E1C]">
                  {airbnbSync.eventCount}
                </strong>{" "}
                {locale === "es"
                  ? "bloqueo(s) / reserva(s) importados de Airbnb"
                  : "Airbnb reservation / block range(s) imported"}
              </p>
              {airbnbSync.lastSyncedAt && (
                <p>
                  {locale === "es" ? "Última sincronización: " : "Last synced: "}
                  <span className="font-medium text-[#1C1E1C]">
                    {formatDateTime(airbnbSync.lastSyncedAt, locale)}
                  </span>
                </p>
              )}
              {airbnbSync.error && (
                <p className="text-red-700">{airbnbSync.error}</p>
              )}
            </div>

            {sortedAirbnbEvents.length > 0 && (
              <div className="mt-3 max-h-28 space-y-1 overflow-y-auto border-t border-[#E5DFD3] pt-2.5 text-[11px]">
                {sortedAirbnbEvents.slice(0, 8).map((ev) => (
                  <div
                    key={ev.uid}
                    className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5"
                  >
                    <span className="font-medium text-[#1C1E1C]">
                      {formatShortDate(ev.startDate, locale)} →{" "}
                      {formatShortDate(ev.endDate, locale)}
                    </span>
                    <span className="truncate pl-2 text-[#5A625A]">
                      {ev.summary}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Owner Family Blocks Grid */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Create Block Form */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs lg:col-span-2">
          <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
            {copy.addBlockTitle}
          </h3>
          <p className="mt-1 text-xs text-[#5A625A]">
            {locale === "es"
              ? "Las fechas bloqueadas aquí desaparecen de la web y se exportan a Airbnb."
              : "Blocked dates immediately close on the direct calendar and export to Airbnb."}
          </p>

          <form onSubmit={handleAddBlock} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#233B2E]">
                {copy.startDate}
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-[#F7F4EE]/40 px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#233B2E]">
                {copy.endDate}
              </label>
              <input
                type="date"
                required
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-[#F7F4EE]/40 px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#233B2E]">
                {copy.reason}
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={copy.reasonPlaceholder}
                className="mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-[#F7F4EE]/40 px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#9AA09A] focus:border-[#233B2E] focus:bg-white focus:outline-none"
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B86346] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A2543A] disabled:opacity-60"
            >
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {locale === "es" ? "Guardando..." : "Blocking..."}
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  {copy.addBlockButton}
                </>
              )}
            </button>
          </form>
        </section>

        {/* Active Blocks List */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {copy.existingBlocksTitle}
            </h3>
            <span className="rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-semibold text-[#233B2E]">
              {sortedBlocks.length}
            </span>
          </div>

          {sortedBlocks.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#D8D1C4] bg-[#F7F4EE]/60 px-6 py-12 text-center">
              <CalendarOff className="mx-auto h-7 w-7 text-[#9AA09A]" />
              <p className="mt-3 text-sm font-medium text-[#5A625A]">
                {copy.noBlocks}
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {sortedBlocks.map((block) => {
                const nights = nightsBetween(block.startDate, block.endDate);
                return (
                  <li
                    key={block.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE]/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CalendarDays className="h-4 w-4 text-[#B86346]" />
                        <span className="text-sm font-semibold text-[#1C1E1C]">
                          {formatShortDate(block.startDate, locale)} →{" "}
                          {formatShortDate(block.endDate, locale)}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5A625A]">
                          {nights} {nights === 1 ? "night" : "nights"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#1C1E1C]">{block.reason}</p>
                      <p className="mt-1 text-[11px] text-[#5A625A]">
                        {locale === "es" ? "Creado por " : "Added by "}
                        {block.createdBy} · {formatDateTime(block.createdAt, locale)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === block.id}
                      onClick={() => void handleDeleteBlock(block.id)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                    >
                      {deletingId === block.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      {copy.deleteBlock}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
