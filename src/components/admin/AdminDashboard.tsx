"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Euro,
  ExternalLink,
  Link2,
  LogOut,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sliders,
  UserCheck,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type {
  BookingRecord,
  GuestGuideConfig,
  OwnerBlock,
  PricingConfig,
} from "@/types/booking";
import { BlocksTab } from "./BlocksTab";
import { BookingsTab } from "./BookingsTab";
import { GuideTab } from "./GuideTab";
import { InquiriesTab } from "./InquiriesTab";
import { PricingTab } from "./PricingTab";
import {
  computeDaysSince,
  formatDateTime,
  formatEur,
  type AdminOverviewData,
  type AdminTabId,
} from "./types";

interface AdminDashboardProps {
  overview: AdminOverviewData;
  onOverviewChange: React.Dispatch<React.SetStateAction<AdminOverviewData | null>>;
  onRefreshOverview: (opts?: {
    refreshAirbnb?: boolean;
  }) => Promise<AdminOverviewData | null>;
  onSignedOut: () => void;
}

export function AdminDashboard({
  overview,
  onOverviewChange,
  onRefreshOverview,
  onSignedOut,
}: AdminDashboardProps) {
  const { locale, setLocale, t } = usePreferences();
  const copy = t.admin;

  const [activeTab, setActiveTab] = useState<AdminTabId>("bookings");
  const [signingOut, setSigningOut] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);

  const kpis = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const confirmed = overview.bookings.filter((b) => b.status === "CONFIRMED");
    const upcomingConfirmed = confirmed.filter((b) => b.checkOut >= todayIso);
    const directRevenueEur = confirmed.reduce(
      (sum, b) => sum + b.quote.stayTotalEur,
      0
    );
    const pendingDepositBookings = confirmed.filter(
      (b) => b.depositStatus === "HELD_UPFRONT"
    );
    const depositsHeldEur = pendingDepositBookings.reduce(
      (sum, b) => sum + b.quote.securityDepositEur,
      0
    );
    const pendingSesCount = upcomingConfirmed.filter(
      (b) => !b.sesCheckinCompleted
    ).length;

    return {
      upcomingCount: upcomingConfirmed.length,
      totalConfirmedCount: confirmed.length,
      directRevenueEur,
      pendingDepositCount: pendingDepositBookings.length,
      depositsHeldEur,
      pendingSesCount,
    };
  }, [overview.bookings]);

  const daysSincePricingSync = computeDaysSince(
    overview.pricing.lastAirbnbSyncAt
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/admin/dev-logout", { method: "POST" }).catch(() => null);
      if (overview.user.mode === "google") {
        window.location.href = "/api/auth/signout?callbackUrl=/admin";
        return;
      }
      onSignedOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleRefreshAll = async () => {
    setRefreshingAll(true);
    try {
      await onRefreshOverview();
    } finally {
      setRefreshingAll(false);
    }
  };

  const handleBookingUpdated = (updated: BookingRecord) => {
    onOverviewChange((prev) =>
      prev
        ? {
            ...prev,
            bookings: prev.bookings.map((b) =>
              b.id === updated.id ? updated : b
            ),
          }
        : prev
    );
  };

  const handleBlockAdded = (block: OwnerBlock) => {
    onOverviewChange((prev) =>
      prev
        ? {
            ...prev,
            ownerBlocks: [block, ...prev.ownerBlocks],
          }
        : prev
    );
  };

  const handleBlockDeleted = (blockId: string) => {
    onOverviewChange((prev) =>
      prev
        ? {
            ...prev,
            ownerBlocks: prev.ownerBlocks.filter((blk) => blk.id !== blockId),
          }
        : prev
    );
  };

  const handlePricingSaved = (
    pricing: PricingConfig,
    pricingStale: boolean
  ) => {
    onOverviewChange((prev) =>
      prev
        ? {
            ...prev,
            pricing,
            pricingStale,
          }
        : prev
    );
  };

  const handleRefreshAirbnb = async () => {
    await onRefreshOverview({ refreshAirbnb: true });
  };

  const handleGuideUpdated = (updated: GuestGuideConfig) => {
    onOverviewChange((prev) =>
      prev
        ? {
            ...prev,
            guide: updated,
          }
        : prev
    );
  };

  const tabs: Array<{
    id: AdminTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
    alert?: boolean;
  }> = [
    {
      id: "bookings",
      label:
        locale === "es" ? "Reservas y Fianzas" : "Bookings & Deposits",
      icon: CalendarDays,
      badge: overview.bookings.length,
    },
    {
      id: "calendar",
      label:
        locale === "es"
          ? "Calendario y Bloqueos"
          : "Calendar & Family Blocks",
      icon: CalendarRange,
      badge: overview.ownerBlocks.length,
    },
    {
      id: "pricing",
      label:
        locale === "es"
          ? "Tarifas y 10% Airbnb"
          : "Pricing & 10% Airbnb Peg",
      icon: Sliders,
      alert: overview.pricingStale,
    },
    {
      id: "inquiries",
      label: locale === "es" ? "Consultas" : "Guest Inquiries",
      icon: MessageSquare,
      badge: overview.inquiries.length,
    },
    {
      id: "guide",
      label: locale === "es" ? "Guía Huéspedes" : "Guest Guide",
      icon: BookOpen,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F4EE] font-sans text-[#1C1E1C]">
      {/* Sticky Host Portal Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#233B2E] font-serif text-lg font-bold text-white">
              CP
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-xl font-semibold tracking-tight text-[#1C1E1C] sm:text-2xl">
                  Casa del Pantano
                </h1>
                <span className="rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#233B2E]">
                  {copy.title}
                </span>
              </div>
              <p className="text-[11px] text-[#5A625A]">
                VUT VT-15396 ·{" "}
                {overview.stripeConfigured
                  ? "Stripe Live"
                  : locale === "es"
                    ? "Stripe Modo Demo"
                    : "Stripe Demo Mode"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Signed-in User Badge */}
            <div className="hidden items-center gap-2 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-3.5 py-1.5 text-xs md:inline-flex">
              <UserCheck className="h-3.5 w-3.5 text-[#233B2E]" />
              <span className="font-medium text-[#1C1E1C]">
                {overview.user.email}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5A625A] uppercase">
                {overview.user.mode}
              </span>
            </div>

            {/* Language Switch */}
            <div className="inline-flex rounded-full border border-[#E5DFD3] bg-[#F7F4EE] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded-full px-2.5 py-1 transition-colors ${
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
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  locale === "es"
                    ? "bg-[#233B2E] text-white"
                    : "text-[#5A625A] hover:text-[#1C1E1C]"
                }`}
              >
                ES
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={refreshingAll}
              title={locale === "es" ? "Actualizar datos" : "Refresh data"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#5A625A] transition-colors hover:border-[#233B2E] hover:text-[#233B2E]"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshingAll ? "animate-spin" : ""}`}
              />
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-semibold text-[#233B2E] transition-colors hover:border-[#233B2E]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {locale === "es" ? "Ver Web" : "Live Site"}
              </span>
            </Link>

            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B86346]/35 bg-[#FBF6F3] px-3.5 py-2 text-xs font-semibold text-[#8E472F] transition-colors hover:bg-[#B86346] hover:text-white disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{copy.signOutButton}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Pricing Staleness Alert Banner (>14 days since lastAirbnbSyncAt) */}
        {overview.pricingStale && (
          <div
            role="alert"
            className="mb-6 flex flex-col justify-between gap-4 rounded-3xl border border-[#B86346]/45 bg-[#FBF3EE] px-6 py-5 shadow-xs sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#B86346] text-white">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#8E472F]">
                  {locale === "es"
                    ? `Aviso de Revisión de Precios Airbnb (hace ${daysSincePricingSync} días)`
                    : `Airbnb Pricing Check Overdue (${daysSincePricingSync} days ago)`}
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#5A625A]">
                  {locale === "es"
                    ? "Han pasado más de 14 días desde la última comprobación de tarifas frente a Airbnb. Tus precios suelo directos siguen protegiéndote, pero recomendamos revisar los tramos de Airbnb y confirmar hoy."
                    : "It has been more than 14 days since your last Airbnb reference rate check. Your minimum floor rates protect against underpricing, but we recommend verifying Airbnb rates and marking them synced today."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("pricing")}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#B86346] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#A2543A]"
            >
              {locale === "es" ? "Revisar Tarifas Ahora" : "Review Pricing Now"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* KPI Summary Strip */}
        <section
          aria-label="Key Metrics"
          className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* KPI 1: Upcoming Direct Bookings */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[#5A625A] uppercase">
                {locale === "es"
                  ? "Próximas Reservas Directas"
                  : "Upcoming Direct Bookings"}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#233B2E]/10 text-[#233B2E]">
                <CalendarDays className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-serif text-4xl font-bold text-[#1C1E1C]">
              {kpis.upcomingCount}
            </p>
            <p className="mt-1.5 text-xs text-[#5A625A]">
              {kpis.totalConfirmedCount}{" "}
              {locale === "es" ? "confirmadas en total" : "confirmed total"}
              {kpis.pendingSesCount > 0 && (
                <span className="ml-1.5 font-semibold text-[#B86346]">
                  · {kpis.pendingSesCount} SES{" "}
                  {locale === "es" ? "pend." : "pending"}
                </span>
              )}
            </p>
          </div>

          {/* KPI 2: Direct Revenue */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[#5A625A] uppercase">
                {locale === "es"
                  ? "Ingresos Directos (EUR)"
                  : "Direct Revenue (EUR)"}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#233B2E]/10 text-[#233B2E]">
                <Euro className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-serif text-4xl font-bold text-[#233B2E]">
              {formatEur(kpis.directRevenueEur, locale)}
            </p>
            <p className="mt-1.5 text-xs text-[#5A625A]">
              {locale === "es"
                ? "Estancias confirmadas (sin fianzas)"
                : "Confirmed stay totals (excl. deposits)"}
            </p>
          </div>

          {/* KPI 3: Deposits Held */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[#5A625A] uppercase">
                {locale === "es" ? "Fianzas Retenidas" : "Deposits Held"}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B86346]/15 text-[#B86346]">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-serif text-4xl font-bold text-[#1C1E1C]">
              {formatEur(kpis.depositsHeldEur, locale)}
            </p>
            <p className="mt-1.5 text-xs text-[#5A625A]">
              €100 × {kpis.pendingDepositCount}{" "}
              {locale === "es"
                ? "pendiente(s) de devolver"
                : "pending refund(s)"}
            </p>
          </div>

          {/* KPI 4: Airbnb iCal Sync */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[#5A625A] uppercase">
                {locale === "es" ? "Sync iCal Airbnb" : "Airbnb iCal Sync"}
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  overview.airbnbSync.configured && !overview.airbnbSync.error
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {overview.airbnbSync.configured && !overview.airbnbSync.error ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Link2 className="h-4 w-4" />
                )}
              </span>
            </div>
            <p className="mt-3 font-serif text-2xl font-bold text-[#1C1E1C]">
              {overview.airbnbSync.configured
                ? overview.airbnbSync.error
                  ? locale === "es"
                    ? "Error Sync"
                    : "Sync Issue"
                  : locale === "es"
                    ? "Conectado"
                    : "Connected"
                : locale === "es"
                  ? "No configurado"
                  : "Not Configured"}
            </p>
            <p className="mt-1.5 truncate text-xs text-[#5A625A]">
              {overview.airbnbSync.configured
                ? `${overview.airbnbSync.eventCount} ${
                    locale === "es" ? "eventos" : "events"
                  }${
                    overview.airbnbSync.lastSyncedAt
                      ? ` · ${formatDateTime(overview.airbnbSync.lastSyncedAt, locale)}`
                      : ""
                  }`
                : locale === "es"
                  ? "Añade AIRBNB_ICAL_URL"
                  : "Set AIRBNB_ICAL_URL"}
            </p>
          </div>
        </section>

        {/* Navigation Tabs */}
        <nav
          aria-label="Admin Sections"
          className="mb-8 flex gap-2 overflow-x-auto pb-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-[#233B2E] text-white shadow-xs"
                    : "border border-[#E5DFD3] bg-white text-[#5A625A] hover:border-[#233B2E]/40 hover:text-[#1C1E1C]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {typeof tab.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#EFEAE0] text-[#233B2E]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {tab.alert && (
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-[#B86346]"
                    aria-label="Pricing stale alert"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab Content */}
        <div>
          {activeTab === "bookings" && (
            <BookingsTab
              bookings={overview.bookings}
              onBookingUpdated={handleBookingUpdated}
            />
          )}

          {activeTab === "calendar" && (
            <BlocksTab
              bookings={overview.bookings}
              ownerBlocks={overview.ownerBlocks}
              airbnbSync={overview.airbnbSync}
              icalExportUrl={overview.icalExportUrl}
              onBlockAdded={handleBlockAdded}
              onBlockDeleted={handleBlockDeleted}
              onRefreshAirbnb={handleRefreshAirbnb}
            />
          )}

          {activeTab === "pricing" && (
            <PricingTab
              pricing={overview.pricing}
              pricingStale={overview.pricingStale}
              onPricingSaved={handlePricingSaved}
            />
          )}

          {activeTab === "inquiries" && (
            <InquiriesTab inquiries={overview.inquiries} />
          )}

          {activeTab === "guide" && (
            <GuideTab
              guide={overview.guide}
              onGuideUpdated={handleGuideUpdated}
            />
          )}
        </div>
      </main>
    </div>
  );
}
