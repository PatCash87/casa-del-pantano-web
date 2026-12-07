import type {
  BookingRecord,
  ExternalCalendarBlock,
  GuestGuideConfig,
  GuestInquiry,
  Locale,
  OwnerBlock,
  PricingConfig,
} from "@/types/booking";

export interface AdminUser {
  email: string;
  name: string;
  mode: "google" | "dev";
}

export interface AdminAirbnbSyncStatus {
  configured: boolean;
  lastSyncedAt: string | null;
  eventCount: number;
  events: ExternalCalendarBlock[];
  error?: string;
}

export interface AdminOverviewData {
  user: AdminUser;
  bookings: BookingRecord[];
  ownerBlocks: OwnerBlock[];
  inquiries: GuestInquiry[];
  pricing: PricingConfig;
  pricingStale: boolean;
  guide: GuestGuideConfig;
  airbnbSync: AdminAirbnbSyncStatus;
  stripeConfigured: boolean;
  googleAuthConfigured: boolean;
  devAuthBypass: boolean;
  icalExportUrl: string;
}

export type AdminTabId =
  | "bookings"
  | "calendar"
  | "pricing"
  | "inquiries"
  | "guide";

export function formatEur(amount: number, locale: Locale = "en"): string {
  try {
    return new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-US", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `€${Math.round(amount)}`;
  }
}

export function formatShortDate(isoDate: string, locale: Locale = "en"): string {
  try {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function formatDateTime(isoTimestamp: string, locale: Locale = "en"): string {
  try {
    const dt = new Date(isoTimestamp);
    if (Number.isNaN(dt.getTime())) return isoTimestamp;
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dt);
  } catch {
    return isoTimestamp;
  }
}

export function computeDaysSince(isoTimestamp: string): number {
  const ms = Date.parse(isoTimestamp);
  if (Number.isNaN(ms)) return 999;
  return Math.max(0, Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24)));
}
