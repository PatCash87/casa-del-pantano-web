"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  ChevronDown,
  Droplets,
  Flame,
  Lightbulb,
  Search,
  Thermometer,
  UtensilsCrossed,
  Waves,
  Wifi,
  Wrench,
  X,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { GuideManualIcon, GuideManualSection } from "@/types/booking";

interface HouseManualSectionProps {
  sections: GuideManualSection[];
}

function ManualIcon({
  icon,
  className = "h-5 w-5",
}: {
  icon: GuideManualIcon;
  className?: string;
}) {
  switch (icon) {
    case "wifi":
      return <Wifi className={className} />;
    case "pool":
      return <Waves className={className} />;
    case "flame":
      return <Flame className={className} />;
    case "thermometer":
      return <Thermometer className={className} />;
    case "droplets":
      return <Droplets className={className} />;
    case "utensils":
      return <UtensilsCrossed className={className} />;
    case "bed":
      return <BedDouble className={className} />;
    case "wrench":
    default:
      return <Wrench className={className} />;
  }
}

/** Strips redundant leading numbering like "1. " when we already show a step badge */
function cleanStepPrefix(text: string): string {
  return text.replace(/^\d+\.\s+/, "");
}

export function HouseManualSection({ sections }: HouseManualSectionProps) {
  const { locale } = usePreferences();
  const enabledSections = useMemo(
    () => sections.filter((s) => s.enabled),
    [sections]
  );

  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<string[]>(() =>
    enabledSections.slice(0, 2).map((s) => s.id)
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) return enabledSections;
    return enabledSections.filter((section) => {
      const searchableParts = [
        section.title.en,
        section.title.es,
        section.summary.en,
        section.summary.es,
        section.tip?.en ?? "",
        section.tip?.es ?? "",
        section.warning?.en ?? "",
        section.warning?.es ?? "",
        ...section.steps.flatMap((step) => [step.en, step.es]),
      ];
      return searchableParts.some((part) =>
        part.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [enabledSections, normalizedQuery]);

  const isSearching = normalizedQuery.length > 0;

  function toggleSection(id: string) {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleExpandAll() {
    setExpandedIds(enabledSections.map((s) => s.id));
  }

  function handleCollapseAll() {
    setExpandedIds([]);
  }

  const copy =
    locale === "es"
      ? {
          eyebrow: "Cómo Funciona Todo",
          title: "Manual de la Casa",
          subtitle:
            "Guía práctica de Starlink, piscina salada, chimenea de leña, calefacción, agua caliente y soluciones rápidas.",
          searchPlaceholder:
            "Buscar: piscina, chimenea, wifi, calefacción, lavadora, basura...",
          clearSearch: "Limpiar búsqueda",
          showing: (n: number, total: number) =>
            `${n} de ${total} secciones`,
          expandAll: "Abrir todas",
          collapseAll: "Cerrar todas",
          importantLabel: "Aviso Importante",
          tipLabel: "Consejo de la Casa",
          emptyTitle: "Sin resultados",
          emptyBody:
            "No encontramos ninguna sección del manual con esa búsqueda. Prueba con otra palabra clave.",
        }
      : {
          eyebrow: "How Everything Works",
          title: "House Manual",
          subtitle:
            "Clear guides for Starlink, saltwater pool, wood-burning fireplace, heating, hot water, appliances, and quick fixes.",
          searchPlaceholder:
            "Search: pool, fireplace, wifi, heating, washer, breaker, rubbish...",
          clearSearch: "Clear search",
          showing: (n: number, total: number) =>
            `${n} of ${total} sections`,
          expandAll: "Expand all",
          collapseAll: "Collapse all",
          importantLabel: "Important Notice",
          tipLabel: "House Tip",
          emptyTitle: "No matching sections",
          emptyBody:
            "We couldn't find anything in the manual matching that keyword. Try a broader term.",
        };

  return (
    <div className="space-y-5 animate-fade-soft">
      {/* Header & Instant Search */}
      <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-sm sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B86346]">
          {copy.eyebrow}
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1E1C] sm:text-3xl">
          {copy.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5A625A]">
          {copy.subtitle}
        </p>

        {/* Search bar */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A625A]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="w-full rounded-2xl border border-[#E5DFD3] bg-[#F7F4EE]/75 py-3 pl-10 pr-10 text-sm text-[#1C1E1C] placeholder:text-[#5A625A]/70 focus:border-[#233B2E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={copy.clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5A625A] hover:bg-[#EFEAE0] hover:text-[#1C1E1C]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Count & Expand/Collapse Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A625A]">
          <span>
            {copy.showing(filteredSections.length, enabledSections.length)}
          </span>
          {!isSearching ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExpandAll}
                className="font-medium text-[#233B2E] underline decoration-[#233B2E]/30 underline-offset-4 hover:decoration-[#233B2E]"
              >
                {copy.expandAll}
              </button>
              <span aria-hidden="true" className="text-[#E5DFD3]">
                ·
              </span>
              <button
                type="button"
                onClick={handleCollapseAll}
                className="font-medium text-[#5A625A] underline decoration-[#E5DFD3] underline-offset-4 hover:text-[#1C1E1C]"
              >
                {copy.collapseAll}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Accordions */}
      {filteredSections.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DFD3] bg-white px-6 py-12 text-center">
          <p className="font-serif text-2xl font-medium text-[#1C1E1C]">
            {copy.emptyTitle}
          </p>
          <p className="mt-2 text-sm text-[#5A625A]">{copy.emptyBody}</p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-4 rounded-full bg-[#233B2E] px-4 py-2 text-xs font-semibold text-[#F7F4EE] hover:bg-[#192C22]"
          >
            {copy.clearSearch}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSections.map((section) => {
            const isOpen = isSearching || expandedIds.includes(section.id);
            const title = section.title[locale] || section.title.en;
            const summary = section.summary[locale] || section.summary.en;
            const warningText = section.warning
              ? section.warning[locale] || section.warning.en
              : "";
            const tipText = section.tip
              ? section.tip[locale] || section.tip.en
              : "";

            return (
              <article
                key={section.id}
                className="overflow-hidden rounded-3xl border border-[#E5DFD3] bg-white shadow-[0_8px_24px_-18px_rgba(28,30,28,0.12)] transition-shadow hover:shadow-[0_12px_28px_-18px_rgba(28,30,28,0.16)]"
              >
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-[#F7F4EE]/55 sm:px-6 sm:py-5"
                >
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                      isOpen
                        ? "bg-[#233B2E] text-[#F7F4EE]"
                        : "bg-[#EFEAE0] text-[#233B2E]"
                    }`}
                  >
                    <ManualIcon icon={section.icon} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif text-xl font-semibold leading-snug text-[#1C1E1C] sm:text-2xl">
                        {title}
                      </h3>
                      <ChevronDown
                        className={`mt-1 h-5 w-5 shrink-0 text-[#5A625A] transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#233B2E]" : ""
                        }`}
                      />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A625A] sm:text-sm">
                      {summary}
                    </p>
                  </div>
                </button>

                {isOpen ? (
                  <div className="border-t border-[#E5DFD3]/80 bg-[#F7F4EE]/35 px-5 py-5 sm:px-6">
                    {/* Numbered Steps */}
                    {section.steps.length > 0 ? (
                      <ol className="space-y-3">
                        {section.steps.map((step, index) => {
                          const stepText = cleanStepPrefix(
                            step[locale] || step.en
                          );
                          return (
                            <li
                              key={`${section.id}-step-${index}`}
                              className="flex items-start gap-3"
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFEAE0] font-sans text-xs font-bold text-[#233B2E]">
                                {index + 1}
                              </span>
                              <p className="text-sm leading-relaxed text-[#1C1E1C]">
                                {stepText}
                              </p>
                            </li>
                          );
                        })}
                      </ol>
                    ) : null}

                    {/* Warning Alert Box */}
                    {warningText ? (
                      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#B86346]/40 bg-[#F3E4DE]/75 p-4 text-[#7A351E]">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B86346]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86346]">
                            {copy.importantLabel}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                            {warningText}
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {/* Tip Callout Box */}
                    {tipText ? (
                      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#233B2E]/20 bg-[#233B2E]/[0.06] p-4 text-[#192C22]">
                        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[#233B2E]" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#233B2E]">
                            {copy.tipLabel}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                            {tipText}
                          </p>
                        </div>
                      </div>
                    ) : null}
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
