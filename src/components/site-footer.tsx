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
} from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { AppDownloadButtons } from "@/components/app-download-buttons";

const ECOSYSTEM_LINKS = [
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
  { label: "Rank $1+", desc: "Sponsored top spots", icon: Trophy, href: "/promote", color: "var(--accent)", bg: "var(--accent-soft)" },
  { label: "Free Voting", desc: "100% fair community", icon: ThumbsUp, href: "/leaderboard", color: "#059669", bg: "rgba(16,185,129,0.12)" },
  { label: "Battles", desc: "1v1 crowns & prizes", icon: Swords, href: "/battles", color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
  { label: "Brand Collabs", desc: "Deals & sponsors", icon: Handshake, href: "/collaborations", color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
  { label: "Launchpad", desc: "Showcase new apps", icon: Rocket, href: "/launchpad", color: "#D97706", bg: "rgba(245,158,11,0.14)" },
  { label: "Jobs & Gigs", desc: "Hire or get hired", icon: Briefcase, href: "/jobs", color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
  { label: "Media Kits", desc: "Bio links & stats", icon: FileBadge2, href: "/creators", color: "#0D9488", bg: "rgba(13,148,136,0.12)" },
  { label: "AI Tools", desc: "Growth assistant", icon: Sparkles, href: "/ai-assistant", color: "#9333EA", bg: "rgba(147,51,234,0.12)" },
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
            Sponsored Disclosure: Leaderboard positions, display banners, and CPC Featured cards reflect paid promotional spend — never independent endorsements, guarantees of followers/earnings, or bias in free People&apos;s Choice votes, Growth Score, Creator Battles, Challenges, or Organic Discovery.
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]/75">{b.copyrightText}</p>
        </div>
      </footer>

      {/* Always-Visible Floating "How it works" Button at Bottom Right */}
      <button
        type="button"
        onClick={() => setGuideOpen(true)}
        aria-label="Open How it works visual guide"
        className="group fixed bottom-[76px] md:bottom-5 right-4 z-[95] inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/40 bg-[var(--surface)]/95 backdrop-blur-md px-4 py-2 text-xs font-extrabold text-[var(--fg)] shadow-lg transition-all hover:scale-105 hover:border-[var(--accent)] cursor-pointer"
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

      {/* Single-Screen Zero-Scroll Bento "How it works" Overlay (Scrollable only on tiny mobile heights) */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How Degepe Works — Visual Guide"
          onClick={() => setGuideOpen(false)}
          className="fixed inset-0 z-[140] flex items-end md:items-center justify-center bg-[#0B1221]/65 dark:bg-black/80 backdrop-blur-sm p-0 md:p-4 cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[94vh] md:max-h-[92vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-t-3xl md:rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl animate-in slide-in-from-bottom duration-300"
          >
            {/* Compact Header */}
            <div
              className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3"
              style={{
                background:
                  "linear-gradient(90deg, var(--accent-soft) 0%, var(--surface) 70%)",
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[var(--fg)] leading-tight truncate">
                    How Degepe Works — Complete Visual Guide
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)] hidden sm:block leading-none mt-0.5">
                    Everything you can do &amp; who this platform is built for — at a glance.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close guide"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Ultra-Compact Single-Screen Bento Grid (Fits Desktop 100% Without Scroll!) */}
            <div className="overflow-y-auto p-4 sm:p-5 space-y-3.5">
              {/* Row 1: 8 Features (Single Compact Row on Desktop) */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                  Everything You Can Do on Degepe
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                  {FEATURES.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <Link
                        key={feat.label}
                        href={feat.href}
                        onClick={() => setGuideOpen(false)}
                        className="group rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-center transition hover:border-[var(--accent)]"
                      >
                        <span
                          className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-lg transition-transform group-hover:scale-105"
                          style={{ backgroundColor: feat.bg, color: feat.color }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <p className="text-[10.5px] font-extrabold text-[var(--fg)] leading-tight">{feat.label}</p>
                        <p className="text-[9px] text-[var(--fg-muted)] leading-tight mt-0.5 hidden sm:block">{feat.desc}</p>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Row 2: Who Is It For + 4-Step Flow Side by Side */}
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
                {/* Who Is It For */}
                <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    Who Is Degepe For?
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {AUDIENCES.map((aud) => {
                      const Icon = aud.icon;
                      return (
                        <div
                          key={aud.label}
                          className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[10.5px] font-bold text-[var(--fg)]"
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: aud.color }} />
                          <span className="truncate">{aud.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4 Simple Steps */}
                <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    How It Works in 4 Simple Steps
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    {[
                      { icon: Link2, n: "1. Add Link", d: "Profile or website", c: "var(--accent)" },
                      { icon: ShieldCheck, n: "2. Verify", d: "Trusted badge", c: "#059669" },
                      { icon: Swords, n: "3. Rank / Duel", d: "Free vote or $1+", c: "#E11D48" },
                      { icon: TrendingUp, n: "4. Grow", d: "Fans & brand deals", c: "#7C3AED" },
                    ].map((s) => {
                      const Icon = s.icon;
                      return (
                        <div key={s.n} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-1">
                          <Icon className="mx-auto h-4 w-4" style={{ color: s.c }} />
                          <p className="text-[11px] font-extrabold text-[var(--fg)] leading-tight">{s.n}</p>
                          <p className="text-[9.5px] text-[var(--fg-muted)] leading-tight">{s.d}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 3: Trust Badges + Action CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-2.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> 100% Fair Free Voting</span>
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Transparent Sponsored Tags</span>
                  <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-violet-500" /> Verified Ownership</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/promote"
                    onClick={() => setGuideOpen(false)}
                    className="inline-flex h-9 items-center gap-1 rounded-xl px-4 text-xs font-bold text-white hover:opacity-90"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Promote Now <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(false)}
                    className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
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
