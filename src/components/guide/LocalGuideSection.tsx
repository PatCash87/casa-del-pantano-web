"use client";

import React, { useMemo, useState } from "react";
import {
  Compass,
  ExternalLink,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { GuideLocalSpot, GuideLocalSpotCategory } from "@/types/booking";

interface LocalGuideSectionProps {
  spots: GuideLocalSpot[];
}

type CategoryFilter = "all" | GuideLocalSpotCategory;

const CATEGORY_TABS: Array<{
  id: CategoryFilter;
  en: string;
  es: string;
}> = [
  { id: "all", en: "All", es: "Todo" },
  { id: "beaches", en: "Beaches & Water", es: "Playas y Agua" },
  { id: "trails", en: "Pine Trails", es: "Senderos" },
  { id: "dining", en: "Eat & Drink", es: "Comer y Beber" },
  { id: "groceries", en: "Groceries", es: "Supermercados" },
  { id: "activities", en: "Activities", es: "Actividades" },
  { id: "daytrips", en: "Day Trips", es: "Excursiones" },
];

export function LocalGuideSection({ spots }: LocalGuideSectionProps) {
  const { locale } = usePreferences();
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");

  const enabledSpots = useMemo(() => spots.filter((s) => s.enabled), [spots]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: enabledSpots.length };
    for (const spot of enabledSpots) {
      counts[spot.category] = (counts[spot.category] ?? 0) + 1;
    }
    return counts;
  }, [enabledSpots]);

  const filteredSpots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enabledSpots.filter((spot) => {
      if (selectedCategory !== "all" && spot.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        spot.name.toLowerCase().includes(q) ||
        spot.description.en.toLowerCase().includes(q) ||
        spot.description.es.toLowerCase().includes(q) ||
        spot.distanceLabel.en.toLowerCase().includes(q) ||
        spot.distanceLabel.es.toLowerCase().includes(q)
      );
    });
  }, [enabledSpots, selectedCategory, query]);

  const copy =
    locale === "es"
      ? {
          eyebrow: "Sierra Oeste · Embalse de San Juan",
          title: "Guía Local de la Zona",
          subtitle:
            "Playas con Bandera Azul a 7 minutos a pie, senderos entre pinos, bodegas de Garnacha y planes en familia.",
          searchPlaceholder: "Filtrar playas, restaurantes, Mercadona, bodegas...",
          hostPick: "Favorito",
          openMaps: "Abrir en Google Maps",
          showing: (n: number) =>
            n === 1 ? "1 lugar recomendado" : `${n} lugares recomendados`,
          emptyTitle: "Sin lugares en este filtro",
          emptyReset: "Ver todos los lugares",
        }
      : {
          eyebrow: "Sierra Oeste · Embalse de San Juan",
          title: "Curated Local Guide",
          subtitle:
            "Blue Flag freshwater beaches a 7-minute stroll away, pine forest trails, Garnacha wineries, and family favorites.",
          searchPlaceholder:
            "Filter beaches, chiringuitos, Mercadona, wineries...",
          hostPick: "Host Pick",
          openMaps: "Open in Google Maps",
          showing: (n: number) =>
            n === 1 ? "1 curated spot" : `${n} curated spots`,
          emptyTitle: "No places match this filter",
          emptyReset: "Show all places",
        };

  function getCategoryLabel(cat: GuideLocalSpotCategory): string {
    const found = CATEGORY_TABS.find((t) => t.id === cat);
    return found ? found[locale] : cat;
  }

  return (
    <div className="space-y-5 animate-fade-soft">
      {/* Header + Filter Bar */}
      <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B86346]">
              {copy.eyebrow}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1E1C] sm:text-3xl">
              {copy.title}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-medium text-[#233B2E]">
            <Compass className="h-3.5 w-3.5 text-[#B86346]" />
            {copy.showing(filteredSpots.length)}
          </span>
        </div>

        <p className="mt-1.5 text-sm leading-relaxed text-[#5A625A]">
          {copy.subtitle}
        </p>

        {/* Search Input */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A625A]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="w-full rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE]/75 py-2.5 pl-10 pr-9 text-sm text-[#1C1E1C] placeholder:text-[#5A625A]/70 focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5A625A] hover:bg-[#EFEAE0]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {CATEGORY_TABS.map((tab) => {
            const count = categoryCounts[tab.id] ?? 0;
            if (tab.id !== "all" && count === 0) return null;
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "border-[#233B2E] bg-[#233B2E] text-[#F7F4EE] shadow-sm"
                    : "border-[#E5DFD3] bg-[#F7F4EE] text-[#5A625A] hover:border-[#233B2E]/40 hover:text-[#1C1E1C]"
                }`}
              >
                <span>{tab[locale]}</span>
                <span
                  className={`text-[10px] ${
                    active ? "text-[#F3E4DE]" : "text-[#5A625A]/75"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Spot Cards */}
      {filteredSpots.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DFD3] bg-white px-6 py-12 text-center">
          <p className="font-serif text-2xl font-medium text-[#1C1E1C]">
            {copy.emptyTitle}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setQuery("");
            }}
            className="mt-4 rounded-full bg-[#233B2E] px-4 py-2 text-xs font-semibold text-[#F7F4EE] hover:bg-[#192C22]"
          >
            {copy.emptyReset}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredSpots.map((spot) => {
            const distance = spot.distanceLabel[locale] || spot.distanceLabel.en;
            const description = spot.description[locale] || spot.description.en;

            return (
              <article
                key={spot.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-[0_10px_28px_-20px_rgba(28,30,28,0.14)] transition-all hover:border-[#233B2E]/25 sm:p-6"
              >
                <div>
                  {/* Meta Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE0] px-2.5 py-1 text-[11px] font-semibold text-[#233B2E]">
                      <MapPin className="h-3 w-3 text-[#233B2E]" />
                      {distance}
                    </span>

                    <span className="rounded-full border border-[#E5DFD3] px-2.5 py-0.5 text-[11px] font-medium text-[#5A625A]">
                      {getCategoryLabel(spot.category)}
                    </span>

                    {spot.highlight ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#B86346] px-2.5 py-1 text-[11px] font-semibold text-white">
                        <Sparkles className="h-3 w-3" />
                        {copy.hostPick}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-[#1C1E1C] sm:text-2xl">
                    {spot.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
                    {description}
                  </p>
                </div>

                {spot.mapsUrl &&
                (spot.mapsUrl.startsWith("https://") ||
                  spot.mapsUrl.startsWith("http://")) ? (
                  <div className="mt-5 pt-2">
                    <a
                      href={spot.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#233B2E]/20 bg-[#F7F4EE] px-4 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#233B2E] hover:text-[#F7F4EE] sm:w-auto sm:text-sm"
                    >
                      <MapPin className="h-4 w-4" />
                      <span>{copy.openMaps}</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                    </a>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
