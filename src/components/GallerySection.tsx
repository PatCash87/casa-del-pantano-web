"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Grid2x2,
  X,
} from "lucide-react";
import { BENTO_PHOTOS, getPhotosByCategory, PHOTOS } from "@/data/photos";
import { usePreferences } from "@/context/PreferencesContext";
import type { PhotoAsset, PhotoCategory } from "@/types/booking";

type FilterCategory = PhotoCategory | "all";

const FILTER_ORDER: FilterCategory[] = [
  "all",
  "pool-garden",
  "living",
  "bedrooms",
  "bathrooms",
  "exterior",
];

export function GallerySection() {
  const { locale, t } = usePreferences();
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("all");
  const [expanded, setExpanded] = useState(false);
  const [lightboxPhotos, setLightboxPhotos] = useState<PhotoAsset[] | null>(
    null,
  );
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);

  const filteredPhotos = useMemo(
    () => getPhotosByCategory(activeCategory),
    [activeCategory],
  );

  const counts = useMemo(() => {
    const map: Record<FilterCategory, number> = {
      all: PHOTOS.length,
      "pool-garden": 0,
      living: 0,
      bedrooms: 0,
      bathrooms: 0,
      exterior: 0,
    };
    for (const p of PHOTOS) {
      map[p.category] += 1;
    }
    return map;
  }, []);

  const showBento = activeCategory === "all" && !expanded;

  const openLightbox = useCallback((photos: PhotoAsset[], index: number) => {
    setLightboxPhotos(photos);
    setLightboxIndex(index);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxPhotos(null);
  }, []);

  const goNext = useCallback(() => {
    setLightboxPhotos((curr) => {
      if (!curr || curr.length === 0) return curr;
      setLightboxIndex((idx) => (idx + 1) % curr.length);
      return curr;
    });
  }, []);

  const goPrev = useCallback(() => {
    setLightboxPhotos((curr) => {
      if (!curr || curr.length === 0) return curr;
      setLightboxIndex((idx) => (idx - 1 + curr.length) % curr.length);
      return curr;
    });
  }, []);

  // Keyboard navigation + body scroll lock for Lightbox
  useEffect(() => {
    if (!lightboxPhotos) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxPhotos, closeLightbox, goNext, goPrev]);

  const currentLightboxPhoto =
    lightboxPhotos && lightboxPhotos[lightboxIndex]
      ? lightboxPhotos[lightboxIndex]
      : null;

  return (
    <section
      id="gallery"
      className="scroll-mt-24 mx-auto max-w-[1320px] px-4 py-10 sm:px-8 sm:py-14"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B86346]">
            {t.gallery.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal tracking-[-0.01em] text-[#1C1E1C] sm:text-5xl">
            {t.gallery.title}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5A625A] sm:text-[15px]">
            {t.gallery.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showBento) {
              setExpanded(true);
            } else {
              setActiveCategory("all");
              setExpanded(false);
            }
          }}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#E5DFD3] bg-white px-5 py-2.5 text-xs font-semibold tracking-wide text-[#1C1E1C] transition-colors hover:border-[#233B2E] hover:bg-[#EFEAE0] md:self-end"
        >
          <Grid2x2 className="h-3.5 w-3.5 text-[#233B2E]" />
          <span>{showBento ? t.gallery.viewAll : t.gallery.showLess}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label={t.gallery.eyebrow}
        className="no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {FILTER_ORDER.map((cat) => {
          const isActive = activeCategory === cat;
          const label =
            cat === "all"
              ? `${t.gallery.categories.all} (${counts.all})`
              : `${t.gallery.categories[cat]} (${counts[cat]})`;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveCategory(cat);
                if (cat !== "all") setExpanded(true);
              }}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                isActive
                  ? "border-[#233B2E] bg-[#233B2E] text-[#F7F4EE]"
                  : "border-[#E5DFD3] bg-[#EFEAE0]/70 text-[#5A625A] hover:border-[#CFC7B8] hover:bg-white hover:text-[#1C1E1C]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Curated 5-Photo Bento Grid */}
      {showBento ? (
        <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:grid-rows-2">
          {BENTO_PHOTOS.map((photo, idx) => {
            const isHeroTile = idx === 0;
            const isLastTile = idx === BENTO_PHOTOS.length - 1;
            const globalIndex = PHOTOS.findIndex((p) => p.id === photo.id);

            return (
              <button
                key={photo.id}
                type="button"
                onClick={() =>
                  openLightbox(PHOTOS, globalIndex >= 0 ? globalIndex : 0)
                }
                className={`group relative overflow-hidden rounded-[20px] bg-[#EFEAE0] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#233B2E] ${
                  isHeroTile
                    ? "aspect-[4/3] sm:col-span-2 lg:col-span-6 lg:row-span-2 lg:aspect-auto lg:min-h-[520px]"
                    : "aspect-[4/3] lg:col-span-3 lg:aspect-auto lg:min-h-[252px]"
                }`}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt[locale]}
                  fill
                  sizes={
                    isHeroTile
                      ? "(max-width: 1024px) 100vw, 50vw"
                      : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  }
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100">
                  <p className="line-clamp-2 text-xs font-medium text-white drop-shadow">
                    {photo.caption[locale]}
                  </p>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#1C1E1C]">
                    <Expand className="h-3.5 w-3.5" />
                  </span>
                </div>

                {isLastTile && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpanded(true);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                        setExpanded(true);
                      }
                    }}
                    className="absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-[#F7F4EE]/95 px-3.5 py-2 text-xs font-semibold text-[#1C1E1C] shadow-md backdrop-blur-sm transition-colors hover:bg-white"
                  >
                    <Grid2x2 className="h-3.5 w-3.5 text-[#233B2E]" />
                    <span>{t.gallery.viewAll}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        /* Full / Category Filtered Responsive Photo Grid */
        <div className="animate-fade-soft mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPhotos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => openLightbox(filteredPhotos, idx)}
              className="group relative overflow-hidden rounded-[18px] border border-[#E5DFD3] bg-[#EFEAE0] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#233B2E]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <Image
                  src={photo.src}
                  alt={photo.alt[locale]}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="bg-white/90 px-4 py-3">
                <p className="line-clamp-2 text-xs leading-relaxed text-[#5A625A]">
                  {photo.caption[locale]}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Keyboard-Navigable Lightbox */}
      {lightboxPhotos && currentLightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentLightboxPhoto.alt[locale]}
          className="fixed inset-0 z-50 flex flex-col bg-[#131513]/96 text-[#F7F4EE] backdrop-blur-md"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium tracking-wider text-white">
                {lightboxIndex + 1} / {lightboxPhotos.length}
              </span>
              <span className="hidden text-xs uppercase tracking-[0.16em] text-white/60 sm:inline">
                {t.gallery.categories[currentLightboxPhoto.category]}
              </span>
            </div>

            <button
              type="button"
              onClick={closeLightbox}
              aria-label={t.gallery.lightbox.close}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
            >
              <span>{locale === "es" ? "Cerrar" : "Close"}</span>
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Center Image Stage */}
          <div
            className="relative flex flex-1 items-center justify-center px-4 py-2 sm:px-16"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox();
            }}
          >
            <button
              type="button"
              onClick={goPrev}
              aria-label={t.gallery.lightbox.previous}
              className="absolute left-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:left-6"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="relative h-[64vh] w-full max-w-5xl sm:h-[70vh]">
              <Image
                key={currentLightboxPhoto.id}
                src={currentLightboxPhoto.src}
                alt={currentLightboxPhoto.alt[locale]}
                fill
                sizes="100vw"
                quality={92}
                priority
                className="object-contain"
              />
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label={t.gallery.lightbox.next}
              className="absolute right-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:right-6"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Caption & Filmstrip */}
          <div className="border-t border-white/10 px-4 py-4 text-center sm:px-8">
            <p className="mx-auto max-w-3xl text-sm leading-relaxed text-[#F7F4EE]">
              {currentLightboxPhoto.caption[locale]}
            </p>
            <p className="mt-1 text-[11px] text-white/45">
              {t.gallery.lightbox.keyboardHint}
            </p>

            {/* Horizontal Thumbnail Strip */}
            <div className="no-scrollbar mx-auto mt-3.5 hidden max-w-4xl items-center gap-2 overflow-x-auto pb-1 sm:flex">
              {lightboxPhotos.map((thumb, idx) => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`${idx + 1}: ${thumb.caption[locale]}`}
                  className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    idx === lightboxIndex
                      ? "border-white opacity-100"
                      : "border-transparent opacity-45 hover:opacity-80"
                  }`}
                >
                  <Image
                    src={thumb.src}
                    alt={thumb.alt[locale]}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
