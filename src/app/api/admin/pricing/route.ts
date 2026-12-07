import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidPricingSyncToken, requireAdminSession } from "@/lib/admin-auth";
import { isPricingStale } from "@/lib/pricing";
import { getStore } from "@/lib/store";
import type { PricingConfig } from "@/types/booking";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const rateTripleSchema = z.object({
  midweekEur: z.coerce.number().min(50).max(5000),
  weekendEur: z.coerce.number().min(50).max(5000),
  highSeasonEur: z.coerce.number().min(50).max(5000),
});

const pricingUpdateSchema = z.object({
  directDiscountPct: z.coerce.number().min(0).max(0.5).optional(),
  airbnbReference: rateTripleSchema.optional(),
  floorDirectRatesEur: rateTripleSchema.optional(),
  dateOverridesEur: z
    .record(
      z.string().regex(ISO_DATE_RE, "Override date keys must be YYYY-MM-DD"),
      z.coerce.number().min(50).max(5000)
    )
    .optional(),
  cleaningFeeEur: z.coerce.number().min(0).max(1000).optional(),
  securityDepositEur: z.coerce.number().min(0).max(2000).optional(),
  baseIncludedGuests: z.coerce.number().int().min(1).max(14).optional(),
  maxGuests: z.coerce.number().int().min(1).max(16).optional(),
  extraGuestFeePerNightEur: z.coerce.number().min(0).max(250).optional(),
  weeklyDiscountPct: z.coerce.number().min(0).max(0.5).optional(),
  minNightsMidweek: z.coerce.number().int().min(1).max(14).optional(),
  minNightsWeekend: z.coerce.number().int().min(1).max(14).optional(),
  minNightsHighSeason: z.coerce.number().int().min(1).max(14).optional(),
  highSeasonMonths: z
    .array(z.coerce.number().int().min(1).max(12))
    .max(12)
    .optional(),
  lastSyncNotes: z.string().trim().max(300).optional(),
  markSynced: z.boolean().optional(),
});

export async function GET(request: Request) {
  const admin = await requireAdminSession();
  if (!admin && !isValidPricingSyncToken(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const store = getStore();
    const pricing = await store.getPricingConfig();
    return NextResponse.json(
      {
        pricing,
        pricingStale: isPricingStale(pricing),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    console.error("[GET /api/admin/pricing] Error:", err);
    return NextResponse.json(
      { error: "Unable to load pricing configuration." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin && !isValidPricingSyncToken(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = pricingUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid pricing configuration.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const store = getStore();
    const current = await store.getPricingConfig();
    const input = parsed.data;

    const merged: PricingConfig = {
      ...current,
      ...(input.directDiscountPct !== undefined
        ? { directDiscountPct: input.directDiscountPct }
        : {}),
      airbnbReference: input.airbnbReference
        ? { ...input.airbnbReference }
        : current.airbnbReference,
      floorDirectRatesEur: input.floorDirectRatesEur
        ? { ...input.floorDirectRatesEur }
        : current.floorDirectRatesEur,
      dateOverridesEur:
        input.dateOverridesEur !== undefined
          ? { ...input.dateOverridesEur }
          : current.dateOverridesEur,
      ...(input.cleaningFeeEur !== undefined
        ? { cleaningFeeEur: input.cleaningFeeEur }
        : {}),
      ...(input.securityDepositEur !== undefined
        ? { securityDepositEur: input.securityDepositEur }
        : {}),
      ...(input.baseIncludedGuests !== undefined
        ? { baseIncludedGuests: input.baseIncludedGuests }
        : {}),
      ...(input.maxGuests !== undefined ? { maxGuests: input.maxGuests } : {}),
      ...(input.extraGuestFeePerNightEur !== undefined
        ? { extraGuestFeePerNightEur: input.extraGuestFeePerNightEur }
        : {}),
      ...(input.weeklyDiscountPct !== undefined
        ? { weeklyDiscountPct: input.weeklyDiscountPct }
        : {}),
      ...(input.minNightsMidweek !== undefined
        ? { minNightsMidweek: input.minNightsMidweek }
        : {}),
      ...(input.minNightsWeekend !== undefined
        ? { minNightsWeekend: input.minNightsWeekend }
        : {}),
      ...(input.minNightsHighSeason !== undefined
        ? { minNightsHighSeason: input.minNightsHighSeason }
        : {}),
      ...(input.highSeasonMonths !== undefined
        ? { highSeasonMonths: Array.from(new Set(input.highSeasonMonths)).sort((a, b) => a - b) }
        : {}),
      ...(input.lastSyncNotes !== undefined
        ? { lastSyncNotes: input.lastSyncNotes }
        : {}),
      lastAirbnbSyncAt: input.markSynced
        ? new Date().toISOString()
        : current.lastAirbnbSyncAt,
    };

    // Enforce floor direct rates <= Airbnb reference rates
    if (
      merged.floorDirectRatesEur.midweekEur > merged.airbnbReference.midweekEur ||
      merged.floorDirectRatesEur.weekendEur > merged.airbnbReference.weekendEur ||
      merged.floorDirectRatesEur.highSeasonEur >
        merged.airbnbReference.highSeasonEur
    ) {
      return NextResponse.json(
        {
          error:
            "Floor direct rates cannot exceed Airbnb reference rates for any tier.",
        },
        { status: 400 }
      );
    }

    if (merged.baseIncludedGuests > merged.maxGuests) {
      return NextResponse.json(
        { error: "Base included guests cannot exceed maximum guests." },
        { status: 400 }
      );
    }

    const saved = await store.savePricingConfig(merged);
    return NextResponse.json(
      {
        pricing: saved,
        pricingStale: isPricingStale(saved),
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[POST /api/admin/pricing] Error:", err);
    return NextResponse.json(
      { error: "Unable to save pricing configuration." },
      { status: 500 }
    );
  }
}
