"use client";

import Link from "next/link";
import {
  Building2,
  UserCheck,
  BarChart3,
  DollarSign,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { useAuthModal } from "@/components/auth-modal";
import { useLocalAuth } from "@/lib/client-auth";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { RelatedPagesStrip } from "@/components/related-pages-strip";

export default function AgenciesLandingPage() {
  const { openAuthModal } = useAuthModal();
  const { user } = useLocalAuth();
  const { ecosystem } = useEcosystemStore();

  function openAgencyPanel() {
    if (!user) {
      openAuthModal("login", "/agency");
      return;
    }
    window.location.assign("/agency");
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
            <Building2 className="h-3.5 w-3.5" /> For Talent &amp; Marketing Agencies
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Manage Every Creator Roster in One Hub
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Invite creators with explicit consent controls, coordinate client brand campaigns, compare roster performance, and track transparent commission splits.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openAgencyPanel}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Agency Panel <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/compare"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Compare Roster
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: UserCheck, title: "Consent-First Rosters", desc: "Agencies never take control of creator accounts without explicit approval." },
          { icon: BarChart3, title: "Consolidated Metrics", desc: "Track Growth Scores, votes, and battle performance across your roster." },
          { icon: DollarSign, title: "Clear Commission Splits", desc: "Configure per-creator agency & creator revenue shares transparently." },
          { icon: ShieldCheck, title: "Brand-Ready Media Kits", desc: "Share clean, printable media kits directly with brand decision makers." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-[var(--fg)]">{item.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Agency Workflow */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[var(--fg)]">Built for Global Creator Agencies</h2>
          <span className="text-xs font-bold text-[var(--fg-muted)]">
            {ecosystem.agencyRoster.length} sample roster slots active
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            "Invite creators by handle & platform; status stays Pending until creator authorizes.",
            "Match authorized creators to open Brand Campaigns with clear deliverables.",
            "Review transparent agency vs creator commission splits before settlement.",
          ].map((step) => (
            <div key={step} className="flex items-start gap-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] p-4 font-semibold text-[var(--fg)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </section>

      <RelatedPagesStrip currentHref="/agencies" />
    </div>
  );
}
