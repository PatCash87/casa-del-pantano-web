"use client";

import React from "react";
import {
  Baby,
  Car,
  Check,
  Flame,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
  Waves,
  Wifi,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";

const ICON_BY_GROUP_ID: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  pool: Waves,
  outdoor: UtensilsCrossed,
  climate: Flame,
  wifi: Wifi,
  family: Baby,
  "fun-kitchen": Sparkles,
  parking: Car,
  safety: ShieldCheck,
};

export function AmenitiesSection() {
  const { t } = usePreferences();

  return (
    <section
      id="amenities"
      className="scroll-mt-24 mt-16 border-t border-[#E5DFD3] pt-14"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
            {t.amenities.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-[#1C1E1C] sm:text-4xl">
            {t.amenities.title}
          </h2>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#5A625A]">
            {t.amenities.subtitle}
          </p>
        </div>

        <span className="inline-flex items-center rounded-full border border-[#E5DFD3] bg-[#EFEAE0] px-3.5 py-1.5 text-xs font-semibold text-[#233B2E]">
          {t.amenities.badge}
        </span>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {t.amenities.groups.map((group) => {
          const Icon = ICON_BY_GROUP_ID[group.id] ?? Sparkles;
          const isSafety = group.id === "safety";
          return (
            <div
              key={group.id}
              className={`rounded-[20px] border p-5 transition-colors ${
                isSafety
                  ? "border-[#233B2E]/25 bg-white"
                  : "border-[#E5DFD3] bg-[#EFEAE0]/55 hover:bg-[#EFEAE0]/80"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#233B2E]/10 text-[#233B2E]">
                  <Icon className="h-4 w-4" strokeWidth={1.7} />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold leading-snug text-[#1C1E1C]">
                    {group.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A625A]">
                    {group.description}
                  </p>
                </div>
              </div>

              <ul className="mt-4 space-y-2 border-t border-[#E5DFD3]/80 pt-3.5">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-[#1C1E1C]/90"
                  >
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#233B2E]"
                      strokeWidth={2}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
