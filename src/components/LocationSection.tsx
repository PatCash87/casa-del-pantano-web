"use client";

import React from "react";
import Image from "next/image";
import { Compass, ExternalLink, MapPin } from "lucide-react";
import { getPhotoByNumber } from "@/data/photos";
import { usePreferences } from "@/context/PreferencesContext";

const OSM_EMBED_URL =
  "https://www.openstreetmap.org/export/embed.html?bbox=-4.4158%2C40.3711%2C-4.3458%2C40.4111&layer=mapnik";
const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Urbanizaci%C3%B3n+Costa+de+Madrid,+San+Mart%C3%ADn+de+Valdeiglesias,+Madrid";

export function LocationSection() {
  const { locale, t } = usePreferences();
  const reservoirPhoto = getPhotoByNumber(21);

  return (
    <section
      id="location"
      className="scroll-mt-24 mt-16 border-t border-[#E5DFD3] pt-14"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
        {t.location.eyebrow}
      </p>
      <h2 className="mt-2 font-serif text-3xl font-normal text-[#1C1E1C] sm:text-4xl">
        {t.location.title}
      </h2>
      <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#5A625A]">
        {t.location.subtitle}
      </p>

      {/* Distance Highlight Pills */}
      <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {t.location.highlights.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#E5DFD3] bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-semibold text-[#1C1E1C]">
                {item.title}
              </h3>
              <span className="shrink-0 rounded-full bg-[#233B2E] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7F4EE]">
                {item.distance}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A625A]">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Reservoir Photo #21 + Embedded OpenStreetMap */}
      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Reservoir Photo Card */}
        {reservoirPhoto && (
          <figure className="overflow-hidden rounded-[22px] border border-[#E5DFD3] bg-white">
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              <Image
                src={reservoirPhoto.src}
                alt={reservoirPhoto.alt[locale]}
                fill
                sizes="(max-width: 768px) 100vw, 420px"
                className="object-cover"
              />
            </div>
            <figcaption className="p-4">
              <p className="text-xs leading-relaxed text-[#5A625A]">
                {reservoirPhoto.caption[locale]}
              </p>
              <div className="mt-3 flex items-start gap-2 border-t border-[#E5DFD3] pt-3 text-xs text-[#1C1E1C]">
                <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#233B2E]" />
                <div>
                  <span className="font-semibold">
                    {t.location.gettingHereTitle}:
                  </span>{" "}
                  <span className="text-[#5A625A]">
                    {t.location.gettingHereBody}
                  </span>
                </div>
              </div>
            </figcaption>
          </figure>
        )}

        {/* OpenStreetMap Frame */}
        <div className="flex flex-col overflow-hidden rounded-[22px] border border-[#E5DFD3] bg-white">
          <div className="relative min-h-[290px] flex-1 bg-[#EFEAE0]">
            <iframe
              title={
                locale === "es"
                  ? "Mapa aproximado de Casa del Pantano en San Martín de Valdeiglesias"
                  : "Approximate area map of Casa del Pantano in San Martín de Valdeiglesias"
              }
              src={OSM_EMBED_URL}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[290px] w-full border-0"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DFD3] bg-[#F7F4EE]/70 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[11.5px] text-[#5A625A]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B86346]" />
              <span>{t.location.exactLocationNote}</span>
            </p>
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#233B2E] hover:underline"
            >
              <span>{t.location.openMaps}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
