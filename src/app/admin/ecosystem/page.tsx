"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Palette, ToggleRight, Sliders, DollarSign, CheckCircle2, Activity } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { RoleSwitcher } from "@/components/role-switcher";
import { useEcosystemStore } from "@/lib/ecosystem-store";

export default function AdminEcosystemPage() {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
      <AdminEcosystemInner />
    </AuthGuard>
  );
}

function AdminEcosystemInner() {
  const {
    ecosystem,
    toggleFeatureFlag,
    updateBranding,
    updateGrowthWeights,
    toggleRevenueStream,
  } = useEcosystemStore();

  const [brandName, setBrandName] = useState(ecosystem.branding.platformName);
  const [tagline, setTagline] = useState(ecosystem.branding.tagline);
  const [companyName, setCompanyName] = useState(ecosystem.branding.companyName);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function saveBranding(e: React.FormEvent) {
    e.preventDefault();
    updateBranding({
      platformName: brandName.trim() || "Degepe",
      tagline: tagline.trim() || "Your Talent. Your Journey. Your Rise.",
      companyName: companyName.trim() || "SapCod Innovation Lab",
    });
    setSavedMsg("White-label branding updated across logo & footer.");
  }

  const totalWeight =
    ecosystem.growthWeights.audienceGrowth +
    ecosystem.growthWeights.genuineEngagement +
    ecosystem.growthWeights.contentConsistency +
    ecosystem.growthWeights.communityParticipation +
    ecosystem.growthWeights.profileCompleteness +
    ecosystem.growthWeights.organicPerformance +
    ecosystem.growthWeights.achievements;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/admin" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Panel
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">Super Admin Ecosystem Controls</h1>
          <p className="text-xs text-[var(--fg-muted)]">Manage white-label branding, 18 module feature flags, Growth Score weights, and 15 revenue streams.</p>
        </div>
        <RoleSwitcher />
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {savedMsg}
        </div>
      )}

      {/* White-Label Branding */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
          <Palette className="h-4 w-4" style={{ color: "var(--accent)" }} /> White-Label Branding Configuration
        </h2>
        <form onSubmit={saveBranding} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Platform Name" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
          <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
          <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Tagline" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
          <button type="submit" className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
            Save Branding Live
          </button>
        </form>
      </section>

      {/* 18 Module Feature Flags */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
          <ToggleRight className="h-4 w-4 text-emerald-500" /> Ecosystem Feature Flags ({ecosystem.featureFlags.filter((f) => f.enabled).length}/{ecosystem.featureFlags.length} enabled)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ecosystem.featureFlags.map((flag) => (
            <button
              key={flag.key}
              type="button"
              onClick={() => toggleFeatureFlag(flag.key)}
              className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                flag.enabled ? "border-emerald-500/30 bg-emerald-500/5" : "border-[var(--border)] bg-[var(--bg)] opacity-70"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--fg)]">{flag.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${flag.enabled ? "bg-emerald-600 text-white" : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"}`}>
                  {flag.enabled ? "ON" : "OFF"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{flag.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Growth Score Weights */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
            <Sliders className="h-4 w-4 text-violet-500" /> Creator Growth Score Weights (Paid Spend = 0%)
          </h2>
          <span className="text-xs font-bold text-[var(--fg-muted)]">Total: {totalWeight}%</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {(Object.keys(ecosystem.growthWeights) as Array<keyof typeof ecosystem.growthWeights>).map((key) => (
            <label key={key} className="space-y-1 text-[11px]">
              <span className="block font-bold text-[var(--fg-muted)] truncate">{key}</span>
              <input
                type="number"
                min={0}
                max={100}
                value={ecosystem.growthWeights[key]}
                onChange={(e) =>
                  updateGrowthWeights({
                    ...ecosystem.growthWeights,
                    [key]: Math.max(0, Math.min(100, Number(e.target.value))),
                  })
                }
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-bold text-[var(--fg)]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* 15 Revenue Streams */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
          <DollarSign className="h-4 w-4" style={{ color: "var(--accent)" }} /> 15 Configurable Revenue Streams
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                <th className="py-2 pr-4 font-bold">Stream</th>
                <th className="py-2 pr-4 font-bold">Model</th>
                <th className="py-2 pr-4 font-bold">Default Pricing</th>
                <th className="py-2 pr-4 font-bold">Platform Share</th>
                <th className="py-2 font-bold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {ecosystem.revenueStreams.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-4 font-bold text-[var(--fg)]">{r.name}</td>
                  <td className="py-2.5 pr-4 text-[var(--fg-muted)]">{r.model}</td>
                  <td className="py-2.5 pr-4 text-[var(--fg)]">{r.defaultPriceLabel}</td>
                  <td className="py-2.5 pr-4 tabular-nums font-bold">{r.commissionPct}%</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleRevenueStream(r.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                        r.enabled ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      }`}
                    >
                      {r.enabled ? "Enabled" : "Paused"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* System Health Snapshot */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs">
          <Activity className="h-4 w-4 text-emerald-500" />
          <span className="font-bold text-[var(--fg)]">Operational Endpoints:</span>
          <a href="/api/v1/health" target="_blank" rel="noreferrer" className="underline" style={{ color: "var(--accent)" }}>/api/v1/health</a>
          <span>·</span>
          <a href="/api/v1/openapi" target="_blank" rel="noreferrer" className="underline" style={{ color: "var(--accent)" }}>/api/v1/openapi</a>
          <span>·</span>
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="underline" style={{ color: "var(--accent)" }}>/sitemap.xml</a>
        </div>
      </section>
    </div>
  );
}
