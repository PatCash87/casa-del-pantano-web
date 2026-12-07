"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  CloudRain,
  CloudSun,
  Compass,
  FileCheck2,
  KeyRound,
  LifeBuoy,
  Lock,
  MapPin,
  MessageCircle,
  Moon,
  Navigation,
  Phone,
  Share2,
  ShieldAlert,
  Sparkles,
  Sun,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { AccessSection } from "@/components/guide/AccessSection";
import { CheckoutSection } from "@/components/guide/CheckoutSection";
import { GuideLockScreen } from "@/components/guide/GuideLockScreen";
import { HouseManualSection } from "@/components/guide/HouseManualSection";
import { LocalGuideSection } from "@/components/guide/LocalGuideSection";
import { WhatsAppHelpModal } from "@/components/guide/WhatsAppHelpModal";
import { WifiQrModal } from "@/components/guide/WifiQrModal";
import type {
  GuideWeatherData,
  Locale,
  PublicGuestGuidePayload,
} from "@/types/booking";

type GuideTab = "access" | "manual" | "local" | "checkout" | "help";

const OFFLINE_SNAPSHOT_KEY = "cdp_guide_offline_v1";

function saveOfflineSnapshot(payload: PublicGuestGuidePayload): void {
  if (!payload.unlocked || !payload.guide) return;
  try {
    window.localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
}

function loadOfflineSnapshot(): PublicGuestGuidePayload | null {
  try {
    const raw = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PublicGuestGuidePayload>;
    if (parsed && parsed.unlocked === true && parsed.guide) {
      return parsed as PublicGuestGuidePayload;
    }
    return null;
  } catch {
    return null;
  }
}

function clearOfflineSnapshot(): void {
  try {
    window.localStorage.removeItem(OFFLINE_SNAPSHOT_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

function toTelHref(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, "");
  return digits ? `tel:${digits}` : "";
}

function formatStayDate(isoDate: string, locale: Locale): string {
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parsed);
}

function WeatherIcon({
  code,
  isDay,
  className = "h-3.5 w-3.5",
}: {
  code?: number;
  isDay?: boolean;
  className?: string;
}) {
  if (typeof code === "number") {
    if (code >= 51) return <CloudRain className={className} />;
    if (code >= 2 && code <= 48) return <Cloud className={className} />;
    if (code === 1) return <CloudSun className={className} />;
  }
  if (isDay === false) return <Moon className={className} />;
  return <Sun className={className} />;
}

export function GuestGuideApp() {
  const { locale, setLocale } = usePreferences();
  const searchParams = useSearchParams();

  const [payload, setPayload] = useState<PublicGuestGuidePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  const [activeTab, setActiveTab] = useState<GuideTab>("access");
  const [wifiModalOpen, setWifiModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [weather, setWeather] = useState<GuideWeatherData | null>(null);
  const [shareFeedback, setShareFeedback] = useState(false);
  const [lockingOut, setLockingOut] = useState(false);

  const contentTopRef = useRef<HTMLDivElement | null>(null);
  const localeRef = useRef<Locale>(locale);
  localeRef.current = locale;
  const bootstrapPromiseRef = useRef<
    Promise<{
      payload: PublicGuestGuidePayload;
      unlockError: string | null;
      isOfflineMode: boolean;
    }> | null
  >(null);

  // Register scoped offline Service Worker for /guide
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker
      .register("/guide-sw.js", { scope: "/guide" })
      .catch(() => {
        // Silently ignore in environments where SW is unsupported or blocked
      });
  }, []);

  // Initial load + deep-link auto-unlock (?pin=XXXX or ?booking=ID&token=TOKEN)
  useEffect(() => {
    let cancelled = false;

    const pinParam = searchParams.get("pin")?.trim() || "";
    const bookingParam = searchParams.get("booking")?.trim() || "";
    const tokenParam = searchParams.get("token")?.trim() || "";

    const stripQueryParams = () => {
      if (typeof window !== "undefined" && window.location.search) {
        window.history.replaceState({}, "", "/guide");
      }
    };

    async function runBootstrap(): Promise<{
      payload: PublicGuestGuidePayload;
      unlockError: string | null;
      isOfflineMode: boolean;
    }> {
      // 1. Deep-link auto-unlock
      if (pinParam || (bookingParam && tokenParam)) {
        try {
          const body =
            bookingParam && tokenParam
              ? { method: "token", bookingId: bookingParam, token: tokenParam }
              : { method: "pin", pin: pinParam };

          const res = await fetch("/api/guide/unlock", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(body),
          });

          stripQueryParams();

          const data = (await res.json().catch(() => null)) as
            | (PublicGuestGuidePayload & { error?: string })
            | null;

          if (res.ok && data?.unlocked && data.guide) {
            saveOfflineSnapshot(data);
            return {
              payload: data,
              unlockError: null,
              isOfflineMode: false,
            };
          }

          clearOfflineSnapshot();
          return {
            payload: { unlocked: false },
            unlockError:
              data?.error ||
              (localeRef.current === "es"
                ? "Este enlace de acceso no es válido o ha caducado. Introduce tu PIN o código de reserva."
                : "This guest guide link is invalid or has expired. Please enter your House PIN or booking code."),
            isOfflineMode: false,
          };
        } catch {
          stripQueryParams();
          // Fall through to offline snapshot check below
        }
      }

      // 2. Normal GET /api/guide session fetch
      try {
        const res = await fetch("/api/guide", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        if (res.ok) {
          const data = (await res.json()) as PublicGuestGuidePayload;

          if (data.unlocked && data.guide) {
            saveOfflineSnapshot(data);
            return {
              payload: data,
              unlockError: null,
              isOfflineMode: false,
            };
          }

          clearOfflineSnapshot();
          return {
            payload: { unlocked: false },
            unlockError: null,
            isOfflineMode: false,
          };
        }
      } catch {
        // Likely offline in the pine forest — check local snapshot ONLY if previously unlocked
        const snapshot = loadOfflineSnapshot();
        if (snapshot?.unlocked && snapshot.guide) {
          return {
            payload: snapshot,
            unlockError: null,
            isOfflineMode: true,
          };
        }
      }

      return {
        payload: { unlocked: false },
        unlockError: null,
        isOfflineMode: false,
      };
    }

    if (!bootstrapPromiseRef.current) {
      bootstrapPromiseRef.current = runBootstrap();
    }

    void bootstrapPromiseRef.current.then((result) => {
      if (cancelled) return;
      setPayload(result.payload);
      setUnlockError(result.unlockError);
      setIsOfflineMode(result.isOfflineMode);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  // Fetch subtle live weather once unlocked (fails silently if offline)
  useEffect(() => {
    if (!payload?.unlocked) return;
    let active = true;

    fetch("/api/guide/weather", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GuideWeatherData | null) => {
        if (active && data?.available) {
          setWeather(data);
        }
      })
      .catch(() => {
        // Silent fail when offline
      });

    return () => {
      active = false;
    };
  }, [payload?.unlocked]);

  const handleUnlocked = useCallback((unlockedPayload: PublicGuestGuidePayload) => {
    setPayload(unlockedPayload);
    setUnlockError(null);
    setIsOfflineMode(false);
    saveOfflineSnapshot(unlockedPayload);
  }, []);

  const handleLock = useCallback(async () => {
    if (lockingOut) return;
    setLockingOut(true);
    clearOfflineSnapshot();
    try {
      await fetch("/api/guide", { method: "DELETE" });
    } catch {
      // Proceed to locked UI even if offline
    } finally {
      setPayload({ unlocked: false });
      setWeather(null);
      setIsOfflineMode(false);
      setActiveTab("access");
      setLockingOut(false);
    }
  }, [lockingOut]);

  const selectTab = useCallback((tab: GuideTab, scrollToContent = false) => {
    setActiveTab(tab);
    if (scrollToContent && contentTopRef.current) {
      contentTopRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, []);

  // Loading state
  if (loading || payload === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE] px-6 text-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#233B2E]" />
          <p className="font-serif text-2xl tracking-wide text-[#1C1E1C]">
            Casa del Pantano
          </p>
          <p className="text-xs uppercase tracking-[0.2em] text-[#5A625A]">
            {locale === "es" ? "Cargando guía..." : "Loading Guest Guide..."}
          </p>
        </div>
      </div>
    );
  }

  // STRICT PRIVACY GATE: render ONLY the lock screen when not unlocked
  if (!payload.unlocked || !payload.guide) {
    return (
      <GuideLockScreen
        onUnlocked={handleUnlocked}
        initialError={unlockError}
      />
    );
  }

  const { guide, bookingContext } = payload;
  const { arrival, wifi, contacts } = guide.secrets;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${arrival.lat},${arrival.lng}`
  )}`;

  const weatherLabel =
    weather?.available && typeof weather.temperatureC === "number"
      ? typeof weather.lowC === "number" && typeof weather.highC === "number"
        ? `${weather.temperatureC}°C · ${weather.lowC}°/${weather.highC}°`
        : `${weather.temperatureC}°C`
      : null;

  const copy =
    locale === "es"
      ? {
          guideSubtitle: "Guía Privada de Huéspedes",
          offlineBadge: "Modo sin conexión · Copia guardada",
          shareBtn: "Compartir",
          sharedBtn: "¡Copiado!",
          lockBtn: "Bloquear",
          heroEyebrow: "Embalse de San Juan · San Martín de Valdeiglesias",
          heroTitle: "Bienvenidos a Casa del Pantano",
          checkIn: "Check-in",
          checkOut: "Check-out",
          welcomeBack: (name: string) => `¡Hola, ${name}!`,
          guestsLabel: (n: number) => (n === 1 ? "1 huésped" : `${n} huéspedes`),
          sesPendingTitle: "Registro de viajeros obligatorio (SES.Hospedajes)",
          sesPendingDesc:
            "Completa los datos de los huéspedes antes de llegar para cumplir con el RD 933/2021.",
          sesPendingCta: "Completar Registro Ahora",
          sesDoneBadge: "Registro SES completado",
          tileWifi: "Wi-Fi",
          tileWifiSub: "Ver QR y clave",
          tileDirections: "Cómo Llegar",
          tileDirectionsSub: "Google Maps",
          tileHelp: "Ayuda WhatsApp",
          tileHelpSub: "Contacto local",
          tileEmergency: "112 Urgencias",
          tileEmergencySub: "Teléfonos clave",
          tabAccess: "Acceso",
          tabManual: "Manual",
          tabLocal: "Zona",
          tabCheckout: "Salida",
          tabHelp: "Ayuda / 112",
          helpEyebrow: "Tranquilidad 24/7",
          helpTitle: "Ayuda y Emergencias",
          helpSubtitle:
            "Para cualquier consulta o avería en la casa, escríbenos por WhatsApp. Para urgencias médicas, incendio o policía, llama directamente al 112.",
          helpComposerTitle: "¿Necesitas ayuda con algo en la casa?",
          helpComposerDesc:
            "Envía un mensaje estructurado por WhatsApp a nuestra persona de contacto local o llámale directamente si es urgente.",
          helpComposerBtn: "Abrir Asistente WhatsApp",
          emergencyHeading: "Teléfonos de Emergencia (España / Sierra Oeste)",
          emergencyAddressLabel: "Dirección para dictar a emergencias (112):",
          callNow: "Llamar",
        }
      : {
          guideSubtitle: "Private Guest Guide",
          offlineBadge: "Offline Mode · Saved Copy",
          shareBtn: "Share",
          sharedBtn: "Copied!",
          lockBtn: "Lock",
          heroEyebrow: "Embalse de San Juan · San Martín de Valdeiglesias",
          heroTitle: "Welcome to Casa del Pantano",
          checkIn: "Check-in",
          checkOut: "Check-out",
          welcomeBack: (name: string) => `Welcome, ${name}`,
          guestsLabel: (n: number) => (n === 1 ? "1 guest" : `${n} guests`),
          sesPendingTitle: "Mandatory Spanish Guest Check-In (SES.Hospedajes)",
          sesPendingDesc:
            "Please complete your group's traveler registration ahead of arrival under Spanish Royal Decree 933/2021.",
          sesPendingCta: "Complete Guest Check-In",
          sesDoneBadge: "SES Check-In Complete",
          tileWifi: "Wi-Fi",
          tileWifiSub: "Scan QR / Copy",
          tileDirections: "Directions",
          tileDirectionsSub: "Google Maps",
          tileHelp: "WhatsApp Help",
          tileHelpSub: "Local manager",
          tileEmergency: "112 Emergency",
          tileEmergencySub: "Key numbers",
          tabAccess: "Access",
          tabManual: "House Manual",
          tabLocal: "Local Guide",
          tabCheckout: "Check-Out",
          tabHelp: "Help & 112",
          helpEyebrow: "24/7 Peace of Mind",
          helpTitle: "Help & Emergencies",
          helpSubtitle:
            "For any house question or issue, message our local manager via WhatsApp. For medical, fire, or police emergencies, dial 112 immediately.",
          helpComposerTitle: "Need help with anything at the house?",
          helpComposerDesc:
            "Send a structured WhatsApp message to our local property manager — or tap Urgent to call directly.",
          helpComposerBtn: "Open WhatsApp Help Composer",
          emergencyHeading: "Emergency Numbers (Spain / Sierra Oeste)",
          emergencyAddressLabel: "House address to read to 112 dispatch:",
          callNow: "Call",
        };

  // Safe group sharing: NEVER includes booking code, email, PIN, or secret token
  async function handleShareWithGroup() {
    const guideUrl = `${window.location.origin}/guide`;
    const shareText =
      locale === "es"
        ? `🏡 Casa del Pantano — Guía de Huéspedes\n\nAquí tenéis nuestra guía con la llegada, Wi-Fi y recomendaciones (usad el PIN de la casa que compartimos en el grupo):\n${guideUrl}\n\n📍 Cómo llegar (Google Maps):\n${googleMapsUrl}`
        : `🏡 Casa del Pantano — Guest Guide\n\nHere's our digital house guide with arrival details, Wi-Fi, and local spots (unlock with the House PIN shared in our group):\n${guideUrl}\n\n📍 Directions (Google Maps):\n${googleMapsUrl}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Casa del Pantano — Guest Guide",
          text: shareText,
          url: guideUrl,
        });
        return;
      } catch (err) {
        // If user cancelled native share, stop silently; otherwise fall back to clipboard
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setShareFeedback(true);
      window.setTimeout(() => setShareFeedback(false), 2400);
    } catch {
      // Ignore clipboard failures
    }
  }

  const navItems: Array<{
    id: GuideTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: "access",
      label: copy.tabAccess,
      shortLabel: copy.tabAccess,
      icon: KeyRound,
    },
    {
      id: "manual",
      label: copy.tabManual,
      shortLabel: locale === "es" ? "Manual" : "Manual",
      icon: BookOpen,
    },
    {
      id: "local",
      label: copy.tabLocal,
      shortLabel: locale === "es" ? "Zona" : "Local",
      icon: Compass,
    },
    {
      id: "checkout",
      label: copy.tabCheckout,
      shortLabel: locale === "es" ? "Salida" : "Check-Out",
      icon: ClipboardCheck,
    },
    {
      id: "help",
      label: copy.tabHelp,
      shortLabel: locale === "es" ? "112" : "Help",
      icon: LifeBuoy,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F4EE] pb-24 text-[#1C1E1C] md:pb-16">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5DFD3]/90 bg-[#F7F4EE]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
          {/* Left: Wordmark + Weather */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0">
              <p className="truncate font-serif text-xl font-semibold tracking-wide text-[#1C1E1C] sm:text-2xl">
                Casa del Pantano
              </p>
              <p className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5A625A] sm:block">
                {copy.guideSubtitle}
              </p>
            </div>

            {weatherLabel ? (
              <span
                title="San Martín de Valdeiglesias"
                className="hidden items-center gap-1.5 rounded-full border border-[#E5DFD3] bg-white px-3 py-1 text-xs font-medium text-[#233B2E] sm:inline-flex"
              >
                <WeatherIcon
                  code={weather?.weatherCode}
                  isDay={weather?.isDay}
                  className="h-3.5 w-3.5 text-[#B86346]"
                />
                <span>{weatherLabel}</span>
              </span>
            ) : null}
          </div>

          {/* Right: Share + EN/ES + Lock */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void handleShareWithGroup()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#EFEAE0] sm:px-3.5"
              title={copy.shareBtn}
            >
              {shareFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#233B2E]" />
                  <span>{copy.sharedBtn}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{copy.shareBtn}</span>
                </>
              )}
            </button>

            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center rounded-full border border-[#E5DFD3] bg-[#EFEAE0] p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded-full px-2 py-1 transition-colors ${
                  locale === "en"
                    ? "bg-[#233B2E] text-[#F7F4EE]"
                    : "text-[#5A625A] hover:text-[#1C1E1C]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("es")}
                className={`rounded-full px-2 py-1 transition-colors ${
                  locale === "es"
                    ? "bg-[#233B2E] text-[#F7F4EE]"
                    : "text-[#5A625A] hover:text-[#1C1E1C]"
                }`}
              >
                ES
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleLock()}
              disabled={lockingOut}
              aria-label={copy.lockBtn}
              title={copy.lockBtn}
              className="inline-flex items-center gap-1 rounded-full border border-[#E5DFD3] bg-white p-2 text-xs font-medium text-[#5A625A] transition-colors hover:border-[#B86346]/40 hover:text-[#B86346] sm:px-3 sm:py-1.5"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{copy.lockBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-5 sm:px-6 sm:pt-7">
        {/* Offline Mode Pill */}
        {isOfflineMode ? (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#233B2E]/20 bg-[#EFEAE0] px-4 py-2.5 text-xs font-medium text-[#233B2E]">
            <WifiOff className="h-4 w-4 shrink-0 text-[#B86346]" />
            <span>{copy.offlineBadge}</span>
          </div>
        ) : null}

        {/* Editorial Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E5DFD3] bg-[#233B2E] shadow-[0_20px_50px_-24px_rgba(28,30,28,0.4)]">
          <div className="relative h-56 w-full sm:h-64">
            <img
              src="/images/photos/photo-31-rear-facade-pines.jpg"
              alt="Casa del Pantano nestled beneath Mediterranean pine trees"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#192C22]/92 via-[#192C22]/45 to-[#192C22]/20" />

            {/* Mobile Weather Pill inside Hero */}
            {weatherLabel ? (
              <div className="absolute right-4 top-4 sm:hidden">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#192C22]/75 px-3 py-1 text-xs font-medium text-[#F7F4EE] backdrop-blur-md">
                  <WeatherIcon
                    code={weather?.weatherCode}
                    isDay={weather?.isDay}
                    className="h-3.5 w-3.5 text-[#F3E4DE]"
                  />
                  <span>{weatherLabel}</span>
                </span>
              </div>
            ) : null}

            <div className="absolute inset-x-5 bottom-5 sm:inset-x-7 sm:bottom-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F3E4DE]/90">
                {copy.heroEyebrow}
              </p>
              <h1 className="mt-1 font-serif text-3xl font-medium leading-tight text-[#F7F4EE] sm:text-4xl">
                {bookingContext
                  ? copy.welcomeBack(bookingContext.guestFirstName)
                  : copy.heroTitle}
              </h1>

              {/* Check-in / Check-out pills */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-medium text-[#F7F4EE] backdrop-blur-md">
                  <Clock className="h-3.5 w-3.5 text-[#F3E4DE]" />
                  {copy.checkIn} {guide.checkInTime}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-medium text-[#F7F4EE] backdrop-blur-md">
                  <Clock className="h-3.5 w-3.5 text-[#F3E4DE]" />
                  {copy.checkOut} {guide.checkOutTime}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Personalized Direct Booking Welcome Card */}
        {bookingContext ? (
          <section className="mt-4 rounded-3xl border border-[#233B2E]/20 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#EFEAE0] px-3 py-1 font-mono text-xs font-semibold tracking-wider text-[#233B2E]">
                    {bookingContext.confirmationCode}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5A625A]">
                    <Calendar className="h-3.5 w-3.5 text-[#B86346]" />
                    {formatStayDate(bookingContext.checkIn, locale)} –{" "}
                    {formatStayDate(bookingContext.checkOut, locale)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5A625A]">
                    <Users className="h-3.5 w-3.5 text-[#233B2E]" />
                    {copy.guestsLabel(bookingContext.guests)}
                  </span>
                </div>

                {bookingContext.sesCheckinCompleted ? (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#233B2E]">
                    <CheckCircle2 className="h-4 w-4 text-[#233B2E]" />
                    <span>{copy.sesDoneBadge}</span>
                  </p>
                ) : (
                  <div className="mt-2.5">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-[#7A351E]">
                      <FileCheck2 className="h-4 w-4 shrink-0 text-[#B86346]" />
                      <span>{copy.sesPendingTitle}</span>
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5A625A]">
                      {copy.sesPendingDesc}
                    </p>
                  </div>
                )}
              </div>

              {!bookingContext.sesCheckinCompleted ? (
                <Link
                  href={bookingContext.checkinUrl}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B86346] px-4 py-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#9D4F35] sm:text-sm"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>{copy.sesPendingCta}</span>
                </Link>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Optional Seasonal Banner */}
        {guide.seasonalBanner.enabled ? (
          <section
            className={`mt-4 rounded-2xl border px-4 py-3.5 sm:px-5 ${
              guide.seasonalBanner.tone === "warm"
                ? "border-[#B86346]/30 bg-[#F3E4DE]/65 text-[#7A351E]"
                : "border-[#233B2E]/20 bg-[#233B2E]/[0.06] text-[#192C22]"
            }`}
          >
            <div className="flex items-start gap-3">
              <Sparkles
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  guide.seasonalBanner.tone === "warm"
                    ? "text-[#B86346]"
                    : "text-[#233B2E]"
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.12em]">
                  {guide.seasonalBanner.title[locale] ||
                    guide.seasonalBanner.title.en}
                </p>
                <p className="mt-1 text-xs leading-relaxed opacity-90 sm:text-sm">
                  {guide.seasonalBanner.body[locale] ||
                    guide.seasonalBanner.body.en}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {/* 4 Quick-Action Mobile & Desktop Tiles */}
        <section
          aria-label="Quick Actions"
          className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
        >
          <button
            type="button"
            onClick={() => setWifiModalOpen(true)}
            className="group flex items-center gap-2.5 rounded-2xl border border-[#E5DFD3] bg-white p-3 text-left shadow-sm transition-all hover:border-[#233B2E]/35 hover:shadow-md sm:gap-3 sm:p-3.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#233B2E] text-[#F7F4EE] transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
              <Wifi className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight text-[#1C1E1C] sm:text-sm">
                {copy.tileWifi}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#5A625A]">
                {copy.tileWifiSub}
              </p>
            </div>
          </button>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-2.5 rounded-2xl border border-[#E5DFD3] bg-white p-3 text-left shadow-sm transition-all hover:border-[#233B2E]/35 hover:shadow-md sm:gap-3 sm:p-3.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E] transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
              <Navigation className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight text-[#1C1E1C] sm:text-sm">
                {copy.tileDirections}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#5A625A]">
                {copy.tileDirectionsSub}
              </p>
            </div>
          </a>

          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            className="group flex items-center gap-2.5 rounded-2xl border border-[#E5DFD3] bg-white p-3 text-left shadow-sm transition-all hover:border-[#233B2E]/35 hover:shadow-md sm:gap-3 sm:p-3.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#233B2E] transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
              <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight text-[#1C1E1C] sm:text-sm">
                {copy.tileHelp}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#5A625A]">
                {copy.tileHelpSub}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectTab("help", true)}
            className="group flex items-center gap-2.5 rounded-2xl border border-[#B86346]/30 bg-[#F3E4DE]/55 p-3 text-left shadow-sm transition-all hover:border-[#B86346] hover:bg-[#F3E4DE] sm:gap-3 sm:p-3.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B86346] text-white transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
              <ShieldAlert className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight text-[#7A351E] sm:text-sm">
                {copy.tileEmergency}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#7A351E]/80">
                {copy.tileEmergencySub}
              </p>
            </div>
          </button>
        </section>

        {/* Scroll anchor visible on all breakpoints */}
        <div ref={contentTopRef} className="scroll-mt-20" />

        {/* Desktop Horizontal Section Tabs */}
        <div className="mt-7 hidden border-b border-[#E5DFD3] md:block">
          <nav
            aria-label="Guide Sections"
            className="flex items-center gap-2 pb-3"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
                    active
                      ? "bg-[#233B2E] text-[#F7F4EE] shadow-sm"
                      : "text-[#5A625A] hover:bg-[#EFEAE0] hover:text-[#1C1E1C]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Section Body */}
        <div className="mt-6">
          {activeTab === "access" ? (
            <AccessSection
              secrets={guide.secrets}
              checkInTime={guide.checkInTime}
              onOpenWifiQr={() => setWifiModalOpen(true)}
              onOpenWhatsAppHelp={() => setHelpModalOpen(true)}
            />
          ) : null}

          {activeTab === "manual" ? (
            <HouseManualSection sections={guide.manualSections} />
          ) : null}

          {activeTab === "local" ? (
            <LocalGuideSection spots={guide.localSpots} />
          ) : null}

          {activeTab === "checkout" ? (
            <CheckoutSection
              items={guide.checkoutChecklist}
              checkOutTime={guide.checkOutTime}
            />
          ) : null}

          {activeTab === "help" ? (
            <div className="space-y-6 animate-fade-soft">
              {/* WhatsApp Structured Help Launch Card */}
              <section className="rounded-3xl border border-[#233B2E]/20 bg-[#233B2E] p-5 text-[#F7F4EE] shadow-sm sm:p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F3E4DE]/80">
                  {copy.helpEyebrow}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-[#F7F4EE] sm:text-3xl">
                  {copy.helpTitle}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#F7F4EE]/85">
                  {copy.helpSubtitle}
                </p>

                <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:flex sm:items-center sm:justify-between sm:gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {copy.helpComposerTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#F7F4EE]/80">
                      {copy.helpComposerDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHelpModalOpen(true)}
                    className="mt-3.5 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F7F4EE] px-4 py-3 text-sm font-semibold text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0] sm:mt-0 sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4 text-[#233B2E]" />
                    <span>{copy.helpComposerBtn}</span>
                  </button>
                </div>
              </section>

              {/* Emergency Contacts Card */}
              <section className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="h-5 w-5 text-[#B86346]" />
                  <h3 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
                    {copy.emergencyHeading}
                  </h3>
                </div>

                {/* Exact Address Callout for 112 Dispatch */}
                <div className="mt-4 rounded-2xl border border-[#B86346]/30 bg-[#F3E4DE]/55 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86346]">
                    {copy.emergencyAddressLabel}
                  </p>
                  <p className="mt-1 flex items-start gap-2 text-sm font-semibold text-[#1C1E1C]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B86346]" />
                    <span>{arrival.exactAddress}</span>
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  {guide.emergencyContacts.map((contact) => {
                    const telHref = toTelHref(contact.number);
                    const isPrimary112 = contact.number.trim() === "112";
                    return (
                      <div
                        key={contact.id}
                        className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                          isPrimary112
                            ? "border-[#B86346]/40 bg-[#F3E4DE]/35"
                            : "border-[#E5DFD3] bg-[#F7F4EE]/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-base font-semibold text-[#1C1E1C]">
                            {contact.label[locale] || contact.label.en}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5A625A] sm:text-sm">
                            {contact.note[locale] || contact.note.en}
                          </p>
                        </div>

                        {telHref ? (
                          <a
                            href={telHref}
                            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                              isPrimary112
                                ? "bg-[#B86346] text-white hover:bg-[#9D4F35]"
                                : "bg-[#233B2E] text-[#F7F4EE] hover:bg-[#192C22]"
                            }`}
                          >
                            <Phone className="h-4 w-4" />
                            <span>
                              {copy.callNow} {contact.number}
                            </span>
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </main>

      {/* Fixed Bottom Mobile Navigation Bar */}
      <nav
        aria-label="Mobile Guide Navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E5DFD3] bg-[#F7F4EE]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 px-1 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id, true)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
                  active ? "text-[#233B2E]" : "text-[#5A625A]"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-[#233B2E] text-[#F7F4EE]" : "bg-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={`max-w-full truncate px-0.5 text-[10px] leading-none ${
                    active ? "font-bold text-[#233B2E]" : "font-medium"
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <WifiQrModal
        open={wifiModalOpen}
        onClose={() => setWifiModalOpen(false)}
        ssid={wifi.ssid}
        password={wifi.password}
        routerLocation={wifi.routerLocation[locale] || wifi.routerLocation.en}
        speedNote={wifi.speedNote[locale] || wifi.speedNote.en}
      />

      <WhatsAppHelpModal
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
        contacts={contacts}
        bookingContext={bookingContext}
      />
    </div>
  );
}
