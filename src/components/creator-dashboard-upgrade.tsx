"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Swords,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { PanelBarChart } from "@/components/panel-charts";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { useEngagementStore } from "@/lib/engagement-store";

interface CreatorDashboardUpgradeProps {
  displayName: string;
  bioHandle?: string;
  planName: string;
  feePct: number;
  totalVotesReceived: number;
  totalBioClicks: number;
  digitalProductsCount: number;
  coursesCount: number;
  listingsCount: number;
  onJump: (tab: string) => void;
}

export function CreatorDashboardUpgrade({
  displayName,
  bioHandle,
  planName,
  feePct,
  totalVotesReceived,
  totalBioClicks,
  digitalProductsCount,
  coursesCount,
  listingsCount,
  onJump,
}: CreatorDashboardUpgradeProps) {
  const { studio } = useCreatorStudioStore();
  const { engagement } = useEngagementStore();
  const [copied, setCopied] = useState(false);

  const ordersCount = (studio?.orders ?? []).length;
  const liveBattlesCount = engagement.battles.filter((b) => (b.status ?? "LIVE") === "LIVE").length;
  const bioUrl = bioHandle ? `/bio/${encodeURIComponent(bioHandle)}` : "/studio";

  function copyBioLink() {
    const full =
      typeof window !== "undefined" ? `${window.location.origin}${bioUrl}` : bioUrl;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(full).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Real creator pain-point rescue cards mapped straight to in-panel actions
  const rescueCards = [
    {
      problem: "Visibility Squeeze",
      solution: `${liveBattlesCount} live free battles + People's Choice`,
      cta: "Enter Arena",
      href: "/battles",
      icon: Swords,
      tone: "text-rose-500 bg-rose-500/10",
    },
    {
      problem: "Income Volatility",
      solution: `Keep ${100 - feePct}% on digital sales (${planName})`,
      cta: "New Product",
      tab: "digital-products",
      icon: Wallet,
      tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
    },
    {
      problem: "Rented Land Risk",
      solution: bioHandle ? `Owned hub /bio/${bioHandle}` : "Claim permanent /bio/handle",
      cta: "Edit Store",
      tab: "bio",
      icon: Store,
      tone: "text-[#143df5] dark:text-[#86a8ff] bg-[#143df5]/10",
    },
    {
      problem: "Admin & Burnout",
      solution: "1-click Media Kit, AutoDM & AI Drafts",
      cta: "Open AI Tools",
      href: "/ai-assistant",
      icon: HeartPulse,
      tone: "text-violet-600 dark:text-violet-400 bg-violet-500/10",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Attractive Creator Welcome Command Strip */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#143df5] p-5 sm:p-6 text-white shadow-[0_14px_34px_rgba(20,61,245,0.22)]">
        <div className="pointer-events-none absolute -right-14 -bottom-14 h-52 w-52 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider">
              <Sparkles className="h-3 w-3 text-amber-300" /> Creator Command Center · {100 - feePct}% Net Share
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight truncate">
              Welcome back, {displayName.split(" ")[0]} 👋
            </h2>
            <p className="text-xs text-white/80 max-w-2xl leading-relaxed">
              Everything you need to beat low organic reach, own your audience list, launch digital products &amp; courses, and avoid burnout — in one fast workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {bioHandle && (
              <button
                type="button"
                onClick={copyBioLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
              >
                {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied!" : `/bio/${bioHandle}`}
              </button>
            )}
            <Link
              href={bioUrl}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0b1221] hover:bg-slate-100"
            >
              View Live Store <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => onJump("digital-products")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-400 cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> + Add Product
            </button>
            <button
              type="button"
              onClick={() => onJump("courses")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-4 py-2 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              <GraduationCap className="h-3.5 w-3.5" /> + Course
            </button>
          </div>
        </div>
      </div>

      {/* 4 Pain-Point Rescue Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {rescueCards.map((card) => {
          const Icon = card.icon;
          const inner = (
            <div className="h-full flex flex-col justify-between rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/45 transition-colors space-y-2.5">
              <div className="flex items-start gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-[var(--fg-muted)]">
                    Solves: {card.problem}
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--fg)] leading-snug mt-0.5">
                    {card.solution}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#143df5] dark:text-[#86a8ff]">
                {card.cta} <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          );

          return card.href ? (
            <Link key={card.problem} href={card.href} className="block h-full">
              {inner}
            </Link>
          ) : (
            <button
              key={card.problem}
              type="button"
              onClick={() => card.tab && onJump(card.tab)}
              className="block h-full w-full text-left cursor-pointer"
            >
              {inner}
            </button>
          );
        })}
      </div>

      {/* Real Portfolio Activity Bar Chart + Escrow & Trust Callout */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <PanelBarChart
            title="Your Creator Asset Snapshot"
            subtitle="Live breakdown across channels, products, courses, orders & community votes"
            height={165}
            items={[
              { label: "Channels", value: listingsCount, color: "#143df5" },
              { label: "Products", value: digitalProductsCount, color: "#6d28d9" },
              { label: "Courses", value: coursesCount, color: "#059669" },
              { label: "Orders", value: ordersCount, color: "#d97706" },
              { label: "Bio Clicks", value: totalBioClicks, color: "#0ea5e9" },
              { label: "Free Votes", value: totalVotesReceived, color: "#e11d48" },
            ]}
          />
        </div>

        <div className="xl:col-span-4 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Protected Creator Rights
            </span>
            <h3 className="text-base font-extrabold text-slate-950 dark:text-[var(--fg)]">
              No Password Risk. Zero Hidden Splits.
            </h3>
            <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)] leading-relaxed">
              Your social channels stay verified without sharing passwords. Agency access requires explicit consent, and brand deals stay escrow-backed.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onJump("brands")}
              className="rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] px-3 py-2 text-[11px] font-bold text-slate-800 dark:text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer"
            >
              Brand Deals
            </button>
            <button
              type="button"
              onClick={() => onJump("studio-payments")}
              className="rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] px-3 py-2 text-[11px] font-bold text-slate-800 dark:text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer"
            >
              Payouts &amp; Links
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
