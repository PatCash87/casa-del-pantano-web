"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DEFAULT_PRICING_CONFIG } from "@/config/pricing";
import { usePreferences } from "@/context/PreferencesContext";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { GallerySection } from "@/components/GallerySection";
import { SpacesSection } from "@/components/SpacesSection";
import { AmenitiesSection } from "@/components/AmenitiesSection";
import { LocationSection } from "@/components/LocationSection";
import { ReviewsSection } from "@/components/ReviewsSection";
import { BookingWidget } from "@/components/BookingWidget";
import { Footer } from "@/components/Footer";
import { InquiryModal } from "@/components/InquiryModal";
import type { AvailabilityResponse, PricingConfig } from "@/types/booking";

export default function HomePage() {
  const { setFxRates } = usePreferences();

  // Shared booking state between Hero Quick-Search, BookingWidget, and InquiryModal
  const [checkIn, setCheckIn] = useState<string>("");
  const [checkOut, setCheckOut] = useState<string>("");
  const [guests, setGuests] = useState<number>(4);

  // Live availability & pricing hydrated from /api/availability
  const [unavailableNights, setUnavailableNights] = useState<string[]>([]);
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [airbnbSyncConfigured, setAirbnbSyncConfigured] =
    useState<boolean>(false);
  const [isLoadingAvailability, setIsLoadingAvailability] =
    useState<boolean>(true);

  const [inquiryOpen, setInquiryOpen] = useState<boolean>(false);

  const loadAvailability = useCallback(async () => {
    setIsLoadingAvailability(true);
    try {
      const res = await fetch("/api/availability", {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return;
      const data = (await res.json()) as AvailabilityResponse;

      if (Array.isArray(data.unavailableNights)) {
        setUnavailableNights(data.unavailableNights);
      }
      if (data.pricing) {
        setPricing(data.pricing);
      }
      if (data.fx && data.fx.rates) {
        setFxRates(data.fx);
      }
      setAirbnbSyncConfigured(Boolean(data.airbnbSync?.configured));
    } catch {
      // Keep safe defaults if network temporarily unavailable
    } finally {
      setIsLoadingAvailability(false);
    }
  }, [setFxRates]);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  const handleQuickSearch = useCallback(
    (params: { checkIn: string; checkOut: string; guests: number }) => {
      if (params.checkIn) setCheckIn(params.checkIn);
      if (params.checkOut) setCheckOut(params.checkOut);
      setGuests(params.guests);

      const bookingEl = document.getElementById("book");
      if (bookingEl) {
        bookingEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [],
  );

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1C1E1C]">
      <Header />

      <main>
        {/* Full-Bleed Editorial Hero + Floating Quick-Search Bar */}
        <Hero
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
          onQuickSearch={handleQuickSearch}
        />

        {/* Curated 5-Photo Bento Grid + Filterable 44-Photo Gallery & Lightbox */}
        <GallerySection />

        {/* Two-Column Editorial Property Showcase & Sticky Direct-Booking Card */}
        <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-8 sm:pt-10">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Editorial Story, Bedrooms, Amenities, Location & Reviews */}
            <div className="lg:col-span-7 xl:col-span-8">
              <SpacesSection />
              <AmenitiesSection />
              <LocationSection />
              <ReviewsSection onOpenInquiry={() => setInquiryOpen(true)} />
            </div>

            {/* Elevated Sticky Direct-Booking Card */}
            <div className="lg:col-span-5 xl:col-span-4">
              <BookingWidget
                checkIn={checkIn}
                checkOut={checkOut}
                guests={guests}
                onChangeCheckIn={setCheckIn}
                onChangeCheckOut={setCheckOut}
                onChangeGuests={setGuests}
                unavailableNights={unavailableNights}
                pricing={pricing}
                airbnbSyncConfigured={airbnbSyncConfigured}
                isLoadingAvailability={isLoadingAvailability}
                onRefreshAvailability={loadAvailability}
                onOpenInquiry={() => setInquiryOpen(true)}
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <InquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        initialCheckIn={checkIn}
        initialCheckOut={checkOut}
        initialGuests={guests}
      />
    </div>
  );
}
