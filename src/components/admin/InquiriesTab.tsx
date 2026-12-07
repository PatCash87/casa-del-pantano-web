"use client";

import React from "react";
import {
  CalendarDays,
  Clock,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Users,
} from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";
import type { GuestInquiry } from "@/types/booking";
import { formatDateTime, formatShortDate } from "./types";

interface InquiriesTabProps {
  inquiries: GuestInquiry[];
}

export function InquiriesTab({ inquiries }: InquiriesTabProps) {
  const { locale, t } = usePreferences();
  const copy = t.admin.inquiries;

  const sorted = [...inquiries].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#1C1E1C]">
            {copy.title}
          </h2>
          <p className="mt-1 text-xs text-[#5A625A]">
            {locale === "es"
              ? "Preguntas enviadas desde el formulario 'Hacer una Consulta' de la web."
              : "Pre-booking questions submitted from the website's 'Ask a Question' modal."}
          </p>
        </div>

        <span className="rounded-full border border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#233B2E]">
          {sorted.length} {locale === "es" ? "consultas" : "inquiries"}
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-[#E5DFD3] bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEAE0] text-[#5A625A]">
            <MessageSquare className="h-5 w-5" />
          </div>
          <p className="mt-4 font-serif text-xl text-[#1C1E1C]">{copy.empty}</p>
          <p className="mt-1 text-xs text-[#5A625A]">
            {locale === "es"
              ? "Cuando un huésped envíe una consulta aparecerá aquí lista para responder."
              : "When guests send pre-booking questions they will appear here with 1-click reply links."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((inq) => {
            const replySubject = encodeURIComponent(
              inq.locale === "es"
                ? `Re: Tu consulta sobre Casa del Pantano`
                : `Re: Your question about Casa del Pantano`
            );
            const replyBody = encodeURIComponent(
              inq.locale === "es"
                ? `Hola ${inq.name},\n\n¡Muchas gracias por escribirnos sobre Casa del Pantano!\n\n`
                : `Hi ${inq.name},\n\nThank you for reaching out about Casa del Pantano!\n\n`
            );
            const cleanPhone = inq.phone?.replace(/[^\d+]/g, "");

            return (
              <article
                key={inq.id}
                className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-semibold text-[#1C1E1C]">
                        {inq.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          inq.status === "NEW"
                            ? "bg-[#B86346]/15 text-[#8E472F]"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {inq.status === "NEW" ? copy.statusNew : copy.statusReplied}
                      </span>
                      <span className="rounded-full bg-[#EFEAE0] px-2 py-0.5 text-[11px] font-semibold text-[#5A625A] uppercase">
                        {inq.locale}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A625A]">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#233B2E]" />
                        {inq.email}
                      </span>
                      {inq.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#233B2E]" />
                          {inq.phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#233B2E]" />
                        {formatDateTime(inq.createdAt, locale)}
                      </span>
                    </div>
                  </div>

                  {/* Quick Reply Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${encodeURIComponent(inq.email)}?subject=${replySubject}&body=${replyBody}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#233B2E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B2F24]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {locale === "es" ? "Responder por Email" : "Reply via Email"}
                    </a>

                    {cleanPhone && (
                      <a
                        href={`https://wa.me/${cleanPhone.replace(/^\+/, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-4 py-2 text-xs font-semibold text-[#233B2E] transition-colors hover:border-[#233B2E]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                {/* Optional Stay Details */}
                {(inq.checkIn || inq.checkOut || inq.guests) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(inq.checkIn || inq.checkOut) && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F4EE] px-3 py-1 text-xs font-medium text-[#1C1E1C]">
                        <CalendarDays className="h-3.5 w-3.5 text-[#B86346]" />
                        {inq.checkIn ? formatShortDate(inq.checkIn, locale) : "—"} →{" "}
                        {inq.checkOut ? formatShortDate(inq.checkOut, locale) : "—"}
                      </span>
                    )}
                    {typeof inq.guests === "number" && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F4EE] px-3 py-1 text-xs font-medium text-[#1C1E1C]">
                        <Users className="h-3.5 w-3.5 text-[#B86346]" />
                        {inq.guests} {locale === "es" ? "huéspedes" : "guests"}
                      </span>
                    )}
                  </div>
                )}

                {/* Inquiry Message Body */}
                <div className="mt-4 rounded-2xl border border-[#EFEAE0] bg-[#F7F4EE]/75 p-4 text-sm leading-relaxed whitespace-pre-wrap text-[#1C1E1C]">
                  {inq.message}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
