"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck2,
  ChevronDown,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Star,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";

const AIRBNB_LISTING_URL =
  process.env.NEXT_PUBLIC_AIRBNB_URL?.trim() ||
  "https://www.airbnb.co.uk/rooms/1733283293111012572";

export interface ReviewsSectionProps {
  onOpenInquiry: () => void;
}

export function ReviewsSection({ onOpenInquiry }: ReviewsSectionProps) {
  const { locale, t } = usePreferences();
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    t.faq.items[0]?.id ?? null,
  );

  return (
    <section
      id="reviews"
      className="scroll-mt-24 mt-16 border-t border-[#E5DFD3] pt-14"
    >
      {/* Header + 4.71 Rating Highlight */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
            {t.reviews.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-[#1C1E1C] sm:text-4xl">
            {t.reviews.title}
          </h2>
          <p className="mt-2 text-xs font-medium text-[#5A625A]">
            {t.reviews.hostMetrics}
          </p>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-[#E5DFD3] bg-white px-4 py-3">
          <div className="flex items-center gap-1.5 font-serif text-3xl font-semibold text-[#1C1E1C]">
            <Star className="h-5 w-5 fill-[#B86346] text-[#B86346]" />
            <span>{t.reviews.ratingValue}</span>
          </div>
          <div className="border-l border-[#E5DFD3] pl-3.5 text-xs">
            <p className="font-semibold text-[#1C1E1C]">
              {locale === "es" ? "7 reseñas Airbnb" : "7 Airbnb reviews"}
            </p>
            <a
              href={AIRBNB_LISTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 text-[#233B2E] hover:underline"
            >
              <span>{t.reviews.airbnbLinkText}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* 3 Review Highlight Cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {t.reviews.highlights.map((rev) => (
          <blockquote
            key={rev.id}
            className="flex flex-col justify-between rounded-[20px] border border-[#E5DFD3] bg-white p-5"
          >
            <div>
              <div className="flex items-center gap-0.5 text-[#B86346]">
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-3.5 w-3.5 fill-[#B86346] text-[#B86346]"
                  />
                ))}
              </div>
              <p className="mt-3.5 font-serif text-[18px] italic leading-relaxed text-[#1C1E1C]">
                &ldquo;{rev.quote}&rdquo;
              </p>
            </div>
            <footer className="mt-5 border-t border-[#E5DFD3]/70 pt-3">
              <p className="text-xs font-semibold text-[#1C1E1C]">
                {rev.guestName}
              </p>
              <p className="text-[11px] text-[#5A625A]">{rev.stayLabel}</p>
            </footer>
          </blockquote>
        ))}
      </div>

      {/* Trust & Guarantee Badges */}
      <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E5DFD3] bg-[#EFEAE0]/65 p-4">
          <CalendarCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#233B2E]" />
          <div>
            <p className="text-sm font-semibold text-[#1C1E1C]">
              {t.booking.cancellationPill}
            </p>
            <p className="mt-0.5 text-xs text-[#5A625A]">
              {locale === "es"
                ? "Reembolso íntegro de la estancia y la fianza de 100 € cancelando con 5 días de antelación."
                : "100% refund of stay total and €100 security deposit when cancelling at least 5 days prior."}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-[#E5DFD3] bg-[#EFEAE0]/65 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#233B2E]" />
          <div>
            <p className="text-sm font-semibold text-[#1C1E1C]">
              {locale === "es"
                ? `Licencia Oficial VUT ${t.meta.vutCode}`
                : `Official License VUT ${t.meta.vutCode}`}
            </p>
            <p className="mt-0.5 text-xs text-[#5A625A]">
              {locale === "es"
                ? "Vivienda registrada en la Comunidad de Madrid con reserva directa segura mediante Stripe."
                : "Registered Comunidad de Madrid tourist dwelling with encrypted Stripe Checkout."}
            </p>
          </div>
        </div>
      </div>

      {/* Meet Your Hosts — Clara & Patrick */}
      <div className="mt-8 rounded-[22px] border border-[#E5DFD3] bg-white p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
              {t.hosts.eyebrow}
            </p>
            <h3 className="mt-1.5 font-serif text-2xl font-medium text-[#1C1E1C] sm:text-3xl">
              {t.hosts.title}
            </h3>
            <span className="mt-2 inline-block rounded-full bg-[#EFEAE0] px-3 py-1 text-[11px] font-semibold text-[#233B2E]">
              {t.hosts.responseBadge}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenInquiry}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#233B2E] px-5 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-[#F7F4EE]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{t.hosts.contactCta}</span>
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#5A625A]">
          {t.hosts.bio}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-[#5A625A]">
          {t.hosts.localSupportNote}
        </p>
      </div>

      {/* House Rules Summary (#rules) */}
      <div
        id="rules"
        className="scroll-mt-24 mt-10 rounded-[22px] border border-[#E5DFD3] bg-[#EFEAE0]/50 p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
              {t.rules.eyebrow}
            </p>
            <h3 className="mt-1 font-serif text-2xl font-medium text-[#1C1E1C]">
              {t.rules.title}
            </h3>
          </div>
          <Link
            href="/legal"
            className="text-xs font-semibold text-[#233B2E] underline-offset-4 hover:underline"
          >
            {locale === "es"
              ? "Ver aviso legal y políticas completas →"
              : "View full legal notice & policies →"}
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {t.rules.items.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-[#E5DFD3] bg-white/85 p-3.5"
            >
              <p className="text-xs font-semibold text-[#1C1E1C]">
                {rule.title}
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-[#5A625A]">
                {rule.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Frequently Asked Questions Accordion (#faq) */}
      <div
        id="faq"
        className="scroll-mt-24 mt-10 rounded-[22px] border border-[#E5DFD3] bg-white p-6"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
          {t.faq.eyebrow}
        </p>
        <h3 className="mt-1 font-serif text-2xl font-medium text-[#1C1E1C] sm:text-3xl">
          {t.faq.title}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[#5A625A]">
          {t.faq.subtitle}
        </p>

        <div className="mt-5 divide-y divide-[#E5DFD3] border-t border-[#E5DFD3]">
          {t.faq.items.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id} className="py-3.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#1C1E1C] transition-colors hover:text-[#233B2E]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#B86346] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p
                    id={`faq-panel-${item.id}`}
                    className="mt-2.5 pr-6 text-xs leading-[1.75] text-[#5A625A]"
                  >
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
