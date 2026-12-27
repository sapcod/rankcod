"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Megaphone,
  MousePointerClick,
  Eye,
  ShieldCheck,
  Package,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { useDemoStore } from "@/lib/demo-store";
import { DEFAULT_CPC_PACKAGES } from "@/services/cpc";

type AdsTab = "overview" | "placements" | "packages" | "fraud";

export default function AdvertiserPanelPage() {
  return (
    <AuthGuard allowedRoles={["ADVERTISER", "ADMIN", "SUPER_ADMIN"]}>
      <AdvertiserPanelInner />
    </AuthGuard>
  );
}

function AdvertiserPanelInner() {
  const { state } = useDemoStore();
  const [tab, setTab] = useState<AdsTab>("overview");

  const totalImpressions = state.ads.reduce((s, a) => s + a.impressions, 0);
  const totalClicks = state.ads.reduce((s, a) => s + a.clicks, 0);
  const activeCount = state.ads.filter((a) => a.isActive).length;

  return (
    <PanelShell<AdsTab>
      roleLabel="Advertiser"
      roleAccentClass="bg-rose-500/15 text-rose-700 dark:text-rose-300"
      title="Display Banners & CPC Campaigns"
      subtitle="Track impressions, valid clicks, CTR, and CPC packages across Degepe advertising slots."
      activeTab={tab}
      onTabChange={setTab}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "placements", label: "Ad Placements", icon: Megaphone, badge: activeCount },
        { id: "packages", label: "CPC Packages", icon: Package, badge: DEFAULT_CPC_PACKAGES.length },
        { id: "fraud", label: "Fraud Protection", icon: ShieldCheck },
      ]}
      headerActions={
        <Link
          href="/dashboard/plans"
          className="rounded-xl px-4 py-2 text-xs font-bold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Buy CPC Pack
        </Link>
      }
    >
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
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">{activeCount}</p>
        </div>
      </div>

      {(tab === "overview" || tab === "placements") && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--fg)]">Active Display Placements</h2>
          <div className="space-y-2">
            {state.ads.map((ad) => {
              const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : "0.00";
              return (
                <div key={ad.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {ad.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ad.imageUrl} alt={ad.title} className="h-10 w-16 shrink-0 rounded-lg object-cover border border-[var(--border)]" />
                    ) : (
                      <div className={`h-10 w-16 shrink-0 rounded-lg bg-gradient-to-br ${ad.gradient}`} />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--fg)] truncate">{ad.title}</p>
                      <p className="text-[var(--fg-muted)]">{ad.placement} · Slot #{ad.slotIndex} · {ad.badge}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ad.isActive ? "bg-emerald-500/10 text-emerald-600" : "bg-slate-500/10 text-[var(--fg-muted)]"}`}>
                      {ad.isActive ? "Active" : "Paused"}
                    </span>
                    <span>{ad.impressions.toLocaleString()} imp</span>
                    <span className="font-bold">{ad.clicks.toLocaleString()} clicks</span>
                    <span className="text-emerald-600 font-bold">{ctr}% CTR</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "packages" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {DEFAULT_CPC_PACKAGES.map((pkg) => (
            <div key={pkg.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
              <p className="text-xs font-bold text-[var(--fg-muted)]">{pkg.name}</p>
              <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                ${Math.round(pkg.priceUsdCents / 100)}
              </p>
              <p className="text-xs font-bold text-emerald-600">{pkg.clickCredits.toLocaleString()} valid clicks</p>
              <Link
                href="/dashboard/plans"
                className="mt-2 block w-full rounded-xl py-2 text-center text-xs font-bold text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Select Pack
              </Link>
            </div>
          ))}
        </div>
      )}

      {tab === "fraud" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2 text-xs">
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Click Fraud Protection
          </h2>
          <p className="text-[var(--fg-muted)] leading-relaxed">
            Signed impression tokens, self-click exclusion, duplicate click windows, and bot filtering protect your CPC balance. Organic clicks, free votes, and invalid traffic never deduct advertising credits.
          </p>
        </div>
      )}
    </PanelShell>
  );
}
