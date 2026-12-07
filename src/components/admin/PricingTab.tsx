"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  Percent,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { PricingConfig } from "@/types/booking";
import { computeDaysSince, formatDateTime, formatEur } from "./types";

interface PricingTabProps {
  pricing: PricingConfig;
  pricingStale: boolean;
  onPricingSaved: (pricing: PricingConfig, pricingStale: boolean) => void;
}

const MONTH_LABELS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTH_LABELS_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const INPUT_CLASS =
  "mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15";

export function PricingTab({
  pricing,
  pricingStale,
  onPricingSaved,
}: PricingTabProps) {
  const { locale, t } = usePreferences();
  const copy = t.admin.pricing;

  const [directDiscountPercent, setDirectDiscountPercent] = useState<number>(
    Math.round(pricing.directDiscountPct * 100)
  );
  const [weeklyDiscountPercent, setWeeklyDiscountPercent] = useState<number>(
    Math.round(pricing.weeklyDiscountPct * 100)
  );

  const [airbnbRef, setAirbnbRef] = useState({ ...pricing.airbnbReference });
  const [floorRates, setFloorRates] = useState({ ...pricing.floorDirectRatesEur });
  const [cleaningFeeEur, setCleaningFeeEur] = useState(pricing.cleaningFeeEur);
  const [securityDepositEur, setSecurityDepositEur] = useState(
    pricing.securityDepositEur
  );
  const [baseIncludedGuests, setBaseIncludedGuests] = useState(
    pricing.baseIncludedGuests
  );
  const [maxGuests, setMaxGuests] = useState(pricing.maxGuests);
  const [extraGuestFeePerNightEur, setExtraGuestFeePerNightEur] = useState(
    pricing.extraGuestFeePerNightEur
  );
  const [minNightsMidweek, setMinNightsMidweek] = useState(
    pricing.minNightsMidweek
  );
  const [minNightsWeekend, setMinNightsWeekend] = useState(
    pricing.minNightsWeekend
  );
  const [minNightsHighSeason, setMinNightsHighSeason] = useState(
    pricing.minNightsHighSeason
  );
  const [highSeasonMonths, setHighSeasonMonths] = useState<number[]>([
    ...pricing.highSeasonMonths,
  ]);
  const [dateOverridesEur, setDateOverridesEur] = useState<Record<string, number>>(
    { ...pricing.dateOverridesEur }
  );
  const [lastSyncNotes, setLastSyncNotes] = useState(
    pricing.lastSyncNotes ?? ""
  );

  // Add date override mini-form
  const [newOverrideDate, setNewOverrideDate] = useState("");
  const [newOverrideRate, setNewOverrideRate] = useState("");
  const [overrideError, setOverrideError] = useState<string | null>(null);

  const [savingMode, setSavingMode] = useState<"save" | "sync" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const discountRatio = Math.min(0.5, Math.max(0, directDiscountPercent / 100));

  const tierPreviews = useMemo(() => {
    const tiers = [
      {
        id: "midweek",
        label: locale === "es" ? "Entre semana (Dom–Jue)" : "Midweek (Sun–Thu)",
        ref: airbnbRef.midweekEur,
        floor: floorRates.midweekEur,
      },
      {
        id: "weekend",
        label: locale === "es" ? "Fin de semana (Vie–Sáb)" : "Weekend (Fri–Sat)",
        ref: airbnbRef.weekendEur,
        floor: floorRates.weekendEur,
      },
      {
        id: "highSeason",
        label: locale === "es" ? "Temporada Alta" : "High Season",
        ref: airbnbRef.highSeasonEur,
        floor: floorRates.highSeasonEur,
      },
    ];
    return tiers.map((tier) => {
      const raw = Math.round(tier.ref * (1 - discountRatio));
      const floorApplied = raw < tier.floor;
      const finalDirect = floorApplied ? tier.floor : raw;
      return { ...tier, raw, floorApplied, finalDirect };
    });
  }, [airbnbRef, floorRates, discountRatio, locale]);

  const sortedOverrides = useMemo(
    () =>
      Object.entries(dateOverridesEur).sort(([a], [b]) => a.localeCompare(b)),
    [dateOverridesEur]
  );

  const daysSinceSync = computeDaysSince(pricing.lastAirbnbSyncAt);

  const toggleHighSeasonMonth = (monthNum: number) => {
    setHighSeasonMonths((prev) =>
      prev.includes(monthNum)
        ? prev.filter((m) => m !== monthNum)
        : [...prev, monthNum].sort((a, b) => a - b)
    );
  };

  const handleAddOverride = () => {
    setOverrideError(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newOverrideDate)) {
      setOverrideError(
        locale === "es"
          ? "Selecciona una fecha válida (YYYY-MM-DD)."
          : "Choose a valid date (YYYY-MM-DD)."
      );
      return;
    }
    const rate = Number(newOverrideRate);
    if (!Number.isFinite(rate) || rate < 50 || rate > 5000) {
      setOverrideError(
        locale === "es"
          ? "La tarifa Airbnb debe estar entre 50 € y 5.000 €."
          : "Airbnb reference rate must be between €50 and €5,000."
      );
      return;
    }
    setDateOverridesEur((prev) => ({
      ...prev,
      [newOverrideDate]: Math.round(rate),
    }));
    setNewOverrideDate("");
    setNewOverrideRate("");
  };

  const handleRemoveOverride = (dateKey: string) => {
    setDateOverridesEur((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
  };

  const submitPricing = async (markSynced: boolean) => {
    setSaveError(null);
    setSaveSuccess(null);

    if (
      floorRates.midweekEur > airbnbRef.midweekEur ||
      floorRates.weekendEur > airbnbRef.weekendEur ||
      floorRates.highSeasonEur > airbnbRef.highSeasonEur
    ) {
      setSaveError(
        locale === "es"
          ? "Los precios suelo directos no pueden superar la tarifa de referencia de Airbnb en ningún tramo."
          : "Minimum direct floor rates cannot exceed Airbnb reference rates for any tier."
      );
      return;
    }

    if (baseIncludedGuests > maxGuests) {
      setSaveError(
        locale === "es"
          ? "Los huéspedes incluidos en la tarifa base no pueden superar la capacidad máxima."
          : "Base included guests cannot exceed maximum guests."
      );
      return;
    }

    setSavingMode(markSynced ? "sync" : "save");
    try {
      const payload = {
        directDiscountPct: Number((directDiscountPercent / 100).toFixed(4)),
        airbnbReference: {
          midweekEur: Number(airbnbRef.midweekEur),
          weekendEur: Number(airbnbRef.weekendEur),
          highSeasonEur: Number(airbnbRef.highSeasonEur),
        },
        floorDirectRatesEur: {
          midweekEur: Number(floorRates.midweekEur),
          weekendEur: Number(floorRates.weekendEur),
          highSeasonEur: Number(floorRates.highSeasonEur),
        },
        dateOverridesEur,
        cleaningFeeEur: Number(cleaningFeeEur),
        securityDepositEur: Number(securityDepositEur),
        baseIncludedGuests: Number(baseIncludedGuests),
        maxGuests: Number(maxGuests),
        extraGuestFeePerNightEur: Number(extraGuestFeePerNightEur),
        weeklyDiscountPct: Number((weeklyDiscountPercent / 100).toFixed(4)),
        minNightsMidweek: Number(minNightsMidweek),
        minNightsWeekend: Number(minNightsWeekend),
        minNightsHighSeason: Number(minNightsHighSeason),
        highSeasonMonths,
        lastSyncNotes: lastSyncNotes.trim(),
        markSynced,
      };

      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        pricing?: PricingConfig;
        pricingStale?: boolean;
        error?: string;
      };

      if (!res.ok || !data.pricing) {
        setSaveError(
          data.error ||
            (locale === "es"
              ? "No se pudo guardar la configuración de precios."
              : "Could not save pricing configuration.")
        );
        return;
      }

      onPricingSaved(data.pricing, Boolean(data.pricingStale));
      setSaveSuccess(
        markSynced
          ? locale === "es"
            ? "Tarifas guardadas y marcadas como sincronizadas con Airbnb hoy."
            : "Pricing saved & marked as synced with Airbnb today."
          : copy.savedSuccess
      );
    } catch {
      setSaveError(
        locale === "es"
          ? "Error de conexión al guardar las tarifas."
          : "Network error while saving pricing."
      );
    } finally {
      setSavingMode(null);
    }
  };

  const monthNames = locale === "es" ? MONTH_LABELS_ES : MONTH_LABELS_EN;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
            {copy.title}
          </h2>
          <p className="mt-1 text-xs text-[#5A625A]">{copy.subtitle}</p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
            pricingStale
              ? "border-[#B86346]/40 bg-[#FBF6F3] text-[#8E472F]"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          {pricingStale ? (
            <AlertTriangle className="h-3.5 w-3.5 text-[#B86346]" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
          )}
          <span>
            {copy.lastSyncLabel}: {formatDateTime(pricing.lastAirbnbSyncAt, locale)}{" "}
            ({daysSinceSync}d)
          </span>
        </div>
      </div>

      {/* Live Preview Strip */}
      <section className="rounded-3xl border border-[#233B2E]/20 bg-[#233B2E] p-6 text-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D8E7DC]" />
            <h3 className="font-serif text-xl font-semibold">
              {locale === "es"
                ? `Vista Previa de Tarifas Directas (${directDiscountPercent}% menos que Airbnb)`
                : `Live Direct Rate Preview (${directDiscountPercent}% below Airbnb)`}
            </h3>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-[#E4ECE6]">
            Direct = max(Airbnb × {(1 - discountRatio).toFixed(2)}, Floor)
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {tierPreviews.map((tier) => (
            <div
              key={tier.id}
              className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs"
            >
              <p className="text-xs font-medium text-[#D8E7DC]">{tier.label}</p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-serif text-3xl font-bold text-white">
                    {formatEur(tier.finalDirect, locale)}
                  </span>
                  <span className="ml-1 text-xs text-white/75">/ night</span>
                </div>
                <span className="text-xs text-white/70 line-through">
                  Airbnb {formatEur(tier.ref, locale)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="text-white/75">
                  {locale === "es" ? "Suelo:" : "Floor:"}{" "}
                  {formatEur(tier.floor, locale)}
                </span>
                {tier.floorApplied ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#B86346] px-2 py-0.5 font-semibold text-white">
                    <ShieldCheck className="h-3 w-3" />
                    {locale === "es" ? "Suelo aplicado" : "Floor active"}
                  </span>
                ) : (
                  <span className="text-emerald-200">
                    -{formatEur(tier.ref - tier.finalDirect, locale)} direct
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Configuration Form */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Airbnb Peg & Floor Rates */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Percent className="h-4 w-4 text-[#B86346]" />
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {locale === "es"
                ? "Descuento Directo y Niveles de Tarifa"
                : "Direct Peg Discount & Nightly Tiers"}
            </h3>
          </div>

          <div className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.directDiscountPct}
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={directDiscountPercent}
                  onChange={(e) =>
                    setDirectDiscountPercent(
                      Math.min(50, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.weeklyDiscountPct}
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={weeklyDiscountPercent}
                  onChange={(e) =>
                    setWeeklyDiscountPercent(
                      Math.min(50, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Airbnb Reference vs Minimum Floor Table */}
            <div className="space-y-4 border-t border-[#EFEAE0] pt-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {copy.midweekRef}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={airbnbRef.midweekEur}
                    onChange={(e) =>
                      setAirbnbRef((prev) => ({
                        ...prev,
                        midweekEur: Number(e.target.value) || 0,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A625A]">
                    {copy.midweekFloor}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={floorRates.midweekEur}
                    onChange={(e) =>
                      setFloorRates((prev) => ({
                        ...prev,
                        midweekEur: Number(e.target.value) || 0,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {copy.weekendRef}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={airbnbRef.weekendEur}
                    onChange={(e) =>
                      setAirbnbRef((prev) => ({
                        ...prev,
                        weekendEur: Number(e.target.value) || 0,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A625A]">
                    {copy.weekendFloor}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={floorRates.weekendEur}
                    onChange={(e) =>
                      setFloorRates((prev) => ({
                        ...prev,
                        weekendEur: Number(e.target.value) || 0,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {copy.highSeasonRef}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={airbnbRef.highSeasonEur}
                    onChange={(e) =>
                      setAirbnbRef((prev) => ({
                        ...prev,
                        highSeasonEur: Number(e.target.value) || 0,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A625A]">
                    {copy.highSeasonFloor}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={floorRates.highSeasonEur}
                    onChange={(e) =>
                      setFloorRates((prev) => ({
                        ...prev,
                        highSeasonEur: Number(e.target.value) || 0,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            {/* High-Season Months Selector */}
            <div className="border-t border-[#EFEAE0] pt-5">
              <label className="block text-xs font-semibold text-[#233B2E]">
                {locale === "es"
                  ? "Meses de Temporada Alta"
                  : "High-Season Months"}
              </label>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {monthNames.map((label, idx) => {
                  const monthNum = idx + 1;
                  const active = highSeasonMonths.includes(monthNum);
                  return (
                    <button
                      key={monthNum}
                      type="button"
                      onClick={() => toggleHighSeasonMonth(monthNum)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#233B2E] text-white"
                          : "border border-[#E5DFD3] bg-[#F7F4EE] text-[#5A625A] hover:border-[#233B2E]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Fees, Occupancy & Minimum Stay Rules */}
        <section className="space-y-6">
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {locale === "es"
                ? "Tasas, Fianza y Estancia Mínima"
                : "Fees, Deposit & Stay Rules"}
            </h3>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.cleaningFee}
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={cleaningFeeEur}
                  onChange={(e) =>
                    setCleaningFeeEur(Number(e.target.value) || 0)
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.securityDeposit}
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={securityDepositEur}
                  onChange={(e) =>
                    setSecurityDepositEur(Number(e.target.value) || 0)
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.extraGuestFee}
                </label>
                <input
                  type="number"
                  min={0}
                  max={250}
                  value={extraGuestFeePerNightEur}
                  onChange={(e) =>
                    setExtraGuestFeePerNightEur(Number(e.target.value) || 0)
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {locale === "es" ? "Base huésp." : "Base Guests"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={baseIncludedGuests}
                    onChange={(e) =>
                      setBaseIncludedGuests(Number(e.target.value) || 1)
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {locale === "es" ? "Máx. huésp." : "Max Guests"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={maxGuests}
                    onChange={(e) => setMaxGuests(Number(e.target.value) || 14)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 border-t border-[#EFEAE0] pt-5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.minNightsMidweek}
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={minNightsMidweek}
                  onChange={(e) =>
                    setMinNightsMidweek(Number(e.target.value) || 1)
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.minNightsWeekend}
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={minNightsWeekend}
                  onChange={(e) =>
                    setMinNightsWeekend(Number(e.target.value) || 1)
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {copy.minNightsHighSeason}
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={minNightsHighSeason}
                  onChange={(e) =>
                    setMinNightsHighSeason(Number(e.target.value) || 1)
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-5 border-t border-[#EFEAE0] pt-5">
              <label className="block text-xs font-semibold text-[#233B2E]">
                {locale === "es"
                  ? "Nota de revisión de tarifas Airbnb (opcional)"
                  : "Airbnb Price Check Notes (optional)"}
              </label>
              <input
                type="text"
                maxLength={300}
                value={lastSyncNotes}
                onChange={(e) => setLastSyncNotes(e.target.value)}
                placeholder={
                  locale === "es"
                    ? "Ej. Revisado en Airbnb para Semana Santa y verano..."
                    : "e.g. Checked Airbnb rates for Easter & summer weekends..."
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Date-Specific Overrides */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-[#B86346]" />
                <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                  {locale === "es"
                    ? "Tarifas Especiales por Fecha (Overrides)"
                    : "Date-Specific Overrides"}
                </h3>
              </div>
              <span className="rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-xs font-semibold text-[#233B2E]">
                {sortedOverrides.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5A625A]">
              {locale === "es"
                ? "Define una tarifa de referencia de Airbnb para festivos o puentes concretos (YYYY-MM-DD → EUR)."
                : "Override the Airbnb reference rate for specific holidays or peak dates (YYYY-MM-DD → EUR)."}
            </p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="date"
                value={newOverrideDate}
                onChange={(e) => setNewOverrideDate(e.target.value)}
                aria-label="Override date"
                className="flex-1 rounded-xl border border-[#D8D1C4] bg-[#F7F4EE]/50 px-3 py-2 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min={50}
                max={5000}
                value={newOverrideRate}
                onChange={(e) => setNewOverrideRate(e.target.value)}
                placeholder="Airbnb €/night"
                aria-label="Override Airbnb EUR rate"
                className="w-full rounded-xl border border-[#D8D1C4] bg-[#F7F4EE]/50 px-3 py-2 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:bg-white focus:outline-none sm:w-36"
              />
              <button
                type="button"
                onClick={handleAddOverride}
                className="rounded-xl bg-[#233B2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B2F24]"
              >
                {locale === "es" ? "Añadir" : "Add"}
              </button>
            </div>

            {overrideError && (
              <p className="mt-2 text-xs text-red-700">{overrideError}</p>
            )}

            {sortedOverrides.length > 0 && (
              <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto">
                {sortedOverrides.map(([dateKey, airbnbEur]) => {
                  const directPreview = Math.round(airbnbEur * (1 - discountRatio));
                  return (
                    <li
                      key={dateKey}
                      className="flex items-center justify-between rounded-xl border border-[#EFEAE0] bg-[#F7F4EE] px-3.5 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-[#1C1E1C]">
                          {dateKey}
                        </span>
                        <span className="text-[#5A625A]">
                          Airbnb {formatEur(airbnbEur, locale)} →{" "}
                          <strong className="text-[#233B2E]">
                            Direct ~{formatEur(directPreview, locale)}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveOverride(dateKey)}
                        className="rounded-lg p-1 text-red-700 hover:bg-red-50"
                        aria-label={`Remove override for ${dateKey}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Save Action Bar */}
      <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs">
        {saveError && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-[#5A625A]">
            {locale === "es"
              ? "Guardar y marcar como sincronizado reinicia el aviso de 14 días de revisión frente a Airbnb."
              : "Saving & marking synced resets the 14-day Airbnb pricing staleness monitor."}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={savingMode !== null}
              onClick={() => void submitPricing(false)}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#233B2E] bg-white px-5 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#F7F4EE] disabled:opacity-60"
            >
              {savingMode === "save" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {copy.saveButton}
            </button>

            <button
              type="button"
              disabled={savingMode !== null}
              onClick={() => void submitPricing(true)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#B86346] px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#A2543A] disabled:opacity-60"
            >
              {savingMode === "sync" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {copy.saving}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {locale === "es"
                    ? "Guardar y Marcar Precio Airbnb Sincronizado Hoy"
                    : "Save & Mark Airbnb Price Synced Today"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
