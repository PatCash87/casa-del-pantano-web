export type Locale = "en" | "es";
export type Currency = "EUR" | "GBP" | "USD";

export type PhotoCategory =
  | "exterior"
  | "living"
  | "bedrooms"
  | "bathrooms"
  | "pool-garden";

export interface PhotoAsset {
  id: string;
  photoNumber: number;
  src: string;
  width: number;
  height: number;
  orientation: "landscape" | "portrait";
  category: PhotoCategory;
  featured?: boolean;
  heroOrder?: number;
  caption: {
    en: string;
    es: string;
  };
  alt: {
    en: string;
    es: string;
  };
}

export interface FxRates {
  base: "EUR";
  rates: Record<Currency, number>;
  updatedAt: string;
  source: "ecb" | "fallback";
}

export interface PricingConfig {
  /** Direct booking discount vs Airbnb reference rate (default 0.10 = 10% below Airbnb) */
  directDiscountPct: number;
  /** Airbnb reference nightly rates in EUR (before 10% direct discount) */
  airbnbReference: {
    midweekEur: number; // Sun–Thu
    weekendEur: number; // Fri–Sat
    highSeasonEur: number; // Jun–Sep & Spanish holidays
  };
  /** Minimum direct-booking floor rates in EUR so stale Airbnb sync never underprices */
  floorDirectRatesEur: {
    midweekEur: number;
    weekendEur: number;
    highSeasonEur: number;
  };
  /** Optional per-date Airbnb reference overrides (YYYY-MM-DD -> EUR/night) */
  dateOverridesEur: Record<string, number>;
  /** Flat cleaning fee per stay (EUR) */
  cleaningFeeEur: number;
  /** Refundable security deposit charged upfront and refunded 48h post-checkout (EUR) */
  securityDepositEur: number;
  /** Extra guest fee per night above baseIncludedGuests */
  baseIncludedGuests: number;
  maxGuests: number;
  extraGuestFeePerNightEur: number;
  /** Multi-night discount on accommodation subtotal (e.g., 7+ nights -> 0.08 = 8% off) */
  weeklyDiscountPct: number;
  /** Minimum stay nights */
  minNightsMidweek: number;
  minNightsWeekend: number;
  minNightsHighSeason: number;
  /** High-season months (1-indexed, e.g. [6,7,8,9]) */
  highSeasonMonths: number[];
  /** ISO timestamp of last Airbnb pricing check */
  lastAirbnbSyncAt: string;
  /** Optional note from last sync */
  lastSyncNotes?: string;
}

export interface NightlyRateBreakdown {
  date: string; // YYYY-MM-DD
  tier: "midweek" | "weekend" | "highSeason" | "override";
  airbnbReferenceEur: number;
  directRateEur: number;
  floorApplied: boolean;
}

export interface PriceQuote {
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  extraGuests: number;
  nightlyBreakdown: NightlyRateBreakdown[];
  airbnbAccommodationEur: number;
  directAccommodationEur: number;
  weeklyDiscountEur: number;
  extraGuestTotalEur: number;
  cleaningFeeEur: number;
  /** Total stay price (accommodation + extra guests + cleaning - weekly discount), IVA-exempt VUT */
  stayTotalEur: number;
  /** Estimated Airbnb equivalent total for the guest (used to compute transparent savings) */
  airbnbEstimatedTotalEur: number;
  /** Direct booking savings vs Airbnb (EUR) */
  savingsVsAirbnbEur: number;
  /** Refundable security deposit charged upfront (EUR) */
  securityDepositEur: number;
  /** Total charged at Stripe Checkout (stayTotalEur + securityDepositEur) */
  totalDueNowEur: number;
  minNightsRequired: number;
  meetsMinNights: boolean;
}

export type BookingStatus = "PENDING_HOLD" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
export type DepositStatus = "PENDING" | "HELD_UPFRONT" | "REFUNDED" | "PARTIALLY_CAPTURED";

export interface SesGuestEntry {
  fullName: string;
  firstSurname: string;
  secondSurname?: string;
  documentType: "DNI" | "NIE" | "PASSPORT";
  documentNumber: string;
  documentSupportNumber?: string;
  documentIssueDate: string; // YYYY-MM-DD
  dateOfBirth: string; // YYYY-MM-DD
  nationality: string;
  sex: "M" | "F" | "O";
  address: string;
  postalCode: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  relationshipToMinors?: string;
}

export interface BookingRecord {
  id: string;
  confirmationCode: string;
  status: BookingStatus;
  source: "direct" | "demo";
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestNotes?: string;
  locale: Locale;
  displayCurrency: Currency;
  houseRulesAccepted: boolean;
  houseRulesAcceptedAt: string;
  quote: PriceQuote;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  depositStatus: DepositStatus;
  depositRefundId?: string;
  depositRefundedAt?: string;
  sesCheckinCompleted: boolean;
  sesCheckinSubmittedAt?: string;
  sesGuests?: SesGuestEntry[];
  createdAt: string;
  updatedAt: string;
  holdExpiresAt?: string;
}

export interface OwnerBlock {
  id: string;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (exclusive checkout date)
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface ExternalCalendarBlock {
  uid: string;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (exclusive)
  summary: string;
  source: "airbnb";
}

export interface GuestInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  message: string;
  locale: Locale;
  createdAt: string;
  status: "NEW" | "REPLIED";
}

export interface AvailabilityResponse {
  /** Array of YYYY-MM-DD dates that cannot be stayed on (booked/blocked nights) */
  unavailableNights: string[];
  /** Ranges for detailed UI/admin display */
  ranges: Array<{
    startDate: string;
    endDate: string;
    source: "airbnb" | "direct" | "hold" | "owner";
    label?: string;
  }>;
  airbnbSync: {
    configured: boolean;
    lastSyncedAt: string | null;
    eventCount: number;
    error?: string;
  };
  pricing: PricingConfig;
  fx: FxRates;
}

// ---------------------------------------------------------------------------
// Phase 2 — Hidden Digital Guest Guidebook Types
// ---------------------------------------------------------------------------

export interface BilingualText {
  en: string;
  es: string;
}

export type GuideManualIcon =
  | "wifi"
  | "pool"
  | "flame"
  | "thermometer"
  | "droplets"
  | "utensils"
  | "bed"
  | "wrench";

export interface GuideManualSection {
  id: string;
  icon: GuideManualIcon;
  title: BilingualText;
  summary: BilingualText;
  steps: BilingualText[];
  tip?: BilingualText;
  warning?: BilingualText;
  enabled: boolean;
}

export type GuideLocalSpotCategory =
  | "beaches"
  | "trails"
  | "dining"
  | "groceries"
  | "activities"
  | "daytrips";

export interface GuideLocalSpot {
  id: string;
  category: GuideLocalSpotCategory;
  name: string;
  distanceLabel: BilingualText;
  description: BilingualText;
  mapsUrl: string;
  highlight?: boolean;
  enabled: boolean;
}

export interface GuideChecklistItem {
  id: string;
  label: BilingualText;
  enabled: boolean;
}

export interface GuideEmergencyContact {
  id: string;
  label: BilingualText;
  number: string;
  note: BilingualText;
}

export interface GuestGuideSecrets {
  wifi: {
    ssid: string;
    password: string;
    routerLocation: BilingualText;
    speedNote: BilingualText;
  };
  arrival: {
    exactAddress: string;
    lat: number;
    lng: number;
    lastMileTip: BilingualText;
    gateInstructions: BilingualText;
    keyHandoverNotes: BilingualText;
    parkingNotes: BilingualText;
    alarmNotes: BilingualText;
  };
  contacts: {
    localManagerName: string;
    localManagerPhone: string;
    localManagerWhatsapp: string;
    localManagerEmail: string;
    hostWhatsapp: string;
    hostEmail: string;
  };
  rubbishLocation: BilingualText;
  storageLocations: BilingualText;
}

export interface GuestGuideSeasonalBanner {
  enabled: boolean;
  tone: "pine" | "warm";
  title: BilingualText;
  body: BilingualText;
}

export interface GuestGuideConfig {
  /** Rotatable 4–8 digit House PIN for Airbnb/WhatsApp welcome links & manual unlock */
  accessPin: string;
  /** Monotonically incremented whenever accessPin changes, immediately revoking old PIN cookies */
  pinVersion: number;
  checkInTime: string;
  checkOutTime: string;
  seasonalBanner: GuestGuideSeasonalBanner;
  secrets: GuestGuideSecrets;
  manualSections: GuideManualSection[];
  localSpots: GuideLocalSpot[];
  checkoutChecklist: GuideChecklistItem[];
  emergencyContacts: GuideEmergencyContact[];
  updatedAt: string;
  updatedBy?: string;
}

export interface GuideBookingContext {
  bookingId: string;
  confirmationCode: string;
  guestFirstName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  sesCheckinCompleted: boolean;
  checkinUrl: string;
}

export interface PublicGuestGuidePayload {
  unlocked: boolean;
  unlockMethod?: "pin" | "booking";
  bookingContext?: GuideBookingContext;
  /** Strictly omitted unless unlocked === true (hidden confirmed-guests-only page) */
  guide?: Omit<GuestGuideConfig, "accessPin" | "pinVersion">;
}

export interface GuideWeatherData {
  available: boolean;
  temperatureC?: number;
  highC?: number;
  lowC?: number;
  weatherCode?: number;
  isDay?: boolean;
  updatedAt?: string;
}
