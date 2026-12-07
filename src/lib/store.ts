import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { DEFAULT_PRICING_CONFIG } from "@/config/pricing";
import { deepMergeGuideConfig } from "@/lib/guide-auth";
import {
  FirestoreBookingStore,
  isFirestoreConfigured,
} from "@/lib/store-firestore";
import type {
  BookingRecord,
  GuestGuideConfig,
  GuestInquiry,
  OwnerBlock,
  PricingConfig,
} from "@/types/booking";

export interface BookingStore {
  getBookings(): Promise<BookingRecord[]>;
  getBookingById(id: string): Promise<BookingRecord | null>;
  getBookingByStripeSession(sessionId: string): Promise<BookingRecord | null>;
  saveBooking(booking: BookingRecord): Promise<BookingRecord>;
  updateBooking(
    id: string,
    patch: Partial<BookingRecord>
  ): Promise<BookingRecord | null>;
  getActiveHolds(now?: Date): Promise<BookingRecord[]>;
  expireStaleHolds(now?: Date): Promise<number>;
  getOwnerBlocks(): Promise<OwnerBlock[]>;
  addOwnerBlock(block: OwnerBlock): Promise<OwnerBlock>;
  deleteOwnerBlock(id: string): Promise<boolean>;
  getPricingConfig(): Promise<PricingConfig>;
  savePricingConfig(config: PricingConfig): Promise<PricingConfig>;
  getGuestGuideConfig(): Promise<GuestGuideConfig>;
  saveGuestGuideConfig(config: GuestGuideConfig): Promise<GuestGuideConfig>;
  getInquiries(): Promise<GuestInquiry[]>;
  saveInquiry(inquiry: GuestInquiry): Promise<GuestInquiry>;
}

interface BookingsDataFile {
  bookings: BookingRecord[];
  ownerBlocks: OwnerBlock[];
  inquiries: GuestInquiry[];
}

const EMPTY_BOOKINGS_DATA: BookingsDataFile = {
  bookings: [],
  ownerBlocks: [],
  inquiries: [],
};

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpFile = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  const payload = JSON.stringify(data, null, 2) + "\n";
  await fs.writeFile(tmpFile, payload, "utf8");
  await fs.rename(tmpFile, filePath);
}

export class JsonFileBookingStore implements BookingStore {
  private bookingsFile: string;
  private pricingFile: string;
  private guideFile: string;
  private writeQueue: Promise<unknown> = Promise.resolve();

  constructor(dataDir: string = path.join(process.cwd(), "data")) {
    this.bookingsFile = path.join(dataDir, "bookings.json");
    this.pricingFile = path.join(dataDir, "pricing.json");
    this.guideFile = path.join(dataDir, "guest-guide.json");
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(task, task);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  private async readBookingsData(): Promise<BookingsDataFile> {
    try {
      const raw = await fs.readFile(this.bookingsFile, "utf8");
      const parsed = JSON.parse(raw) as Partial<BookingsDataFile>;
      return {
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        ownerBlocks: Array.isArray(parsed.ownerBlocks) ? parsed.ownerBlocks : [],
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return structuredClone(EMPTY_BOOKINGS_DATA);
      }
      throw err;
    }
  }

  private async writeBookingsData(data: BookingsDataFile): Promise<void> {
    await atomicWriteJson(this.bookingsFile, data);
  }

  async getBookings(): Promise<BookingRecord[]> {
    const data = await this.readBookingsData();
    return [...data.bookings].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  async getBookingById(id: string): Promise<BookingRecord | null> {
    const data = await this.readBookingsData();
    return data.bookings.find((b) => b.id === id) ?? null;
  }

  async getBookingByStripeSession(
    sessionId: string
  ): Promise<BookingRecord | null> {
    const data = await this.readBookingsData();
    return data.bookings.find((b) => b.stripeSessionId === sessionId) ?? null;
  }

  async saveBooking(booking: BookingRecord): Promise<BookingRecord> {
    return this.enqueue(async () => {
      const data = await this.readBookingsData();
      const idx = data.bookings.findIndex((b) => b.id === booking.id);
      if (idx >= 0) {
        data.bookings[idx] = booking;
      } else {
        data.bookings.push(booking);
      }
      await this.writeBookingsData(data);
      return booking;
    });
  }

  async updateBooking(
    id: string,
    patch: Partial<BookingRecord>
  ): Promise<BookingRecord | null> {
    return this.enqueue(async () => {
      const data = await this.readBookingsData();
      const idx = data.bookings.findIndex((b) => b.id === id);
      if (idx < 0) return null;

      const updated: BookingRecord = {
        ...data.bookings[idx],
        ...patch,
        id: data.bookings[idx].id,
        updatedAt: new Date().toISOString(),
      };
      data.bookings[idx] = updated;
      await this.writeBookingsData(data);
      return updated;
    });
  }

  async getActiveHolds(now: Date = new Date()): Promise<BookingRecord[]> {
    const data = await this.readBookingsData();
    const nowMs = now.getTime();
    return data.bookings.filter(
      (b) =>
        b.status === "PENDING_HOLD" &&
        (!b.holdExpiresAt || Date.parse(b.holdExpiresAt) > nowMs)
    );
  }

  async expireStaleHolds(now: Date = new Date()): Promise<number> {
    return this.enqueue(async () => {
      const data = await this.readBookingsData();
      const nowMs = now.getTime();
      const nowIso = now.toISOString();
      let expired = 0;

      for (const b of data.bookings) {
        if (
          b.status === "PENDING_HOLD" &&
          b.holdExpiresAt &&
          Date.parse(b.holdExpiresAt) <= nowMs
        ) {
          b.status = "EXPIRED";
          b.updatedAt = nowIso;
          expired++;
        }
      }

      if (expired > 0) {
        await this.writeBookingsData(data);
      }
      return expired;
    });
  }

  async getOwnerBlocks(): Promise<OwnerBlock[]> {
    const data = await this.readBookingsData();
    return [...data.ownerBlocks].sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
  }

  async addOwnerBlock(block: OwnerBlock): Promise<OwnerBlock> {
    return this.enqueue(async () => {
      const data = await this.readBookingsData();
      data.ownerBlocks.push(block);
      await this.writeBookingsData(data);
      return block;
    });
  }

  async deleteOwnerBlock(id: string): Promise<boolean> {
    return this.enqueue(async () => {
      const data = await this.readBookingsData();
      const before = data.ownerBlocks.length;
      data.ownerBlocks = data.ownerBlocks.filter((b) => b.id !== id);
      if (data.ownerBlocks.length === before) {
        return false;
      }
      await this.writeBookingsData(data);
      return true;
    });
  }

  async getPricingConfig(): Promise<PricingConfig> {
    try {
      const raw = await fs.readFile(this.pricingFile, "utf8");
      const parsed = JSON.parse(raw) as Partial<PricingConfig>;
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
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return structuredClone(DEFAULT_PRICING_CONFIG);
      }
      throw err;
    }
  }

  async savePricingConfig(config: PricingConfig): Promise<PricingConfig> {
    return this.enqueue(async () => {
      await atomicWriteJson(this.pricingFile, config);
      return config;
    });
  }

  async getGuestGuideConfig(): Promise<GuestGuideConfig> {
    try {
      const raw = await fs.readFile(this.guideFile, "utf8");
      const parsed = JSON.parse(raw) as Partial<GuestGuideConfig>;
      return deepMergeGuideConfig(parsed);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return deepMergeGuideConfig(null);
      }
      throw err;
    }
  }

  async saveGuestGuideConfig(
    config: GuestGuideConfig
  ): Promise<GuestGuideConfig> {
    return this.enqueue(async () => {
      await atomicWriteJson(this.guideFile, config);
      return config;
    });
  }

  async getInquiries(): Promise<GuestInquiry[]> {
    const data = await this.readBookingsData();
    return [...data.inquiries].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  async saveInquiry(inquiry: GuestInquiry): Promise<GuestInquiry> {
    return this.enqueue(async () => {
      const data = await this.readBookingsData();
      data.inquiries.push(inquiry);
      await this.writeBookingsData(data);
      return inquiry;
    });
  }
}

let firestoreInstance: FirestoreBookingStore | null = null;
let jsonInstance: JsonFileBookingStore | null = null;

/**
 * Returns the active persistence store.
 * - Uses Firestore when Firebase Admin env vars are configured.
 * - Hard-blocks JsonFileBookingStore on Vercel (VERCEL=1) when Firestore is unconfigured
 *   so serverless deployments never silently lose bookings to ephemeral disk.
 * - Falls back to local atomic JsonFileBookingStore in local development.
 */
export function getStore(): BookingStore {
  if (isFirestoreConfigured()) {
    if (!firestoreInstance) {
      firestoreInstance = new FirestoreBookingStore();
    }
    return firestoreInstance;
  }

  if (process.env.VERCEL === "1" || Boolean(process.env.K_SERVICE?.trim())) {
    throw new Error(
      "CRITICAL: Refusing to boot ephemeral JsonFileBookingStore in serverless production (VERCEL/Cloud Run). " +
        "Configure Firebase Firestore credentials or Firebase App Hosting ADC."
    );
  }

  if (!jsonInstance) {
    jsonInstance = new JsonFileBookingStore();
  }
  return jsonInstance;
}
