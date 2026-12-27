"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  UserCheck,
  BarChart3,
  DollarSign,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  FileBadge2,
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
  const [agencyCut, setAgencyCut] = useState(15);

  const sampleDeal = 2000;
  const agencyEarnings = Math.round((sampleDeal * agencyCut) / 100);
  const creatorEarnings = sampleDeal - agencyEarnings;

  function openAgencyPanel() {
    if (!user) {
      openAuthModal("login", "/agency");
      return;
    }
    window.location.assign("/agency");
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

      {/* UNIQUE BENTO VISUAL: Interactive Commission Split Simulator + Consent Flow */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Bento: Interactive Commission Split Visualizer */}
        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-300">
                <DollarSign className="h-3 w-3" /> Transparent Split Simulator
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
                Preview Agency vs Creator Share
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Example based on a <strong className="text-[var(--fg)]">$2,000</strong> brand campaign deal.
              </p>
            </div>
            <span className="rounded-xl bg-[var(--bg)] border border-[var(--border)] px-3 py-1.5 text-sm font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
              {agencyCut}% Fee
            </span>
          </div>

          <input
            type="range"
            min={5}
            max={35}
            value={agencyCut}
            onChange={(e) => setAgencyCut(Number(e.target.value))}
            aria-label="Agency commission percentage"
            className="w-full accent-[var(--accent)] cursor-pointer"
          />

          <div className="space-y-2">
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div className="h-full bg-[#10B981] transition-all" style={{ width: `${100 - agencyCut}%` }} />
              <div className="h-full transition-all" style={{ width: `${agencyCut}%`, backgroundColor: "var(--accent)" }} />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                <p className="text-[10.5px] font-bold text-[#10B981]">Creator Share ({100 - agencyCut}%)</p>
                <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">${creatorEarnings.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/35 p-3.5">
                <p className="text-[10.5px] font-bold" style={{ color: "var(--accent)" }}>Agency Share ({agencyCut}%)</p>
                <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">${agencyEarnings.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Bento: Consent-First Roster Diagram */}
        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              <Sparkles className="h-3 w-3" /> Consent-First Onboarding
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
              Zero Unauthorized Account Takeovers
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Every creator stays pending until they explicitly authorize your agency.
            </p>
          </div>

          <svg viewBox="0 0 460 130" className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3" aria-label="Consent-First Roster Flow">
            <line x1="60" y1="54" x2="400" y2="54" stroke="var(--border)" strokeWidth="3.5" strokeDasharray="5 5" />
            {[
              { x: 60, n: "1", title: "Invite", sub: "By handle", color: "#1818F5" },
              { x: 175, n: "2", title: "Pending", sub: "Safe hold", color: "#D97706" },
              { x: 290, n: "3", title: "Opt-In", sub: "Creator OK", color: "#7C3AED" },
              { x: 400, n: "4", title: "Active", sub: "Pitch deals", color: "#10B981" },
            ].map((s) => (
              <g key={s.n}>
                <circle cx={s.x} cy="54" r="22" fill={s.color} />
                <text x={s.x} y="59" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFFFFF">{s.n}</text>
                <text x={s.x} y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">{s.title}</text>
                <text x={s.x} y="112" textAnchor="middle" fontSize="9" fill="#64748B">{s.sub}</text>
              </g>
            ))}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
              <FileBadge2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
              {ecosystem.agencyRoster.length} active roster slots ready
            </span>
            <Link href="/media-kit/novapulse-ai" className="font-bold hover:underline" style={{ color: "var(--accent)" }}>
              Preview Media Kit →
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

      <RelatedPagesStrip currentHref="/agencies" />
    </div>
  );
}
