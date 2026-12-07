"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { GuideChecklistItem } from "@/types/booking";

interface CheckoutSectionProps {
  items: GuideChecklistItem[];
  checkOutTime: string;
}

const CHECKOUT_STORAGE_KEY = "cdp_guide_checkout_v1";

export function CheckoutSection({
  items,
  checkOutTime,
}: CheckoutSectionProps) {
  const { locale } = usePreferences();
  const enabledItems = useMemo(() => items.filter((i) => i.enabled), [items]);

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHECKOUT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setCompletedIds(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        CHECKOUT_STORAGE_KEY,
        JSON.stringify(completedIds)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [completedIds, hydrated]);

  const enabledIdSet = useMemo(
    () => new Set(enabledItems.map((i) => i.id)),
    [enabledItems]
  );

  const completedCount = completedIds.filter((id) => enabledIdSet.has(id)).length;
  const totalCount = enabledItems.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;

  function toggleItem(id: string) {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleReset() {
    setCompletedIds([]);
  }

  const copy =
    locale === "es"
      ? {
          eyebrow: "Salida Sin Prisas",
          title: `Check-Out a las ${checkOutTime}`,
          subtitle:
            "Gracias por cuidar Casa del Pantano como vuestra propia casa. Marca cada paso mientras preparáis la salida — no hace falta quitar las sábanas.",
          progress: (done: number, total: number) =>
            `${done} / ${total} completados`,
          allDoneBadge: "¡Todo listo! Buen viaje de regreso.",
          reset: "Reiniciar lista",
          depositTitle: "Fianza Reembolsable de 100 €",
          depositBody:
            "Para estancias reservadas directamente en nuestra web, el depósito reembolsable de 100 € se devuelve automáticamente a tu tarjeta en un plazo máximo de 48 horas tras la salida.",
          directTitle: "¿Os ha encantado la estancia? Reservad Directo y Ahorrad un 10%",
          directBody:
            "La próxima vez que volváis al Pantano de San Juan, reservad directamente en casadelpantanoes.com con un 10 % menos que en Airbnb y sin comisiones de plataforma.",
          directCta: "Ver Disponibilidad Directa",
        }
      : {
          eyebrow: "Easy Departure",
          title: `Check-Out by ${checkOutTime}`,
          subtitle:
            "Thank you for caring for Casa del Pantano. Tick through this quick list before handing over the keys — no need to strip the beds.",
          progress: (done: number, total: number) =>
            `${done} / ${total} completed`,
          allDoneBadge: "All set! Wishing you a safe journey home.",
          reset: "Reset checklist",
          depositTitle: "€100 Refundable Security Deposit",
          depositBody:
            "For direct stays booked on our website, your €100 refundable security deposit is returned automatically to your original card within 48 hours of checkout.",
          directTitle: "Loved Your Stay? Book Direct Next Time & Save 10%",
          directBody:
            "Next time you escape to the pine forest, reserve directly on casadelpantanoes.com for 10% below Airbnb rates with zero platform booking fees.",
          directCta: "Explore Direct Dates",
        };

  return (
    <div className="space-y-6 animate-fade-soft">
      {/* Main Checklist Card */}
      <section className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B86346]">
              {copy.eyebrow}
            </p>
            <h2 className="mt-1 flex items-center gap-2.5 font-serif text-2xl font-semibold text-[#1C1E1C] sm:text-3xl">
              <Clock className="h-6 w-6 text-[#233B2E]" />
              <span>{copy.title}</span>
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              allDone
                ? "bg-[#233B2E] text-[#F7F4EE]"
                : "bg-[#EFEAE0] text-[#233B2E]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {copy.progress(completedCount, totalCount)}
          </span>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
          {copy.subtitle}
        </p>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFEAE0]">
            <div
              className="h-full rounded-full bg-[#233B2E] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#233B2E]">
              {allDone ? copy.allDoneBadge : `${progressPct}%`}
            </span>
            {completedCount > 0 ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-[#5A625A] underline decoration-[#E5DFD3] underline-offset-4 hover:text-[#1C1E1C]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{copy.reset}</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Checklist Items */}
        <ul className="mt-5 space-y-2.5">
          {enabledItems.map((item) => {
            const checked = completedIds.includes(item.id);
            const label = item.label[locale] || item.label.en;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                    checked
                      ? "border-[#233B2E]/30 bg-[#233B2E]/[0.04]"
                      : "border-[#E5DFD3] bg-[#F7F4EE]/55 hover:border-[#233B2E]/35 hover:bg-white"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      checked
                        ? "border-[#233B2E] bg-[#233B2E] text-[#F7F4EE]"
                        : "border-[#CFC7B8] bg-white"
                    }`}
                  >
                    {checked ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                  <span
                    className={`text-sm leading-relaxed transition-colors ${
                      checked
                        ? "text-[#5A625A] line-through decoration-[#5A625A]/50"
                        : "font-medium text-[#1C1E1C]"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* €100 Refundable Security Deposit Reminder */}
      <section className="rounded-3xl border border-[#233B2E]/15 bg-[#EFEAE0]/70 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#233B2E] shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {copy.depositTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5A625A]">
              {copy.depositBody}
            </p>
          </div>
        </div>
      </section>

      {/* Subtle Repeat Direct Booking Card */}
      <section className="overflow-hidden rounded-3xl border border-[#B86346]/25 bg-gradient-to-br from-white via-[#F7F4EE] to-[#F3E4DE]/65 p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F3E4DE] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B86346]">
              <Heart className="h-3 w-3" />
              <span>Casa del Pantano Direct</span>
            </div>
            <h3 className="mt-2.5 font-serif text-2xl font-semibold text-[#1C1E1C]">
              {copy.directTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5A625A]">
              {copy.directBody}
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#233B2E] px-5 py-3 text-sm font-semibold text-[#F7F4EE] shadow-sm transition-colors hover:bg-[#192C22]"
          >
            <span>{copy.directCta}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
