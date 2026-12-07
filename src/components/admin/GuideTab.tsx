"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Bed,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Droplets,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Loader2,
  MapPin,
  Megaphone,
  MessageSquareText,
  Phone,
  Plus,
  Printer,
  Save,
  ShieldAlert,
  Sparkles,
  Star,
  Thermometer,
  Trash2,
  Utensils,
  Waves,
  Wifi,
  Wrench,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type {
  BilingualText,
  GuestGuideConfig,
  GuideChecklistItem,
  GuideLocalSpot,
  GuideLocalSpotCategory,
  GuideManualIcon,
  GuideManualSection,
} from "@/types/booking";
import { formatDateTime } from "./types";

interface GuideTabProps {
  guide: GuestGuideConfig;
  onGuideUpdated: (updated: GuestGuideConfig) => void;
}

const INPUT_CLASS =
  "mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15";

const TEXTAREA_CLASS =
  "mt-1.5 block w-full rounded-xl border border-[#D8D1C4] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15";

const CATEGORY_META: Record<
  GuideLocalSpotCategory,
  { en: string; es: string; badgeClass: string }
> = {
  beaches: {
    en: "Beaches & Coves",
    es: "Playas y Calas",
    badgeClass: "bg-sky-50 text-sky-900 border-sky-200",
  },
  trails: {
    en: "Forest Trails",
    es: "Rutas y Pinar",
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
  },
  dining: {
    en: "Dining & Tapas",
    es: "Restaurantes",
    badgeClass: "bg-[#FBF3EE] text-[#8E472F] border-[#B86346]/30",
  },
  groceries: {
    en: "Groceries & Health",
    es: "Compras y Salud",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
  },
  activities: {
    en: "Water & Activities",
    es: "Actividades",
    badgeClass: "bg-indigo-50 text-indigo-900 border-indigo-200",
  },
  daytrips: {
    en: "Day Trips & Wine",
    es: "Excursiones y Vino",
    badgeClass: "bg-stone-100 text-stone-800 border-stone-300",
  },
};

const ALL_CATEGORIES: GuideLocalSpotCategory[] = [
  "beaches",
  "trails",
  "dining",
  "groceries",
  "activities",
  "daytrips",
];

function renderManualIcon(icon: GuideManualIcon, className = "h-4 w-4") {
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
      return <Utensils className={className} />;
    case "bed":
      return <Bed className={className} />;
    case "wrench":
    default:
      return <Wrench className={className} />;
  }
}

function slugifyId(prefix: string, seed: string): string {
  const base = seed
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${base || "item"}-${suffix}`;
}

function cloneGuide(g: GuestGuideConfig): GuestGuideConfig {
  return JSON.parse(JSON.stringify(g)) as GuestGuideConfig;
}

interface BilingualFieldProps {
  label: string;
  value: BilingualText;
  onChange: (next: BilingualText) => void;
  multiline?: boolean;
  rows?: number;
  placeholderEn?: string;
  placeholderEs?: string;
}

function BilingualField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholderEn,
  placeholderEs,
}: BilingualFieldProps) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#233B2E]">{label}</p>
      <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
        <div>
          <span className="inline-block rounded-md bg-[#EFEAE0] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#233B2E] uppercase">
            EN
          </span>
          {multiline ? (
            <textarea
              rows={rows}
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              placeholder={placeholderEn}
              className={TEXTAREA_CLASS}
            />
          ) : (
            <input
              type="text"
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              placeholder={placeholderEn}
              className={INPUT_CLASS}
            />
          )}
        </div>
        <div>
          <span className="inline-block rounded-md bg-[#FBF3EE] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#8E472F] uppercase">
            ES
          </span>
          {multiline ? (
            <textarea
              rows={rows}
              value={value.es}
              onChange={(e) => onChange({ ...value, es: e.target.value })}
              placeholder={placeholderEs}
              className={TEXTAREA_CLASS}
            />
          ) : (
            <input
              type="text"
              value={value.es}
              onChange={(e) => onChange({ ...value, es: e.target.value })}
              placeholder={placeholderEs}
              className={INPUT_CLASS}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function GuideTab({ guide, onGuideUpdated }: GuideTabProps) {
  const { locale } = usePreferences();

  const [draft, setDraft] = useState<GuestGuideConfig>(() => cloneGuide(guide));
  const [siteOrigin, setSiteOrigin] = useState<string>(
    "https://casadelpantano.es"
  );
  const [showWifiPassword, setShowWifiPassword] = useState(false);

  // Copy feedback for EN/ES welcome messages
  const [copiedMsg, setCopiedMsg] = useState<"en" | "es" | null>(null);

  // Collapsible states
  const [expandedManualId, setExpandedManualId] = useState<string | null>(null);
  const [expandedSpotId, setExpandedSpotId] = useState<string | null>(null);

  // Add new local spot mini-form
  const [showAddSpot, setShowAddSpot] = useState(false);
  const [newSpotName, setNewSpotName] = useState("");
  const [newSpotCategory, setNewSpotCategory] =
    useState<GuideLocalSpotCategory>("dining");
  const [newSpotDistanceEn, setNewSpotDistanceEn] = useState("");
  const [newSpotDistanceEs, setNewSpotDistanceEs] = useState("");
  const [newSpotDescEn, setNewSpotDescEn] = useState("");
  const [newSpotDescEs, setNewSpotDescEs] = useState("");
  const [newSpotMapsUrl, setNewSpotMapsUrl] = useState("");
  const [newSpotHighlight, setNewSpotHighlight] = useState(false);
  const [newSpotError, setNewSpotError] = useState<string | null>(null);

  // Add new checkout checklist item mini-form
  const [newChecklistEn, setNewChecklistEn] = useState("");
  const [newChecklistEs, setNewChecklistEs] = useState("");
  const [checklistError, setChecklistError] = useState<string | null>(null);

  // Save state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [pinRotatedNotice, setPinRotatedNotice] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setSiteOrigin(window.location.origin);
    }
  }, []);

  // Sync draft when server guide timestamp updates (e.g. Refresh All)
  useEffect(() => {
    setDraft(cloneGuide(guide));
  }, [guide]);

  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(guide);
  }, [draft, guide]);

  const pinWillRotate = draft.accessPin.trim() !== guide.accessPin.trim();

  const fullGuideUrl = useMemo(() => {
    const cleanPin = draft.accessPin.trim();
    return cleanPin
      ? `${siteOrigin}/guide?pin=${encodeURIComponent(cleanPin)}`
      : `${siteOrigin}/guide`;
  }, [siteOrigin, draft.accessPin]);

  const welcomeMessageEn = useMemo(() => {
    const pin = draft.accessPin.trim() || "2868";
    const ssid = draft.secrets.wifi.ssid.trim() || "Starlink_Casa_Pinos8";
    const managerName = draft.secrets.contacts.localManagerName.trim();
    const managerPhone = draft.secrets.contacts.localManagerPhone.trim();
    return [
      `Hi! We're so excited to welcome you to Casa del Pantano 🌲🏡`,
      ``,
      `Here is your private Digital House Guide (directions, red gate arrival, Wi-Fi QR, fireplace 101, pool info & our favorite local spots around Embalse de San Juan):`,
      `👉 ${fullGuideUrl}`,
      ``,
      `• House Guide PIN: ${pin} (automatically unlocked via the link above)`,
      `• Check-in: from ${draft.checkInTime} · Check-out: by ${draft.checkOutTime}`,
      `• Starlink Wi-Fi Network: ${ssid} (password & 1-tap QR inside the guide)`,
      managerPhone
        ? `• Arrival contact: ${managerName ? `${managerName} (${managerPhone})` : managerPhone} — please message ~1h before arrival for key handover.`
        : `• Please message us ~1h before arrival so we can greet you with the keys.`,
      ``,
      `Safe travels and see you soon!`,
      `Patrick & Clara`,
    ].join("\n");
  }, [draft, fullGuideUrl]);

  const welcomeMessageEs = useMemo(() => {
    const pin = draft.accessPin.trim() || "2868";
    const ssid = draft.secrets.wifi.ssid.trim() || "Starlink_Casa_Pinos8";
    const managerName = draft.secrets.contacts.localManagerName.trim();
    const managerPhone = draft.secrets.contacts.localManagerPhone.trim();
    return [
      `¡Hola! Qué ilusión daros la bienvenida a Casa del Pantano 🌲🏡`,
      ``,
      `Aquí tenéis vuestra Guía Digital privada de la casa (cómo llegar, portón rojo, QR del Wi-Fi, guía de la chimenea, piscina y nuestros sitios favoritos en el Embalse de San Juan):`,
      `👉 ${fullGuideUrl}`,
      ``,
      `• PIN de la Guía: ${pin} (se desbloquea automáticamente desde el enlace)`,
      `• Entrada (Check-in): a partir de las ${draft.checkInTime} · Salida: antes de las ${draft.checkOutTime}`,
      `• Red Wi-Fi Starlink: ${ssid} (contraseña y código QR dentro de la guía)`,
      managerPhone
        ? `• Contacto de llegada: ${managerName ? `${managerName} (${managerPhone})` : managerPhone} — avisad por WhatsApp ~1 hora antes para la entrega de llaves.`
        : `• Por favor, avisad ~1 hora antes de llegar para recibiros con las llaves.`,
      ``,
      `¡Buen viaje y disfrutad mucho del pinar!`,
      `Patrick y Clara`,
    ].join("\n");
  }, [draft, fullGuideUrl]);

  const handleCopyMessage = async (lang: "en" | "es") => {
    const text = lang === "en" ? welcomeMessageEn : welcomeMessageEs;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(lang);
      window.setTimeout(() => {
        setCopiedMsg((curr) => (curr === lang ? null : curr));
      }, 2400);
    } catch {
      // Fallback textarea copy
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiedMsg(lang);
      window.setTimeout(() => {
        setCopiedMsg((curr) => (curr === lang ? null : curr));
      }, 2400);
    }
  };

  // Manual Section mutation helpers
  const updateManualSection = (
    id: string,
    updater: (sec: GuideManualSection) => GuideManualSection
  ) => {
    setDraft((prev) => ({
      ...prev,
      manualSections: prev.manualSections.map((sec) =>
        sec.id === id ? updater(sec) : sec
      ),
    }));
  };

  // Local Spot mutation helpers
  const updateLocalSpot = (
    id: string,
    updater: (spot: GuideLocalSpot) => GuideLocalSpot
  ) => {
    setDraft((prev) => ({
      ...prev,
      localSpots: prev.localSpots.map((spot) =>
        spot.id === id ? updater(spot) : spot
      ),
    }));
  };

  const deleteLocalSpot = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      localSpots: prev.localSpots.filter((spot) => spot.id !== id),
    }));
    if (expandedSpotId === id) {
      setExpandedSpotId(null);
    }
  };

  const handleAddLocalSpot = () => {
    setNewSpotError(null);
    const name = newSpotName.trim();
    const mapsUrl = newSpotMapsUrl.trim();
    if (!name) {
      setNewSpotError(
        locale === "es"
          ? "Introduce el nombre del sitio."
          : "Please enter a name for the local spot."
      );
      return;
    }
    if (
      mapsUrl &&
      !mapsUrl.startsWith("https://") &&
      !mapsUrl.startsWith("http://")
    ) {
      setNewSpotError(
        locale === "es"
          ? "El enlace de Google Maps debe empezar por https:// o http://."
          : "Google Maps URL must start with https:// or http://."
      );
      return;
    }
    if (draft.localSpots.length >= 50) {
      setNewSpotError(
        locale === "es"
          ? "Máximo de 50 recomendaciones locales alcanzado."
          : "Maximum of 50 local spots reached."
      );
      return;
    }

    const spot: GuideLocalSpot = {
      id: slugifyId("spot", name),
      category: newSpotCategory,
      name,
      distanceLabel: {
        en: newSpotDistanceEn.trim() || "10 min drive",
        es: newSpotDistanceEs.trim() || "10 min en coche",
      },
      description: {
        en: newSpotDescEn.trim() || name,
        es: newSpotDescEs.trim() || newSpotDescEn.trim() || name,
      },
      mapsUrl:
        mapsUrl ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name} San Martin de Valdeiglesias`
        )}`,
      highlight: newSpotHighlight,
      enabled: true,
    };

    setDraft((prev) => ({
      ...prev,
      localSpots: [...prev.localSpots, spot],
    }));

    setNewSpotName("");
    setNewSpotDistanceEn("");
    setNewSpotDistanceEs("");
    setNewSpotDescEn("");
    setNewSpotDescEs("");
    setNewSpotMapsUrl("");
    setNewSpotHighlight(false);
    setShowAddSpot(false);
  };

  // Checklist helpers
  const updateChecklistItem = (
    id: string,
    updater: (item: GuideChecklistItem) => GuideChecklistItem
  ) => {
    setDraft((prev) => ({
      ...prev,
      checkoutChecklist: prev.checkoutChecklist.map((item) =>
        item.id === id ? updater(item) : item
      ),
    }));
  };

  const deleteChecklistItem = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      checkoutChecklist: prev.checkoutChecklist.filter((item) => item.id !== id),
    }));
  };

  const handleAddChecklistItem = () => {
    setChecklistError(null);
    const en = newChecklistEn.trim();
    const es = newChecklistEs.trim();
    if (!en && !es) {
      setChecklistError(
        locale === "es"
          ? "Escribe al menos el texto en español o inglés."
          : "Please enter the checklist item in English and/or Spanish."
      );
      return;
    }
    if (draft.checkoutChecklist.length >= 20) {
      setChecklistError(
        locale === "es"
          ? "Máximo de 20 elementos en la lista de salida."
          : "Maximum of 20 checkout checklist items reached."
      );
      return;
    }

    const newItem: GuideChecklistItem = {
      id: slugifyId("chk", en || es),
      label: {
        en: en || es,
        es: es || en,
      },
      enabled: true,
    };

    setDraft((prev) => ({
      ...prev,
      checkoutChecklist: [...prev.checkoutChecklist, newItem],
    }));
    setNewChecklistEn("");
    setNewChecklistEs("");
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaveSuccess(null);
    setPinRotatedNotice(false);

    const cleanPin = draft.accessPin.trim();
    if (!/^[0-9]{4,8}$/.test(cleanPin)) {
      setSaveError(
        locale === "es"
          ? "El PIN de la casa debe tener entre 4 y 8 dígitos numéricos (ej. 2868)."
          : "House PIN must be 4 to 8 numeric digits (e.g. 2868)."
      );
      return;
    }

    if (!draft.secrets.wifi.ssid.trim()) {
      setSaveError(
        locale === "es"
          ? "El nombre de la red Wi-Fi (SSID) es obligatorio."
          : "Wi-Fi network name (SSID) is required."
      );
      return;
    }

    if (draft.secrets.arrival.exactAddress.trim().length < 5) {
      setSaveError(
        locale === "es"
          ? "La dirección exacta debe tener al menos 5 caracteres."
          : "Exact address must be at least 5 characters."
      );
      return;
    }

    if (
      !Number.isFinite(draft.secrets.arrival.lat) ||
      draft.secrets.arrival.lat < -90 ||
      draft.secrets.arrival.lat > 90 ||
      !Number.isFinite(draft.secrets.arrival.lng) ||
      draft.secrets.arrival.lng < -180 ||
      draft.secrets.arrival.lng > 180
    ) {
      setSaveError(
        locale === "es"
          ? "Las coordenadas Lat/Lng deben ser válidas."
          : "Latitude and Longitude must be valid coordinates."
      );
      return;
    }

    // Sanitize manual sections (omit completely empty optional tip/warning)
    const sanitizedManualSections: GuideManualSection[] =
      draft.manualSections.map((sec) => {
        const cleaned: GuideManualSection = {
          id: sec.id,
          icon: sec.icon,
          title: { en: sec.title.en.trim(), es: sec.title.es.trim() },
          summary: { en: sec.summary.en.trim(), es: sec.summary.es.trim() },
          steps: sec.steps
            .map((st) => ({ en: st.en.trim(), es: st.es.trim() }))
            .filter((st) => st.en.length > 0 || st.es.length > 0),
          enabled: sec.enabled,
        };
        if (sec.tip && (sec.tip.en.trim() || sec.tip.es.trim())) {
          cleaned.tip = { en: sec.tip.en.trim(), es: sec.tip.es.trim() };
        }
        if (sec.warning && (sec.warning.en.trim() || sec.warning.es.trim())) {
          cleaned.warning = {
            en: sec.warning.en.trim(),
            es: sec.warning.es.trim(),
          };
        }
        return cleaned;
      });

    // Validate spot URLs before submitting
    for (const spot of draft.localSpots) {
      const url = spot.mapsUrl.trim();
      if (url && !url.startsWith("https://") && !url.startsWith("http://")) {
        setSaveError(
          locale === "es"
            ? `URL de Google Maps no válida en "${spot.name}". Debe empezar por https:// o http://.`
            : `Invalid Google Maps URL on "${spot.name}". Must start with https:// or http://.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        accessPin: cleanPin,
        checkInTime: draft.checkInTime.trim() || "15:00",
        checkOutTime: draft.checkOutTime.trim() || "11:00",
        seasonalBanner: draft.seasonalBanner,
        secrets: {
          ...draft.secrets,
          wifi: {
            ...draft.secrets.wifi,
            ssid: draft.secrets.wifi.ssid.trim(),
            password: draft.secrets.wifi.password.trim(),
          },
          arrival: {
            ...draft.secrets.arrival,
            exactAddress: draft.secrets.arrival.exactAddress.trim(),
            lat: Number(draft.secrets.arrival.lat),
            lng: Number(draft.secrets.arrival.lng),
          },
        },
        manualSections: sanitizedManualSections,
        localSpots: draft.localSpots,
        checkoutChecklist: draft.checkoutChecklist,
        emergencyContacts: draft.emergencyContacts,
      };

      const res = await fetch("/api/admin/guide", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        guide?: GuestGuideConfig;
        pinRotated?: boolean;
        error?: string;
      };

      if (!res.ok || !data.guide) {
        setSaveError(
          data.error ||
            (locale === "es"
              ? "No se pudo guardar la guía de huéspedes."
              : "Could not save guest guide configuration.")
        );
        return;
      }

      onGuideUpdated(data.guide);
      setDraft(cloneGuide(data.guide));
      setPinRotatedNotice(Boolean(data.pinRotated));
      setSaveSuccess(
        data.pinRotated
          ? locale === "es"
            ? "Guía guardada y PIN rotado: todas las sesiones anteriores del PIN antiguo han sido revocadas."
            : "Guide saved & PIN rotated — all old PIN guest sessions have been immediately revoked."
          : locale === "es"
            ? "Todos los cambios de la guía digital han sido guardados."
            : "All Digital Guest Guide changes have been saved."
      );
    } catch {
      setSaveError(
        locale === "es"
          ? "Error de conexión al guardar la guía."
          : "Network error while saving guest guide."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Guía Digital de Huéspedes (CMS)"
                  : "Digital Guest Guidebook (CMS)"}
              </h2>

              {hasUnsavedChanges ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B86346]/40 bg-[#FBF3EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#8E472F]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B86346]" />
                  {locale === "es" ? "Cambios sin guardar" : "Unsaved changes"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                  <CheckCircle2 className="h-3 w-3 text-emerald-700" />
                  {locale === "es" ? "Sincronizado" : "Saved"}
                </span>
              )}

              {pinRotatedNotice && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#233B2E] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <KeyRound className="h-3 w-3" />
                  {locale === "es"
                    ? "PIN rotado — sesiones antiguas revocadas"
                    : "PIN rotated — old PIN sessions revoked"}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#5A625A]">
              {locale === "es"
                ? `Última actualización: ${formatDateTime(guide.updatedAt, locale)} · Versión PIN v${guide.pinVersion}`
                : `Last saved: ${formatDateTime(guide.updatedAt, locale)} · PIN version v${guide.pinVersion}`}
              {guide.updatedBy ? ` · ${guide.updatedBy}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`/guide?pin=${encodeURIComponent(draft.accessPin.trim() || guide.accessPin)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-4 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:border-[#233B2E] hover:bg-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{locale === "es" ? "Vista previa /guide" : "Preview /guide"}</span>
            </a>

            <Link
              href="/admin/guide-print"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#233B2E]/35 bg-white px-4 py-2.5 text-xs font-semibold text-[#233B2E] transition-colors hover:border-[#233B2E] hover:bg-[#F7F4EE]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>
                {locale === "es"
                  ? "Tarjeta QR Imprimible"
                  : "Printable Welcome & QR Card"}
              </span>
            </Link>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#B86346] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#A2543A] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>
                {saving
                  ? locale === "es"
                    ? "Guardando..."
                    : "Saving..."
                  : locale === "es"
                    ? "Guardar Todos los Cambios"
                    : "Save All Guide Changes"}
              </span>
            </button>
          </div>
        </div>

        {saveError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}
      </div>

      {/* SECTION 1 — Ready-to-Paste Airbnb & WhatsApp Welcome Messages */}
      <section className="rounded-3xl border border-[#233B2E]/20 bg-[#233B2E] p-6 text-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <MessageSquareText className="h-5 w-5 text-[#D8E7DC]" />
            <div>
              <h3 className="font-serif text-xl font-semibold">
                {locale === "es"
                  ? "Mensajes de Bienvenida Listos para Airbnb y WhatsApp"
                  : "Ready-to-Paste Airbnb & WhatsApp Welcome Messages"}
              </h3>
              <p className="text-xs text-[#D8E7DC]/85">
                {locale === "es"
                  ? "Se actualizan en vivo con tu enlace /guide?pin=..., PIN de la casa, horarios y Wi-Fi Starlink."
                  : "Live-interpolated with your /guide?pin=... unlock link, House PIN, check-in/out times, and Starlink Wi-Fi."}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] text-[#E4ECE6]">
            {fullGuideUrl}
          </span>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {/* English Message */}
          <div className="flex flex-col rounded-2xl border border-white/15 bg-white/10 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-[#D8E7DC] uppercase">
                English Guest Message
              </span>
              <button
                type="button"
                onClick={() => void handleCopyMessage("en")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
              >
                {copiedMsg === "en" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    <span>{locale === "es" ? "¡Copiado!" : "Copied!"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy EN Message</span>
                  </>
                )}
              </button>
            </div>
            <pre className="flex-1 overflow-x-auto rounded-xl bg-black/20 p-3.5 font-sans text-xs leading-relaxed whitespace-pre-wrap text-white/95">
              {welcomeMessageEn}
            </pre>
          </div>

          {/* Spanish Message */}
          <div className="flex flex-col rounded-2xl border border-white/15 bg-white/10 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-[#D8E7DC] uppercase">
                Mensaje en Español
              </span>
              <button
                type="button"
                onClick={() => void handleCopyMessage("es")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#233B2E] transition-colors hover:bg-[#EFEAE0]"
              >
                {copiedMsg === "es" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    <span>{locale === "es" ? "¡Copiado!" : "Copied!"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy ES Message</span>
                  </>
                )}
              </button>
            </div>
            <pre className="flex-1 overflow-x-auto rounded-xl bg-black/20 p-3.5 font-sans text-xs leading-relaxed whitespace-pre-wrap text-white/95">
              {welcomeMessageEs}
            </pre>
          </div>
        </div>
      </section>

      {/* SECTION 2 — Access Secrets, Static Wi-Fi, House PIN, Contacts & Seasonal Banner */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 2A: House PIN & Static Starlink Wi-Fi */}
        <section className="space-y-6">
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#B86346]" />
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "PIN de Acceso y Horarios"
                  : "House Access PIN & Stay Times"}
              </h3>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "PIN de la Casa (4–8 dígitos)" : "House PIN (4–8 digits)"}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={draft.accessPin}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      accessPin: e.target.value.replace(/[^0-9]/g, ""),
                    }))
                  }
                  placeholder="2868"
                  className={`${INPUT_CLASS} font-mono text-base font-bold tracking-widest`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Hora Check-in" : "Check-In Time"}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={draft.checkInTime}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      checkInTime: e.target.value,
                    }))
                  }
                  placeholder="15:00"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Hora Check-out" : "Check-Out Time"}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={draft.checkOutTime}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      checkOutTime: e.target.value,
                    }))
                  }
                  placeholder="11:00"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div
              className={`mt-4 flex items-start gap-2 rounded-2xl border p-3 text-xs ${
                pinWillRotate
                  ? "border-[#B86346]/45 bg-[#FBF3EE] text-[#8E472F]"
                  : "border-[#EFEAE0] bg-[#F7F4EE] text-[#5A625A]"
              }`}
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B86346]" />
              <span>
                {pinWillRotate
                  ? locale === "es"
                    ? "Has modificado el PIN: al guardar, la versión del PIN subirá y todas las cookies de huéspedes con el PIN antiguo dejarán de funcionar al instante."
                    : "PIN modified: saving will increment the PIN version and immediately revoke all previous guest sessions unlocked with the old PIN."
                  : locale === "es"
                    ? "Cambiar este PIN (por defecto 2868) revoca al instante los accesos antiguos y actualiza los enlaces de bienvenida y la tarjeta QR imprimible."
                    : "Changing this PIN (default 2868) immediately revokes old PIN sessions and updates your welcome links and printable QR card."}
              </span>
            </div>
          </div>

          {/* Static Starlink Wi-Fi */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-[#233B2E]" />
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Wi-Fi Starlink (Estático)"
                  : "Static Starlink Wi-Fi"}
              </h3>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {locale === "es" ? "Nombre de Red (SSID)" : "Network Name (SSID)"}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={draft.secrets.wifi.ssid}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        secrets: {
                          ...prev.secrets,
                          wifi: { ...prev.secrets.wifi, ssid: e.target.value },
                        },
                      }))
                    }
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {locale === "es" ? "Contraseña Wi-Fi" : "Wi-Fi Password"}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showWifiPassword ? "text" : "password"}
                      maxLength={120}
                      value={draft.secrets.wifi.password}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          secrets: {
                            ...prev.secrets,
                            wifi: {
                              ...prev.secrets.wifi,
                              password: e.target.value,
                            },
                          },
                        }))
                      }
                      className="block w-full rounded-xl border border-[#D8D1C4] bg-white py-2.5 pr-10 pl-3.5 font-mono text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-2 focus:ring-[#233B2E]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWifiPassword((s) => !s)}
                      aria-label={
                        showWifiPassword ? "Hide Wi-Fi password" : "Show Wi-Fi password"
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#5A625A] hover:bg-[#F7F4EE] hover:text-[#1C1E1C]"
                    >
                      {showWifiPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <BilingualField
                label={
                  locale === "es"
                    ? "Ubicación del Router y Reinicio"
                    : "Router Location & Reset Note"
                }
                value={draft.secrets.wifi.routerLocation}
                multiline
                rows={2}
                onChange={(routerLocation) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      wifi: { ...prev.secrets.wifi, routerLocation },
                    },
                  }))
                }
              />

              <BilingualField
                label={
                  locale === "es"
                    ? "Nota de Velocidad"
                    : "Speed & Remote Work Note"
                }
                value={draft.secrets.wifi.speedNote}
                onChange={(speedNote) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      wifi: { ...prev.secrets.wifi, speedNote },
                    },
                  }))
                }
              />
            </div>
          </div>

          {/* Seasonal Alert Banner */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#B86346]" />
                <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                  {locale === "es"
                    ? "Banner de Aviso de Temporada"
                    : "Seasonal Alert Banner"}
                </h3>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#233B2E]">
                <input
                  type="checkbox"
                  checked={draft.seasonalBanner.enabled}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      seasonalBanner: {
                        ...prev.seasonalBanner,
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 rounded border-[#D8D1C4] accent-[#233B2E]"
                />
                <span>
                  {draft.seasonalBanner.enabled
                    ? locale === "es"
                      ? "Visible en /guide"
                      : "Shown on /guide"
                    : locale === "es"
                      ? "Oculto"
                      : "Hidden"}
                </span>
              </label>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Estilo Visual" : "Banner Tone"}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        seasonalBanner: { ...prev.seasonalBanner, tone: "pine" },
                      }))
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      draft.seasonalBanner.tone === "pine"
                        ? "bg-[#233B2E] text-white"
                        : "border border-[#E5DFD3] bg-[#F7F4EE] text-[#5A625A]"
                    }`}
                  >
                    {locale === "es" ? "Pino (Informativo)" : "Pine (Calm Info)"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        seasonalBanner: { ...prev.seasonalBanner, tone: "warm" },
                      }))
                    }
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      draft.seasonalBanner.tone === "warm"
                        ? "bg-[#B86346] text-white"
                        : "border border-[#E5DFD3] bg-[#F7F4EE] text-[#5A625A]"
                    }`}
                  >
                    {locale === "es"
                      ? "Terracota (Aviso Importante)"
                      : "Warm Terracotta (Important Alert)"}
                  </button>
                </div>
              </div>

              <BilingualField
                label={locale === "es" ? "Título del Banner" : "Banner Title"}
                value={draft.seasonalBanner.title}
                onChange={(title) =>
                  setDraft((prev) => ({
                    ...prev,
                    seasonalBanner: { ...prev.seasonalBanner, title },
                  }))
                }
              />

              <BilingualField
                label={locale === "es" ? "Texto del Banner" : "Banner Body"}
                value={draft.seasonalBanner.body}
                multiline
                rows={3}
                onChange={(body) =>
                  setDraft((prev) => ({
                    ...prev,
                    seasonalBanner: { ...prev.seasonalBanner, body },
                  }))
                }
              />
            </div>
          </div>
        </section>

        {/* 2B: Contacts + Arrival & House Care Notes */}
        <section className="space-y-6">
          {/* Local Manager & Host Contacts */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#233B2E]" />
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Contacto Local y Anfitriones"
                  : "Local Property Manager & Host Contacts"}
              </h3>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Nombre Encargado Local" : "Local Manager Name"}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.secrets.contacts.localManagerName}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        contacts: {
                          ...prev.secrets.contacts,
                          localManagerName: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Teléfono Encargado Local" : "Local Manager Phone"}
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.secrets.contacts.localManagerPhone}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        contacts: {
                          ...prev.secrets.contacts,
                          localManagerPhone: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "WhatsApp Encargado Local" : "Local Manager WhatsApp"}
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.secrets.contacts.localManagerWhatsapp}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        contacts: {
                          ...prev.secrets.contacts,
                          localManagerWhatsapp: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Email Encargado Local" : "Local Manager Email"}
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={draft.secrets.contacts.localManagerEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        contacts: {
                          ...prev.secrets.contacts,
                          localManagerEmail: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "WhatsApp Anfitriones" : "Host WhatsApp"}
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.secrets.contacts.hostWhatsapp}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        contacts: {
                          ...prev.secrets.contacts,
                          hostWhatsapp: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es" ? "Email Anfitriones" : "Host Email"}
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={draft.secrets.contacts.hostEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        contacts: {
                          ...prev.secrets.contacts,
                          hostEmail: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* Arrival & House Care Notes */}
          <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#B86346]" />
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Llegada, Dirección y Cuidado de la Casa"
                  : "Arrival, Exact Address & House Care Notes"}
              </h3>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#233B2E]">
                  {locale === "es"
                    ? "Dirección Exacta (solo visible tras desbloquear)"
                    : "Exact Address (unlocked guests only)"}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={draft.secrets.arrival.exactAddress}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      secrets: {
                        ...prev.secrets,
                        arrival: {
                          ...prev.secrets.arrival,
                          exactAddress: e.target.value,
                        },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={draft.secrets.arrival.lat}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        secrets: {
                          ...prev.secrets,
                          arrival: {
                            ...prev.secrets.arrival,
                            lat: Number(e.target.value),
                          },
                        },
                      }))
                    }
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={draft.secrets.arrival.lng}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        secrets: {
                          ...prev.secrets,
                          arrival: {
                            ...prev.secrets.arrival,
                            lng: Number(e.target.value),
                          },
                        },
                      }))
                    }
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>

              <BilingualField
                label={
                  locale === "es"
                    ? "Indicaciones Último Tramo (M-501 → Pinar)"
                    : "Last-Mile Driving Tip"
                }
                value={draft.secrets.arrival.lastMileTip}
                multiline
                rows={2}
                onChange={(lastMileTip) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      arrival: { ...prev.secrets.arrival, lastMileTip },
                    },
                  }))
                }
              />

              <BilingualField
                label={
                  locale === "es"
                    ? "Instrucciones del Portón Rojo"
                    : "Red Gate Instructions"
                }
                value={draft.secrets.arrival.gateInstructions}
                multiline
                rows={2}
                onChange={(gateInstructions) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      arrival: { ...prev.secrets.arrival, gateInstructions },
                    },
                  }))
                }
              />

              <BilingualField
                label={
                  locale === "es"
                    ? "Entrega de Llaves en Persona"
                    : "Key Handover Notes"
                }
                value={draft.secrets.arrival.keyHandoverNotes}
                multiline
                rows={2}
                onChange={(keyHandoverNotes) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      arrival: { ...prev.secrets.arrival, keyHandoverNotes },
                    },
                  }))
                }
              />

              <BilingualField
                label={locale === "es" ? "Aparcamiento" : "Parking Notes"}
                value={draft.secrets.arrival.parkingNotes}
                multiline
                rows={2}
                onChange={(parkingNotes) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      arrival: { ...prev.secrets.arrival, parkingNotes },
                    },
                  }))
                }
              />

              <BilingualField
                label={
                  locale === "es"
                    ? "Alarma Securitas Direct y Cámaras Exteriores"
                    : "Securitas Direct Alarm & Exterior Camera Note"
                }
                value={draft.secrets.arrival.alarmNotes}
                multiline
                rows={2}
                onChange={(alarmNotes) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: {
                      ...prev.secrets,
                      arrival: { ...prev.secrets.arrival, alarmNotes },
                    },
                  }))
                }
              />

              <BilingualField
                label={
                  locale === "es"
                    ? "Ubicación de Contenedores de Basura y Reciclaje"
                    : "Rubbish & Recycling Contenedores Location"
                }
                value={draft.secrets.rubbishLocation}
                multiline
                rows={2}
                onChange={(rubbishLocation) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: { ...prev.secrets, rubbishLocation },
                  }))
                }
              />

              <BilingualField
                label={
                  locale === "es"
                    ? "Ropa de Cama Extra, Kit Bebé y Ping-Pong"
                    : "Extra Linens, Baby Kit & Games Storage"
                }
                value={draft.secrets.storageLocations}
                multiline
                rows={2}
                onChange={(storageLocations) =>
                  setDraft((prev) => ({
                    ...prev,
                    secrets: { ...prev.secrets, storageLocations },
                  }))
                }
              />
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 3 — House Manual Sections Editor */}
      <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#233B2E]" />
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Manual de la Casa (Secciones Desplegables)"
                  : "House Manual Sections Editor"}
              </h3>
              <p className="text-xs text-[#5A625A]">
                {locale === "es"
                  ? "Activa o edita cada guía paso a paso (chimenea 101, piscina, Primagas, Ariston, LG, etc.)."
                  : "Toggle or edit each step-by-step guide (fireplace 101, pool, Primagas heating, Ariston hot water, LG laundry, etc.)."}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-semibold text-[#233B2E]">
            {draft.manualSections.filter((s) => s.enabled).length} /{" "}
            {draft.manualSections.length}{" "}
            {locale === "es" ? "activas" : "active"}
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {draft.manualSections.map((section) => {
            const isExpanded = expandedManualId === section.id;
            return (
              <div
                key={section.id}
                className={`rounded-2xl border transition-colors ${
                  section.enabled
                    ? "border-[#E5DFD3] bg-[#F7F4EE]/55"
                    : "border-[#E5DFD3]/70 bg-stone-50 opacity-75"
                }`}
              >
                {/* Row Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#233B2E]/10 text-[#233B2E]">
                      {renderManualIcon(section.icon)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1C1E1C]">
                        {locale === "es" ? section.title.es : section.title.en}
                      </p>
                      <p className="truncate text-xs text-[#5A625A]">
                        {section.steps.length}{" "}
                        {locale === "es" ? "pasos" : "steps"}
                        {section.warning?.en || section.warning?.es
                          ? locale === "es"
                            ? " · Con aviso de seguridad"
                            : " · Safety callout"
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#233B2E]">
                      <input
                        type="checkbox"
                        checked={section.enabled}
                        onChange={(e) =>
                          updateManualSection(section.id, (sec) => ({
                            ...sec,
                            enabled: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-[#D8D1C4] accent-[#233B2E]"
                      />
                      <span>
                        {section.enabled
                          ? locale === "es"
                            ? "Visible"
                            : "Enabled"
                          : locale === "es"
                            ? "Oculto"
                            : "Hidden"}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedManualId(isExpanded ? null : section.id)
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#D8D1C4] bg-white px-3 py-1.5 text-xs font-semibold text-[#233B2E] transition-colors hover:border-[#233B2E]"
                    >
                      <span>
                        {isExpanded
                          ? locale === "es"
                            ? "Cerrar"
                            : "Close"
                          : locale === "es"
                            ? "Editar"
                            : "Edit"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Collapsible Editor */}
                {isExpanded && (
                  <div className="space-y-5 border-t border-[#E5DFD3] bg-white p-5">
                    <BilingualField
                      label={locale === "es" ? "Título de Sección" : "Section Title"}
                      value={section.title}
                      onChange={(title) =>
                        updateManualSection(section.id, (sec) => ({
                          ...sec,
                          title,
                        }))
                      }
                    />

                    <BilingualField
                      label={locale === "es" ? "Resumen Corto" : "Short Summary"}
                      value={section.summary}
                      multiline
                      rows={2}
                      onChange={(summary) =>
                        updateManualSection(section.id, (sec) => ({
                          ...sec,
                          summary,
                        }))
                      }
                    />

                    {/* Steps List */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#233B2E]">
                          {locale === "es"
                            ? `Pasos e Instrucciones (${section.steps.length})`
                            : `Steps & Instructions (${section.steps.length})`}
                        </p>
                        {section.steps.length < 15 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateManualSection(section.id, (sec) => ({
                                ...sec,
                                steps: [...sec.steps, { en: "", es: "" }],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-semibold text-[#233B2E] hover:bg-[#233B2E] hover:text-white"
                          >
                            <Plus className="h-3 w-3" />
                            <span>
                              {locale === "es" ? "Añadir Paso" : "Add Step"}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="mt-2.5 space-y-3">
                        {section.steps.map((step, idx) => (
                          <div
                            key={`${section.id}-step-${idx}`}
                            className="rounded-xl border border-[#EFEAE0] bg-[#F7F4EE]/60 p-3.5"
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <span className="text-[11px] font-bold tracking-wide text-[#5A625A] uppercase">
                                {locale === "es"
                                  ? `Paso ${idx + 1}`
                                  : `Step ${idx + 1}`}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateManualSection(section.id, (sec) => ({
                                    ...sec,
                                    steps: sec.steps.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>
                                  {locale === "es" ? "Quitar" : "Remove"}
                                </span>
                              </button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <span className="text-[10px] font-bold text-[#233B2E]">
                                  EN
                                </span>
                                <textarea
                                  rows={2}
                                  value={step.en}
                                  onChange={(e) =>
                                    updateManualSection(section.id, (sec) => ({
                                      ...sec,
                                      steps: sec.steps.map((st, i) =>
                                        i === idx
                                          ? { ...st, en: e.target.value }
                                          : st
                                      ),
                                    }))
                                  }
                                  className={TEXTAREA_CLASS}
                                />
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-[#8E472F]">
                                  ES
                                </span>
                                <textarea
                                  rows={2}
                                  value={step.es}
                                  onChange={(e) =>
                                    updateManualSection(section.id, (sec) => ({
                                      ...sec,
                                      steps: sec.steps.map((st, i) =>
                                        i === idx
                                          ? { ...st, es: e.target.value }
                                          : st
                                      ),
                                    }))
                                  }
                                  className={TEXTAREA_CLASS}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Optional Warning Callout */}
                    <div className="rounded-2xl border border-[#B86346]/30 bg-[#FBF6F3] p-4">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#8E472F]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          {locale === "es"
                            ? "Aviso de Seguridad / Advertencia (opcional)"
                            : "Warning / Safety Callout (optional)"}
                        </span>
                      </div>
                      <BilingualField
                        label=""
                        value={section.warning ?? { en: "", es: "" }}
                        multiline
                        rows={2}
                        placeholderEn="Leave blank if no warning callout is needed"
                        placeholderEs="Dejar vacío si no necesita aviso"
                        onChange={(warning) =>
                          updateManualSection(section.id, (sec) => ({
                            ...sec,
                            warning,
                          }))
                        }
                      />
                    </div>

                    {/* Optional Tip */}
                    <div className="rounded-2xl border border-[#233B2E]/20 bg-[#F7F4EE] p-4">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#233B2E]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {locale === "es"
                            ? "Consejo Extra de Anfitrión (opcional)"
                            : "Host Pro Tip (optional)"}
                        </span>
                      </div>
                      <BilingualField
                        label=""
                        value={section.tip ?? { en: "", es: "" }}
                        multiline
                        rows={2}
                        placeholderEn="Optional helpful tip"
                        placeholderEs="Consejo opcional para huéspedes"
                        onChange={(tip) =>
                          updateManualSection(section.id, (sec) => ({
                            ...sec,
                            tip,
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 4 — Curated Local Guide & Check-Out Checklist Editor */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 4A: Curated Local Guide (7 cols) */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Guía Local Recomendada"
                  : "Curated Local Guide"}
              </h3>
              <p className="mt-0.5 text-xs text-[#5A625A]">
                {locale === "es"
                  ? "Añade vuestros restaurantes, chiringuitos, calas y bodegas favoritas en San Martín de Valdeiglesias."
                  : "Edit or add your favorite San Martín de Valdeiglesias restaurants, beaches, trails, and wineries."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddSpot((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#233B2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#192C22]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>
                {locale === "es" ? "Añadir Sitio Local" : "Add Local Spot"}
              </span>
            </button>
          </div>

          {/* Add Local Spot Form */}
          {showAddSpot && (
            <div className="mt-4 rounded-2xl border border-[#233B2E]/25 bg-[#F7F4EE] p-4">
              <p className="font-serif text-lg font-semibold text-[#233B2E]">
                {locale === "es"
                  ? "Nuevo Sitio Recomendado"
                  : "Add a Curated Local Spot"}
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {locale === "es" ? "Nombre *" : "Place Name *"}
                  </label>
                  <input
                    type="text"
                    value={newSpotName}
                    onChange={(e) => setNewSpotName(e.target.value)}
                    placeholder="e.g. Restaurante La Cueva"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    {locale === "es" ? "Categoría" : "Category"}
                  </label>
                  <select
                    value={newSpotCategory}
                    onChange={(e) =>
                      setNewSpotCategory(
                        e.target.value as GuideLocalSpotCategory
                      )
                    }
                    className={INPUT_CLASS}
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {locale === "es"
                          ? CATEGORY_META[cat].es
                          : CATEGORY_META[cat].en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Distance (EN)
                  </label>
                  <input
                    type="text"
                    value={newSpotDistanceEn}
                    onChange={(e) => setNewSpotDistanceEn(e.target.value)}
                    placeholder="10 min drive"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Distancia (ES)
                  </label>
                  <input
                    type="text"
                    value={newSpotDistanceEs}
                    onChange={(e) => setNewSpotDistanceEs(e.target.value)}
                    placeholder="10 min en coche"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Description (EN)
                  </label>
                  <textarea
                    rows={2}
                    value={newSpotDescEn}
                    onChange={(e) => setNewSpotDescEn(e.target.value)}
                    placeholder="Why guests will love it..."
                    className={TEXTAREA_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Descripción (ES)
                  </label>
                  <textarea
                    rows={2}
                    value={newSpotDescEs}
                    onChange={(e) => setNewSpotDescEs(e.target.value)}
                    placeholder="Por qué lo recomendáis..."
                    className={TEXTAREA_CLASS}
                  />
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3 sm:items-end">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#233B2E]">
                    Google Maps URL
                  </label>
                  <input
                    type="url"
                    value={newSpotMapsUrl}
                    onChange={(e) => setNewSpotMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className={INPUT_CLASS}
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D8D1C4] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#233B2E]">
                  <input
                    type="checkbox"
                    checked={newSpotHighlight}
                    onChange={(e) => setNewSpotHighlight(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#B86346]"
                  />
                  <Star className="h-3.5 w-3.5 text-[#B86346]" />
                  <span>{locale === "es" ? "Destacado" : "Highlight"}</span>
                </label>
              </div>

              {newSpotError && (
                <p className="mt-2 text-xs text-red-700">{newSpotError}</p>
              )}

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSpot(false);
                    setNewSpotError(null);
                  }}
                  className="rounded-full border border-[#D8D1C4] bg-white px-4 py-1.5 text-xs font-semibold text-[#5A625A] hover:text-[#1C1E1C]"
                >
                  {locale === "es" ? "Cancelar" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleAddLocalSpot}
                  className="rounded-full bg-[#B86346] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#A2543A]"
                >
                  {locale === "es" ? "Añadir a la Lista" : "Add to List"}
                </button>
              </div>
            </div>
          )}

          {/* Local Spots List */}
          <div className="mt-5 space-y-2.5">
            {draft.localSpots.map((spot) => {
              const catMeta = CATEGORY_META[spot.category];
              const isExpanded = expandedSpotId === spot.id;

              return (
                <div
                  key={spot.id}
                  className={`rounded-2xl border transition-colors ${
                    spot.enabled
                      ? "border-[#E5DFD3] bg-[#F7F4EE]/50"
                      : "border-[#E5DFD3]/70 bg-stone-50 opacity-70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${catMeta.badgeClass}`}
                        >
                          {locale === "es" ? catMeta.es : catMeta.en}
                        </span>
                        {spot.highlight && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#B86346]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8E472F]">
                            <Star className="h-2.5 w-2.5 fill-[#B86346] text-[#B86346]" />
                            {locale === "es" ? "Favorito" : "Top Pick"}
                          </span>
                        )}
                        <span className="text-[11px] text-[#5A625A]">
                          {locale === "es"
                            ? spot.distanceLabel.es
                            : spot.distanceLabel.en}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-[#1C1E1C]">
                        {spot.name}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={spot.enabled}
                        aria-label={`Toggle ${spot.name}`}
                        onChange={(e) =>
                          updateLocalSpot(spot.id, (s) => ({
                            ...s,
                            enabled: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-[#D8D1C4] accent-[#233B2E]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSpotId(isExpanded ? null : spot.id)
                        }
                        className="rounded-full border border-[#D8D1C4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#233B2E] hover:border-[#233B2E]"
                      >
                        {isExpanded
                          ? locale === "es"
                            ? "Cerrar"
                            : "Close"
                          : locale === "es"
                            ? "Editar"
                            : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLocalSpot(spot.id)}
                        aria-label={`Delete ${spot.name}`}
                        className="rounded-lg p-1.5 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-[#E5DFD3] bg-white p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-[#233B2E]">
                            {locale === "es" ? "Nombre" : "Name"}
                          </label>
                          <input
                            type="text"
                            value={spot.name}
                            onChange={(e) =>
                              updateLocalSpot(spot.id, (s) => ({
                                ...s,
                                name: e.target.value,
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#233B2E]">
                            {locale === "es" ? "Categoría" : "Category"}
                          </label>
                          <select
                            value={spot.category}
                            onChange={(e) =>
                              updateLocalSpot(spot.id, (s) => ({
                                ...s,
                                category: e.target
                                  .value as GuideLocalSpotCategory,
                              }))
                            }
                            className={INPUT_CLASS}
                          >
                            {ALL_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {locale === "es"
                                  ? CATEGORY_META[cat].es
                                  : CATEGORY_META[cat].en}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <BilingualField
                        label={locale === "es" ? "Distancia" : "Distance"}
                        value={spot.distanceLabel}
                        onChange={(distanceLabel) =>
                          updateLocalSpot(spot.id, (s) => ({
                            ...s,
                            distanceLabel,
                          }))
                        }
                      />

                      <BilingualField
                        label={locale === "es" ? "Descripción" : "Description"}
                        value={spot.description}
                        multiline
                        rows={2}
                        onChange={(description) =>
                          updateLocalSpot(spot.id, (s) => ({
                            ...s,
                            description,
                          }))
                        }
                      />

                      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#233B2E]">
                            Google Maps URL
                          </label>
                          <input
                            type="url"
                            value={spot.mapsUrl}
                            onChange={(e) =>
                              updateLocalSpot(spot.id, (s) => ({
                                ...s,
                                mapsUrl: e.target.value,
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D8D1C4] bg-[#F7F4EE] px-3 py-2.5 text-xs font-semibold text-[#233B2E]">
                          <input
                            type="checkbox"
                            checked={Boolean(spot.highlight)}
                            onChange={(e) =>
                              updateLocalSpot(spot.id, (s) => ({
                                ...s,
                                highlight: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded accent-[#B86346]"
                          />
                          <Star className="h-3.5 w-3.5 text-[#B86346]" />
                          <span>
                            {locale === "es" ? "Destacado" : "Highlight"}
                          </span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4B: Check-Out Checklist Editor (5 cols) */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[#233B2E]" />
              <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                {locale === "es"
                  ? "Checklist de Salida (Check-Out)"
                  : "Check-Out Checklist"}
              </h3>
            </div>
            <span className="rounded-full bg-[#EFEAE0] px-2.5 py-0.5 text-xs font-semibold text-[#233B2E]">
              {draft.checkoutChecklist.filter((c) => c.enabled).length}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#5A625A]">
            {locale === "es"
              ? "Pasos interactivos que los huéspedes pueden marcar antes de entregar las llaves."
              : "Interactive tasks guests can tick off before handing over the keys."}
          </p>

          <div className="mt-4 space-y-3">
            {draft.checkoutChecklist.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  item.enabled
                    ? "border-[#E5DFD3] bg-[#F7F4EE]/60"
                    : "border-[#E5DFD3]/70 bg-stone-50 opacity-70"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#233B2E]">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={(e) =>
                        updateChecklistItem(item.id, (c) => ({
                          ...c,
                          enabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#233B2E]"
                    />
                    <span>
                      {item.enabled
                        ? locale === "es"
                          ? "Activo"
                          : "Enabled"
                        : locale === "es"
                          ? "Oculto"
                          : "Hidden"}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteChecklistItem(item.id)}
                    aria-label="Delete checklist item"
                    className="rounded-lg p-1 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 shrink-0 text-[10px] font-bold text-[#233B2E]">
                      EN
                    </span>
                    <input
                      type="text"
                      value={item.label.en}
                      onChange={(e) =>
                        updateChecklistItem(item.id, (c) => ({
                          ...c,
                          label: { ...c.label, en: e.target.value },
                        }))
                      }
                      className="block w-full rounded-lg border border-[#D8D1C4] bg-white px-2.5 py-1.5 text-xs text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 shrink-0 text-[10px] font-bold text-[#8E472F]">
                      ES
                    </span>
                    <input
                      type="text"
                      value={item.label.es}
                      onChange={(e) =>
                        updateChecklistItem(item.id, (c) => ({
                          ...c,
                          label: { ...c.label, es: e.target.value },
                        }))
                      }
                      className="block w-full rounded-lg border border-[#D8D1C4] bg-white px-2.5 py-1.5 text-xs text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add Checklist Item */}
          <div className="mt-4 rounded-2xl border border-dashed border-[#CFC7B8] bg-[#F7F4EE]/50 p-3.5">
            <p className="text-xs font-semibold text-[#233B2E]">
              {locale === "es"
                ? "Añadir Nuevo Punto de Salida"
                : "Add Checklist Item"}
            </p>
            <div className="mt-2 space-y-2">
              <input
                type="text"
                value={newChecklistEn}
                onChange={(e) => setNewChecklistEn(e.target.value)}
                placeholder="English label (e.g. Bring pool towels inside)"
                className="block w-full rounded-lg border border-[#D8D1C4] bg-white px-3 py-2 text-xs text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none"
              />
              <input
                type="text"
                value={newChecklistEs}
                onChange={(e) => setNewChecklistEs(e.target.value)}
                placeholder="Texto en español (ej. Recoger las toallas de piscina)"
                className="block w-full rounded-lg border border-[#D8D1C4] bg-white px-3 py-2 text-xs text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none"
              />
            </div>
            {checklistError && (
              <p className="mt-1.5 text-xs text-red-700">{checklistError}</p>
            )}
            <button
              type="button"
              onClick={handleAddChecklistItem}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#233B2E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#192C22]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{locale === "es" ? "Añadir Punto" : "Add Item"}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Save Action Bar */}
      <div className="rounded-3xl border border-[#E5DFD3] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-[#5A625A]">
            {hasUnsavedChanges
              ? locale === "es"
                ? "Tienes cambios pendientes en la guía digital. Pulsa Guardar para publicarlos al instante."
                : "You have unsaved changes. Click Save to publish them immediately to /guide and the printable QR card."
              : locale === "es"
                ? "La guía digital está guardada y al día."
                : "Your Digital Guest Guide is saved and up to date."}
          </p>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#B86346] px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#A2543A] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>
              {saving
                ? locale === "es"
                  ? "Guardando..."
                  : "Saving..."
                : locale === "es"
                  ? "Guardar Todos los Cambios"
                  : "Save All Guide Changes"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
