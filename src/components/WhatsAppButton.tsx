"use client";

import { usePathname } from "next/navigation";
import { usePreferences } from "@/context/PreferencesContext";

const DEFAULT_WHATSAPP_NUMBER = "34648404421";

export function WhatsAppButton() {
  const pathname = usePathname();
  const { t } = usePreferences();

  // Keep the host admin console and private guest guidebook uncluttered
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/guide")) {
    return null;
  }

  const rawNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || DEFAULT_WHATSAPP_NUMBER;
  const digitsOnly = rawNumber.replace(/[^\d]/g, "") || DEFAULT_WHATSAPP_NUMBER;
  const href = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(
    t.whatsapp.prefilledMessage,
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.whatsapp.ariaLabel}
      title={t.whatsapp.ariaLabel}
      className="group fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#F7F4EE]/20 bg-[#233B2E] px-3.5 py-3 text-sm font-medium text-[#F7F4EE] shadow-[0_14px_34px_-8px_rgba(28,30,28,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#192C22] hover:shadow-[0_18px_40px_-8px_rgba(28,30,28,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#233B2E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EE] sm:px-4"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-105"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
      <span className="hidden pr-0.5 tracking-wide sm:inline">
        {t.whatsapp.label}
      </span>
    </a>
  );
}
