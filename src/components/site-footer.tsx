"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Trophy,
  ThumbsUp,
  Swords,
  Handshake,
  Rocket,
  Briefcase,
  FileBadge2,
  Users,
  Building2,
  HeartHandshake,
  Globe,
  Link2,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { AppDownloadButtons } from "@/components/app-download-buttons";

const ECOSYSTEM_LINKS = [
  { label: "Sell Products & Courses", href: "/sell" },
  { label: "Creator Studio", href: "/studio" },
  { label: "Ecosystem Hub", href: "/ecosystem" },
  { label: "Challenges", href: "/challenges" },
  { label: "Launchpad", href: "/launchpad" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Collaborations", href: "/collaborations" },
  { label: "Jobs", href: "/jobs" },
  { label: "Academy", href: "/academy" },
  { label: "Events", href: "/events" },
  { label: "Community", href: "/community" },
  { label: "AI Tools", href: "/ai-assistant" },
  { label: "Compare", href: "/compare" },
  { label: "Awards", href: "/awards" },
];

const LEGAL_ITEMS = [
  { label: "Rules", href: "/rules" },
  { label: "FAQ", href: "/faq" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Winners", href: "/winners" },
  { label: "Report Abuse", href: "/report-abuse" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const FEATURES = [
  { label: "Sell Online", desc: "Products & courses", icon: ShoppingBag, href: "/sell", color: "#EA580C", bg: "rgba(234,88,12,0.14)" },
  { label: "6 Mo · $1+", desc: "Half-Yearly sponsored", icon: Trophy, href: "/promote?arena=half-yearly&plan=HALF_YEARLY", color: "var(--accent)", bg: "var(--accent-soft)" },
  { label: "1 Yr · $2+", desc: "Yearly layout plan", icon: Rocket, href: "/promote?arena=yearly&plan=YEARLY", color: "#D97706", bg: "rgba(245,158,11,0.14)" },
  { label: "Free Votes", desc: "Separate free board", icon: ThumbsUp, href: "/leaderboard", color: "#059669", bg: "rgba(16,185,129,0.12)" },
  { label: "Battles", desc: "1v1 crowns & votes", icon: Swords, href: "/battles", color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
  { label: "Collabs", desc: "Brands & sponsors", icon: Handshake, href: "/collaborations", color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
  { label: "Jobs & Gigs", desc: "Hire or get hired", icon: Briefcase, href: "/jobs", color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
  { label: "Media Kits", desc: "Bio links & stats", icon: FileBadge2, href: "/creators", color: "#0D9488", bg: "rgba(13,148,136,0.12)" },
];

const AUDIENCES = [
  { label: "Creators & Influencers", icon: Users, color: "var(--accent)" },
  { label: "Brands & Sponsors", icon: Building2, color: "#7C3AED" },
  { label: "Agencies & Managers", icon: HeartHandshake, color: "#059669" },
  { label: "Websites, Apps & SaaS", icon: Globe, color: "#D97706" },
  { label: "Fans & Voters", icon: ThumbsUp, color: "#E11D48" },
  { label: "Founders & Freelancers", icon: Rocket, color: "#0284C7" },
];

export function SiteFooter() {
  const { ecosystem } = useEcosystemStore();
  const b = ecosystem.branding;
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGuideOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [guideOpen]);

  function openCookiePreferences() {
    window.dispatchEvent(new CustomEvent("crestrank-open-cookies"));
  }

  return (
    <>
      <footer className="mt-16 w-full border-t border-[var(--border)] bg-[var(--bg)] py-10">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 text-center space-y-4">
          {/* Desktop App Download Buttons (mobile shows inside menu toggle) */}
          <div className="hidden md:flex justify-center pb-1">
            <div className="w-full max-w-md">
              <AppDownloadButtons variant="drawer" />
            </div>
          </div>

          {/* Ecosystem Quick Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-bold text-[var(--fg)]">
            {ECOSYSTEM_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:underline transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-[var(--fg-muted)]">
            {LEGAL_ITEMS.map((item) => (
              <span key={item.href} className="inline-flex items-center gap-2.5">
                <Link href={item.href} className="hover:text-[var(--fg)] transition-colors">
                  {item.label}
                </Link>
                <span aria-hidden="true">·</span>
              </span>
            ))}
            <button
              type="button"
              onClick={openCookiePreferences}
              className="hover:text-[var(--fg)] underline-offset-2 hover:underline transition-colors cursor-pointer"
            >
              Cookie Settings
            </button>
          </div>

          <p className="mx-auto max-w-4xl text-[11px] text-[var(--fg-muted)]/85 leading-relaxed">
            Sponsored Disclosure: Leaderboard positions across Daily, Weekly, Monthly, Half-Yearly (6 mo · $1+ min), and Yearly (1 yr · $2+ min) arenas reflect confirmed paid promotional spend — never independent endorsements or guarantees of followers/earnings. Maximum #1 hold per cycle is 1 day (24h). Active sponsored channels are excluded from People&apos;s Choice — Free and automatically shift to Free once their term expires. Support: <a href="mailto:support@degepe.com" className="underline hover:text-[var(--fg)]">support@degepe.com</a>.
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]/75">{b.copyrightText}</p>
        </div>
      </footer>

      {/* Always-Visible Floating "How it works" Tab Docked Flush to Bottom (Mobile & Desktop) */}
      <button
        type="button"
        onClick={() => setGuideOpen(true)}
        aria-label="Open How it works visual guide"
        className="group fixed bottom-[56px] md:bottom-0 right-2 md:right-6 z-[95] inline-flex items-center gap-1.5 rounded-t-xl rounded-b-none border border-b-0 border-[var(--accent)]/45 bg-[var(--surface)]/95 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 text-[11px] md:text-xs font-extrabold text-[var(--fg)] shadow-[0_-4px_18px_rgba(0,0,0,0.14)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)] cursor-pointer"
      >
        <span aria-hidden="true" className="relative flex h-2 w-2">
          <span
            className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
            style={{ backgroundColor: "var(--accent)" }}
          />
          <span
            className="relative inline-flex h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
        </span>
        <Sparkles className="h-3.5 w-3.5 transition-transform group-hover:rotate-12" style={{ color: "var(--accent)" }} />
        <span>How it works</span>
      </button>

      {/* Single-Screen Zero-Scroll "How it works" Overlay (Fits BOTH Mobile & Desktop in 1 Screen!) */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How Degepe Works — Visual Guide"
          onClick={() => setGuideOpen(false)}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[#0B1221]/70 dark:bg-black/85 backdrop-blur-sm p-2 md:p-4 cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[calc(100dvh-16px)] md:h-auto max-h-[calc(100dvh-16px)] md:max-h-[92vh] w-full max-w-[1060px] flex-col justify-between overflow-hidden rounded-2xl md:rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
          >
            {/* Compact Header */}
            <div
              className="shrink-0 flex items-center justify-between gap-2 border-b border-[var(--border)] px-3.5 py-2 md:px-5 md:py-3"
              style={{
                background:
                  "linear-gradient(90deg, var(--accent-soft) 0%, var(--surface) 70%)",
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-flex h-6 w-6 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Sparkles className="h-3 w-3 md:h-3.5 md:w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] md:text-sm font-extrabold text-[var(--fg)] leading-tight truncate">
                    How Degepe Works
                  </p>
                  <p className="text-[9.5px] md:text-[11px] text-[var(--fg-muted)] leading-none mt-0.5 truncate">
                    Daily · Weekly · Monthly · Half-Yearly ($1+) · Yearly ($2+)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close guide"
                className="inline-flex h-7 w-7 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </button>
            </div>

            {/* Single-Screen Body (Zero Scroll on Mobile & Desktop) */}
            <div className="flex-1 flex flex-col justify-between gap-2 md:gap-3.5 px-3 py-2 md:p-5 overflow-hidden">
              {/* Row 1: Sponsorship Plans & Core Rules Highlight */}
              <div className="grid grid-cols-2 gap-1.5 md:gap-3">
                <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/45 p-2 md:p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] md:text-xs font-extrabold text-[var(--fg)]">6 Months (Half-Yearly)</span>
                    <span className="rounded px-1.5 py-0.5 text-[9.5px] md:text-[10px] font-extrabold text-white" style={{ backgroundColor: "var(--accent)" }}>$1+</span>
                  </div>
                  <p className="mt-0.5 text-[9px] md:text-[11px] text-[var(--fg-muted)] leading-tight">
                    Min 6-month sponsored listing. Excluded from Free board while active; <strong>auto-shifts to Free</strong> after 6 months.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 md:p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] md:text-xs font-extrabold text-[var(--fg)]">1 Year (Yearly Layout)</span>
                    <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[9.5px] md:text-[10px] font-extrabold text-white">$2+</span>
                  </div>
                  <p className="mt-0.5 text-[9px] md:text-[11px] text-[var(--fg-muted)] leading-tight">
                    Full 1-year sponsored layout. Max <strong>#1 hold is 1 day (24h)</strong> — outbiddable anytime; auto-shifts to Free after 1 yr.
                  </p>
                </div>
              </div>

              {/* Row 2: 8 Features (4x2 on Mobile, 8x1 on Desktop) */}
              <div className="space-y-1">
                <p className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                  Everything on Degepe
                </p>
                <div className="grid grid-cols-4 lg:grid-cols-8 gap-1.5 md:gap-2">
                  {FEATURES.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <Link
                        key={feat.label}
                        href={feat.href}
                        onClick={() => setGuideOpen(false)}
                        className="group rounded-lg md:rounded-xl border border-[var(--border)] bg-[var(--bg)] px-1 py-1.5 md:p-2.5 text-center transition hover:border-[var(--accent)]"
                      >
                        <span
                          className="mx-auto mb-0.5 md:mb-1 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-md md:rounded-lg"
                          style={{ backgroundColor: feat.bg, color: feat.color }}
                        >
                          <Icon className="h-3 w-3 md:h-3.5 md:w-3.5" />
                        </span>
                        <p className="text-[9px] md:text-[10.5px] font-extrabold text-[var(--fg)] leading-tight truncate">{feat.label}</p>
                        <p className="text-[9px] text-[var(--fg-muted)] leading-tight mt-0.5 hidden md:block">{feat.desc}</p>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Row 3: 4 Steps + Audience */}
              <div className="grid grid-cols-1 gap-2 md:gap-3.5 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2 md:p-3.5 space-y-1.5">
                  <p className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    How It Works in 4 Steps
                  </p>
                  <div className="grid grid-cols-4 gap-1.5 md:gap-2 text-center">
                    {[
                      { icon: Link2, n: "1. Submit", d: "Public URL only", c: "var(--accent)" },
                      { icon: ShieldCheck, n: "2. Verify", d: "Trusted badge", c: "#059669" },
                      { icon: Swords, n: "3. Sponsor", d: "$1 (6m) / $2 (1y)", c: "#E11D48" },
                      { icon: TrendingUp, n: "4. Auto-Free", d: "Shifts on expiry", c: "#7C3AED" },
                    ].map((s) => {
                      const Icon = s.icon;
                      return (
                        <div key={s.n} className="rounded-lg md:rounded-xl border border-[var(--border)] bg-[var(--surface)] px-1 py-1.5 md:p-2.5 space-y-0.5">
                          <Icon className="mx-auto h-3.5 w-3.5 md:h-4 md:w-4" style={{ color: s.c }} />
                          <p className="text-[9px] md:text-[11px] font-extrabold text-[var(--fg)] leading-tight">{s.n}</p>
                          <p className="text-[8px] md:text-[9.5px] text-[var(--fg-muted)] leading-tight">{s.d}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2 md:p-3.5 space-y-1.5">
                  <p className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    Who Is It For?
                  </p>
                  <div className="grid grid-cols-2 gap-1 md:gap-1.5">
                    {AUDIENCES.map((aud) => {
                      const Icon = aud.icon;
                      return (
                        <div
                          key={aud.label}
                          className="flex items-center gap-1.5 rounded-lg md:rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1 md:px-2.5 md:py-2 text-[9px] md:text-[10.5px] font-bold text-[var(--fg)]"
                        >
                          <Icon className="h-3 w-3 md:h-3.5 md:w-3.5 shrink-0" style={{ color: aud.color }} />
                          <span className="truncate">{aud.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 4: Compliance Badges + CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2 md:px-4 md:py-2.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-0.5 text-[9.5px] md:text-[11px] font-semibold text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Free &amp; Sponsored Separate</span>
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" style={{ color: "var(--accent)" }} /> Razorpay / Cashfree Ready</span>
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-violet-500" /> support@degepe.com</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <Link
                    href="/sell"
                    onClick={() => setGuideOpen(false)}
                    className="flex-1 sm:flex-none inline-flex h-8 md:h-9 items-center justify-center gap-1 rounded-xl border border-[#EA580C]/40 bg-[#EA580C]/10 px-2.5 md:px-3.5 text-[10.5px] md:text-xs font-bold text-[#EA580C] hover:bg-[#EA580C]/15"
                  >
                    Sell Online
                  </Link>
                  <Link
                    href="/promote"
                    onClick={() => setGuideOpen(false)}
                    className="flex-1 sm:flex-none inline-flex h-8 md:h-9 items-center justify-center gap-1 rounded-xl px-3 md:px-4 text-[10.5px] md:text-xs font-bold text-white hover:opacity-90"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Sponsor <ArrowRight className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(false)}
                    className="inline-flex h-8 md:h-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 md:px-4 text-[10.5px] md:text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    Got It
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
