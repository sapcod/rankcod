"use client";

import Link from "next/link";
import {
  Megaphone,
  MousePointerClick,
  LayoutGrid,
  ShieldCheck,
  ArrowUpRight,
  Trophy,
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
            desc: "Independent Daily, Weekly, Monthly & All-Time paid promotion arenas starting at $1 USD.",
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
