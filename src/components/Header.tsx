"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { Currency } from "@/types/booking";

const CURRENCIES: Array<{ code: Currency; symbol: string; label: string }> = [
  { code: "EUR", symbol: "€", label: "€ EUR" },
  { code: "GBP", symbol: "£", label: "£ GBP" },
  { code: "USD", symbol: "$", label: "$ USD" },
];

export function Header() {
  const { locale, setLocale, currency, setCurrency, t } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const currencyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 24);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        currencyRef.current &&
        !currencyRef.current.contains(e.target as Node)
      ) {
        setCurrencyMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const navLinks = [
    { href: "/#space", label: t.nav.space },
    { href: "/#gallery", label: t.nav.gallery },
    { href: "/#amenities", label: t.nav.amenities },
    { href: "/#location", label: t.nav.location },
    { href: "/#book", label: locale === "es" ? "Reservar" : "Book" },
  ];

  const activeCurrencyObj =
    CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0];

  const bookDirectLabel = locale === "es" ? "Reserva Directa" : "Book Direct";

  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-2.5 sm:px-6 sm:pt-3">
      <div
        className={`mx-auto flex max-w-[1380px] items-center justify-between rounded-2xl border px-4 py-2.5 transition-all duration-300 sm:px-6 ${
          scrolled
            ? "border-[#E5DFD3] bg-[#F7F4EE]/92 shadow-[0_12px_36px_-18px_rgba(28,30,28,0.22)] backdrop-blur-md"
            : "border-white/55 bg-[#F7F4EE]/82 shadow-[0_8px_28px_-14px_rgba(28,30,28,0.16)] backdrop-blur-md"
        }`}
      >
        {/* Editorial Wordmark */}
        <Link
          href="/"
          className="font-serif text-lg font-medium uppercase tracking-[0.16em] text-[#1C1E1C] transition-opacity hover:opacity-80 sm:text-[21px]"
        >
          CASA DEL PANTANO
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13.5px] font-medium tracking-[0.01em] text-[#1C1E1C]/85 transition-colors hover:text-[#233B2E]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          {/* Language Toggle Pill */}
          <div
            role="group"
            aria-label={t.nav.languageLabel}
            className="inline-flex items-center rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/80 p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`rounded-full px-2.5 py-1 transition-all ${
                locale === "en"
                  ? "bg-white text-[#1C1E1C] shadow-xs"
                  : "text-[#5A625A] hover:text-[#1C1E1C]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("es")}
              aria-pressed={locale === "es"}
              className={`rounded-full px-2.5 py-1 transition-all ${
                locale === "es"
                  ? "bg-white text-[#1C1E1C] shadow-xs"
                  : "text-[#5A625A] hover:text-[#1C1E1C]"
              }`}
            >
              ES
            </button>
          </div>

          {/* Currency Dropdown Pill */}
          <div ref={currencyRef} className="relative">
            <button
              type="button"
              onClick={() => setCurrencyMenuOpen((prev) => !prev)}
              aria-label={t.nav.currencyLabel}
              aria-expanded={currencyMenuOpen}
              className="inline-flex items-center gap-1 rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/80 px-3 py-1.5 text-xs font-medium text-[#1C1E1C] transition-colors hover:bg-white"
            >
              <span>{activeCurrencyObj.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#5A625A] transition-transform ${
                  currencyMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {currencyMenuOpen && (
              <div className="animate-fade-soft absolute right-0 mt-2 w-28 overflow-hidden rounded-xl border border-[#E5DFD3] bg-white p-1 shadow-[0_14px_32px_-12px_rgba(28,30,28,0.2)]">
                {CURRENCIES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code);
                      setCurrencyMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      currency === item.code
                        ? "bg-[#233B2E] text-[#F7F4EE]"
                        : "text-[#1C1E1C] hover:bg-[#EFEAE0]"
                    }`}
                  >
                    <span>{item.symbol}</span>
                    <span>{item.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Pine-Green CTA */}
          <Link
            href="/#book"
            className="inline-flex items-center justify-center rounded-full bg-[#233B2E] px-5 py-2 text-xs font-semibold tracking-[0.02em] text-[#F7F4EE] transition-all hover:bg-[#192C22]"
          >
            {bookDirectLabel}
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "es" : "en")}
            className="rounded-full border border-[#E5DFD3] bg-[#EFEAE0]/90 px-2.5 py-1 text-[11px] font-semibold text-[#1C1E1C]"
          >
            {locale.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.menuClose : t.nav.menuOpen}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DFD3] bg-white/90 text-[#1C1E1C]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="animate-fade-soft mx-auto mt-2 max-w-[1380px] rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE]/98 p-5 shadow-[0_24px_48px_-16px_rgba(28,30,28,0.22)] backdrop-blur-md md:hidden">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#1C1E1C] transition-colors hover:bg-[#EFEAE0]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD3] pt-4">
            <div className="inline-flex items-center rounded-full border border-[#E5DFD3] bg-[#EFEAE0] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded-full px-3 py-1 ${
                  locale === "en"
                    ? "bg-white text-[#1C1E1C] shadow-xs"
                    : "text-[#5A625A]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("es")}
                className={`rounded-full px-3 py-1 ${
                  locale === "es"
                    ? "bg-white text-[#1C1E1C] shadow-xs"
                    : "text-[#5A625A]"
                }`}
              >
                ES
              </button>
            </div>

            <div className="inline-flex items-center rounded-full border border-[#E5DFD3] bg-[#EFEAE0] p-0.5 text-xs font-medium">
              {CURRENCIES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setCurrency(item.code)}
                  className={`rounded-full px-2.5 py-1 ${
                    currency === item.code
                      ? "bg-[#233B2E] text-[#F7F4EE]"
                      : "text-[#5A625A]"
                  }`}
                >
                  {item.symbol} {item.code}
                </button>
              ))}
            </div>
          </div>

          <Link
            href="/#book"
            onClick={() => setMobileOpen(false)}
            className="mt-4 flex w-full items-center justify-center rounded-full bg-[#233B2E] py-3 text-sm font-semibold text-[#F7F4EE] transition-colors hover:bg-[#192C22]"
          >
            {bookDirectLabel}
          </Link>
        </div>
      )}
    </header>
  );
}
