"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Trophy,
  ThumbsUp,
  Handshake,
  Sparkles,
  CheckCircle2,
  ArrowRight,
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
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0B1221]/60 dark:bg-black/75 backdrop-blur-sm p-3 sm:p-5 cr-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl cr-modal-pop"
      >
        {/* Top Accent Strip */}
        <div
          className="h-1.5 w-full rounded-t-3xl"
          style={{ backgroundColor: "var(--accent)" }}
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={() => closeModal(false)}
          aria-label="Close welcome guide"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-5 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex flex-col items-start gap-2.5 pr-8">
            <BrandLogo heightClass="h-9 sm:h-10" />
            <div className="space-y-1">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Sparkles className="h-3 w-3" /> Quick Guide for New Visitors
              </span>
              <h2
                id="welcome-guide-title"
                className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)] leading-tight"
              >
                Grow, Discover &amp; Rank Globally on Degepe
              </h2>
              <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                Degepe helps creators, brands, agencies &amp; websites get discovered through transparent leaderboards, free community votes, and real collaborations.
              </p>
            </div>
          </div>

          {/* What We Do — 3 Compact Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Trophy className="h-4 w-4" />
              </span>
              <h3 className="text-xs font-extrabold text-[var(--fg)]">Sponsored Rank</h3>
              <p className="text-[11px] text-[var(--fg-muted)] leading-snug">
                Promote any social profile or website from <strong>$1 USD</strong>. Pay only the difference.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <ThumbsUp className="h-4 w-4" />
              </span>
              <h3 className="text-xs font-extrabold text-[var(--fg)]">Free Votes &amp; Battles</h3>
              <p className="text-[11px] text-[var(--fg-muted)] leading-snug">
                100% free People&apos;s Choice voting &amp; 1v1 Battles. Money never buys votes.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
                <Handshake className="h-4 w-4" />
              </span>
              <h3 className="text-xs font-extrabold text-[var(--fg)]">Collabs &amp; Brands</h3>
              <p className="text-[11px] text-[var(--fg-muted)] leading-snug">
                Connect with creators, brands &amp; agencies for campaigns, UGC &amp; deals.
              </p>
            </div>
          </div>

          {/* How to Use in 3 Simple Steps */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              How It Works (3 Simple Steps)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {[
                "1. Paste your public profile URL, website, or @handle.",
                "2. Verify ownership safely (zero password ever needed).",
                "3. Promote, vote free, join battles & collaborate.",
              ].map((step) => (
                <div key={step} className="flex items-start gap-2 font-semibold text-[var(--fg)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                  <span className="leading-snug text-[11.5px]">{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              href="/promote"
              onClick={() => closeModal()}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:opacity-95"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <span>Promote Your Profile</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => closeModal()}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs sm:text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              Explore Leaderboard
            </button>
          </div>

          {/* Don't Show Again Preference */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--fg-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)] cursor-pointer"
              />
              <span>Don&apos;t show this popup again</span>
            </label>
            <button
              type="button"
              onClick={() => closeModal(true)}
              className="text-[11px] font-bold hover:underline cursor-pointer"
              style={{ color: "var(--accent)" }}
            >
              Never show again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
