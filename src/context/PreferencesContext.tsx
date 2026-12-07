"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  AvailabilityResponse,
  Currency,
  FxRates,
  Locale,
} from "@/types/booking";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";

const STORAGE_LOCALE_KEY = "cdp_locale";
const STORAGE_CURRENCY_KEY = "cdp_currency";

export const FALLBACK_FX_RATES: FxRates = {
  base: "EUR",
  rates: {
    EUR: 1,
    GBP: 0.85,
    USD: 1.08,
  },
  updatedAt: "2026-12-01T00:00:00.000Z",
  source: "fallback",
};

export interface FormatPriceOptions {
  /** Number of decimal digits (defaults to 0 for clean whole-unit pricing like €288, £245, $312) */
  decimals?: number;
  /** Override active display currency (e.g. force "EUR" for legal/deposit notices) */
  currencyOverride?: Currency;
}

export interface PreferencesContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  fxRates: FxRates;
  setFxRates: (rates: FxRates) => void;
  convertFromEur: (eurAmount: number, currencyOverride?: Currency) => number;
  formatPrice: (eurAmount: number, options?: FormatPriceOptions) => string;
  t: Dictionary;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined,
);

function isValidLocale(value: string | null): value is Locale {
  return value === "en" || value === "es";
}

function isValidCurrency(value: string | null): value is Currency {
  return value === "EUR" || value === "GBP" || value === "USD";
}

export function PreferencesProvider({
  children,
  initialLocale = "en",
  initialCurrency = "EUR",
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
  initialCurrency?: Currency;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [currency, setCurrencyState] = useState<Currency>(initialCurrency);
  const [fxRates, setFxRates] = useState<FxRates>(FALLBACK_FX_RATES);

  // Hydrate persisted preferences from localStorage after mount (hydration-safe)
  useEffect(() => {
    try {
      const storedLocale = window.localStorage.getItem(STORAGE_LOCALE_KEY);
      if (isValidLocale(storedLocale)) {
        setLocaleState(storedLocale);
      } else if (
        typeof navigator !== "undefined" &&
        navigator.language.toLowerCase().startsWith("es")
      ) {
        setLocaleState("es");
      }

      const storedCurrency = window.localStorage.getItem(STORAGE_CURRENCY_KEY);
      if (isValidCurrency(storedCurrency)) {
        setCurrencyState(storedCurrency);
      }
    } catch {
      // Ignore storage errors in restricted browsing environments
    }
  }, []);

  // Sync <html lang="..."> when locale updates
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  // Hydrate live ECB FX rates from /api/availability
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadFxRates() {
      try {
        const res = await fetch("/api/availability", {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<AvailabilityResponse>;
        if (
          active &&
          data.fx &&
          data.fx.rates &&
          typeof data.fx.rates.EUR === "number" &&
          typeof data.fx.rates.GBP === "number" &&
          typeof data.fx.rates.USD === "number"
        ) {
          setFxRates(data.fx);
        }
      } catch {
        // Keep safe fallback FX rates if API is unavailable or aborted
      }
    }

    void loadFxRates();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    try {
      window.localStorage.setItem(STORAGE_LOCALE_KEY, nextLocale);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const setCurrency = useCallback((nextCurrency: Currency) => {
    setCurrencyState(nextCurrency);
    try {
      window.localStorage.setItem(STORAGE_CURRENCY_KEY, nextCurrency);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const convertFromEur = useCallback(
    (eurAmount: number, currencyOverride?: Currency): number => {
      const activeCurrency = currencyOverride ?? currency;
      const rate =
        fxRates.rates[activeCurrency] ??
        FALLBACK_FX_RATES.rates[activeCurrency] ??
        1;
      return eurAmount * rate;
    },
    [currency, fxRates],
  );

  const formatPrice = useCallback(
    (eurAmount: number, options?: FormatPriceOptions): string => {
      const targetCurrency = options?.currencyOverride ?? currency;
      const decimals = options?.decimals ?? 0;
      const converted = convertFromEur(eurAmount, targetCurrency);
      const rounded =
        decimals === 0
          ? Math.round(converted)
          : Number(converted.toFixed(decimals));

      const intlLocale = locale === "es" ? "es-ES" : "en-US";
      try {
        return new Intl.NumberFormat(intlLocale, {
          style: "currency",
          currency: targetCurrency,
          currencyDisplay: "narrowSymbol",
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(rounded);
      } catch {
        const symbol =
          targetCurrency === "GBP" ? "£" : targetCurrency === "USD" ? "$" : "€";
        return `${symbol}${rounded.toLocaleString(intlLocale)}`;
      }
    },
    [convertFromEur, currency, locale],
  );

  const t = useMemo(() => getDictionary(locale), [locale]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      locale,
      setLocale,
      currency,
      setCurrency,
      fxRates,
      setFxRates,
      convertFromEur,
      formatPrice,
      t,
    }),
    [
      locale,
      setLocale,
      currency,
      setCurrency,
      fxRates,
      convertFromEur,
      formatPrice,
      t,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return ctx;
}
