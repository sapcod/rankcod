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
  { label: "Creators & Coaches", desc: "Sell courses, PDFs & rank", icon: Users },
  { label: "Brands & Sponsors", desc: "Discover verified talent", icon: Building2 },
  { label: "Agencies & Managers", desc: "Multi-creator stores (1% fee)", icon: HeartHandshake },
  { label: "Websites, Apps & SaaS", desc: "Drive global traffic from $1+", icon: Globe },
  { label: "Fans & Voters", desc: "Vote 100% free & fair daily", icon: ThumbsUp },
  { label: "Founders & Sellers", desc: "Coupons, checkout & receipts", icon: Rocket },
];

const PLATFORM_FEATURES = [
  { label: "Sell Online", desc: "Products & courses", icon: ShoppingBag, href: "/sell" },
  { label: "3 Mo · $1+", desc: "3 Months sponsored", icon: Trophy, href: "/promote?arena=3-months&plan=QUARTERLY" },
  { label: "Monthly", desc: "Monthly leaderboard", icon: Rocket, href: "/promote?arena=monthly&plan=QUARTERLY" },
  { label: "Free Voting", desc: "Separate free board", icon: ThumbsUp, href: "/leaderboard" },
  { label: "Battles", desc: "1v1 crowns & votes", icon: Swords, href: "/battles" },
  { label: "Brand Collabs", desc: "Deals & sponsorships", icon: Handshake, href: "/collaborations" },
  { label: "Jobs & Gigs", desc: "Hire or get hired", icon: Briefcase, href: "/jobs" },
  { label: "Media Kits", desc: "Bio links & stats", icon: FileBadge2, href: "/creators" },
];

const HOW_IT_WORKS_STEPS = [
  { title: "1. Add / Upload", desc: "URL, PDF or course", icon: Link2 },
  { title: "2. Verify", desc: "Real ownership check", icon: ShieldCheck },
  { title: "3. Sell / Sponsor", desc: "95–99% or $1+/$2+", icon: ShoppingBag },
  { title: "4. Auto-Free", desc: "Shifts on expiry", icon: TrendingUp },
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
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0B1221]/65 dark:bg-black/80 backdrop-blur-sm p-2 sm:p-3 max-lg:[@media(max-height:740px)]:p-1.5 cr-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[95dvh] max-lg:[@media(max-height:740px)]:max-h-[97dvh] w-full max-w-[540px] lg:max-w-[1040px] flex-col overflow-hidden rounded-2xl sm:rounded-3xl border bg-[var(--surface)] shadow-2xl cr-modal-pop"
        style={{
          borderColor: "color-mix(in srgb, var(--accent) 28%, var(--border))",
          boxShadow: "0 24px 60px -20px color-mix(in srgb, var(--accent) 25%, rgba(11,18,33,0.45))",
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => closeModal(false)}
          aria-label="Close welcome guide"
          className="absolute right-2 top-2 sm:right-3 sm:top-3 z-10 inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] backdrop-blur transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>

        {/* Visual Header */}
        <div
          className="relative shrink-0 border-b border-[var(--border)] px-3 pt-2.5 pb-2 max-lg:[@media(max-height:740px)]:pt-2 max-lg:[@media(max-height:740px)]:pb-1.5 sm:px-5 sm:pt-4 sm:pb-3 lg:px-6 lg:py-3 text-center"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--accent) 18%, transparent) 0%, transparent 74%), var(--surface-muted)",
          }}
        >
          <div className="flex flex-col items-center gap-0.5 sm:gap-1">
            <BrandLogo heightClass="h-6 max-lg:[@media(max-height:740px)]:h-5 sm:h-7" />
            <h2
              id="welcome-guide-title"
              className="px-6 max-lg:[@media(max-height:740px)]:px-5 text-[14px] max-lg:[@media(max-height:740px)]:text-[13px] sm:text-xl font-extrabold tracking-tight text-[var(--fg)] leading-tight"
            >
              Global Creator &amp; Brand Growth Ecosystem
            </h2>
            <p className="text-[10px] max-lg:[@media(max-height:740px)]:text-[9px] max-lg:[@media(max-height:740px)]:leading-[1.2] sm:text-xs text-[var(--fg-muted)] leading-snug max-w-[440px] lg:max-w-[780px]">
              Sell <strong className="text-[var(--fg)]">digital products &amp; courses</strong> from your bio store, or sponsor profiles for <strong className="text-[var(--fg)]">3 months ($1+)</strong> across 3 Months, Monthly, Weekly &amp; Daily boards. Expired sponsorships auto-shift to People&apos;s Choice — Free.
            </p>
          </div>
        </div>

        {/* Visual Guide Body (full info fits on mobile & laptop screens without scrolling) */}
        <div className="overflow-y-auto px-2.5 py-2 max-lg:[@media(max-height:740px)]:px-2 max-lg:[@media(max-height:740px)]:py-1.5 sm:px-5 sm:py-3 lg:px-6 lg:py-3 space-y-2 max-lg:[@media(max-height:740px)]:space-y-1.5 sm:space-y-2.5">
          {/* Core 3 Highlights Strip (live theme colors) */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-left">
            <Link
              href="/sell"
              onClick={() => closeModal()}
              className="rounded-xl border px-2 py-1.5 max-lg:[@media(max-height:740px)]:px-1.5 max-lg:[@media(max-height:740px)]:py-1 sm:px-3 sm:py-2 lg:px-3.5 transition hover:border-[var(--accent)] lg:flex lg:items-center lg:justify-between lg:gap-2"
              style={{
                borderColor: "color-mix(in srgb, var(--accent) 32%, var(--border))",
                backgroundColor: "var(--surface-tint-1)",
              }}
            >
              <div className="min-w-0">
                <div className="text-[8.5px] sm:text-[10px] font-extrabold leading-tight" style={{ color: "var(--accent)" }}>
                  SELL ONLINE
                </div>
                <div className="text-[9.5px] sm:text-[11px] lg:text-xs font-extrabold text-[var(--fg)] leading-tight mt-0.5">
                  PDFs &amp; Courses
                </div>
              </div>
              <div className="text-[8px] sm:text-[9.5px] lg:text-[10px] text-[var(--fg-muted)] leading-tight mt-0.5 lg:mt-0 lg:text-right">
                5%–1% fee · Free start
              </div>
            </Link>
            <Link
              href="/promote?arena=3-months&plan=QUARTERLY"
              onClick={() => closeModal()}
              className="rounded-xl border px-2 py-1.5 max-lg:[@media(max-height:740px)]:px-1.5 max-lg:[@media(max-height:740px)]:py-1 sm:px-3 sm:py-2 lg:px-3.5 transition hover:border-[var(--accent)] lg:flex lg:items-center lg:justify-between lg:gap-2"
              style={{
                borderColor: "color-mix(in srgb, var(--accent) 55%, var(--border))",
                backgroundColor: "color-mix(in srgb, var(--accent) 12%, var(--surface))",
              }}
            >
              <div className="min-w-0">
                <div className="text-[8.5px] sm:text-[10px] font-extrabold leading-tight" style={{ color: "var(--accent)" }}>
                  3 MO DEFAULT
                </div>
                <div className="text-[9.5px] sm:text-[11px] lg:text-xs font-extrabold text-[var(--fg)] leading-tight mt-0.5">
                  $1+ Sponsored
                </div>
              </div>
              <div className="text-[8px] sm:text-[9.5px] lg:text-[10px] text-[var(--fg-muted)] leading-tight mt-0.5 lg:mt-0 lg:text-right">
                Auto-shifts to Free
              </div>
            </Link>
            <Link
              href="/promote?arena=monthly&plan=QUARTERLY"
              onClick={() => closeModal()}
              className="rounded-xl border px-2 py-1.5 max-lg:[@media(max-height:740px)]:px-1.5 max-lg:[@media(max-height:740px)]:py-1 sm:px-3 sm:py-2 lg:px-3.5 transition hover:border-[var(--accent)] lg:flex lg:items-center lg:justify-between lg:gap-2"
              style={{
                borderColor: "color-mix(in srgb, var(--accent) 26%, var(--border))",
                backgroundColor: "var(--surface-muted)",
              }}
            >
              <div className="min-w-0">
                <div className="text-[8.5px] sm:text-[10px] font-extrabold leading-tight" style={{ color: "var(--accent)" }}>
                  4 ARENAS
                </div>
                <div className="text-[9.5px] sm:text-[11px] lg:text-xs font-extrabold text-[var(--fg)] leading-tight mt-0.5">
                  Daily → 3 Months
                </div>
              </div>
              <div className="text-[8px] sm:text-[9.5px] lg:text-[10px] text-[var(--fg-muted)] leading-tight mt-0.5 lg:mt-0 lg:text-right">
                Max #1 hold: 1 day
              </div>
            </Link>
          </div>

          {/* 2-Column Main Grid on Laptop (fits all features & audiences side-by-side) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 max-lg:[@media(max-height:740px)]:gap-1.5 sm:gap-3 lg:gap-4 items-stretch">
            {/* Section 1: What you can do on Degepe */}
            <div className="lg:col-span-7 flex flex-col space-y-1 sm:space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[9.5px] max-lg:[@media(max-height:740px)]:text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                  <Megaphone className="h-3 w-3 sm:h-3.5 sm:w-3.5" style={{ color: "var(--accent)" }} />
                  What You Can Do Here
                </span>
                <span className="text-[8.5px] sm:text-[10px] font-semibold text-[var(--fg-muted)]">
                  Tap any card to open
                </span>
              </div>
              <div className="grid flex-1 grid-cols-4 gap-1.5 max-lg:[@media(max-height:740px)]:gap-1 sm:gap-2">
                {PLATFORM_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <Link
                      key={feat.label}
                      href={feat.href}
                      onClick={() => closeModal()}
                      className="group flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-1 py-1.5 max-lg:[@media(max-height:740px)]:py-1 sm:p-2 text-center transition hover:border-[var(--accent)] hover:shadow-sm"
                    >
                      <span
                        className="mx-auto mb-0.5 sm:mb-1 flex h-6 w-6 max-lg:[@media(max-height:740px)]:h-5 max-lg:[@media(max-height:740px)]:w-5 sm:h-7 sm:w-7 items-center justify-center rounded-lg sm:rounded-xl border transition-transform group-hover:scale-105"
                        style={{
                          backgroundColor: "var(--surface-tint-1)",
                          color: "var(--accent)",
                          borderColor: "color-mix(in srgb, var(--accent) 18%, transparent)",
                        }}
                      >
                        <Icon className="h-3.5 w-3.5 max-lg:[@media(max-height:740px)]:h-3 max-lg:[@media(max-height:740px)]:w-3" />
                      </span>
                      <div className="text-[9px] max-lg:[@media(max-height:740px)]:text-[8.5px] sm:text-[11px] font-extrabold text-[var(--fg)] leading-tight">
                        {feat.label}
                      </div>
                      <div className="text-[7.5px] max-lg:[@media(max-height:740px)]:leading-[1.1] sm:text-[9.5px] text-[var(--fg-muted)] leading-tight mt-0.5">
                        {feat.desc}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Who is Degepe for? */}
            <div className="lg:col-span-5 flex flex-col space-y-1 sm:space-y-1.5">
              <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[9.5px] max-lg:[@media(max-height:740px)]:text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5" style={{ color: "var(--accent)" }} />
                Who Is This Website For?
              </span>
              <div className="grid flex-1 grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5 max-lg:[@media(max-height:740px)]:gap-1 sm:gap-2">
                {AUDIENCE_LIST.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-1.5 sm:gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-1.5 py-1.5 max-lg:[@media(max-height:740px)]:py-1 sm:px-2.5 sm:py-1.5"
                    >
                      <span
                        className="flex h-6 w-6 max-lg:[@media(max-height:740px)]:h-5 max-lg:[@media(max-height:740px)]:w-5 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          backgroundColor: "var(--surface-tint-1)",
                          color: "var(--accent)",
                          borderColor: "color-mix(in srgb, var(--accent) 18%, transparent)",
                        }}
                      >
                        <Icon className="h-3 w-3 max-lg:[@media(max-height:740px)]:h-2.5 max-lg:[@media(max-height:740px)]:w-2.5 sm:h-3.5 sm:w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[9.5px] max-lg:[@media(max-height:740px)]:text-[8.5px] sm:text-[11px] font-bold text-[var(--fg)] leading-tight">
                          {item.label}
                        </div>
                        <div className="text-[7.5px] max-lg:[@media(max-height:740px)]:leading-[1.1] sm:text-[9.5px] text-[var(--fg-muted)] leading-tight mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 3: How It Works (4-step visual flow) */}
          <div className="rounded-xl sm:rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/70 p-1.5 max-lg:[@media(max-height:740px)]:p-1 sm:px-3 sm:py-2 space-y-1 sm:space-y-1.5">
            <div className="text-[8.5px] max-lg:[@media(max-height:740px)]:text-[8px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)] text-center">
              How It Works in 4 Simple Steps
            </div>
            <div className="grid grid-cols-4 gap-1 sm:gap-2 text-center">
              {HOW_IT_WORKS_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="rounded-lg sm:rounded-xl bg-[var(--surface)] border border-[var(--border)] px-1 py-1.5 max-lg:[@media(max-height:740px)]:py-1 sm:px-2 sm:py-1.5 lg:flex lg:items-center lg:justify-center lg:gap-2 lg:text-left"
                  >
                    <Icon
                      className="mx-auto lg:mx-0 h-3.5 w-3.5 max-lg:[@media(max-height:740px)]:h-3 max-lg:[@media(max-height:740px)]:w-3 sm:h-4 sm:w-4 mb-0.5 lg:mb-0 shrink-0"
                      style={{ color: "var(--accent)" }}
                    />
                    <div className="min-w-0">
                      <div className="text-[8.5px] max-lg:[@media(max-height:740px)]:text-[8px] sm:text-[10.5px] font-extrabold text-[var(--fg)] leading-tight">
                        {step.title}
                      </div>
                      <div className="text-[7.5px] max-lg:[@media(max-height:740px)]:leading-[1.1] sm:text-[9px] text-[var(--fg-muted)] leading-tight">
                        {step.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trust & Transparency Badges */}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 max-lg:[@media(max-height:740px)]:gap-x-2 sm:gap-x-4 gap-y-0.5 text-[8.5px] max-lg:[@media(max-height:740px)]:text-[8px] sm:text-[10.5px] font-semibold text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 max-lg:[@media(max-height:740px)]:h-2.5 max-lg:[@media(max-height:740px)]:w-2.5 sm:h-3.5 sm:w-3.5" style={{ color: "var(--accent)" }} />
              Free &amp; Sponsored Separate
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 max-lg:[@media(max-height:740px)]:h-2.5 max-lg:[@media(max-height:740px)]:w-2.5 sm:h-3.5 sm:w-3.5" style={{ color: "var(--accent)" }} />
              Razorpay / Cashfree Ready
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 max-lg:[@media(max-height:740px)]:h-2.5 max-lg:[@media(max-height:740px)]:w-2.5 sm:h-3.5 sm:w-3.5" style={{ color: "var(--accent)" }} />
              support@degepe.com
            </span>
          </div>
        </div>

        {/* Sticky Footer CTAs (live theme matched) */}
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 max-lg:[@media(max-height:740px)]:py-1.5 sm:px-5 sm:py-2.5 lg:px-6 space-y-1.5 max-lg:[@media(max-height:740px)]:space-y-1 sm:space-y-2">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <Link
              href="/sell"
              onClick={() => closeModal()}
              className="inline-flex h-8.5 max-lg:[@media(max-height:740px)]:h-8 sm:h-9.5 items-center justify-center gap-1 rounded-xl border px-2 text-[11px] sm:text-xs font-bold text-[var(--fg)] shadow-xs transition hover:border-[var(--accent)] active:scale-[0.98]"
              style={{
                backgroundColor: "var(--surface-tint-1)",
                borderColor: "color-mix(in srgb, var(--accent) 45%, var(--border))",
              }}
            >
              Sell Online
            </Link>
            <Link
              href="/promote"
              onClick={() => closeModal()}
              className="inline-flex h-8.5 max-lg:[@media(max-height:740px)]:h-8 sm:h-9.5 items-center justify-center gap-1 rounded-xl px-2 text-[11px] sm:text-xs font-bold text-white transition hover:opacity-95 active:scale-[0.98]"
              style={{
                backgroundColor: "var(--accent)",
                boxShadow: "0 6px 16px -6px var(--accent)",
              }}
            >
              <span>Promote</span>
              <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => closeModal()}
              className="inline-flex h-8.5 max-lg:[@media(max-height:740px)]:h-8 sm:h-9.5 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-[11px] sm:text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors active:scale-[0.98] cursor-pointer"
            >
              Explore
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[9.5px] max-lg:[@media(max-height:740px)]:text-[9px] sm:text-[11px] font-medium text-[var(--fg-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="h-3 w-3 sm:h-3.5 sm:w-3.5 rounded border-[var(--border)] accent-[var(--accent)] cursor-pointer"
              />
              <span>Don&apos;t show again (until cookies cleared)</span>
            </label>
            <button
              type="button"
              onClick={() => closeModal(true)}
              className="text-[9.5px] max-lg:[@media(max-height:740px)]:text-[9px] sm:text-[11px] font-bold hover:underline cursor-pointer shrink-0"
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
