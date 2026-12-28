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
  Swords,
  Rocket,
  Briefcase,
  Sparkles,
  Users,
  Building2,
  Globe,
  Megaphone,
  FileBadge2,
  CheckCircle2,
  HeartHandshake,
  ShoppingBag,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const HIDE_FOREVER_KEY = "degepe_hide_welcome_v1";
const HIDE_FOREVER_COOKIE = "degepe_hide_welcome";
const SESSION_DISMISSED_KEY = "degepe_welcome_dismissed_session";

function hasWelcomeCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((c) => c.trim().startsWith(`${HIDE_FOREVER_COOKIE}=1`));
}

const AUDIENCE_LIST = [
  { label: "Creators & Coaches", desc: "Sell courses, PDFs & rank", icon: Users, color: "#EA580C", bg: "rgba(234,88,12,0.14)" },
  { label: "Brands & Sponsors", desc: "Discover verified talent", icon: Building2, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
  { label: "Agencies & Managers", desc: "Multi-creator stores (1% fee)", icon: HeartHandshake, color: "#059669", bg: "rgba(16,185,129,0.12)" },
  { label: "Websites, Apps & SaaS", desc: "Drive global traffic from $1+", icon: Globe, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
  { label: "Fans & Voters", desc: "Vote 100% free & fair daily", icon: ThumbsUp, color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
  { label: "Founders & Sellers", desc: "Coupons, checkout & receipts", icon: Rocket, color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
];

const PLATFORM_FEATURES = [
  { label: "Sell Online", desc: "Products & courses", icon: ShoppingBag, href: "/sell", color: "#EA580C", bg: "rgba(234,88,12,0.14)" },
  { label: "6 Mo · $1+", desc: "Half-Yearly sponsored", icon: Trophy, href: "/promote?arena=half-yearly&plan=HALF_YEARLY", color: "var(--accent)", bg: "var(--accent-soft)" },
  { label: "1 Yr · $2+", desc: "Yearly layout plan", icon: Rocket, href: "/promote?arena=yearly&plan=YEARLY", color: "#D97706", bg: "rgba(245,158,11,0.14)" },
  { label: "Free Voting", desc: "Separate free board", icon: ThumbsUp, href: "/leaderboard", color: "#059669", bg: "rgba(16,185,129,0.12)" },
  { label: "Battles", desc: "1v1 crowns & votes", icon: Swords, href: "/battles", color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
  { label: "Brand Collabs", desc: "Deals & sponsorships", icon: Handshake, href: "/collaborations", color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
  { label: "Jobs & Gigs", desc: "Hire or get hired", icon: Briefcase, href: "/jobs", color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
  { label: "Media Kits", desc: "Bio links & stats", icon: FileBadge2, href: "/creators", color: "#0D9488", bg: "rgba(13,148,136,0.12)" },
];

export function WelcomeGuideModal() {
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (hasWelcomeCookie()) return;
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
        document.cookie = `${HIDE_FOREVER_COOKIE}=1; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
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
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0B1221]/65 dark:bg-black/80 backdrop-blur-sm p-3 cr-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-[540px] flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl cr-modal-pop"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => closeModal(false)}
          aria-label="Close welcome guide"
          className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--fg-muted)] hover:text-[var(--fg)] backdrop-blur transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Visual Header */}
        <div
          className="relative shrink-0 border-b border-[var(--border)] px-5 pt-5 pb-4 text-center"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, var(--accent-soft) 0%, transparent 75%), var(--surface-muted)",
          }}
        >
          <div className="flex flex-col items-center gap-1.5">
            <BrandLogo heightClass="h-8" />
            <h2
              id="welcome-guide-title"
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--fg)] leading-tight"
            >
              Global Creator &amp; Brand Growth Ecosystem
            </h2>
            <p className="text-xs text-[var(--fg-muted)] leading-snug max-w-[420px]">
              Sell <strong className="text-[var(--fg)]">digital products &amp; courses</strong> from your bio store, or sponsor profiles for <strong className="text-[var(--fg)]">6 months ($1+)</strong> / <strong className="text-[var(--fg)]">1 year ($2+)</strong> across Daily to Yearly boards. Expired sponsorships auto-shift to People&apos;s Choice — Free.
            </p>
          </div>
        </div>

        {/* Scrollable Visual Guide Body */}
        <div className="overflow-y-auto px-4 py-4 sm:px-5 space-y-4">
          {/* Core 3 Highlights Strip (Sell + 6m Default + 1y Layout) */}
          <div className="grid grid-cols-3 gap-2 text-left">
            <Link
              href="/sell"
              onClick={() => closeModal()}
              className="rounded-xl border border-[#EA580C]/45 bg-[#EA580C]/10 p-2.5 transition hover:border-[#EA580C]"
            >
              <div className="text-[10px] font-extrabold text-[#EA580C]">SELL ONLINE</div>
              <div className="text-[11px] font-extrabold text-[var(--fg)] leading-tight mt-0.5">PDFs &amp; Courses</div>
              <div className="text-[9px] text-[var(--fg-muted)] mt-0.5">5%–1% fee · Free start</div>
            </Link>
            <Link
              href="/promote?arena=half-yearly&plan=HALF_YEARLY"
              onClick={() => closeModal()}
              className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 p-2.5 transition hover:border-[var(--accent)]"
            >
              <div className="text-[10px] font-extrabold" style={{ color: "var(--accent)" }}>6 MO DEFAULT</div>
              <div className="text-[11px] font-extrabold text-[var(--fg)] leading-tight mt-0.5">$1+ Sponsored</div>
              <div className="text-[9px] text-[var(--fg-muted)] mt-0.5">Auto-shifts to Free</div>
            </Link>
            <Link
              href="/promote?arena=yearly&plan=YEARLY"
              onClick={() => closeModal()}
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 transition hover:border-amber-500"
            >
              <div className="text-[10px] font-extrabold text-amber-600">1 YR LAYOUT</div>
              <div className="text-[11px] font-extrabold text-[var(--fg)] leading-tight mt-0.5">$2+ Yearly</div>
              <div className="text-[9px] text-[var(--fg-muted)] mt-0.5">Max #1 hold: 1 day</div>
            </Link>
          </div>

          {/* Section 1: What you can do on Degepe */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                <Megaphone className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                What You Can Do Here
              </span>
              <span className="text-[10px] font-semibold text-[var(--fg-muted)]">Tap any card to open</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Link
                    key={feat.label}
                    href={feat.href}
                    onClick={() => closeModal()}
                    className="group rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-center transition hover:border-[var(--accent)] hover:shadow-sm"
                  >
                    <span
                      className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                      style={{ backgroundColor: feat.bg, color: feat.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="text-[11px] font-extrabold text-[var(--fg)] leading-tight">
                      {feat.label}
                    </div>
                    <div className="text-[9.5px] text-[var(--fg-muted)] leading-tight mt-0.5">
                      {feat.desc}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Section 2: Who is Degepe for? */}
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              <Users className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              Who Is This Website For?
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AUDIENCE_LIST.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2"
                  >
                    <span
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: item.bg, color: item.color }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[var(--fg)] leading-tight">
                        {item.label}
                      </div>
                      <div className="text-[9.5px] text-[var(--fg-muted)] leading-tight mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: How It Works (4-step visual flow) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 space-y-2">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)] text-center">
              How It Works in 4 Simple Steps
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2 py-2">
                <Link2 className="mx-auto h-4 w-4 mb-1" style={{ color: "var(--accent)" }} />
                <div className="text-[10.5px] font-extrabold text-[var(--fg)]">1. Add / Upload</div>
                <div className="text-[9px] text-[var(--fg-muted)]">URL, PDF or course</div>
              </div>
              <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2 py-2">
                <ShieldCheck className="mx-auto h-4 w-4 mb-1 text-emerald-500" />
                <div className="text-[10.5px] font-extrabold text-[var(--fg)]">2. Verify</div>
                <div className="text-[9px] text-[var(--fg-muted)]">Real ownership check</div>
              </div>
              <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2 py-2">
                <ShoppingBag className="mx-auto h-4 w-4 mb-1 text-[#EA580C]" />
                <div className="text-[10.5px] font-extrabold text-[var(--fg)]">3. Sell / Sponsor</div>
                <div className="text-[9px] text-[var(--fg-muted)]">95–99% or $1+/$2+</div>
              </div>
              <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] px-2 py-2">
                <TrendingUp className="mx-auto h-4 w-4 mb-1 text-violet-500" />
                <div className="text-[10.5px] font-extrabold text-[var(--fg)]">4. Auto-Free</div>
                <div className="text-[9px] text-[var(--fg-muted)]">Shifts on expiry</div>
              </div>
            </div>
          </div>

          {/* Trust & Transparency Badges */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10.5px] font-semibold text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Free &amp; Sponsored Separate
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              Razorpay / Cashfree Ready
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" />
              support@degepe.com
            </span>
          </div>
        </div>

        {/* Sticky Footer CTAs */}
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/sell"
              onClick={() => closeModal()}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#EA580C] px-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95 active:scale-[0.98]"
            >
              Sell Online
            </Link>
            <Link
              href="/promote"
              onClick={() => closeModal()}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95 active:scale-[0.98]"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <span>Promote</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => closeModal()}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors active:scale-[0.98] cursor-pointer"
            >
              Explore
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--fg-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)] accent-[var(--accent)] cursor-pointer"
              />
              <span>Don&apos;t show again (until cookies cleared)</span>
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
