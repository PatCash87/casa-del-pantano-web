"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Mail,
  MessageCircle,
  Phone,
  Send,
  X,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { buildWhatsappUrl } from "@/lib/wifi-qr";
import type { GuideBookingContext, GuestGuideSecrets } from "@/types/booking";

interface WhatsAppHelpModalProps {
  open: boolean;
  onClose: () => void;
  contacts: GuestGuideSecrets["contacts"];
  bookingContext?: GuideBookingContext;
}

const CATEGORIES = [
  { id: "wifi", en: "Wi-Fi", es: "Wi-Fi" },
  { id: "pool", en: "Pool", es: "Piscina" },
  { id: "hvac", en: "Heating / A/C", es: "Calefacción / A/C" },
  { id: "plumbing", en: "Hot Water / Plumbing", es: "Agua Caliente / Fontanería" },
  { id: "access", en: "Keys / Access", es: "Llaves / Acceso" },
  { id: "appliance", en: "Appliance", es: "Electrodoméstico" },
  { id: "other", en: "Other", es: "Otro" },
] as const;

const ROOMS = [
  { id: "living-kitchen", en: "Living / Kitchen", es: "Salón / Cocina" },
  { id: "bedrooms", en: "Bedroom 1–5", es: "Dormitorios 1–5" },
  { id: "bathrooms", en: "Bathrooms", es: "Baños" },
  { id: "pool-garden", en: "Pool / Garden", es: "Piscina / Jardín" },
  { id: "entrance-gate", en: "Entrance / Gate", es: "Entrada / Portón" },
] as const;

function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

export function WhatsAppHelpModal({
  open,
  onClose,
  contacts,
  bookingContext,
}: WhatsAppHelpModalProps) {
  const { locale } = usePreferences();
  const [categoryId, setCategoryId] = useState<string>("wifi");
  const [roomId, setRoomId] = useState<string>("");
  const [urgent, setUrgent] = useState(false);
  const [guestName, setGuestName] = useState(
    bookingContext?.guestFirstName ?? ""
  );
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (bookingContext?.guestFirstName && !guestName) {
      setGuestName(bookingContext.guestFirstName);
    }
  }, [bookingContext?.guestFirstName, guestName]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const selectedCategory =
    CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];
  const selectedRoom = ROOMS.find((r) => r.id === roomId) ?? null;

  const whatsappTarget =
    contacts.localManagerWhatsapp || contacts.hostWhatsapp || "";
  const phoneTarget = contacts.localManagerPhone || contacts.localManagerWhatsapp;
  const emailTarget = contacts.localManagerEmail || contacts.hostEmail;

  const copy =
    locale === "es"
      ? {
          title: "Ayuda Rápida por WhatsApp",
          subtitle:
            "Prepara tu mensaje en 10 segundos y envíalo directamente a nuestro equipo local.",
          urgencyLabel: "Urgencia",
          normal: "Normal",
          urgent: "Urgente — Ayuda Ahora",
          urgentCallTitle: "¿Es urgente? Llama directamente ahora",
          urgentCallBtn: "Llamar a Contacto Local",
          categoryLabel: "¿Con qué necesitas ayuda?",
          roomLabel: "Zona de la casa (opcional)",
          nameLabel: "Tu nombre",
          namePlaceholder: "Ej. Marta",
          descLabel: "Cuéntanos brevemente qué ocurre",
          descPlaceholder:
            "Ej. El router Starlink tiene luz blanca pero no conecta...",
          sendWhatsapp: "Enviar por WhatsApp",
          emailFallback: "O enviar por correo electrónico",
          close: "Cerrar",
        }
      : {
          title: "Direct WhatsApp Help",
          subtitle:
            "Compose a quick structured message and send it straight to our local property manager.",
          urgencyLabel: "Urgency",
          normal: "Normal",
          urgent: "Urgent — Need Help Now",
          urgentCallTitle: "Urgent issue? Call our local manager directly",
          urgentCallBtn: "Call Local Manager",
          categoryLabel: "What do you need help with?",
          roomLabel: "Area / Room (optional)",
          nameLabel: "Your Name",
          namePlaceholder: "e.g. Alex",
          descLabel: "Short Description",
          descPlaceholder:
            "e.g. Starlink router is powered on but Wi-Fi dropped...",
          sendWhatsapp: "Send via WhatsApp",
          emailFallback: "Or send via email instead",
          close: "Close",
        };

  function buildStructuredMessage(): string {
    const lines: string[] = [];
    if (locale === "es") {
      lines.push(
        urgent
          ? "🚨 [URGENTE] Ayuda en Casa del Pantano"
          : "🏡 Consulta de Huésped — Casa del Pantano"
      );
      if (guestName.trim()) lines.push(`Huésped: ${guestName.trim()}`);
      if (bookingContext?.confirmationCode) {
        lines.push(`Reserva: ${bookingContext.confirmationCode}`);
      }
      lines.push(`Tema: ${selectedCategory.es}`);
      if (selectedRoom) lines.push(`Zona: ${selectedRoom.es}`);
      if (description.trim()) {
        lines.push(`Detalle: ${description.trim()}`);
      }
    } else {
      lines.push(
        urgent
          ? "🚨 [URGENT] Help Needed — Casa del Pantano"
          : "🏡 Guest Help — Casa del Pantano"
      );
      if (guestName.trim()) lines.push(`Guest: ${guestName.trim()}`);
      if (bookingContext?.confirmationCode) {
        lines.push(`Booking: ${bookingContext.confirmationCode}`);
      }
      lines.push(`Topic: ${selectedCategory.en}`);
      if (selectedRoom) lines.push(`Area: ${selectedRoom.en}`);
      if (description.trim()) {
        lines.push(`Details: ${description.trim()}`);
      }
    }
    return lines.join("\n");
  }

  const formattedMessage = buildStructuredMessage();
  const whatsappUrl = buildWhatsappUrl(whatsappTarget, formattedMessage);
  const telHref = sanitizeTelHref(phoneTarget);
  const mailSubject = urgent
    ? `[URGENT] Casa del Pantano — ${selectedCategory[locale]}`
    : `Casa del Pantano Guest Help — ${selectedCategory[locale]}`;
  const mailtoHref = emailTarget
    ? `mailto:${encodeURIComponent(emailTarget)}?subject=${encodeURIComponent(
        mailSubject
      )}&body=${encodeURIComponent(formattedMessage)}`
    : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-help-modal-title"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1C1E1C]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#E5DFD3] bg-[#F7F4EE] p-4 shadow-2xl sm:rounded-3xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#233B2E] text-[#F7F4EE]">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="whatsapp-help-modal-title"
                className="font-serif text-2xl font-semibold text-[#1C1E1C]"
              >
                {copy.title}
              </h2>
              <p className="text-xs text-[#5A625A]">{copy.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#5A625A] transition-colors hover:bg-[#EFEAE0] hover:text-[#1C1E1C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Urgency Toggle */}
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
            {copy.urgencyLabel}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setUrgent(false)}
              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                !urgent
                  ? "border-[#233B2E] bg-[#233B2E] text-[#F7F4EE] shadow-sm"
                  : "border-[#E5DFD3] bg-white text-[#5A625A] hover:border-[#233B2E]/40"
              }`}
            >
              {copy.normal}
            </button>
            <button
              type="button"
              onClick={() => setUrgent(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                urgent
                  ? "border-[#B86346] bg-[#B86346] text-white shadow-sm"
                  : "border-[#E5DFD3] bg-white text-[#5A625A] hover:border-[#B86346]/50 hover:text-[#B86346]"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{copy.urgent}</span>
            </button>
          </div>
        </div>

        {/* Urgent 1-Tap Call Callout */}
        {urgent && telHref ? (
          <div className="mt-4 rounded-2xl border border-[#B86346]/40 bg-[#F3E4DE] p-4">
            <p className="text-xs font-semibold text-[#7A351E]">
              {copy.urgentCallTitle}
            </p>
            <a
              href={telHref}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#B86346] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9D4F35]"
            >
              <Phone className="h-4 w-4" />
              <span>
                {copy.urgentCallBtn} · {phoneTarget}
              </span>
            </a>
          </div>
        ) : null}

        {/* Category Pills */}
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
            {copy.categoryLabel}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const selected = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                    selected
                      ? "border-[#233B2E] bg-[#233B2E] text-[#F7F4EE]"
                      : "border-[#E5DFD3] bg-white text-[#1C1E1C] hover:border-[#233B2E]/40"
                  }`}
                >
                  {cat[locale]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Room Selector */}
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
            {copy.roomLabel}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ROOMS.map((room) => {
              const selected = room.id === roomId;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setRoomId(selected ? "" : room.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                    selected
                      ? "border-[#B86346] bg-[#F3E4DE] text-[#7A351E]"
                      : "border-[#E5DFD3] bg-[#EFEAE0]/60 text-[#5A625A] hover:bg-white hover:text-[#1C1E1C]"
                  }`}
                >
                  {room[locale]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Guest Name & Description */}
        <div className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="help-guest-name"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]"
            >
              {copy.nameLabel}
            </label>
            <input
              id="help-guest-name"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={copy.namePlaceholder}
              maxLength={80}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#5A625A]/60 focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
            />
          </div>

          <div>
            <label
              htmlFor="help-description"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]"
            >
              {copy.descLabel}
            </label>
            <textarea
              id="help-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={copy.descPlaceholder}
              maxLength={500}
              className="mt-1.5 w-full resize-none rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#5A625A]/60 focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
            />
          </div>
        </div>

        {/* Primary WhatsApp Action + Email Fallback */}
        <div className="mt-5 space-y-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#233B2E] px-5 py-3.5 text-sm font-semibold text-[#F7F4EE] shadow-sm transition-colors hover:bg-[#192C22]"
          >
            <Send className="h-4 w-4" />
            <span>{copy.sendWhatsapp}</span>
          </a>

          {mailtoHref ? (
            <a
              href={mailtoHref}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-[#5A625A] transition-colors hover:text-[#233B2E]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{copy.emailFallback}</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
