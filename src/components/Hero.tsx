"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Calendar, ChevronDown, Images, Users } from "lucide-react";
import { HERO_PHOTOS } from "@/data/photos";
import { usePreferences } from "@/context/PreferencesContext";

export interface HeroProps {
  checkIn: string;
  checkOut: string;
  guests: number;
  onQuickSearch: (params: {
    checkIn: string;
    checkOut: string;
    guests: number;
  }) => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function Hero({
  checkIn,
  checkOut,
  guests,
  onQuickSearch,
}: HeroProps) {
  const { locale, t } = usePreferences();
  const [activeSlide, setActiveSlide] = useState(0);
  const [localCheckIn, setLocalCheckIn] = useState(checkIn);
  const [localCheckOut, setLocalCheckOut] = useState(checkOut);
  const [localGuests, setLocalGuests] = useState(guests);

  // Sync if user picks dates in the BookingWidget
  useEffect(() => {
    setLocalCheckIn(checkIn);
  }, [checkIn]);

  useEffect(() => {
    setLocalCheckOut(checkOut);
  }, [checkOut]);

  useEffect(() => {
    setLocalGuests(guests);
  }, [guests]);

  // Gentle editorial crossfade between #31 facade and #20 saltwater pool (+ #11 & #21)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_PHOTOS.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, []);

  const todayIso = useMemo(() => getTodayIso(), []);
  const minCheckOutIso = localCheckIn
    ? addDaysIso(localCheckIn, 1)
    : addDaysIso(todayIso, 1);

  function handleCheckInChange(value: string) {
    setLocalCheckIn(value);
    if (localCheckOut && value && localCheckOut <= value) {
      setLocalCheckOut(addDaysIso(value, 2));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onQuickSearch({
      checkIn: localCheckIn,
      checkOut: localCheckOut,
      guests: localGuests,
    });
  }

  const editorialHeadline =
    locale === "es"
      ? "Un Oasis Nórdico-Mediterráneo Entre Pinares"
      : "A Nordic-Mediterranean Oasis Among the Pines";

  return (
    <section className="relative -mt-[68px] w-full pb-20 sm:-mt-[76px] sm:pb-16">
      {/* Full-bleed photographic canvas */}
      <div className="relative min-h-[84vh] w-full overflow-hidden bg-[#1C1E1C] sm:min-h-[86vh] lg:min-h-[88vh]">
        {HERO_PHOTOS.map((photo, index) => {
          const isActive = index === activeSlide;
          return (
            <div
              key={photo.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${
                isActive ? "opacity-100" : "opacity-0"
              }`}
            >
              <Image
                src={photo.src}
                alt={photo.alt[locale]}
                fill
                priority={index === 0}
                sizes="100vw"
                quality={88}
                className={`object-cover object-center transition-transform duration-[9000ms] ease-out ${
                  isActive ? "scale-[1.03]" : "scale-100"
                }`}
              />
            </div>
          );
        })}

        {/* Crisp editorial scrim for typography legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/65"
        />

        {/* Centered Editorial Copy */}
        <div className="relative z-10 mx-auto flex min-h-[84vh] max-w-[1200px] flex-col items-center justify-center px-5 pb-32 pt-28 text-center sm:min-h-[86vh] sm:px-8 sm:pb-28 lg:min-h-[88vh]">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#F7F4EE] backdrop-blur-sm">
            {t.hero.eyebrow}
          </p>

          <h1 className="mt-6 max-w-4xl font-serif text-[42px] font-normal leading-[1.05] tracking-[-0.01em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.35)] sm:text-[62px] lg:text-[78px]">
            {editorialHeadline}
          </h1>

          {/* Quick Stats Strip */}
          <p className="mt-6 max-w-3xl text-xs font-medium tracking-[0.06em] text-[#F7F4EE]/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] sm:text-[15px]">
            {t.hero.stats.guests} &middot; {t.hero.stats.bedrooms} &middot;{" "}
            {t.hero.stats.beds} &middot; {t.hero.stats.bathrooms} &middot;{" "}
            {t.hero.stats.pool}
          </p>

          {/* Subtle Gallery Link & Slide Switcher */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#gallery"
              className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/12 px-4 py-2 text-xs font-medium tracking-wide text-white backdrop-blur-sm transition-all hover:bg-white/22"
            >
              <Images className="h-3.5 w-3.5" />
              <span>{t.hero.ctaGallery}</span>
            </a>

            {/* Slide Switcher Thumbnails */}
            <div
              role="tablist"
              aria-label="Hero photography"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-2.5 py-1.5 backdrop-blur-sm"
            >
              {HERO_PHOTOS.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeSlide}
                  aria-label={photo.caption[locale]}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === activeSlide
                      ? "w-6 bg-white"
                      : "w-2 bg-white/45 hover:bg-white/75"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Warm-Limestone Quick-Search Bar overlapping Hero bottom */}
      <div className="relative z-20 mx-auto -mt-20 max-w-[920px] px-4 sm:-mt-14 sm:px-6">
        <div className="relative rounded-[24px] border border-[#E5DFD3] bg-[#F7F4EE] p-3.5 shadow-[0_24px_60px_-18px_rgba(28,30,28,0.28)] sm:p-4">
          {/* Terracotta Direct Savings Badge perched above CTA */}
          <div className="mb-3 flex justify-center sm:mb-0 sm:justify-end">
            <div className="relative inline-flex items-center rounded-full bg-[#B86346] px-4 py-1.5 text-[11.5px] font-semibold tracking-[0.02em] text-white shadow-sm sm:absolute sm:-top-5 sm:right-6">
              <span>{t.hero.directBadge}</span>
              <span
                aria-hidden="true"
                className="hidden sm:block sm:absolute sm:-bottom-1.5 sm:left-1/2 sm:h-3 sm:w-3 sm:-translate-x-1/2 sm:rotate-45 sm:bg-[#B86346]"
              />
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center sm:gap-3"
          >
            {/* Check-in */}
            <label className="group flex flex-col rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2.5 transition-colors focus-within:border-[#233B2E] sm:col-span-3">
              <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[#5A625A]">
                <Calendar className="h-3 w-3 text-[#233B2E]" />
                {t.booking.checkInLabel}
              </span>
              <input
                type="date"
                min={todayIso}
                value={localCheckIn}
                onChange={(e) => handleCheckInChange(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-medium text-[#1C1E1C] focus:outline-none"
              />
            </label>

            {/* Check-out */}
            <label className="group flex flex-col rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2.5 transition-colors focus-within:border-[#233B2E] sm:col-span-3">
              <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[#5A625A]">
                <Calendar className="h-3 w-3 text-[#233B2E]" />
                {t.booking.checkOutLabel}
              </span>
              <input
                type="date"
                min={minCheckOutIso}
                value={localCheckOut}
                onChange={(e) => setLocalCheckOut(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-medium text-[#1C1E1C] focus:outline-none"
              />
            </label>

            {/* Guests */}
            <label className="relative flex flex-col rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2.5 transition-colors focus-within:border-[#233B2E] sm:col-span-3">
              <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[#5A625A]">
                <Users className="h-3 w-3 text-[#233B2E]" />
                {t.booking.guestsLabel}
              </span>
              <div className="relative mt-1 flex items-center">
                <select
                  value={localGuests}
                  onChange={(e) => setLocalGuests(Number(e.target.value))}
                  style={{ WebkitAppearance: "none", MozAppearance: "none", appearance: "none", backgroundImage: "none" }}
                  className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium text-[#1C1E1C] focus:outline-none"
                >
                  {Array.from({ length: 14 }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}{" "}
                      {n === 1
                        ? t.booking.guestSingular
                        : t.booking.guestPlural}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#5A625A]" />
              </div>
            </label>

            {/* Check Availability CTA */}
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="flex h-full min-h-[54px] w-full items-center justify-center rounded-full bg-[#233B2E] px-5 py-3 text-sm font-semibold tracking-[0.02em] text-[#F7F4EE] transition-all hover:bg-[#192C22] active:scale-[0.99]"
              >
                {t.hero.ctaBook}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
