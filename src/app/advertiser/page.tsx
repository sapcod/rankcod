"use client";

import Link from "next/link";
import { Megaphone, MousePointerClick, Eye, ShieldCheck } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { RoleSwitcher } from "@/components/role-switcher";
import { useDemoStore } from "@/lib/demo-store";

export default function AdvertiserPanelPage() {
  return (
    <AuthGuard allowedRoles={["ADVERTISER", "ADMIN", "SUPER_ADMIN"]}>
      <AdvertiserPanelInner />
    </AuthGuard>
  );
}

function AdvertiserPanelInner() {
  const { state } = useDemoStore();

  const totalImpressions = state.ads.reduce((s, a) => s + a.impressions, 0);
  const totalClicks = state.ads.reduce((s, a) => s + a.clicks, 0);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Advertiser &amp; CPC Campaign Panel
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">Display Banners &amp; CPC Performance</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/plans" className="rounded-xl px-4 py-2 text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
            Buy CPC Pack
          </Link>
          <RoleSwitcher />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> Impressions</p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">{totalImpressions.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><MousePointerClick className="h-3.5 w-3.5" /> Valid Clicks</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>{totalClicks.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Megaphone className="h-3.5 w-3.5" /> Active Ad Slots</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">{state.ads.filter((a) => a.isActive).length}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--fg)]">Active Display Placements</h2>
        <div className="space-y-2">
          {state.ads.map((ad) => {
            const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : "0.00";
            return (
              <div key={ad.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[var(--fg)]">{ad.title}</p>
                  <p className="text-[var(--fg-muted)]">{ad.placement} · Slot #{ad.slotIndex} · {ad.badge}</p>
                </div>
                <div className="flex items-center gap-4 tabular-nums">
                  <span>{ad.impressions.toLocaleString()} imp</span>
                  <span className="font-bold">{ad.clicks.toLocaleString()} clicks</span>
                  <span className="text-emerald-600 font-bold">{ctr}% CTR</span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5 pt-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
          All paid placements are labeled Sponsored. Organic clicks, votes, and bot traffic are excluded from CPC credit deductions.
        </p>
      </div>
    </div>
  );
}
