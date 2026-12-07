"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";

const AIRBNB_LISTING_URL =
  process.env.NEXT_PUBLIC_AIRBNB_URL?.trim() ||
  "https://www.airbnb.com/s/San-Mart%C3%ADn-de-Valdeiglesias--Spain/homes";

export function Footer() {
  const { locale, t } = usePreferences();
  const year = 2026;

  return (
    <footer className="mt-20 border-t border-[#2E4A3B] bg-[#233B2E] text-[#F7F4EE]">
      <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className="font-serif text-2xl font-medium uppercase tracking-[0.18em] text-[#F7F4EE]"
            >
              CASA DEL PANTANO
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#EFEAE0]/80">
              {t.legal.footerTagline}
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#F7F4EE]/20 bg-[#F7F4EE]/8 px-3.5 py-1.5 text-xs font-medium text-[#EFEAE0]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D8957C]" />
              <span>{t.legal.vutBadge}</span>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#EFEAE0]/60">
              {t.meta.addressFull} ·{" "}
              {locale === "es"
                ? "Dirección exacta tras confirmar la reserva"
                : "Exact address shared upon booking confirmation"}
            </p>
          </div>

          {/* House Rules Summary */}
          <div className="md:col-span-4">
            <h3 className="font-serif text-lg font-medium tracking-wide text-[#F7F4EE]">
              {t.nav.rules}
            </h3>
            <ul className="mt-4 space-y-2 text-xs leading-relaxed text-[#EFEAE0]/80">
              <li>
                {locale === "es"
                  ? "Entrada desde las 15:00 · Salida hasta las 11:00"
                  : "Check-in from 15:00 · Check-out by 11:00"}
              </li>
              <li>
                {locale === "es"
                  ? "Horario de silencio: 23:00 – 08:00 · Prohibidas fiestas"
                  : "Quiet hours: 23:00 – 08:00 · No parties or events"}
              </li>
              <li>
                {locale === "es"
                  ? "Prohibido fumar en interior · Mascotas bajo petición"
                  : "No indoor smoking · Pets on request"}
              </li>
              <li>
                {locale === "es"
                  ? "Cancelación gratuita hasta 5 días antes · Fianza de 100 € (devuelta en 48 h)"
                  : "Free cancellation up to 5 days prior · €100 deposit (returned within 48h)"}
              </li>
              <li className="text-[#EFEAE0]/65">
                {locale === "es"
                  ? "Cámaras exteriores Securitas Direct solo en la puerta principal (cero cámaras interiores ni en piscina)."
                  : "Securitas Direct exterior cameras cover main entrance door only (zero interior or pool/garden cameras)."}
              </li>
            </ul>
          </div>

          {/* Links Column */}
          <div className="md:col-span-3">
            <h3 className="font-serif text-lg font-medium tracking-wide text-[#F7F4EE]">
              {locale === "es" ? "Información y Legal" : "Information & Legal"}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#EFEAE0]/85">
              <li>
                <Link
                  href="/legal#aviso-legal"
                  className="transition-colors hover:text-white"
                >
                  {t.legal.links.avisoLegal}
                </Link>
              </li>
              <li>
                <Link
                  href="/legal#privacy"
                  className="transition-colors hover:text-white"
                >
                  {t.legal.links.privacy}
                </Link>
              </li>
              <li>
                <Link
                  href="/legal#cancellation"
                  className="transition-colors hover:text-white"
                >
                  {t.legal.links.cancellation}
                </Link>
              </li>
              <li>
                <Link
                  href="/legal#house-rules"
                  className="transition-colors hover:text-white"
                >
                  {t.rules.title}
                </Link>
              </li>
              <li>
                <a
                  href={AIRBNB_LISTING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                >
                  <span>{t.reviews.airbnbLinkText}</span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#F7F4EE]/15 pt-7 text-xs text-[#EFEAE0]/65 sm:flex-row sm:items-center">
          <p>
            © {year} Casa del Pantano · Clara Bauza Casqueiro &amp; Patrick
            Elliott · VUT {t.meta.vutCode}
          </p>
          <div className="flex items-center gap-5">
            <Link
              href="/legal"
              className="transition-colors hover:text-[#F7F4EE]"
            >
              {locale === "es" ? "Aviso Legal y RGPD" : "Legal & GDPR"}
            </Link>
            <Link
              href="/admin"
              className="text-[#EFEAE0]/50 transition-colors hover:text-[#F7F4EE]"
            >
              {t.legal.links.admin}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
