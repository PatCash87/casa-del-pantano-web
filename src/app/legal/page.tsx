"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  FileText,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { usePreferences } from "@/context/PreferencesContext";

export default function LegalPage() {
  const { locale, t } = usePreferences();

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1C1E1C]">
      <Header />

      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        {/* Back to Home Navigation */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD3] bg-white px-4 py-2 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.checkoutStatus.success.backHome}</span>
        </Link>

        {/* Editorial Title */}
        <div className="mt-8 border-b border-[#E5DFD3] pb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
            Casa del Pantano · VUT {t.meta.vutCode}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-normal text-[#1C1E1C] sm:text-5xl">
            {locale === "es"
              ? "Aviso Legal, Privacidad y Políticas de Estancia"
              : "Legal Notice, Privacy & Stay Policies"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5A625A]">
            {locale === "es"
              ? "Información legal obligatoria (LSSI-CE, RGPD, RD 933/2021), política de cancelación gratuita de 5 días, condiciones de la fianza de 100 € y normas de la casa."
              : "Mandatory legal disclosures (Spanish LSSI-CE, GDPR, RD 933/2021), 5-day free cancellation terms, €100 refundable security deposit policy, and house rules."}
          </p>

          {/* Quick Jump Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            <a
              href="#aviso-legal"
              className="rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/80 px-3.5 py-1.5 text-xs font-medium text-[#1C1E1C] hover:bg-white"
            >
              {t.legal.links.avisoLegal}
            </a>
            <a
              href="#privacy"
              className="rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/80 px-3.5 py-1.5 text-xs font-medium text-[#1C1E1C] hover:bg-white"
            >
              {t.legal.links.privacy}
            </a>
            <a
              href="#cancellation"
              className="rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/80 px-3.5 py-1.5 text-xs font-medium text-[#1C1E1C] hover:bg-white"
            >
              {t.legal.links.cancellation}
            </a>
            <a
              href="#house-rules"
              className="rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/80 px-3.5 py-1.5 text-xs font-medium text-[#1C1E1C] hover:bg-white"
            >
              {t.rules.title}
            </a>
          </div>
        </div>

        <div className="mt-10 space-y-8">
          {/* 1. AVISO LEGAL (LSSI-CE & VUT & IVA) */}
          <section
            id="aviso-legal"
            className="scroll-mt-28 rounded-[22px] border border-[#E5DFD3] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#233B2E]/10 text-[#233B2E]">
                <Scale className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1E1C] sm:text-3xl">
                {t.legal.avisoLegal.title}
              </h2>
            </div>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#5A625A]">
              <p className="font-medium text-[#1C1E1C]">
                {t.legal.avisoLegal.ownerLine}
              </p>
              <p>{t.legal.avisoLegal.addressLine}</p>
              <p className="rounded-xl border border-[#233B2E]/20 bg-[#F7F4EE] px-4 py-3 font-medium text-[#233B2E]">
                {t.legal.avisoLegal.licenseLine}
              </p>
              <p>{t.legal.avisoLegal.lssiBody}</p>
              <p className="rounded-xl border border-[#E5DFD3] bg-[#EFEAE0]/50 px-4 py-3 text-xs leading-relaxed text-[#1C1E1C]">
                {t.legal.avisoLegal.ivaBody}
              </p>
            </div>
          </section>

          {/* 2. PRIVACY POLICY (RGPD / GDPR & SES.HOSPEDAJES) */}
          <section
            id="privacy"
            className="scroll-mt-28 rounded-[22px] border border-[#E5DFD3] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#233B2E]/10 text-[#233B2E]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1E1C] sm:text-3xl">
                {t.legal.privacy.title}
              </h2>
            </div>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#5A625A]">
              <p className="font-medium text-[#1C1E1C]">
                {t.legal.privacy.controller}
              </p>
              <p>{t.legal.privacy.purposes}</p>
              <p>{t.legal.privacy.sesCompliance}</p>
              <p>{t.legal.privacy.retentionAndRights}</p>
            </div>
          </section>

          {/* 3. CANCELLATION & €100 REFUNDABLE DEPOSIT POLICY */}
          <section
            id="cancellation"
            className="scroll-mt-28 rounded-[22px] border border-[#E5DFD3] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#B86346]/15 text-[#B86346]">
                <FileText className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1E1C] sm:text-3xl">
                {t.legal.cancellation.title}
              </h2>
            </div>

            <div className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#5A625A]">
              <div className="rounded-xl border border-[#233B2E]/20 bg-[#F7F4EE] p-4">
                <p className="font-medium text-[#1C1E1C]">
                  {t.legal.cancellation.freeWindow}
                </p>
              </div>
              <p>{t.legal.cancellation.lateCancellation}</p>
              <div className="rounded-xl border border-[#E5DFD3] bg-[#EFEAE0]/55 p-4 text-[#1C1E1C]">
                <p>{t.legal.cancellation.depositPolicy}</p>
              </div>
            </div>
          </section>

          {/* 4. HOUSE RULES & EXTERIOR CAMERA DISCLOSURE */}
          <section
            id="house-rules"
            className="scroll-mt-28 rounded-[22px] border border-[#E5DFD3] bg-white p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#233B2E]/10 text-[#233B2E]">
                <Camera className="h-4 w-4" />
              </div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1E1C] sm:text-3xl">
                {t.rules.title}
              </h2>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#5A625A]">
              {t.rules.subtitle}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {t.rules.items.map((rule) => (
                <div
                  key={rule.id}
                  className={`rounded-2xl border p-4 ${
                    rule.id === "cameras"
                      ? "border-[#B86346]/40 bg-[#F3E4DE]/45 sm:col-span-2"
                      : "border-[#E5DFD3] bg-[#F7F4EE]/70"
                  }`}
                >
                  <h3 className="text-sm font-semibold text-[#1C1E1C]">
                    {rule.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A625A]">
                    {rule.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Bottom Back CTA */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DFD3] pt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#233B2E] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.checkoutStatus.success.backHome}</span>
          </Link>
          <Link
            href="/#book"
            className="inline-flex items-center justify-center rounded-full bg-[#233B2E] px-6 py-2.5 text-sm font-semibold text-[#F7F4EE] transition-colors hover:bg-[#192C22]"
          >
            {locale === "es" ? "Comprobar Disponibilidad" : "Check Availability"}
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
