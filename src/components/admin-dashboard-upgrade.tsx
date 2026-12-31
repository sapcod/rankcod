"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Globe,
  ShieldCheck,
  Sparkles,
  Store,
  Swords,
  Zap,
} from "lucide-react";
import { PanelBarChart } from "@/components/panel-charts";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { AEO_LAST_UPDATED } from "@/lib/aeo";

interface AdminDashboardUpgradeProps {
  pendingListings: number;
  pendingTx: number;
  activeListings: number;
  verifiedListings: number;
  totalVotes: number;
  totalBattleVotes: number;
  battleCount: number;
  bioCount: number;
  cpcCount: number;
  onJump: (tab: string) => void;
}

export function AdminDashboardUpgrade({
  pendingListings,
  pendingTx,
  activeListings,
  verifiedListings,
  totalVotes,
  totalBattleVotes,
  battleCount,
  bioCount,
  cpcCount,
  onJump,
}: AdminDashboardUpgradeProps) {
  const { ecosystem } = useEcosystemStore();
  const { studio } = useCreatorStudioStore();

  const brandDeals = ecosystem.brandDeals ?? [];
  const agencyDeals = ecosystem.agencyDeals ?? [];
  const pendingEscrow =
    brandDeals.filter((d) => d.status === "APPROVED_PAYOUT_PENDING" || d.status === "DISPUTED").length +
    agencyDeals.filter((d) => d.status === "PROOF_SUBMITTED" || d.status === "DISPUTED").length;
  const liveStoresCount = Object.values(studio?.stores ?? {}).length;
  const liveOffersCount = (studio?.offers ?? []).filter((o) => o.status === "LIVE").length;
  const studioOrdersCount = (studio?.orders ?? []).length;
  const pendingOutbox = (studio?.outboxJobs ?? []).filter((j) => j.status === "PENDING" || j.status === "FAILED").length;
  const verifiedPct =
    activeListings > 0 ? Math.min(100, Math.round((verifiedListings / activeListings) * 100)) : 0;

  const actionQueue = [
    {
      label: "Pending Listing Reviews",
      count: pendingListings,
      tab: "listings",
      desc: "Screen phishing, fake claims & policy checks",
      urgent: pendingListings > 0,
    },
    {
      label: "Pending Payments / Orders",
      count: pendingTx,
      tab: "transactions",
      desc: "Reconcile Razorpay, Stripe & manual approvals",
      urgent: pendingTx > 0,
    },
    {
      label: "Escrow & Agency Approvals",
      count: pendingEscrow,
      tab: "brand-escrow",
      desc: "Release creator payouts & resolve disputes fast",
      urgent: pendingEscrow > 0,
    },
    {
      label: "Studio Automation & Outbox",
      count: pendingOutbox,
      tab: "studio-automation",
      desc: "Queued or failed digital delivery & notification jobs",
      urgent: pendingOutbox > 0,
    },
  ];

  const totalActions = actionQueue.reduce((s, a) => s + a.count, 0);

  return (
    <div className="space-y-4">
      {/* Executive Command Strip */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1221] via-[#111c3a] to-[#143df5] p-5 sm:p-6 text-white shadow-[0_14px_34px_rgba(20,61,245,0.2)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider">
              <Zap className="h-3 w-3 text-amber-300" /> Ecosystem Control Center · 2026 Upgrade
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {totalActions > 0
                ? `${totalActions} Action Item${totalActions === 1 ? "" : "s"} Ready for Your Review`
                : "All Queues Clear — Ecosystem Running Smoothly"}
            </h2>
            <p className="text-xs text-white/80 leading-relaxed">
              Live oversight across Creator Commerce (`/sell`), Zero-Bias Battles (`/battles`), Business Escrow (`/brand`), Agency Split Ledgers (`/agency`), and 2026 SEO/AEO health.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onJump("studio")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0b1221] hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <Store className="h-3.5 w-3.5" /> Studio ({liveOffersCount} live)
            </button>
            <button
              type="button"
              onClick={() => onJump("battles")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-4 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer transition-colors"
            >
              <Swords className="h-3.5 w-3.5" /> Battles ({battleCount})
            </button>
            <button
              type="button"
              onClick={() => onJump("brand-escrow")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-4 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Escrow Ops
            </button>
          </div>
        </div>
      </div>

      {/* Action Queue + Arena Bar Chart */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-6 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                Priority Action Queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">
                Eliminate payout delays &amp; approval bottlenecks fast
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                totalActions > 0
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {totalActions} open
            </span>
          </div>

          <div className="space-y-2">
            {actionQueue.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onJump(item.tab)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-3 text-left hover:border-[#143df5]/45 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.urgent ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--fg)] truncate">
                      {item.label}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-[var(--fg-muted)] truncate">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${
                    item.urgent
                      ? "bg-amber-500 text-white"
                      : "bg-slate-200/80 dark:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--fg-muted)]"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="xl:col-span-6">
          <PanelBarChart
            title="Live Ecosystem Activity Distribution"
            subtitle="Real counts pulled directly from active platform stores"
            height={180}
            items={[
              { label: "Listings", value: activeListings, color: "#143df5" },
              { label: "Bio/Stores", value: Math.max(bioCount, liveStoresCount), color: "#6d28d9" },
              { label: "Offers", value: liveOffersCount, color: "#059669" },
              { label: "Orders", value: studioOrdersCount, color: "#d97706" },
              { label: "Battles", value: battleCount, color: "#e11d48" },
              { label: "CPC Ads", value: cpcCount, color: "#0ea5e9" },
            ]}
          />
        </div>
      </div>

      {/* Pain-Point Impact Scorecard + 2026 SEO/AEO Status */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#143df5]">
              <Sparkles className="h-3.5 w-3.5" /> Creators Helped
            </span>
            <p className="text-2xl font-black text-slate-950 dark:text-[var(--fg)] tabular-nums">
              {liveStoresCount + bioCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)] leading-snug">
              Owned hubs protecting creators from rented-land risk · {totalBattleVotes.toLocaleString("en-US")} free battle votes.
            </p>
            <button
              type="button"
              onClick={() => onJump("studio-stores")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#143df5] hover:underline cursor-pointer"
            >
              View Stores <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Briefcase className="h-3.5 w-3.5" /> Brand Trust Score
            </span>
            <p className="text-2xl font-black text-slate-950 dark:text-[var(--fg)] tabular-nums">
              {verifiedPct}%
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)] leading-snug">
              Active listings verified · {brandDeals.length} escrow-protected brand deals · {totalVotes.toLocaleString("en-US")} organic votes.
            </p>
            <button
              type="button"
              onClick={() => onJump("listings")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
            >
              Manage Verified <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              <Building2 className="h-3.5 w-3.5" /> Agency Ops Health
            </span>
            <p className="text-2xl font-black text-slate-950 dark:text-[var(--fg)] tabular-nums">
              {agencyDeals.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)] leading-snug">
              Active split-ledger agency deals with transparent commission tracking &amp; consent controls.
            </p>
            <button
              type="button"
              onClick={() => onJump("brand-escrow")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 hover:underline cursor-pointer"
            >
              Review Deals <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-[var(--fg)]">
              <Globe className="h-4 w-4 text-emerald-500" /> SEO &amp; AEO Readiness
            </span>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              {AEO_LAST_UPDATED}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {[
              { label: "llms.txt", href: "/llms.txt" },
              { label: "llms-full.txt", href: "/llms-full.txt" },
              { label: "sitemap.xml", href: "/sitemap.xml" },
              { label: "robots.txt", href: "/robots.txt" },
            ].map((doc) => (
              <Link
                key={doc.href}
                href={doc.href}
                target="_blank"
                className="flex items-center justify-between rounded-xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] px-2.5 py-2 font-bold text-slate-700 dark:text-[var(--fg-secondary)] hover:border-[#143df5]/50"
              >
                <span className="truncate">{doc.label}</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              </Link>
            ))}
          </div>
          <p className="text-[10.5px] text-slate-500 dark:text-[var(--fg-muted)]">
            AI search bots allowed (`OAI-SearchBot`, `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`). Private panels remain `noindex`.
          </p>
        </div>
      </div>
    </div>
  );
}
