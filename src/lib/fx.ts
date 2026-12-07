import type { FxRates } from "@/types/booking";

const ECB_FX_ENDPOINT =
  "https://api.frankfurter.app/latest?from=EUR&to=GBP,USD";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const FALLBACK_TTL_MS = 5 * 60 * 1000; // 5 minutes before retrying ECB
const FETCH_TIMEOUT_MS = 3000;

export const STATIC_FALLBACK_FX_RATES: FxRates = {
  base: "EUR",
  rates: {
    EUR: 1,
    GBP: 0.85,
    USD: 1.08,
  },
  updatedAt: "2026-12-05T00:00:00.000Z",
  source: "fallback",
};

interface FxCacheEntry {
  data: FxRates;
  expiresAt: number;
}

let fxCache: FxCacheEntry | null = null;

export async function getFxRates(options?: {
  bypassCache?: boolean;
}): Promise<FxRates> {
  const now = Date.now();
  if (!options?.bypassCache && fxCache && fxCache.expiresAt > now) {
    return fxCache.data;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(ECB_FX_ENDPOINT, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      throw new Error(`Frankfurter FX API returned HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      date?: string;
      rates?: Record<string, unknown>;
    };

    const gbp = Number(payload.rates?.GBP);
    const usd = Number(payload.rates?.USD);

    if (
      !Number.isFinite(gbp) ||
      gbp <= 0 ||
      !Number.isFinite(usd) ||
      usd <= 0
    ) {
      throw new Error("Invalid FX rates returned from Frankfurter API");
    }

    const liveRates: FxRates = {
      base: "EUR",
      rates: {
        EUR: 1,
        GBP: Math.round(gbp * 10000) / 10000,
        USD: Math.round(usd * 10000) / 10000,
      },
      updatedAt: payload.date
        ? new Date(`${payload.date}T00:00:00.000Z`).toISOString()
        : new Date().toISOString(),
      source: "ecb",
    };

    fxCache = {
      data: liveRates,
      expiresAt: now + CACHE_TTL_MS,
    };

    return liveRates;
  } catch {
    const fallback: FxRates = {
      ...STATIC_FALLBACK_FX_RATES,
      updatedAt: new Date().toISOString(),
    };
    fxCache = {
      data: fallback,
      expiresAt: now + FALLBACK_TTL_MS,
    };
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

export function clearFxCache(): void {
  fxCache = null;
}
