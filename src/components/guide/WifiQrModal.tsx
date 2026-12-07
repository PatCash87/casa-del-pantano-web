"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Wifi, X } from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { buildWifiQrPayload } from "@/lib/wifi-qr";

interface WifiQrModalProps {
  open: boolean;
  onClose: () => void;
  ssid: string;
  password: string;
  routerLocation?: string;
  speedNote?: string;
}

export function WifiQrModal({
  open,
  onClose,
  ssid,
  password,
  routerLocation,
  speedNote,
}: WifiQrModalProps) {
  const { locale } = usePreferences();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const [copiedField, setCopiedField] = useState<"ssid" | "password" | null>(
    null
  );

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setQrError(false);

    const payload = buildWifiQrPayload(ssid, password);
    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: {
        dark: "#1C1E1C",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, ssid, password]);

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

  const copy =
    locale === "es"
      ? {
          title: "Conectar al Wi-Fi Starlink",
          subtitle:
            "Apunta la cámara de tu iPhone o Android al código QR para conectarte automáticamente.",
          network: "Red Wi-Fi (SSID)",
          password: "Contraseña",
          copyPassword: "Copiar Contraseña",
          copied: "¡Copiada!",
          close: "Cerrar",
          qrFallback:
            "No pudimos generar el código QR. Copia la contraseña manualmente abajo.",
        }
      : {
          title: "Join Starlink Wi-Fi",
          subtitle:
            "Point your iPhone or Android camera at this QR code to connect automatically.",
          network: "Wi-Fi Network (SSID)",
          password: "Password",
          copyPassword: "Copy Password",
          copied: "Copied!",
          close: "Close",
          qrFallback:
            "Could not render QR code. You can copy the password manually below.",
        };

  async function handleCopy(value: string, field: "ssid" | "password") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 2200);
    } catch {
      // Clipboard API might be unavailable in restricted contexts
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wifi-qr-modal-title"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1C1E1C]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E5DFD3] bg-[#F7F4EE] p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#233B2E] text-[#F7F4EE]">
              <Wifi className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="wifi-qr-modal-title"
                className="font-serif text-2xl font-semibold text-[#1C1E1C]"
              >
                {copy.title}
              </h2>
              <p className="text-xs text-[#5A625A]">Casa del Pantano</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#5A625A] transition-colors hover:bg-[#EFEAE0] hover:text-[#1C1E1C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#5A625A]">
          {copy.subtitle}
        </p>

        {/* QR Code Frame */}
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-[#E5DFD3] bg-white p-5 shadow-sm">
          {qrError ? (
            <p className="py-10 text-center text-sm text-[#5A625A]">
              {copy.qrFallback}
            </p>
          ) : qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Wi-Fi QR code for ${ssid}`}
              className="h-56 w-56 rounded-lg object-contain sm:h-64 sm:w-64"
            />
          ) : (
            <div className="flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#233B2E]" />
            </div>
          )}
        </div>

        {/* Network + Password Credentials */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-white px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
                {copy.network}
              </p>
              <p className="mt-0.5 truncate font-mono text-sm font-semibold text-[#1C1E1C]">
                {ssid}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(ssid, "ssid")}
              aria-label={`Copy ${ssid}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E5DFD3] bg-[#F7F4EE] px-2.5 py-1.5 text-xs font-medium text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0]"
            >
              {copiedField === "ssid" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#233B2E]" />
                  <span>{copy.copied}</span>
                </>
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#5A625A]" />
              )}
            </button>
          </div>

          <div className="rounded-2xl border border-[#E5DFD3] bg-white px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A625A]">
              {copy.password}
            </p>
            <p className="mt-0.5 break-all font-mono text-base font-semibold text-[#1C1E1C]">
              {password}
            </p>
          </div>
        </div>

        {/* Primary 1-tap copy password button */}
        <button
          type="button"
          onClick={() => void handleCopy(password, "password")}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#233B2E] px-4 py-3.5 text-sm font-semibold text-[#F7F4EE] transition-colors hover:bg-[#192C22]"
        >
          {copiedField === "password" ? (
            <>
              <Check className="h-4 w-4" />
              <span>{copy.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>{copy.copyPassword}</span>
            </>
          )}
        </button>

        {speedNote || routerLocation ? (
          <div className="mt-4 space-y-1 rounded-xl bg-[#EFEAE0]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[#5A625A]">
            {speedNote ? <p>{speedNote}</p> : null}
            {routerLocation ? <p>{routerLocation}</p> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
