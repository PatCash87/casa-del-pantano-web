"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  Phone,
  Printer,
  RefreshCw,
  ShieldAlert,
  Wifi,
} from "lucide-react";
import { buildWifiQrPayload } from "@/lib/wifi-qr";
import type { GuestGuideConfig } from "@/types/booking";

type PrintLayoutMode = "bilingual" | "en" | "es";

export default function AdminGuidePrintPage() {
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<GuestGuideConfig | null>(null);

  const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>("bilingual");
  const [includePinInQr, setIncludePinInQr] = useState(true);
  const [siteOrigin, setSiteOrigin] = useState("https://casadelpantano.es");

  const [guideQrDataUrl, setGuideQrDataUrl] = useState<string>("");
  const [wifiQrDataUrl, setWifiQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setSiteOrigin(window.location.origin);
    }
  }, []);

  const loadGuide = useCallback(async () => {
    setLoading(true);
    setUnauthorized(false);
    setError(null);
    try {
      const res = await fetch("/api/admin/guide", {
        cache: "no-store",
      });
      if (res.status === 401) {
        setUnauthorized(true);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        guide?: GuestGuideConfig;
        error?: string;
      };
      if (!res.ok || !data.guide) {
        setError(data.error || "Unable to load guest guide settings.");
        return;
      }
      setGuide(data.guide);
    } catch {
      setError("Network error while loading guest guide settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGuide();
  }, [loadGuide]);

  const guideQrTarget = useMemo(() => {
    if (!guide) return "";
    const cleanOrigin = siteOrigin.replace(/\/+$/, "");
    if (includePinInQr && guide.accessPin.trim()) {
      return `${cleanOrigin}/guide?pin=${encodeURIComponent(guide.accessPin.trim())}`;
    }
    return `${cleanOrigin}/guide`;
  }, [guide, siteOrigin, includePinInQr]);

  const displayGuideUrl = useMemo(() => {
    const cleanOrigin = siteOrigin.replace(/\/+$/, "");
    const stripped = cleanOrigin.replace(/^https?:\/\//, "");
    return `${stripped}/guide`;
  }, [siteOrigin]);

  const wifiPayload = useMemo(() => {
    if (!guide) return "";
    return buildWifiQrPayload(
      guide.secrets.wifi.ssid,
      guide.secrets.wifi.password
    );
  }, [guide]);

  useEffect(() => {
    let active = true;
    if (!guideQrTarget || !wifiPayload) return;

    const qrOpts: QRCode.QRCodeToDataURLOptions = {
      width: 520,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#1C1E1C",
        light: "#FFFFFF",
      },
    };

    Promise.all([
      QRCode.toDataURL(guideQrTarget, qrOpts),
      QRCode.toDataURL(wifiPayload, qrOpts),
    ])
      .then(([gUrl, wUrl]) => {
        if (!active) return;
        setGuideQrDataUrl(gUrl);
        setWifiQrDataUrl(wUrl);
      })
      .catch((err) => {
        console.error("[guide-print] QR generation failed:", err);
      });

    return () => {
      active = false;
    };
  }, [guideQrTarget, wifiPayload]);

  // Loading State
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE] px-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E] shadow-xs">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="mt-4 text-xs font-medium text-[#5A625A]">
          Preparing Welcome & QR Card…
        </p>
      </div>
    );
  }

  // 401 Unauthorized Gate
  if (unauthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F4EE] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E5DFD3] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#233B2E]/10 text-[#233B2E]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-[#1C1E1C]">
            Host Sign-In Required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
            Please sign in to the Casa del Pantano Host Portal to view and print
            your framed Welcome &amp; QR Card with Wi-Fi credentials and House
            PIN.
          </p>
          <Link
            href="/admin"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#233B2E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#192C22]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Sign In at /admin</span>
          </Link>
        </div>
      </div>
    );
  }

  // Generic Error State
  if (error || !guide) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F4EE] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E5DFD3] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-700">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[#1C1E1C]">
            Unable to Load Welcome Card
          </h1>
          <p className="mt-2 text-xs text-[#5A625A]">
            {error || "Unknown error occurred."}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/admin"
              className="rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-4 py-2 text-xs font-semibold text-[#233B2E]"
            >
              Back to /admin
            </Link>
            <button
              type="button"
              onClick={() => void loadGuide()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#233B2E] px-4 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showEn = layoutMode === "bilingual" || layoutMode === "en";
  const showEs = layoutMode === "bilingual" || layoutMode === "es";
  const isBilingual = layoutMode === "bilingual";

  return (
    <div className="min-h-screen bg-[#EFEAE0] pb-12 text-[#1C1E1C] print:min-h-0 print:bg-white print:pb-0">
      {/* Print Page Rules */}
      <style>{`
        @page {
          size: A4 portrait;
          margin: 12mm;
        }
        @media print {
          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {/* On-Screen Toolbar (Hidden when printing) */}
      <header className="sticky top-0 z-20 border-b border-[#D8D1C4] bg-white/95 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-3.5 py-2 text-xs font-semibold text-[#233B2E] transition-colors hover:border-[#233B2E] hover:bg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to /admin</span>
            </Link>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-[#1C1E1C]">
                Printable Framed Welcome &amp; QR Card
              </p>
              <p className="text-[11px] text-[#5A625A]">
                A4 / A5 portrait · Fits on 1 page
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Layout Selector Pills */}
            <div
              role="group"
              aria-label="Card language layout"
              className="inline-flex rounded-full border border-[#E5DFD3] bg-[#F7F4EE] p-0.5 text-xs font-semibold"
            >
              {(
                [
                  { id: "bilingual", label: "Bilingual EN + ES" },
                  { id: "en", label: "English Only" },
                  { id: "es", label: "Español Only" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayoutMode(opt.id)}
                  className={`rounded-full px-3 py-1.5 transition-colors ${
                    layoutMode === opt.id
                      ? "bg-[#233B2E] text-white"
                      : "text-[#5A625A] hover:text-[#1C1E1C]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Include PIN in Guide QR Toggle */}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-3.5 py-1.5 text-xs font-semibold text-[#233B2E]">
              <input
                type="checkbox"
                checked={includePinInQr}
                onChange={(e) => setIncludePinInQr(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#233B2E]"
              />
              <span>Include PIN in Guide QR</span>
            </label>

            {/* Primary Print Button */}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full bg-[#B86346] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#A2543A]"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Printable 1-Page Editorial Welcome & QR Sheet */}
      <main className="mx-auto max-w-[210mm] px-4 pt-8 sm:px-6 print:max-w-none print:p-0">
        <article className="mx-auto bg-[#FAF7F2] p-5 shadow-xl ring-1 ring-[#D8D1C4] sm:p-8 print:m-0 print:w-full print:bg-[#FAF7F2] print:p-0 print:shadow-none print:ring-0">
          {/* Outer Pine Double Hairline Frame */}
          <div className="border-2 border-[#233B2E] p-1.5 print:border-[1.5px]">
            <div className="border border-[#233B2E]/55 bg-[#FAF7F2] px-6 py-7 sm:px-10 sm:py-9 print:px-8 print:py-7">
              {/* Top Wordmark & Location Subtitle */}
              <header className="text-center">
                <div className="inline-flex items-center gap-2.5 text-[10px] font-semibold tracking-[0.26em] text-[#B86346] uppercase">
                  <span className="h-px w-6 bg-[#B86346]/50" />
                  <span>
                    {isBilingual
                      ? "Welcome · Bienvenidos"
                      : showEn
                        ? "Welcome Home"
                        : "Bienvenidos"}
                  </span>
                  <span className="h-px w-6 bg-[#B86346]/50" />
                </div>

                <h1 className="mt-2.5 font-serif text-4xl font-semibold tracking-tight text-[#233B2E] sm:text-5xl print:text-[42px]">
                  Casa del Pantano
                </h1>

                <p className="mt-1.5 text-xs font-medium tracking-[0.18em] text-[#5A625A] uppercase">
                  Embalse de San Juan · San Martín de Valdeiglesias
                </p>

                <div className="mx-auto mt-4 max-w-xl text-xs leading-relaxed text-[#454D46]">
                  {showEn && (
                    <p>
                      Make yourself at home among the pines. Scan below for
                      instant Starlink Wi-Fi and your complete digital house
                      guidebook.
                    </p>
                  )}
                  {showEs && (
                    <p className={showEn ? "mt-1 italic text-[#5A625A]" : ""}>
                      Sentíos como en casa entre los pinos. Escanead abajo para
                      conectaros al Wi-Fi Starlink y abrir vuestra guía digital
                      de la casa.
                    </p>
                  )}
                </div>
              </header>

              {/* Hairline Divider */}
              <div className="my-6 flex items-center justify-center gap-3 print:my-5">
                <span className="h-px flex-1 bg-[#D8D1C4]" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#233B2E]/60" />
                <span className="h-px flex-1 bg-[#D8D1C4]" />
              </div>

              {/* Side-by-Side QR Cards */}
              <section
                aria-label="QR Codes"
                className="grid grid-cols-2 gap-5 sm:gap-7 print:gap-6"
              >
                {/* Card 1: Digital House Guide QR */}
                <div className="flex flex-col items-center rounded-2xl border border-[#D8D1C4] bg-white p-5 text-center print:p-4">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#233B2E]/10 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-[#233B2E] uppercase">
                    <BookOpen className="h-3 w-3" />
                    <span>
                      {isBilingual
                        ? "Digital House Guide · Guía"
                        : showEn
                          ? "Digital House Guide"
                          : "Guía Digital de la Casa"}
                    </span>
                  </div>

                  <div className="mt-4 flex h-44 w-44 items-center justify-center rounded-xl border border-[#EFEAE0] bg-white p-2 sm:h-48 sm:w-48 print:h-44 print:w-44">
                    {guideQrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={guideQrDataUrl}
                        alt="Digital House Guide QR Code"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Loader2 className="h-6 w-6 animate-spin text-[#5A625A]" />
                    )}
                  </div>

                  <div className="mt-3.5 space-y-1">
                    {showEn && (
                      <p className="text-[11.5px] leading-snug font-medium text-[#1C1E1C]">
                        Scan for arrival tips, fireplace 101, pool &amp; local
                        favorites
                      </p>
                    )}
                    {showEs && (
                      <p
                        className={`text-[11px] leading-snug ${
                          showEn
                            ? "italic text-[#5A625A]"
                            : "font-medium text-[#1C1E1C]"
                        }`}
                      >
                        Escanea para ver la guía de la casa, chimenea, piscina y
                        recomendaciones
                      </p>
                    )}
                  </div>
                </div>

                {/* Card 2: Instant Wi-Fi QR */}
                <div className="flex flex-col items-center rounded-2xl border border-[#D8D1C4] bg-white p-5 text-center print:p-4">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#B86346]/15 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-[#8E472F] uppercase">
                    <Wifi className="h-3 w-3" />
                    <span>
                      {isBilingual
                        ? "Instant Wi-Fi · Wi-Fi Directo"
                        : showEn
                          ? "Instant Starlink Wi-Fi"
                          : "Conexión Wi-Fi Starlink"}
                    </span>
                  </div>

                  <div className="mt-4 flex h-44 w-44 items-center justify-center rounded-xl border border-[#EFEAE0] bg-white p-2 sm:h-48 sm:w-48 print:h-44 print:w-44">
                    {wifiQrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={wifiQrDataUrl}
                        alt="Starlink Wi-Fi QR Code"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Loader2 className="h-6 w-6 animate-spin text-[#5A625A]" />
                    )}
                  </div>

                  <div className="mt-3.5 space-y-1">
                    {showEn && (
                      <p className="text-[11.5px] leading-snug font-medium text-[#1C1E1C]">
                        Point your camera to join Starlink Wi-Fi
                      </p>
                    )}
                    {showEs && (
                      <p
                        className={`text-[11px] leading-snug ${
                          showEn
                            ? "italic text-[#5A625A]"
                            : "font-medium text-[#1C1E1C]"
                        }`}
                      >
                        Apunta con tu cámara para conectarte al Wi-Fi
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Printed Fallback Credential Box */}
              <section
                aria-label="Manual Credentials"
                className="mt-6 rounded-2xl border border-[#233B2E]/25 bg-white px-5 py-4 print:mt-5"
              >
                <p className="text-center text-[10px] font-bold tracking-[0.2em] text-[#5A625A] uppercase">
                  {isBilingual
                    ? "Manual Access Details · Acceso Manual"
                    : showEn
                      ? "Manual Access Details"
                      : "Datos de Acceso Manual"}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#EFEAE0] pt-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#5A625A] uppercase">
                      <Wifi className="h-3 w-3 text-[#233B2E]" />
                      <span>
                        {isBilingual
                          ? "Wi-Fi Network / Red"
                          : showEn
                            ? "Wi-Fi Network"
                            : "Red Wi-Fi"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#1C1E1C]">
                      {guide.secrets.wifi.ssid}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#5A625A] uppercase">
                      <KeyRound className="h-3 w-3 text-[#B86346]" />
                      <span>
                        {isBilingual
                          ? "Wi-Fi Password / Contraseña"
                          : showEn
                            ? "Wi-Fi Password"
                            : "Contraseña Wi-Fi"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#1C1E1C] break-all">
                      {guide.secrets.wifi.password}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#5A625A] uppercase">
                      <BookOpen className="h-3 w-3 text-[#233B2E]" />
                      <span>
                        {isBilingual
                          ? "Guide URL / Web Guía"
                          : showEn
                            ? "Guide URL"
                            : "Enlace de la Guía"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-[#233B2E] break-all">
                      {displayGuideUrl}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#5A625A] uppercase">
                      <Lock className="h-3 w-3 text-[#B86346]" />
                      <span>
                        {isBilingual
                          ? "House PIN / Código PIN"
                          : showEn
                            ? "House Guide PIN"
                            : "PIN de la Guía"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold tracking-[0.22em] text-[#233B2E]">
                      {guide.accessPin}
                    </p>
                  </div>
                </div>
              </section>

              {/* Essential Footer Strip */}
              <footer className="mt-6 border-t border-[#D8D1C4] pt-4 print:mt-5">
                <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                  <div className="rounded-xl bg-[#EFEAE0]/65 px-2.5 py-2">
                    <p className="flex items-center justify-center gap-1 text-[9.5px] font-bold tracking-wider text-[#5A625A] uppercase">
                      <Clock className="h-3 w-3 text-[#233B2E]" />
                      <span>
                        {isBilingual
                          ? "Check-out / Salida"
                          : showEn
                            ? "Check-Out"
                            : "Salida"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-serif text-base font-bold text-[#1C1E1C]">
                      {guide.checkOutTime}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#EFEAE0]/65 px-2.5 py-2">
                    <p className="flex items-center justify-center gap-1 text-[9.5px] font-bold tracking-wider text-[#5A625A] uppercase">
                      <Phone className="h-3 w-3 text-[#233B2E]" />
                      <span>
                        {isBilingual
                          ? "Local Contact / Contacto"
                          : showEn
                            ? "Local Manager"
                            : "Contacto Local"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-mono text-[11.5px] font-bold text-[#1C1E1C]">
                      {guide.secrets.contacts.localManagerPhone || "—"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FBF3EE] px-2.5 py-2">
                    <p className="flex items-center justify-center gap-1 text-[9.5px] font-bold tracking-wider text-[#8E472F] uppercase">
                      <ShieldAlert className="h-3 w-3 text-[#B86346]" />
                      <span>
                        {isBilingual
                          ? "Emergency / Urgencias"
                          : showEn
                            ? "Emergency"
                            : "Emergencias"}
                      </span>
                    </p>
                    <p className="mt-0.5 font-serif text-base font-bold text-[#8E472F]">
                      112
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#EFEAE0]/65 px-2.5 py-2">
                    <p className="text-[9.5px] font-bold tracking-wider text-[#5A625A] uppercase">
                      {isBilingual
                        ? "License / Registro"
                        : showEn
                          ? "Madrid VUT"
                          : "Licencia VUT"}
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-bold text-[#233B2E]">
                      VUT VT-15396
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-center font-serif text-xs italic text-[#5A625A]">
                  {isBilingual
                    ? "Enjoy the pines & the lake — Disfrutad del pinar y del pantano · Patrick & Clara"
                    : showEn
                      ? "Wishing you a peaceful stay among the pines · Patrick & Clara"
                      : "Os deseamos una estancia inolvidable entre los pinos · Patrick y Clara"}
                </p>
              </footer>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
