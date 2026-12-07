import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { DEFAULT_PRICING_CONFIG } from "@/config/pricing";
import { deepMergeGuideConfig } from "@/lib/guide-auth";
import type { BookingStore } from "@/lib/store";
import type {
  BookingRecord,
  GuestGuideConfig,
  GuestInquiry,
  OwnerBlock,
  PricingConfig,
} from "@/types/booking";

const COLLECTIONS = {
  bookings: "bookings",
  ownerBlocks: "owner_blocks",
  inquiries: "inquiries",
  config: "config",
} as const;

function hasExplicitServiceAccount(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim()
  );
}

function hasAppHostingAdc(): boolean {
  return Boolean(
    process.env.K_SERVICE?.trim() &&
      (process.env.FIREBASE_CONFIG?.trim() ||
        process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
        process.env.GCLOUD_PROJECT?.trim() ||
        process.env.FIREBASE_PROJECT_ID?.trim())
  );
}

export function isFirestoreConfigured(): boolean {
  return hasExplicitServiceAccount() || hasAppHostingAdc();
}

function getFirebaseApp(): App {
  const existing = getApps();
  if (existing.length > 0) {
    return existing[0];
  }

  if (hasExplicitServiceAccount()) {
    const projectId = process.env.FIREBASE_PROJECT_ID!.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL!.trim();
    const privateKey = process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n");

    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  if (hasAppHostingAdc()) {
    const projectId =
      process.env.FIREBASE_PROJECT_ID?.trim() ||
      process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
      process.env.GCLOUD_PROJECT?.trim();
    return initializeApp({
      credential: applicationDefault(),
      ...(projectId ? { projectId } : {}),
    });
  }

  throw new Error(
    "Firebase Admin credentials are not configured (set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, or deploy on Firebase App Hosting with ADC)."
  );
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export class FirestoreBookingStore implements BookingStore {
  private db: Firestore;

  constructor() {
    const app = getFirebaseApp();
    this.db = getFirestore(app);
  }

  async getBookings(): Promise<BookingRecord[]> {
    const snap = await this.db
      .collection(COLLECTIONS.bookings)
      .orderBy("createdAt", "desc")
      .get();
    return snap.docs.map((doc) => doc.data() as BookingRecord);
  }

  async getBookingById(id: string): Promise<BookingRecord | null> {
    const doc = await this.db.collection(COLLECTIONS.bookings).doc(id).get();
    if (!doc.exists) return null;
    return doc.data() as BookingRecord;
  }

  async getBookingByStripeSession(
    sessionId: string
  ): Promise<BookingRecord | null> {
    const snap = await this.db
      .collection(COLLECTIONS.bookings)
      .where("stripeSessionId", "==", sessionId)
      .limit(1)
      .get();
    if (snap.empty) return null;
    return snap.docs[0].data() as BookingRecord;
  }

  async saveBooking(booking: BookingRecord): Promise<BookingRecord> {
    const clean = stripUndefined(booking);
    await this.db.collection(COLLECTIONS.bookings).doc(booking.id).set(clean);
    return clean;
  }

  async updateBooking(
    id: string,
    patch: Partial<BookingRecord>
  ): Promise<BookingRecord | null> {
    const ref = this.db.collection(COLLECTIONS.bookings).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;

    const existing = snap.data() as BookingRecord;
    const updated: BookingRecord = stripUndefined({
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    });
    await ref.set(updated);
    return updated;
  }

  async getActiveHolds(now: Date = new Date()): Promise<BookingRecord[]> {
    const snap = await this.db
      .collection(COLLECTIONS.bookings)
      .where("status", "==", "PENDING_HOLD")
      .get();
    const nowMs = now.getTime();
    return snap.docs
      .map((doc) => doc.data() as BookingRecord)
      .filter((b) => {
        if (!b.holdExpiresAt) return true;
        return Date.parse(b.holdExpiresAt) > nowMs;
      });
  }

  async expireStaleHolds(now: Date = new Date()): Promise<number> {
    const snap = await this.db
      .collection(COLLECTIONS.bookings)
      .where("status", "==", "PENDING_HOLD")
      .get();
    const nowMs = now.getTime();
    const nowIso = now.toISOString();
    let expiredCount = 0;

    const batch = this.db.batch();
    for (const doc of snap.docs) {
      const booking = doc.data() as BookingRecord;
      if (booking.holdExpiresAt && Date.parse(booking.holdExpiresAt) <= nowMs) {
        batch.update(doc.ref, {
          status: "EXPIRED",
          updatedAt: nowIso,
        });
        expiredCount++;
      }
    }

    if (expiredCount > 0) {
      await batch.commit();
    }
    return expiredCount;
  }

  async getOwnerBlocks(): Promise<OwnerBlock[]> {
    const snap = await this.db
      .collection(COLLECTIONS.ownerBlocks)
      .orderBy("startDate", "asc")
      .get();
    return snap.docs.map((doc) => doc.data() as OwnerBlock);
  }

  async addOwnerBlock(block: OwnerBlock): Promise<OwnerBlock> {
    const clean = stripUndefined(block);
    await this.db
      .collection(COLLECTIONS.ownerBlocks)
      .doc(block.id)
      .set(clean);
    return clean;
  }

  async deleteOwnerBlock(id: string): Promise<boolean> {
    const ref = this.db.collection(COLLECTIONS.ownerBlocks).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
  }

  async getPricingConfig(): Promise<PricingConfig> {
    const doc = await this.db
      .collection(COLLECTIONS.config)
      .doc("pricing")
      .get();
    if (!doc.exists) {
      return structuredClone(DEFAULT_PRICING_CONFIG);
    }
    const parsed = doc.data() as Partial<PricingConfig>;
    return {
      ...structuredClone(DEFAULT_PRICING_CONFIG),
      ...parsed,
      airbnbReference: {
        ...DEFAULT_PRICING_CONFIG.airbnbReference,
        ...(parsed.airbnbReference ?? {}),
      },
      floorDirectRatesEur: {
        ...DEFAULT_PRICING_CONFIG.floorDirectRatesEur,
        ...(parsed.floorDirectRatesEur ?? {}),
      },
      dateOverridesEur: {
        ...(parsed.dateOverridesEur ?? {}),
      },
    };
  }

  async savePricingConfig(config: PricingConfig): Promise<PricingConfig> {
    const clean = stripUndefined(config);
    await this.db
      .collection(COLLECTIONS.config)
      .doc("pricing")
      .set(clean);
    return clean;
  }

  async getGuestGuideConfig(): Promise<GuestGuideConfig> {
    const doc = await this.db
      .collection(COLLECTIONS.config)
      .doc("guest_guide")
      .get();
    if (!doc.exists) {
      return deepMergeGuideConfig(null);
    }
    const parsed = doc.data() as Partial<GuestGuideConfig>;
    return deepMergeGuideConfig(parsed);
  }

  async saveGuestGuideConfig(
    config: GuestGuideConfig
  ): Promise<GuestGuideConfig> {
    const clean = stripUndefined(config);
    await this.db
      .collection(COLLECTIONS.config)
      .doc("guest_guide")
      .set(clean);
    return clean;
  }

  async getInquiries(): Promise<GuestInquiry[]> {
    const snap = await this.db
      .collection(COLLECTIONS.inquiries)
      .orderBy("createdAt", "desc")
      .get();
    return snap.docs.map((doc) => doc.data() as GuestInquiry);
  }

  async saveInquiry(inquiry: GuestInquiry): Promise<GuestInquiry> {
    const clean = stripUndefined(inquiry);
    await this.db.collection(COLLECTIONS.inquiries).doc(inquiry.id).set(clean);
    return clean;
  }
}
