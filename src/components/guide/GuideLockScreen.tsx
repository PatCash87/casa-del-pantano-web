"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { PublicGuestGuidePayload } from "@/types/booking";

interface GuideLockScreenProps {
  onUnlocked: (payload: PublicGuestGuidePayload) => void;
  initialError?: string | null;
}

type UnlockTab = "pin" | "booking";

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins <= 0) return `${secs}s`;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function GuideLockScreen({
  onUnlocked,
  initialError = null,
}: GuideLockScreenProps) {
  const { locale, setLocale } = usePreferences();
  const [activeTab, setActiveTab] = useState<UnlockTab>("pin");
  const [pin, setPin] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [retryCountdown, setRetryCountdown] = useState<number>(0);

  const pinInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  useEffect(() => {
    if (activeTab === "pin") {
      pinInputRef.current?.focus();
    }
  }, [activeTab]);

  useEffect(() => {
    if (retryCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCountdown]);

  const copy =
    locale === "es"
      ? {
          badge: "Privado · Solo Huéspedes",
          heading: "Guía Privada — Solo Huéspedes Confirmados",
          subtitle:
            "Introduce el PIN de la casa que recibiste en tu mensaje de llegada o accede con tu código de reserva directa.",
          tabPin: "PIN de la Casa",
          tabBooking: "Reserva Directa",
          pinLabel: "PIN de Acceso a la Casa",
          pinPlaceholder: "••••",
          pinHint:
            "Lo encontrarás en tu mensaje de bienvenida por WhatsApp o Airbnb.",
          codeLabel: "Código de Confirmación",
          codePlaceholder: "CDP-XXXXXX",
          emailLabel: "Correo de la Reserva",
          emailPlaceholder: "tu@email.com",
          unlockBtn: "Abrir Guía de Huéspedes",
          unlockingBtn: "Verificando acceso...",
          privacyNote:
            "Esta página es privada y no aparece en buscadores. Protege la dirección exacta, el Wi-Fi y los accesos de la casa.",
          footerPrompt: "¿Aún no has reservado?",
          footerLink: "Descubre Casa del Pantano",
          errPinRequired: "Introduce un PIN válido de al menos 4 dígitos.",
          errBookingRequired:
            "Introduce tu código de confirmación y el correo electrónico usado al reservar.",
          errInvalidPin:
            "PIN incorrecto. Revisa tu mensaje de bienvenida o escríbenos si necesitas ayuda.",
          errInvalidBooking:
            "No encontramos una reserva confirmada activa con ese código y correo.",
          errRateLimited:
            "Demasiados intentos incorrectos. Por seguridad, espera antes de volver a intentarlo.",
          errNetwork:
            "No pudimos verificar el acceso ahora mismo. Comprueba tu conexión e inténtalo de nuevo.",
          waitLabel: "Disponible en",
        }
      : {
          badge: "Private · Guests Only",
          heading: "Private Guest Guide — Confirmed Guests Only",
          subtitle:
            "Enter the House PIN from your pre-arrival message, or unlock with your direct booking code and email.",
          tabPin: "House PIN",
          tabBooking: "Direct Booking",
          pinLabel: "House Access PIN",
          pinPlaceholder: "••••",
          pinHint:
            "Shared in your WhatsApp or Airbnb pre-arrival welcome message.",
          codeLabel: "Confirmation Code",
          codePlaceholder: "CDP-XXXXXX",
          emailLabel: "Booking Email",
          emailPlaceholder: "you@example.com",
          unlockBtn: "Unlock Guest Guide",
          unlockingBtn: "Verifying access...",
          privacyNote:
            "This guidebook is private and hidden from search engines to protect the exact address, Wi-Fi, and access details.",
          footerPrompt: "Haven't booked yet?",
          footerLink: "Explore Casa del Pantano",
          errPinRequired: "Please enter a valid PIN (at least 4 digits).",
          errBookingRequired:
            "Please enter both your confirmation code and booking email.",
          errInvalidPin:
            "Incorrect House PIN. Please check your arrival message or contact your host.",
          errInvalidBooking:
            "We couldn't find an active confirmed booking matching that code and email.",
          errRateLimited:
            "Too many incorrect attempts. For house security, please wait before trying again.",
          errNetwork:
            "Unable to verify access right now. Please check your connection and try again.",
          waitLabel: "Try again in",
        };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || retryCountdown > 0) return;

    setError(null);

    let requestBody:
      | { method: "pin"; pin: string }
      | { method: "booking"; confirmationCode: string; email: string };

    if (activeTab === "pin") {
      const cleanPin = pin.trim();
      if (cleanPin.length < 4) {
        setError(copy.errPinRequired);
        return;
      }
      requestBody = { method: "pin", pin: cleanPin };
    } else {
      const cleanCode = confirmationCode.trim().toUpperCase();
      const cleanEmail = email.trim().toLowerCase();
      if (cleanCode.length < 4 || !cleanEmail.includes("@")) {
        setError(copy.errBookingRequired);
        return;
      }
      requestBody = {
        method: "booking",
        confirmationCode: cleanCode,
        email: cleanEmail,
      };
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/guide/unlock", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = (await res.json().catch(() => null)) as
        | (PublicGuestGuidePayload & {
            error?: string;
            code?: string;
            retryAfterSeconds?: number;
          })
        | null;

      if (res.ok && data?.unlocked && data.guide) {
        onUnlocked(data);
        return;
      }

      if (res.status === 429) {
        const headerRetry = Number(res.headers.get("Retry-After") ?? "0");
        const seconds =
          typeof data?.retryAfterSeconds === "number" &&
          data.retryAfterSeconds > 0
            ? data.retryAfterSeconds
            : headerRetry > 0
              ? headerRetry
              : 60;
        setRetryCountdown(seconds);
        setError(copy.errRateLimited);
        return;
      }

      if (res.status === 401 || res.status === 403) {
        setError(
          activeTab === "pin" ? copy.errInvalidPin : copy.errInvalidBooking
        );
        return;
      }

      setError(data?.error || copy.errNetwork);
    } catch {
      setError(copy.errNetwork);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE] px-4 py-8 sm:px-6 sm:py-12">
      {/* Subtle pine/limestone editorial backdrop wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(35,59,46,0.06),_transparent_60%),radial-gradient(ellipse_at_bottom_right,_rgba(184,99,70,0.05),_transparent_55%)]"
      />

      <main className="relative z-10 w-full max-w-md animate-fade-soft">
        <div className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-[0_24px_60px_-20px_rgba(28,30,28,0.16)]">
          {/* Hero photo header */}
          <div className="relative h-44 w-full overflow-hidden bg-[#233B2E] sm:h-48">
            <img
              src="/images/photos/photo-31-rear-facade-pines.jpg"
              alt="Casa del Pantano among the Mediterranean pines"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#192C22]/90 via-[#192C22]/40 to-[#192C22]/25" />

            {/* Top bar: badge + EN/ES toggle */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#192C22]/75 px-3 py-1 text-[11px] font-medium tracking-wide text-[#F7F4EE] backdrop-blur-md">
                <Lock className="h-3 w-3 text-[#F3E4DE]" />
                {copy.badge}
              </span>

              <div
                role="group"
                aria-label="Language"
                className="inline-flex items-center rounded-full border border-white/20 bg-[#192C22]/70 p-0.5 text-xs font-medium backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  className={`rounded-full px-2.5 py-1 transition-colors ${
                    locale === "en"
                      ? "bg-[#F7F4EE] text-[#1C1E1C]"
                      : "text-[#F7F4EE]/80 hover:text-white"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLocale("es")}
                  className={`rounded-full px-2.5 py-1 transition-colors ${
                    locale === "es"
                      ? "bg-[#F7F4EE] text-[#1C1E1C]"
                      : "text-[#F7F4EE]/80 hover:text-white"
                  }`}
                >
                  ES
                </button>
              </div>
            </div>

            {/* Wordmark */}
            <div className="absolute inset-x-5 bottom-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#F3E4DE]/90">
                Embalse de San Juan · Madrid
              </p>
              <p className="font-serif text-3xl font-medium tracking-wide text-[#F7F4EE]">
                Casa del Pantano
              </p>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 sm:p-7">
            <h1 className="font-serif text-2xl font-semibold leading-snug text-[#1C1E1C] sm:text-[26px]">
              {copy.heading}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
              {copy.subtitle}
            </p>

            {/* Unlock Method Tabs */}
            <div
              role="tablist"
              aria-label="Unlock method"
              className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-[#EFEAE0] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "pin"}
                onClick={() => {
                  setActiveTab("pin");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  activeTab === "pin"
                    ? "bg-white text-[#233B2E] shadow-sm"
                    : "text-[#5A625A] hover:text-[#1C1E1C]"
                }`}
              >
                <KeyRound className="h-4 w-4" />
                <span>{copy.tabPin}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "booking"}
                onClick={() => {
                  setActiveTab("booking");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  activeTab === "booking"
                    ? "bg-white text-[#233B2E] shadow-sm"
                    : "text-[#5A625A] hover:text-[#1C1E1C]"
                }`}
              >
                <Ticket className="h-4 w-4" />
                <span>{copy.tabBooking}</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {activeTab === "pin" ? (
                <div>
                  <label
                    htmlFor="guide-pin-input"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]"
                  >
                    {copy.pinLabel}
                  </label>
                  <input
                    ref={pinInputRef}
                    id="guide-pin-input"
                    name="pin"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={16}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={copy.pinPlaceholder}
                    className="mt-2 w-full rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/60 px-4 py-3.5 text-center font-mono text-xl font-semibold tracking-[0.28em] text-[#1C1E1C] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#5A625A]/60 focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
                  />
                  <p className="mt-2 text-xs text-[#5A625A]">{copy.pinHint}</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="guide-code-input"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]"
                    >
                      {copy.codeLabel}
                    </label>
                    <input
                      id="guide-code-input"
                      name="confirmationCode"
                      type="text"
                      autoCapitalize="characters"
                      autoComplete="off"
                      maxLength={30}
                      value={confirmationCode}
                      onChange={(e) => {
                        setConfirmationCode(e.target.value.toUpperCase());
                        if (error) setError(null);
                      }}
                      placeholder={copy.codePlaceholder}
                      className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/60 px-4 py-3 font-mono text-sm font-medium uppercase tracking-wider text-[#1C1E1C] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#5A625A]/60 focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="guide-email-input"
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5A625A]"
                    >
                      {copy.emailLabel}
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A625A]/70" />
                      <input
                        id="guide-email-input"
                        name="email"
                        type="email"
                        autoComplete="email"
                        maxLength={160}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder={copy.emailPlaceholder}
                        className="w-full rounded-xl border border-[#E5DFD3] bg-[#F7F4EE]/60 py-3 pl-10 pr-4 text-sm text-[#1C1E1C] placeholder:text-[#5A625A]/60 focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Error or Rate-Limit Banner */}
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#B86346]/35 bg-[#F3E4DE]/70 px-3.5 py-3 text-sm text-[#7A351E]"
                >
                  {retryCountdown > 0 ? (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B86346]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B86346]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug">{error}</p>
                    {retryCountdown > 0 ? (
                      <p className="mt-1 font-mono text-xs font-semibold text-[#7A351E]">
                        {copy.waitLabel} {formatCountdown(retryCountdown)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting || retryCountdown > 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#233B2E] px-5 py-3.5 text-sm font-semibold tracking-wide text-[#F7F4EE] shadow-sm transition-all hover:bg-[#192C22] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#233B2E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{submitting ? copy.unlockingBtn : copy.unlockBtn}</span>
                {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
              </button>
            </form>

            {/* Discreet privacy footer note */}
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#F7F4EE] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#5A625A]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#233B2E]" />
              <span>{copy.privacyNote}</span>
            </div>
          </div>
        </div>

        {/* Subtle public site link */}
        <p className="mt-6 text-center text-sm text-[#5A625A]">
          {copy.footerPrompt}{" "}
          <Link
            href="/"
            className="font-medium text-[#233B2E] underline decoration-[#233B2E]/35 underline-offset-4 transition-colors hover:text-[#B86346] hover:decoration-[#B86346]"
          >
            {copy.footerLink} →
          </Link>
        </p>
      </main>
    </div>
  );
}
