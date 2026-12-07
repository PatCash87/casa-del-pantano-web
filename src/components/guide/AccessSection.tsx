"use client";

import React, { useState } from "react";
import {
  Car,
  Check,
  Copy,
  KeyRound,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  QrCode,
  ShieldCheck,
  Trash2,
  UserCheck,
  Wifi,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { buildWhatsappUrl } from "@/lib/wifi-qr";
import type { GuestGuideSecrets } from "@/types/booking";

interface AccessSectionProps {
  secrets: GuestGuideSecrets;
  checkInTime: string;
  onOpenWifiQr: () => void;
  onOpenWhatsAppHelp: () => void;
}

function toTelHref(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, "");
  return digits ? `tel:${digits}` : "";
}

export function AccessSection({
  secrets,
  checkInTime,
  onOpenWifiQr,
  onOpenWhatsAppHelp,
}: AccessSectionProps) {
  const { locale } = usePreferences();
  const [copiedKey, setCopiedKey] = useState<"wifi" | "address" | null>(null);

  const { wifi, arrival, contacts, rubbishLocation, storageLocations } = secrets;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${arrival.lat},${arrival.lng}`
  )}`;
  const wazeUrl = `https://waze.com/ul?ll=${encodeURIComponent(
    `${arrival.lat},${arrival.lng}`
  )}&navigate=yes`;

  const managerWhatsappUrl = buildWhatsappUrl(
    contacts.localManagerWhatsapp || contacts.hostWhatsapp,
    locale === "es"
      ? "Hola, somos huéspedes en Casa del Pantano y queríamos saludar / coordinar nuestra llegada."
      : "Hi! We are guests staying at Casa del Pantano and wanted to coordinate our arrival."
  );
  const managerTelHref = toTelHref(
    contacts.localManagerPhone || contacts.localManagerWhatsapp
  );
  const managerEmailHref = contacts.localManagerEmail
    ? `mailto:${encodeURIComponent(contacts.localManagerEmail)}`
    : contacts.hostEmail
      ? `mailto:${encodeURIComponent(contacts.hostEmail)}`
      : "";

  async function copyToClipboard(text: string, key: "wifi" | "address") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    } catch {
      // Ignore clipboard errors in restricted browsers
    }
  }

  const copy =
    locale === "es"
      ? {
          wifiEyebrow: "Conexión de Alta Velocidad",
          wifiTitle: "Wi-Fi Starlink",
          network: "Red",
          password: "Contraseña",
          copyPassword: "Copiar contraseña",
          copied: "¡Copiado!",
          showQr: "Ver QR Wi-Fi",
          routerLabel: "Router",
          arrivalEyebrow: "Llegada y Último Tramo",
          arrivalTitle: "Reconoce la Casa — Portón Rojo",
          photoBadge: "Busca el portón corredero rojo · N.º 8",
          exactAddress: "Dirección Exacta",
          copyAddress: "Copiar dirección",
          googleMaps: "Google Maps",
          waze: "Waze",
          lastMile: "Cómo llegar (último tramo)",
          redGate: "Portón corredero rojo",
          keyHandover: `Entrega de llaves (Check-in ${checkInTime})`,
          parking: "Aparcamiento",
          securityTitle: "Alarma y Transparencia de Privacidad",
          securityPill: "Alarma interior desactivada",
          contactEyebrow: "Acompañamiento Local",
          contactTitle: "Contacto Local y Anfitriones",
          whatsappBtn: "WhatsApp",
          callBtn: "Llamar",
          emailBtn: "Email",
          structuredHelpBtn: "¿Necesitas reportar una incidencia?",
          hostLine: "Anfitriones (Clara & Patrick)",
          storageTitle: "Ropa Extra, Kit Bebé y Juegos",
          rubbishTitle: "Contenedores de Basura y Reciclaje",
        }
      : {
          wifiEyebrow: "High-Speed Satellite Internet",
          wifiTitle: "Starlink Wi-Fi",
          network: "Network",
          password: "Password",
          copyPassword: "Copy password",
          copied: "Copied!",
          showQr: "Show Wi-Fi QR",
          routerLabel: "Router",
          arrivalEyebrow: "Last-Mile Arrival",
          arrivalTitle: "Spot the House — Red Gate",
          photoBadge: "Look for the signature red sliding gate · #8",
          exactAddress: "Exact Address",
          copyAddress: "Copy address",
          googleMaps: "Google Maps",
          waze: "Waze",
          lastMile: "Last-mile driving tip",
          redGate: "Red sliding driveway gate",
          keyHandover: `In-person key handover (Check-in ${checkInTime})`,
          parking: "Parking",
          securityTitle: "Alarm & Privacy Transparency",
          securityPill: "Indoor alarm stays disarmed",
          contactEyebrow: "On-the-Ground Support",
          contactTitle: "Local Manager & Hosts",
          whatsappBtn: "WhatsApp",
          callBtn: "Call",
          emailBtn: "Email",
          structuredHelpBtn: "Need to report a house issue?",
          hostLine: "Hosts (Clara & Patrick)",
          storageTitle: "Extra Linens, Baby Kit & Games",
          rubbishTitle: "Municipal Trash & Recycling Bins",
        };

  return (
    <div className="space-y-6 animate-fade-soft">
      {/* 1. Starlink Wi-Fi Card */}
      <section className="overflow-hidden rounded-3xl border border-[#233B2E]/15 bg-[#233B2E] text-[#F7F4EE] shadow-[0_16px_40px_-20px_rgba(35,59,46,0.55)]">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F3E4DE]/80">
                {copy.wifiEyebrow}
              </p>
              <h2 className="mt-1 flex items-center gap-2.5 font-serif text-3xl font-medium text-[#F7F4EE]">
                <Wifi className="h-6 w-6 text-[#F3E4DE]" />
                <span>{copy.wifiTitle}</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={onOpenWifiQr}
              className="inline-flex items-center gap-2 rounded-full bg-[#F7F4EE] px-4 py-2 text-xs font-semibold text-[#1C1E1C] shadow-sm transition-all hover:bg-[#EFEAE0] sm:text-sm"
            >
              <QrCode className="h-4 w-4 text-[#233B2E]" />
              <span>{copy.showQr}</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3E4DE]/75">
                {copy.network}
              </p>
              <p className="mt-1 break-all font-mono text-base font-semibold text-white">
                {wifi.ssid}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-sm">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3E4DE]/75">
                  {copy.password}
                </p>
                <p className="mt-1 break-all font-mono text-base font-semibold text-white">
                  {wifi.password}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyToClipboard(wifi.password, "wifi")}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#B86346] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A05238]"
              >
                {copiedKey === "wifi" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>{copy.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{copy.copyPassword}</span>
                    <span className="sm:hidden">Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 text-xs leading-relaxed text-[#F7F4EE]/85 sm:text-sm">
            <p>{wifi.speedNote[locale] || wifi.speedNote.en}</p>
            <p className="text-[#F7F4EE]/75">
              <strong className="font-semibold text-[#F3E4DE]">
                {copy.routerLabel}:
              </strong>{" "}
              {wifi.routerLocation[locale] || wifi.routerLocation.en}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Visual "Spot the House" Last-Mile Arrival Card */}
      <section className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-[0_12px_32px_-20px_rgba(28,30,28,0.12)]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Front Gate Photo */}
          <div className="relative h-60 overflow-hidden bg-[#EFEAE0] sm:h-72 lg:col-span-5 lg:h-auto lg:min-h-[340px]">
            <img
              src="/images/photos/photo-07-front-entrance-gate.jpg"
              alt="Casa del Pantano front entrance and signature red sliding driveway gate"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C1E1C]/75 via-transparent to-transparent" />
            <div className="absolute inset-x-4 bottom-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B86346] px-3 py-1 text-xs font-semibold text-white shadow-md">
                <MapPin className="h-3.5 w-3.5" />
                {copy.photoBadge}
              </span>
            </div>
          </div>

          {/* Address & Deep Links */}
          <div className="p-5 sm:p-7 lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B86346]">
              {copy.arrivalEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1E1C] sm:text-3xl">
              {copy.arrivalTitle}
            </h2>

            {/* Address Box */}
            <div className="mt-4 rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
                    {copy.exactAddress}
                  </p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-[#1C1E1C]">
                    {arrival.exactAddress}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyToClipboard(arrival.exactAddress, "address")
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
                >
                  {copiedKey === "address" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#233B2E]" />
                      <span>{copy.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copy.copyAddress}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#233B2E] px-3.5 py-2.5 text-xs font-semibold text-[#F7F4EE] transition-colors hover:bg-[#192C22] sm:text-sm"
                >
                  <Navigation className="h-4 w-4" />
                  <span>{copy.googleMaps}</span>
                </a>
                <a
                  href={wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#233B2E]/25 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#EFEAE0] sm:text-sm"
                >
                  <MapPin className="h-4 w-4 text-[#B86346]" />
                  <span>{copy.waze}</span>
                </a>
              </div>
            </div>

            {/* Arrival Details List */}
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E]">
                  <Navigation className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#5A625A]">
                    {copy.lastMile}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#1C1E1C]">
                    {arrival.lastMileTip[locale] || arrival.lastMileTip.en}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F3E4DE] text-[#B86346]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#5A625A]">
                    {copy.redGate}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#1C1E1C]">
                    {arrival.gateInstructions[locale] ||
                      arrival.gateInstructions.en}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E]">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#5A625A]">
                    {copy.keyHandover}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#1C1E1C]">
                    {arrival.keyHandoverNotes[locale] ||
                      arrival.keyHandoverNotes.en}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E]">
                  <Car className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#5A625A]">
                    {copy.parking}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#1C1E1C]">
                    {arrival.parkingNotes[locale] || arrival.parkingNotes.en}
                  </p>
                </div>
              </div>
            </div>

            {/* Securitas Direct Privacy Transparency Note */}
            <div className="mt-5 rounded-2xl border border-[#233B2E]/15 bg-[#233B2E]/[0.04] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#233B2E]" />
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#233B2E]">
                    {copy.securityTitle}
                  </h3>
                </div>
                <span className="rounded-full bg-[#233B2E]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#233B2E]">
                  {copy.securityPill}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#5A625A] sm:text-sm">
                {arrival.alarmNotes[locale] || arrival.alarmNotes.en}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Local Property Manager & Hosts Contact Card */}
      <section className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-[0_12px_32px_-20px_rgba(28,30,28,0.12)] sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B86346]">
              {copy.contactEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1E1C] sm:text-3xl">
              {copy.contactTitle}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#233B2E]">
              {contacts.localManagerName}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenWhatsAppHelp}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#B86346]/40 bg-[#F3E4DE]/70 px-4 py-2 text-xs font-semibold text-[#7A351E] transition-colors hover:bg-[#F3E4DE]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{copy.structuredHelpBtn}</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <a
            href={managerWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#233B2E] px-4 py-3 text-sm font-semibold text-[#F7F4EE] transition-colors hover:bg-[#192C22]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{copy.whatsappBtn}</span>
          </a>

          {managerTelHref ? (
            <a
              href={managerTelHref}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#F7F4EE] px-4 py-3 text-sm font-semibold text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0]"
            >
              <Phone className="h-4 w-4 text-[#233B2E]" />
              <span>{copy.callBtn}</span>
            </a>
          ) : null}

          {managerEmailHref ? (
            <a
              href={managerEmailHref}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#F7F4EE] px-4 py-3 text-sm font-semibold text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0]"
            >
              <Mail className="h-4 w-4 text-[#233B2E]" />
              <span>{copy.emailBtn}</span>
            </a>
          ) : null}
        </div>

        {(contacts.hostWhatsapp || contacts.hostEmail) && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#E5DFD3] pt-3.5 text-xs text-[#5A625A]">
            <span className="font-semibold text-[#1C1E1C]">
              {copy.hostLine}:
            </span>
            {contacts.hostWhatsapp ? (
              <a
                href={buildWhatsappUrl(contacts.hostWhatsapp, "")}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[#E5DFD3] underline-offset-4 hover:text-[#233B2E]"
              >
                {contacts.hostWhatsapp}
              </a>
            ) : null}
            {contacts.hostEmail ? (
              <a
                href={`mailto:${encodeURIComponent(contacts.hostEmail)}`}
                className="underline decoration-[#E5DFD3] underline-offset-4 hover:text-[#233B2E]"
              >
                {contacts.hostEmail}
              </a>
            ) : null}
          </div>
        )}
      </section>

      {/* 4. Quick Reference Cards: Storage & Rubbish */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EFEAE0] text-[#233B2E]">
              <Package className="h-5 w-5" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {copy.storageTitle}
            </h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#5A625A]">
            {storageLocations[locale] || storageLocations.en}
          </p>
        </div>

        <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EFEAE0] text-[#233B2E]">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
              {copy.rubbishTitle}
            </h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#5A625A]">
            {rubbishLocation[locale] || rubbishLocation.en}
          </p>
        </div>
      </div>
    </div>
  );
}
