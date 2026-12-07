"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { usePreferences } from "@/context/PreferencesContext";

export interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
}

export function InquiryModal({
  isOpen,
  onClose,
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests = 4,
}: InquiryModalProps) {
  const { locale, t } = usePreferences();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState<number>(initialGuests);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync prefilled dates/guests when modal opens
  useEffect(() => {
    if (isOpen) {
      setCheckIn(initialCheckIn);
      setCheckOut(initialCheckOut);
      setGuests(initialGuests);
      setError(null);
      setSubmitted(false);
    }
  }, [isOpen, initialCheckIn, initialCheckOut, initialGuests]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || message.trim().length < 5) {
      setError(t.inquiry.errorMessage);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          checkIn: checkIn || undefined,
          checkOut: checkOut || undefined,
          guests,
          message: message.trim(),
          locale,
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || t.inquiry.errorMessage);
      }

      setSubmitted(true);
      setMessage("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.inquiry.errorMessage,
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1E1C]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-soft relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#E5DFD3] bg-[#F7F4EE] p-6 shadow-[0_32px_80px_-20px_rgba(28,30,28,0.45)] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.inquiry.closeButton}
          className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DFD3] bg-white/80 text-[#5A625A] transition-colors hover:bg-[#EFEAE0] hover:text-[#1C1E1C]"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#233B2E]/10 text-[#233B2E]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3
              id="inquiry-modal-title"
              className="font-serif text-3xl font-medium text-[#1C1E1C]"
            >
              {t.inquiry.successTitle}
            </h3>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[#5A625A]">
              {t.inquiry.successBody}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-7 inline-flex items-center justify-center rounded-full bg-[#233B2E] px-7 py-3 text-sm font-medium text-[#F7F4EE] transition-colors hover:bg-[#192C22]"
            >
              {t.inquiry.closeButton}
            </button>
          </div>
        ) : (
          <>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B86346]">
              Casa del Pantano · Clara &amp; Patrick
            </p>
            <h3
              id="inquiry-modal-title"
              className="mt-1.5 font-serif text-3xl font-medium text-[#1C1E1C]"
            >
              {t.inquiry.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5A625A]">
              {t.inquiry.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                    {t.inquiry.nameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#9A9E97] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                    {t.inquiry.emailLabel} *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#9A9E97] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                    {t.inquiry.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+34 600 000 000"
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#9A9E97] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                    {t.inquiry.guestsLabel}
                  </label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                  >
                    {Array.from({ length: 14 }, (_, idx) => idx + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}{" "}
                        {n === 1
                          ? t.booking.guestSingular
                          : t.booking.guestPlural}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                    {t.inquiry.checkInLabel}
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                    {t.inquiry.checkOutLabel}
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn || undefined}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#5A625A]">
                  {t.inquiry.messageLabel} *
                </label>
                <textarea
                  required
                  rows={4}
                  minLength={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.inquiry.messagePlaceholder}
                  className="w-full resize-none rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2.5 text-sm text-[#1C1E1C] placeholder:text-[#9A9E97] focus:border-[#233B2E] focus:outline-none focus:ring-1 focus:ring-[#233B2E]"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-[#B86346]/30 bg-[#F3E4DE] px-3.5 py-2.5 text-xs font-medium text-[#8E432B]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-[#E5DFD3] bg-white px-5 py-2.5 text-sm font-medium text-[#5A625A] transition-colors hover:bg-[#EFEAE0] hover:text-[#1C1E1C]"
                >
                  {t.inquiry.closeButton}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#233B2E] px-6 py-2.5 text-sm font-medium text-[#F7F4EE] transition-colors hover:bg-[#192C22] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t.inquiry.submitting}
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      {t.inquiry.submitButton}
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
