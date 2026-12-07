"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Home,
  Mail,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";

export default function BookingCancelPage() {
  const { locale, setLocale, t } = usePreferences();
  const copy = t.checkoutStatus.cancel;

  return (
    <div className="min-h-screen bg-[#F7F4EE] font-sans text-[#1C1E1C]">
      {/* Minimal Brand Header */}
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

      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-sm">
          <div className="border-b border-[#E5DFD3] bg-[#EFEAE0]/60 px-6 py-8 text-center sm:px-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#B86346]/25 bg-white text-[#B86346] shadow-xs">
              <XCircle className="h-7 w-7" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-[#B86346]/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#8E472F]">
              {copy.badge}
            </span>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1C1E1C] sm:text-4xl">
              {copy.title}
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#5A625A]">
              {copy.subtitle}
            </p>
          </div>

          <div className="p-6 sm:p-10">
            <div className="flex items-start gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4 text-sm text-[#1C1E1C]">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#233B2E]" />
              <div>
                <p className="font-medium text-[#233B2E]">{copy.holdReleased}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5A625A]">
                  {locale === "es"
                    ? "Si el bloqueo temporal de 15 minutos sigue activo, se liberará automáticamente para que puedas seleccionar nuevas fechas sin problema."
                    : "Any temporary 15-minute checkout hold releases automatically so your preferred dates can be selected again whenever you're ready."}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/#book"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#233B2E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B2F24]"
              >
                <CalendarDays className="h-4 w-4" />
                {copy.tryAgainCta}
              </Link>

              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E5DFD3] bg-white px-6 py-3 text-sm font-medium text-[#1C1E1C] transition-colors hover:border-[#233B2E] hover:text-[#233B2E]"
              >
                <Home className="h-4 w-4" />
                {copy.backHome}
              </Link>
            </div>

            <div className="mt-8 border-t border-[#E5DFD3] pt-6 text-center">
              <p className="text-xs text-[#5A625A]">
                {locale === "es"
                  ? "¿Tienes alguna duda sobre las fechas, precios o el pago?"
                  : "Have a question about dates, pricing, or payment methods?"}
              </p>
              <a
                href="mailto:patricke@gmail.com,clara.elliott.bauza@gmail.com?subject=Casa%20De%20Pantano%20%E2%80%94%20Booking%20Question"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#B86346] transition-colors hover:text-[#8E472F]"
              >
                <Mail className="h-3.5 w-3.5" />
                {copy.askQuestionCta}
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
