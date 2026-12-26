"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Trophy,
  ThumbsUp,
  Handshake,
  ArrowRight,
  Link2,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const HIDE_FOREVER_KEY = "degepe_hide_welcome_v1";
const SESSION_DISMISSED_KEY = "degepe_welcome_dismissed_session";

export function WelcomeGuideModal() {
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (window.localStorage.getItem(HIDE_FOREVER_KEY) === "true") return;
      if (window.sessionStorage.getItem(SESSION_DISMISSED_KEY) === "true") return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  });

  function closeModal(forceForever?: boolean) {
    const saveForever = forceForever ?? dontShowAgain;
    try {
      if (saveForever) {
        window.localStorage.setItem(HIDE_FOREVER_KEY, "true");
      } else {
        window.sessionStorage.setItem(SESSION_DISMISSED_KEY, "true");
      }
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-guide-title"
      onClick={() => closeModal(false)}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0B1221]/60 dark:bg-black/75 backdrop-blur-sm p-3 cr-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[390px] sm:max-w-[430px] overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl cr-modal-pop"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => closeModal(false)}
          aria-label="Close welcome guide"
          className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--fg-muted)] hover:text-[var(--fg)] backdrop-blur transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Compact Visual Illustration Header (no external image, theme-aware) */}
        <div
          className="relative flex h-[118px] sm:h-[132px] w-full items-center justify-center overflow-hidden border-b border-[var(--border)]"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, var(--accent-soft) 0%, transparent 72%), var(--surface-muted)",
          }}
        >
          <svg
            viewBox="0 0 360 120"
            className="h-full w-full max-w-[360px]"
            aria-hidden="true"
          >
            {/* Subtle decorative orbits */}
            <circle cx="180" cy="60" r="52" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 4" />
            <circle cx="180" cy="60" r="82" fill="none" stroke="currentColor" strokeOpacity="0.05" />

            {/* Left mini card: #2 */}
            <rect x="26" y="38" width="96" height="58" rx="12" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.5" />
            <circle cx="48" cy="60" r="11" fill="#10B981" fillOpacity="0.16" />
            <path d="M43 61l3 3 6-7" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="66" y="53" width="44" height="6" rx="3" fill="currentColor" fillOpacity="0.22" />
            <rect x="66" y="64" width="28" height="5" rx="2.5" fill="currentColor" fillOpacity="0.12" />
            <text x="48" y="86" textAnchor="middle" fontSize="9" fontWeight="700" fill="#10B981">FREE</text>

            {/* Right mini card: Collab */}
            <rect x="238" y="38" width="96" height="58" rx="12" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.5" />
            <circle cx="260" cy="60" r="11" fill="#7C3AED" fillOpacity="0.16" />
            <path d="M255 60h10M260 55v10" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="278" y="53" width="44" height="6" rx="3" fill="currentColor" fillOpacity="0.22" />
            <rect x="278" y="64" width="30" height="5" rx="2.5" fill="currentColor" fillOpacity="0.12" />
            <text x="286" y="86" textAnchor="middle" fontSize="9" fontWeight="700" fill="#7C3AED">DEALS</text>

            {/* Center spotlight card: #1 */}
            <rect x="122" y="18" width="116" height="82" rx="16" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
            <rect x="148" y="28" width="64" height="18" rx="9" fill="var(--accent)" />
            <text x="180" y="40.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF">#1 RANK</text>
            <rect x="140" y="56" width="80" height="7" rx="3.5" fill="currentColor" fillOpacity="0.25" />
            <rect x="150" y="69" width="60" height="6" rx="3" fill="currentColor" fillOpacity="0.12" />
            <text x="180" y="90" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--accent)">$1+ Start</text>

            {/* Sparkles */}
            <circle cx="114" cy="24" r="3" fill="#F59E0B" />
            <circle cx="246" cy="26" r="2.5" fill="#10B981" />
            <circle cx="180" cy="108" r="2" fill="var(--accent)" fillOpacity="0.6" />
          </svg>
        </div>

        {/* Ultra-Simple Body (zero scroll on mobile) */}
        <div className="px-4 py-4 sm:px-5 sm:py-5 space-y-3.5 text-center">
          <div className="flex flex-col items-center gap-1.5">
            <BrandLogo heightClass="h-8" />
            <h2
              id="welcome-guide-title"
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--fg)] leading-tight"
            >
              Rank, Vote &amp; Grow Globally
            </h2>
            <p className="text-xs text-[var(--fg-muted)] leading-snug max-w-[300px]">
              Promote profiles or websites, vote free, and connect with brands.
            </p>
          </div>

          {/* 3 Visual Feature Tiles (Single Row even on 360px!) */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2.5 flex flex-col items-center gap-1">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Trophy className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-extrabold text-[var(--fg)] leading-none">Rank $1+</span>
              <span className="text-[9.5px] text-[var(--fg-muted)] leading-none">Sponsored</span>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2.5 flex flex-col items-center gap-1">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <ThumbsUp className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-extrabold text-[var(--fg)] leading-none">Vote Free</span>
              <span className="text-[9.5px] text-[var(--fg-muted)] leading-none">100% Fair</span>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2.5 flex flex-col items-center gap-1">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
                <Handshake className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-extrabold text-[var(--fg)] leading-none">Collabs</span>
              <span className="text-[9.5px] text-[var(--fg-muted)] leading-none">Brands</span>
            </div>
          </div>

          {/* 3-Step Visual Mini Flow */}
          <div className="flex items-center justify-between gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-2.5 py-2 text-[10.5px] font-bold text-[var(--fg)]">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Link2 className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
              1. Link
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[var(--fg-muted)]" />
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              2. Verify
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[var(--fg-muted)]" />
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-violet-500" />
              3. Grow
            </span>
          </div>

          {/* Compact Side-by-Side CTAs */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <Link
              href="/promote"
              onClick={() => closeModal()}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold text-white shadow-xs transition hover:opacity-95 active:scale-[0.98]"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <span>Promote</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => closeModal()}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors active:scale-[0.98] cursor-pointer"
            >
              Explore
            </button>
          </div>

          {/* Single-Line Don't Show Again Footer */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--fg-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)] accent-[var(--accent)] cursor-pointer"
              />
              <span>Don&apos;t show again</span>
            </label>
            <button
              type="button"
              onClick={() => closeModal(true)}
              className="text-[11px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--accent)" }}
            >
              Never show
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
