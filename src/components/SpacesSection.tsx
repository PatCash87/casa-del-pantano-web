"use client";

import React from "react";
import Image from "next/image";
import {
  Bath,
  BedDouble,
  Flame,
  ShieldCheck,
  Trees,
  Users,
  Waves,
  Wifi,
} from "lucide-react";
import { getPhotoByNumber } from "@/data/photos";
import { usePreferences } from "@/context/PreferencesContext";

export function SpacesSection() {
  const { locale, t } = usePreferences();

  const plantaBajaBedrooms = t.space.bedrooms.slice(0, 3);
  const semisotanoBedrooms = t.space.bedrooms.slice(3);

  const quickIconStats = [
    { icon: BedDouble, label: t.hero.stats.bedrooms },
    { icon: Bath, label: t.hero.stats.bathrooms },
    { icon: Users, label: t.hero.stats.guests },
    { icon: Waves, label: t.hero.stats.pool },
    { icon: Wifi, label: "Starlink Wi-Fi" },
  ];

  const plantaBajaTags =
    locale === "es"
      ? [
          "Salón + Estufa de leña",
          "Cocina abierta",
          "Terraza madera 18 m²",
          "2 Baños completos",
        ]
      : [
          "Living + Wood Stove",
          "Open Kitchen",
          "18m² Wood Terrace",
          "2 Full Bathrooms",
        ];

  const semisotanoTags =
    locale === "es"
      ? [
          "Acceso directo a piscina",
          "Baño doble lavabo",
          "Lavandería LG",
          "Cuarto barbacoa",
        ]
      : [
          "Direct Pool Access",
          "Double-Vanity Bath",
          "LG Laundry Room",
          "BBQ Room",
        ];

  return (
    <section id="space" className="scroll-mt-24">
      {/* Editorial Intro Header */}
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
        {t.space.eyebrow}
      </p>
      <h2 className="mt-2 font-serif text-4xl font-normal leading-[1.1] tracking-[-0.01em] text-[#1C1E1C] sm:text-5xl">
        {locale === "es" ? "El Espacio" : "The Space"}
      </h2>

      {/* Icon Stats Strip matching Booking Mockup */}
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#E5DFD3] pb-6 text-sm text-[#1C1E1C]">
        {quickIconStats.map(({ icon: Icon, label }) => (
          <div key={label} className="inline-flex items-center gap-2">
            <Icon className="h-4 w-4 text-[#233B2E]" strokeWidth={1.6} />
            <span className="font-medium">{label}</span>
          </div>
        ))}
      </div>

      {/* VUT License Pill */}
      <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#E5DFD3] bg-[#EFEAE0] px-4 py-1.5 text-xs font-medium text-[#1C1E1C]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#233B2E]" />
        <span>
          {locale === "es"
            ? `Licencia VUT ${t.meta.vutCode} · Comunidad de Madrid`
            : `VUT License ${t.meta.vutCode} · Comunidad de Madrid`}
        </span>
      </div>

      {/* Editorial Story */}
      <div className="mt-7 space-y-4">
        <p className="font-serif text-2xl font-normal italic leading-snug text-[#233B2E] sm:text-[27px]">
          &ldquo;{t.space.lead}&rdquo;
        </p>
        <p className="text-[15px] leading-[1.8] text-[#5A625A]">
          {t.space.editorialBody}
        </p>
      </div>

      {/* 4 Architectural Highlights */}
      <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {t.space.highlights.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E5DFD3] bg-[#EFEAE0]/65 px-4 py-3.5"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5A625A]">
              {item.label}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#1C1E1C]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sleeping Arrangements — Level by Level */}
      <div className="mt-14 border-t border-[#E5DFD3] pt-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
          {t.space.levelsTitle}
        </p>
        <h3 className="mt-2 font-serif text-3xl font-normal text-[#1C1E1C] sm:text-4xl">
          {t.space.sleepingTitle}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
          {t.space.sleepingSubtitle}
        </p>

        {/* LEVEL 1: PLANTA BAJA */}
        <div className="mt-8 rounded-[22px] border border-[#E5DFD3] bg-[#EFEAE0]/50 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#233B2E] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F7F4EE]">
                <Flame className="h-3 w-3" />
                {t.space.levels.plantaBaja.badge}
              </span>
              <h4 className="mt-2.5 font-serif text-2xl font-medium text-[#1C1E1C]">
                {t.space.levels.plantaBaja.title}
              </h4>
            </div>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
            {t.space.levels.plantaBaja.summary}
          </p>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {plantaBajaTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#E5DFD3] bg-white/85 px-3 py-1 text-[11.5px] font-medium text-[#1C1E1C]"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {plantaBajaBedrooms.map((bed) => {
              const photo = getPhotoByNumber(bed.photoNumber);
              return (
                <article
                  key={bed.id}
                  className="overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white"
                >
                  {photo && (
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFEAE0]">
                      <Image
                        src={photo.src}
                        alt={photo.alt[locale]}
                        fill
                        sizes="(max-width: 640px) 100vw, 240px"
                        className="object-cover transition-transform duration-500 hover:scale-[1.04]"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <span className="inline-block rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#233B2E]">
                      {bed.beds}
                    </span>
                    <h5 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#1C1E1C]">
                      {bed.name}
                    </h5>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A625A]">
                      {bed.details}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* LEVEL 2: PLANTA SEMISÓTANO */}
        <div className="mt-6 rounded-[22px] border border-[#E5DFD3] bg-[#EFEAE0]/50 p-5 sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B86346] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">
              <Trees className="h-3 w-3" />
              {t.space.levels.semisotano.badge}
            </span>
            <h4 className="mt-2.5 font-serif text-2xl font-medium text-[#1C1E1C]">
              {t.space.levels.semisotano.title}
            </h4>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
            {t.space.levels.semisotano.summary}
          </p>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {semisotanoTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#E5DFD3] bg-white/85 px-3 py-1 text-[11.5px] font-medium text-[#1C1E1C]"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {semisotanoBedrooms.map((bed) => {
              const photo = getPhotoByNumber(bed.photoNumber);
              return (
                <article
                  key={bed.id}
                  className="overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white"
                >
                  {photo && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFEAE0]">
                      <Image
                        src={photo.src}
                        alt={photo.alt[locale]}
                        fill
                        sizes="(max-width: 640px) 100vw, 340px"
                        className="object-cover transition-transform duration-500 hover:scale-[1.04]"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <span className="inline-block rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#233B2E]">
                      {bed.beds}
                    </span>
                    <h5 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#1C1E1C]">
                      {bed.name}
                    </h5>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A625A]">
                      {bed.details}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
