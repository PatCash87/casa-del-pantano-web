"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import { AdminDashboard } from "./AdminDashboard";
import type { AdminOverviewData } from "./types";

const ALLOWED_HOSTS = [
  { email: "patricke@gmail.com", label: "Patrick Elliott" },
  { email: "clara.elliott.bauza@gmail.com", label: "Clara Bauza" },
] as const;

export function AdminAuthGate() {
  const searchParams = useSearchParams();
  const authErrorParam = searchParams.get("error");
  const { locale, setLocale } = usePreferences();

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [status, setStatus] = useState<"checking" | "unauthenticated" | "authenticated">(
    "checking"
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDevEmail, setSelectedDevEmail] = useState<string>(
    ALLOWED_HOSTS[0].email
  );
  const [devLoginLoading, setDevLoginLoading] = useState(false);
  const [devLoginError, setDevLoginError] = useState<string | null>(null);
  const [devLoginDisabled, setDevLoginDisabled] = useState(false);

  const fetchOverview = useCallback(async (opts?: { refreshAirbnb?: boolean }) => {
    setLoadError(null);
    try {
      const qs = opts?.refreshAirbnb ? "?refreshAirbnb=1" : "";
      const res = await fetch(`/api/admin/overview${qs}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        setOverview(null);
        setStatus("unauthenticated");
        return null;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as AdminOverviewData;
      setOverview(data);
      setStatus("authenticated");
      return data;
    } catch {
      setLoadError(
        locale === "es"
          ? "No pudimos conectar con el panel de propietarios. Inténtalo de nuevo."
          : "Unable to connect to the Host Portal right now. Please try again."
      );
      setStatus("unauthenticated");
      return null;
    }
  }, [locale]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  const handleDevLogin = async () => {
    setDevLoginLoading(true);
    setDevLoginError(null);
    try {
      const res = await fetch("/api/admin/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: selectedDevEmail }),
      });

      if (res.status === 403) {
        setDevLoginDisabled(true);
        setDevLoginError(
          locale === "es"
            ? "El acceso demo local está desactivado en producción. Inicia sesión con Google."
            : "Local dev sign-in is disabled in this environment. Please sign in with Google."
        );
        return;
      }

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setDevLoginError(
          data.error ||
            (locale === "es"
              ? "No se pudo iniciar sesión en modo local."
              : "Could not sign in with local dev mode.")
        );
        return;
      }

      await fetchOverview();
    } catch {
      setDevLoginError(
        locale === "es"
          ? "Error de conexión al iniciar sesión."
          : "Network error during sign-in."
      );
    } finally {
      setDevLoginLoading(false);
    }
  };

  const handleSignedOut = () => {
    setOverview(null);
    setStatus("unauthenticated");
  };

  if (status === "checking") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE] px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E] shadow-xs">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="mt-4 font-serif text-2xl text-[#1C1E1C]">
          {locale === "es"
            ? "Verificando acceso de propietario..."
            : "Verifying host session..."}
        </p>
      </div>
    );
  }

  if (status === "authenticated" && overview) {
    return (
      <AdminDashboard
        overview={overview}
        onOverviewChange={setOverview}
        onRefreshOverview={fetchOverview}
        onSignedOut={handleSignedOut}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F4EE] font-sans text-[#1C1E1C]">
      {/* Minimal Top Bar */}
      <header className="border-b border-[#E5DFD3] bg-[#F7F4EE]/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-sm font-medium text-[#5A625A] transition-colors hover:text-[#233B2E]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E] transition-transform group-hover:-translate-x-0.5">
              <ArrowLeft className="h-4 w-4" />
            </span>
            <span>{locale === "es" ? "Volver a la web" : "Back to Live Site"}</span>
          </Link>

          <div className="inline-flex rounded-full border border-[#E5DFD3] bg-white p-0.5 text-xs font-medium">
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

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-sm">
          {/* Refined Header */}
          <div className="bg-[#233B2E] px-8 py-9 text-center text-white">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-[#F7F4EE]">
              <Lock className="h-5 w-5" />
            </div>
            <p className="mt-4 text-[11px] font-semibold tracking-[0.2em] text-[#D4E2D8] uppercase">
              Casa del Pantano · VUT VT-15396
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-white">
              {locale === "es" ? "Portal de Propietarios" : "Host Portal Sign-In"}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#D8E5DC]">
              {locale === "es"
                ? "Gestión privada de reservas directas, fianzas, tarifas Airbnb y bloqueos familiares."
                : "Private management for direct bookings, deposits, Airbnb pricing peg & family calendar blocks."}
            </p>
          </div>

          <div className="p-7 sm:p-8">
            {/* Auth Error Query Param */}
            {authErrorParam && (
              <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#B86346]/35 bg-[#B86346]/10 p-3.5 text-xs text-[#8E472F]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {authErrorParam === "AccessDenied"
                      ? locale === "es"
                        ? "Acceso denegado"
                        : "Access Denied"
                      : locale === "es"
                        ? "No se pudo completar el inicio de sesión"
                        : "Sign-in could not be completed"}
                  </p>
                  <p className="mt-0.5">
                    {locale === "es"
                      ? "Solo las cuentas autorizadas de los propietarios pueden acceder a este portal."
                      : "Only allowlisted host Google accounts can access this portal."}
                  </p>
                </div>
              </div>
            )}

            {loadError && (
              <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{loadError}</p>
              </div>
            )}

            {/* Primary Google OAuth CTA */}
            <a
              href="/api/auth/signin/google?callbackUrl=/admin"
              className="flex w-full items-center justify-center gap-3 rounded-full bg-[#233B2E] px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1B2F24]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5c1.61 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.72 14.97 1 12 1 7.39 1 3.44 3.66 1.54 7.53l3.66 2.84C6.07 7.29 8.79 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.2 14.37A7.1 7.1 0 0 1 4.82 12c0-.82.14-1.61.38-2.37L1.54 6.79A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l3.92-3.03z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.21 0-5.93-2.17-6.9-5.08l-3.82 2.95C3.22 21.17 7.28 24 12 24z"
                />
              </svg>
              {locale === "es" ? "Iniciar sesión con Google" : "Sign in with Google"}
            </a>

            {/* Exclusive Allowlist Disclosure */}
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE] p-3.5 text-xs text-[#5A625A]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#233B2E]" />
              <p className="leading-relaxed">
                {locale === "es" ? (
                  <>
                    Acceso restringido exclusivamente a{" "}
                    <span className="font-semibold text-[#1C1E1C]">
                      patricke@gmail.com
                    </span>{" "}
                    y{" "}
                    <span className="font-semibold text-[#1C1E1C]">
                      clara.elliott.bauza@gmail.com
                    </span>
                    .
                  </>
                ) : (
                  <>
                    Access is restricted exclusively to{" "}
                    <span className="font-semibold text-[#1C1E1C]">
                      patricke@gmail.com
                    </span>{" "}
                    &{" "}
                    <span className="font-semibold text-[#1C1E1C]">
                      clara.elliott.bauza@gmail.com
                    </span>
                    .
                  </>
                )}
              </p>
            </div>

            {/* Local Dev Demo Sign-In (gracefully disabled in production) */}
            {!devLoginDisabled ? (
              <div className="mt-6 border-t border-[#E5DFD3] pt-6">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#5A625A] uppercase">
                  <Terminal className="h-3.5 w-3.5 text-[#B86346]" />
                  {locale === "es"
                    ? "Acceso Demo Local (Solo Desarrollo)"
                    : "Local Dev Demo Sign-In"}
                </div>
                <p className="mt-1 text-xs text-[#5A625A]">
                  {locale === "es"
                    ? "Para pruebas locales sin claves Google OAuth configuradas."
                    : "For local development previews when Google OAuth keys are not yet configured."}
                </p>

                <div className="mt-3 space-y-3">
                  <select
                    aria-label="Select host email for local dev login"
                    value={selectedDevEmail}
                    onChange={(e) => setSelectedDevEmail(e.target.value)}
                    className="block w-full rounded-xl border border-[#D8D1C4] bg-[#F7F4EE] px-3.5 py-2.5 text-xs font-medium text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none"
                  >
                    {ALLOWED_HOSTS.map((host) => (
                      <option key={host.email} value={host.email}>
                        {host.label} ({host.email})
                      </option>
                    ))}
                  </select>

                  {devLoginError && (
                    <p className="text-xs font-medium text-[#B86346]">
                      {devLoginError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDevLogin()}
                    disabled={devLoginLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#B86346]/40 bg-[#FBF6F3] px-5 py-2.5 text-xs font-semibold text-[#8E472F] transition-colors hover:bg-[#B86346] hover:text-white disabled:opacity-60"
                  >
                    {devLoginLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {locale === "es" ? "Accediendo..." : "Signing in..."}
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-3.5 w-3.5" />
                        {locale === "es"
                          ? "Entrar en Modo Demo Local"
                          : "Continue with Local Dev Sign-In"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              devLoginError && (
                <p className="mt-5 border-t border-[#E5DFD3] pt-4 text-center text-xs text-[#5A625A]">
                  {devLoginError}
                </p>
              )
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
