"use client";

import Link from "next/link";
import {
  Megaphone,
  MousePointerClick,
  LayoutGrid,
  ShieldCheck,
  ArrowUpRight,
  Trophy,
  Sparkles,
  CheckCircle2,
  Eye,
  Ban,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { useAuthModal } from "@/components/auth-modal";
import { useLocalAuth } from "@/lib/client-auth";
import { DEFAULT_CPC_PACKAGES } from "@/services/cpc";
import { RelatedPagesStrip } from "@/components/related-pages-strip";

export default function AdvertiseLandingPage() {
  const { openAuthModal } = useAuthModal();
  const { user } = useLocalAuth();

  function openAdvertiserPanel() {
    if (!user) {
      openAuthModal("login", "/advertiser");
      return;
    }
    window.location.assign("/advertiser");
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-10">
      {/* Transparent Animated Hero */}
      <section className="relative w-full overflow-hidden py-10 sm:py-14 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Megaphone className="h-3.5 w-3.5" /> Advertise on Degepe
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Reach Creators &amp; Audiences Transparently
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Promote your creator profile, brand, or campaign with CPC Featured placements, responsive display banners, and independent Sponsored Leaderboards — with built-in click fraud protection.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openAdvertiserPanel}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Advertiser Panel <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/promote"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Sponsor Leaderboard
            </Link>
          </div>
        </div>
      </section>

      {/* Ad Formats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: Trophy,
            title: "Sponsored Leaderboards",
            desc: "Independent Daily (max 1 day #1), Weekly, Monthly, Half-Yearly (6 mo · $1+) & Yearly (1 yr · $2+) arenas. Auto-shifts to Free after expiry.",
            href: "/promote",
            cta: "Claim Rank",
          },
          {
            icon: MousePointerClick,
            title: "Featured Creator CPC Ads",
            desc: "Pay only for validated clicks inside the Creators Discovery directory. Organic votes excluded.",
            href: "/creators",
            cta: "See Placements",
          },
          {
            icon: LayoutGrid,
            title: "Responsive Display Banners",
            desc: "High-visibility bottom banners, right sidebar slots, and inline feed placements.",
            href: "/advertiser",
            cta: "View Performance",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[var(--fg)]">{item.title}</h2>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
              </div>
              <Link href={item.href} className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
                {item.cta} →
              </Link>
            </div>
          );
        })}
      </section>

      {/* VISUAL AD PLACEMENT SHOWCASE & EXACT BANNER SIZES */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              <Sparkles className="h-3 w-3" /> Exact Banner Placements &amp; Sizes
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
              Where Your Ads Appear Across Degepe
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              All promotional banners open in a new tab and display cleanly without text overlays when images are uploaded.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
              <div className="mx-auto aspect-[2/1] w-full rounded-lg border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)]/50 flex items-center justify-center text-[10px] font-extrabold" style={{ color: "var(--accent)" }}>
                2 : 1
              </div>
              <p className="text-xs font-extrabold text-[var(--fg)]">Featured Banner</p>
              <p className="text-[10.5px] text-[var(--fg-muted)]">1200 × 600 px · Bottom</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
              <div className="mx-auto aspect-[6/5] max-w-[96px] w-full rounded-lg border border-dashed border-violet-500/60 bg-violet-500/10 flex items-center justify-center text-[10px] font-extrabold text-violet-600 dark:text-violet-300">
                6 : 5
              </div>
              <p className="text-xs font-extrabold text-[var(--fg)]">Right Sidebar</p>
              <p className="text-[10.5px] text-[var(--fg-muted)]">600 × 500 px · Sticky</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
              <div className="mx-auto aspect-[4/1] w-full rounded-lg border border-dashed border-emerald-500/60 bg-emerald-500/10 flex items-center justify-center text-[10px] font-extrabold text-[#10B981]">
                4 : 1
              </div>
              <p className="text-xs font-extrabold text-[var(--fg)]">Inline Feed</p>
              <p className="text-[10.5px] text-[var(--fg-muted)]">1200 × 300 px · Every 10</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3.5 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#10B981]">
              <ShieldCheck className="h-3 w-3" /> Click-Fraud Shield
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">Pay Only for Real Visitors</h2>
          </div>
          <ul className="space-y-2.5 text-xs text-[var(--fg)]">
            <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" /> Duplicate &amp; self-clicks automatically filtered</li>
            <li className="flex items-start gap-2"><Eye className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--accent)" }} /> Real-time impressions, valid clicks &amp; CTR tracking</li>
            <li className="flex items-start gap-2"><Ban className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" /> Bot bursts invalidated with instant credit restoration</li>
          </ul>
          <button
            type="button"
            onClick={openAdvertiserPanel}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Launch Your Ad Campaign <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* CPC Packages */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-[var(--fg)]">Featured Creator CPC Packages</h2>
          <span className="text-xs font-medium text-[var(--fg-muted)]">Valid clicks only · Zero bot billing</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DEFAULT_CPC_PACKAGES.map((pkg) => (
            <div key={pkg.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[var(--fg-muted)]">{pkg.name}</p>
                {pkg.badge && (
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                    {pkg.badge}
                  </span>
                )}
              </div>
              <p className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                ${Math.round(pkg.priceUsdCents / 100)}
              </p>
              <p className="text-xs font-bold text-emerald-600">{pkg.clickCredits.toLocaleString()} valid clicks</p>
              <p className="text-[11px] text-[var(--fg-muted)]">{pkg.description}</p>
              <button
                type="button"
                onClick={openAdvertiserPanel}
                className="mt-1 w-full rounded-xl py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Get Started
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Fraud Protection Disclosure */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-start gap-3 text-xs">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-500 mt-0.5" />
        <p className="text-[var(--fg-muted)] leading-relaxed">
          <strong className="text-[var(--fg)]">Transparency &amp; Fraud Protection:</strong> Signed impression tokens, self-click exclusion, duplicate click windows, and bot detection protect every advertiser budget. All paid placements carry a clear <strong>Sponsored</strong> label and never bias People&apos;s Choice votes, Creator Battles, or Organic Discovery.
        </p>
      </section>

      <RelatedPagesStrip currentHref="/advertise" />
    </div>
  );
}
