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
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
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
      {/* Transparent Animated Hero */}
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

      {/* Feature Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, title: "Verified Creator Search", desc: "Filter by platform, country, category, and verified ownership badges." },
          { icon: GitCompare, title: "Side-by-Side Compare", desc: "Compare 2–4 creators across organic votes, platform reach & Growth Score." },
          { icon: ShoppingBag, title: "Fixed-Price Marketplace", desc: "Book Reels, YouTube integrations, and threads with clear deliverables." },
          { icon: ShieldCheck, title: "Clear #ad Disclosures", desc: "Every sponsored campaign enforces honest advertising disclosures." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)]" style={{ color: "var(--accent)" }}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-[var(--fg)]">{item.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Live Open Campaigns Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[var(--fg)]">Active Brand Campaigns ({ecosystem.campaigns.length})</h2>
          <Link href="/marketplace" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Browse Marketplace →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ecosystem.campaigns.map((c) => (
            <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg)]">{c.brandName} · {c.platform}</span>
                <span className="text-emerald-600">{c.status}</span>
              </div>
              <h3 className="text-base font-bold text-[var(--fg)]">{c.title}</h3>
              <p className="text-xs text-[var(--fg-muted)]">{c.objective}</p>
              <p className="text-xs font-extrabold tabular-nums pt-1" style={{ color: "var(--accent)" }}>
                Budget: ${Math.round(c.budgetCents / 100).toLocaleString()} · Due {c.deadlineLabel}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[var(--fg)]">How Brands Work on Degepe</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            "1. Create a brief with target platform, category, budget, and disclosure rules.",
            "2. Shortlist verified creators using transparent Growth Scores and Media Kits.",
            "3. Track applicants, deliverables, and invoices inside one Brand Panel.",
          ].map((step) => (
            <div key={step} className="flex items-start gap-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] p-4 font-semibold text-[var(--fg)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </section>

      <RelatedPagesStrip currentHref="/brands" />
    </div>
  );
}
