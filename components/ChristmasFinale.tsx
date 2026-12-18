"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Send,
} from "lucide-react";
import { CHRISTMAS_FINALE_COPY, type MonthMemory } from "@/data/memories";

interface ChristmasFinaleProps {
  months: MonthMemory[];
  onBackToTree: () => void;
}

export default function ChristmasFinale({
  months,
  onBackToTree,
}: ChristmasFinaleProps) {
  const [favoriteMonth, setFavoriteMonth] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSent, setIsSent] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      setErrorMessage("Please write a short note before sending.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          senderName: "Kelly",
          favoriteMonth: favoriteMonth || null,
          message: trimmedMessage,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!response.ok || !payload?.ok) {
        throw new Error(
          payload?.error || "Could not send your note right now. Please try again."
        );
      }

      setIsSent(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Something went wrong while sending your note. Please try again.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative z-20 flex min-h-[100dvh] w-full items-center justify-center px-4 py-6 sm:py-8">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex w-full max-w-[430px] flex-col justify-between overflow-y-auto rounded-3xl border border-white/15 bg-white/[0.05] p-6 shadow-glass backdrop-blur-xl sm:max-h-[88dvh] sm:p-7"
      >
        {/* Top Navigation Back to Tree */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToTree}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] text-white/75 transition hover:border-white/30 hover:bg-white/[0.1] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Tree</span>
          </button>

          <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-amber-100">
            2026 Finale
          </span>
        </div>

        {/* Heartfelt Christmas Wish */}
        <div className="mt-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-amber-200/80">
            {CHRISTMAS_FINALE_COPY.eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-light leading-snug text-white">
            {CHRISTMAS_FINALE_COPY.headline}
          </h1>
          <p className="mt-3.5 text-sm font-light leading-relaxed text-white/80">
            {CHRISTMAS_FINALE_COPY.body}
          </p>
          <p className="mt-5 text-base font-normal tracking-wide text-amber-100">
            {CHRISTMAS_FINALE_COPY.signOff}
          </p>
        </div>

        <div className="my-6 h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        {/* Reply Back Form OR Confirmation State */}
        {isSent ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] px-5 py-7 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/15 text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="mt-3.5 text-base font-light text-white">
              Sent! Thanks for leaving a note.
            </p>
            <p className="mt-1 text-xs font-light text-white/60">
              Your message has been tucked under the tree.
            </p>

            <button
              type="button"
              onClick={onBackToTree}
              className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-5 py-3 text-xs font-medium uppercase tracking-[0.2em] text-white transition hover:border-white/30 hover:bg-white/[0.14]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to the tree</span>
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {/* Optional Dropdown: Favorite Month */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="favorite-month"
                className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/65"
              >
                Favorite month? <span className="text-white/35">(Optional)</span>
              </label>
              <div className="relative">
                <select
                  id="favorite-month"
                  value={favoriteMonth}
                  onChange={(e) => setFavoriteMonth(e.target.value)}
                  disabled={isSubmitting}
                  className="min-h-[46px] w-full appearance-none rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 pr-10 text-base font-light text-white transition focus:border-amber-200/60 focus:bg-white/[0.08] focus:outline-none disabled:opacity-50"
                >
                  <option value="" className="bg-[#141414] text-white/70">
                    Choose a favorite month...
                  </option>
                  {months.map((m) => (
                    <option
                      key={m.id}
                      value={m.monthName}
                      className="bg-[#141414] text-white"
                    >
                      {m.monthName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              </div>
            </div>

            {/* Required Textarea: Leave a note back */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reply-note"
                className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/65"
              >
                Leave a note back <span className="text-amber-300">*</span>
              </label>
              <textarea
                id="reply-note"
                required
                rows={4}
                maxLength={2000}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={isSubmitting}
                placeholder="Write a Christmas note or favorite memory from this year..."
                className="min-h-[112px] w-full resize-y rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-3 text-base font-light leading-relaxed text-white placeholder:text-white/35 transition focus:border-amber-200/60 focus:bg-white/[0.08] focus:outline-none disabled:opacity-50"
              />
            </div>

            {/* Inline Error State with Retry Capability */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || !message.trim()}
              className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-amber-200/35 bg-gradient-to-r from-amber-200/20 via-rose-200/15 to-amber-200/20 px-5 py-3 text-xs font-medium uppercase tracking-[0.22em] text-white shadow-lg backdrop-blur-xl transition hover:border-amber-200/60 hover:from-amber-200/30 hover:to-amber-200/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Reply</span>
                </>
              )}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
