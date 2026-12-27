"use client";

import Link from "next/link";
import {
  Briefcase,
  Users,
  GitCompare,
  ShieldCheck,
  ShoppingBag,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  Globe2,
  BarChart3,
  CalendarDays,
  BadgeCheck,
  DollarSign,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { PlatformIcon } from "@/components/creator-media";
import { useAuthModal } from "@/components/auth-modal";
import { useLocalAuth } from "@/lib/client-auth";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { getEnabledSocialPlatformCount } from "@/services/destination-registry";

const SOCIAL_PLATFORM_COUNT = getEnabledSocialPlatformCount();

export default function BrandsLandingPage() {
  const { openAuthModal } = useAuthModal();
  const { user } = useLocalAuth();
  const { ecosystem } = useEcosystemStore();

  function openBrandPanel() {
    if (!user) {
      openAuthModal("login", "/brand");
      return;
    }
    window.location.assign("/brand");
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-10">
      {/* Unified Centered Animated Hero */}
      <section className="relative w-full overflow-hidden py-10 sm:py-14 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Briefcase className="h-3.5 w-3.5" /> For Brands &amp; Businesses
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Launch Transparent Creator Campaigns
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Discover verified creators across {SOCIAL_PLATFORM_COUNT} enabled social platforms and websites, compare Growth Scores side by side, send inquiries, and manage deliverables from one clean Brand Panel.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openBrandPanel}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Brand Panel <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/creators"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Discover Creators
            </Link>
          </div>
        </div>
      </section>

      {/* UNIQUE BENTO VISUAL INFOGRAPHIC */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Big Left Bento Card: Campaign Lifecycle SVG */}
        <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              <Sparkles className="h-3 w-3" /> End-to-End Campaign Pipeline
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--fg)]">
              From Brand Brief to Verified Results
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Every step is transparent, auditable, and backed by verified creator ownership.
            </p>
          </div>

          <svg viewBox="0 0 560 150" className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3" aria-label="Brand Campaign Pipeline">
            <line x1="65" y1="62" x2="495" y2="62" stroke="var(--border)" strokeWidth="4" strokeDasharray="6 6" />
            {[
              { x: 65, n: "01", label: "Post Brief", sub: "Goal & budget", color: "#1818F5" },
              { x: 172, n: "02", label: "Shortlist", sub: "Verified profiles", color: "#7C3AED" },
              { x: 280, n: "03", label: "Compare", sub: "Growth score", color: "#0284C7" },
              { x: 388, n: "04", label: "Launch #ad", sub: "Clear disclosure", color: "#D97706" },
              { x: 495, n: "05", label: "Measure", sub: "Clicks & ROI", color: "#10B981" },
            ].map((s) => (
              <g key={s.n}>
                <circle cx={s.x} cy="62" r="24" fill={s.color} />
                <text x={s.x} y="67" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">{s.n}</text>
                <text x={s.x} y="108" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="currentColor">{s.label}</text>
                <text x={s.x} y="124" textAnchor="middle" fontSize="9.5" fill="#64748B">{s.sub}</text>
              </g>
            ))}
          </svg>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            {[
              { val: `${SOCIAL_PLATFORM_COUNT}+`, lbl: "Platforms" },
              { val: "100%", lbl: "Verified Owners" },
              { val: "$0", lbl: "Hidden Fees" },
              { val: "#ad", lbl: "FTC/ASCI Ready" },
            ].map((stat) => (
              <div key={stat.lbl} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 px-2">
                <p className="text-lg font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>{stat.val}</p>
                <p className="text-[10px] font-bold text-[var(--fg-muted)]">{stat.lbl}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Bento Card: Degepe vs Traditional Outreach */}
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[var(--fg)]">Why Brands Choose Degepe</h2>
            <BarChart3 className="h-5 w-5" style={{ color: "var(--accent)" }} />
          </div>
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-12 pb-2 border-b border-[var(--border)] text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              <span className="col-span-6">Capability</span>
              <span className="col-span-3 text-center text-[#10B981]">Degepe</span>
              <span className="col-span-3 text-center">Manual DM</span>
            </div>
            {[
              "Verified Profile Ownership",
              "Side-by-Side Growth Scores",
              "Transparent Fixed-Price Gigs",
              "Enforced #sponsored Disclosure",
              "Multi-Currency Checkout",
            ].map((cap) => (
              <div key={cap} className="grid grid-cols-12 items-center py-2 border-b border-[var(--border)]/60 last:border-0">
                <span className="col-span-6 font-semibold text-[var(--fg)]">{cap}</span>
                <span className="col-span-3 flex justify-center">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                </span>
                <span className="col-span-3 flex justify-center">
                  <XCircle className="h-4 w-4 text-rose-500/70" />
                </span>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-[var(--accent-soft)]/50 px-3.5 py-2.5 text-[11px] font-semibold text-[var(--fg)] flex items-center gap-2">
            <Globe2 className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
            Inquiry-only workflow active — connect directly with verified creators worldwide.
          </div>
        </div>
      </section>

      {/* Live Capabilities Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, title: "Verified Creator Search", desc: "Filter by platform, country, category, and verified ownership badges.", color: "var(--accent)", bg: "var(--accent-soft)" },
          { icon: GitCompare, title: "Side-by-Side Compare", desc: "Compare 2–4 creators across organic votes, platform reach & Growth Score.", color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
          { icon: ShoppingBag, title: "Fixed-Price Marketplace", desc: "Book Reels, YouTube integrations, and threads with clear deliverables.", color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
          { icon: ShieldCheck, title: "Clear #ad Disclosures", desc: "Every sponsored campaign enforces honest advertising disclosures.", color: "#059669", bg: "rgba(16,185,129,0.12)" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-sm"
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                style={{ backgroundColor: item.bg, color: item.color }}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-extrabold text-[var(--fg)]">{item.title}</h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* PROFESSIONAL ACTIVE BRAND CAMPAIGNS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Live Opportunities
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Active Brand Campaigns ({ecosystem.campaigns.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Verified creator briefs with clear budgets, deadlines, and transparent #sponsored disclosures.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:border-[var(--accent)] transition"
            style={{ color: "var(--accent)" }}
          >
            Browse Marketplace <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ecosystem.campaigns.map((c, idx) => {
            const bannerImg =
              c.title.toLowerCase().includes("audio") || idx % 2 === 0
                ? "/campaigns/audio-upgrade.jpg"
                : "/campaigns/filmmaker-reels.jpg";
            const initials = c.brandName
              .split(/\s+/)
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <article
                key={c.id}
                className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-md"
              >
                {/* Bespoke 16:9 Campaign Banner Image (clean, uncropped, no text covering photo) */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[#0B1221]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerImg}
                    alt={c.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                {/* Card Body */}
                <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col">
                  {/* Brand Row + Status */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white shadow-xs"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[var(--fg)] flex items-center gap-1">
                          {c.brandName}
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                        </p>
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                          <PlatformIcon platform={c.platform} sizePx={13} className="rounded-sm" />
                          <span>{c.platform} Campaign</span>
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-[#10B981]">
                      ● {c.status}
                    </span>
                  </div>

                  {/* Title & Objective */}
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-extrabold text-[var(--fg)] leading-snug">
                      {c.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[var(--fg-muted)] leading-relaxed">
                      {c.objective}
                    </p>
                  </div>

                  {/* Compliance & Deliverable Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fg)]">
                      #sponsored
                    </span>
                    <span className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fg)]">
                      Verified Creators
                    </span>
                    <span className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fg)]">
                      Direct Inquiry
                    </span>
                  </div>

                  {/* Budget, Deadline & CTA */}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span
                        className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-extrabold tabular-nums"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                        {Math.round(c.budgetCents / 100).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--fg-muted)]">
                        <CalendarDays className="h-3.5 w-3.5" /> Due {c.deadlineLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={openBrandPanel}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      View &amp; Apply <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Launch Your Campaign Strip */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-[var(--border)] p-6 sm:p-7"
          style={{
            background:
              "linear-gradient(100deg, var(--accent-soft) 0%, var(--surface) 72%)",
          }}
        >
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-lg font-extrabold text-[var(--fg)]">
              Want to Launch Your Own Brand Campaign?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] max-w-xl">
              Publish a verified brief in 60 seconds, shortlist creators across {SOCIAL_PLATFORM_COUNT}+ platforms, and manage deliverables from one dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={openBrandPanel}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-6 text-xs font-bold text-white shadow-xs hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Launch Campaign Now <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <RelatedPagesStrip currentHref="/brands" />
    </div>
  );
}
