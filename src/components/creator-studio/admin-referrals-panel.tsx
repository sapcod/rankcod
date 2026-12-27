"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  Gift,
  MousePointerClick,
  PauseCircle,
  Play,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  DEFAULT_REFERRAL_SETTINGS,
  computeReferralFunnelMetrics,
  resolveReferralTier,
} from "@/services/creator-studio/referrals";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { cn } from "@/lib/utils";

/**
 * Full-fledged Admin Refer & Earn management console with live Impressions,
 * Clicks, CTR, Signups, Conversions, Conv. Rate, Tiered Commissions, Fraud Controls,
 * Payout Approvals, and live event simulator.
 */
export function AdminReferralsPanel({ actorEmail = "admin@degepe.com" }: { actorEmail?: string }) {
  const {
    studio,
    updateReferralSettings,
    setReferralCampaignStatus,
    resolveReferralPayout,
    trackReferralEvent,
  } = useCreatorStudioStore();

  const settings = studio.referralSettings ?? DEFAULT_REFERRAL_SETTINGS;
  const campaigns = studio.referralCampaigns ?? [];
  const events = studio.referralEvents ?? [];
  const payouts = studio.referralPayouts ?? [];

  const [commissionPct, setCommissionPct] = useState(String(settings.commissionPercent));
  const [flatBonusRs, setFlatBonusRs] = useState(String(settings.flatBonusMinor / 100));
  const [minPayoutRs, setMinPayoutRs] = useState(String(settings.minPayoutMinor / 100));
  const [cookieDays, setCookieDays] = useState(String(settings.attributionWindowDays));
  const [toast, setToast] = useState<string | null>(null);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  const totals = campaigns.reduce(
    (acc, c) => ({
      impressions: acc.impressions + c.impressions,
      clicks: acc.clicks + c.clicks,
      signups: acc.signups + c.signups,
      conversions: acc.conversions + c.conversions,
      revenueMinor: acc.revenueMinor + c.revenueMinor,
      earnedMinor: acc.earnedMinor + c.earnedMinor,
      pendingMinor: acc.pendingMinor + c.pendingMinor,
      paidMinor: acc.paidMinor + c.paidMinor,
    }),
    {
      impressions: 0,
      clicks: 0,
      signups: 0,
      conversions: 0,
      revenueMinor: 0,
      earnedMinor: 0,
      pendingMinor: 0,
      paidMinor: 0,
    }
  );
  const globalMetrics = computeReferralFunnelMetrics(totals);

  function saveProgramSettings(e: React.FormEvent) {
    e.preventDefault();
    updateReferralSettings(
      {
        commissionPercent: Math.max(0, Math.min(80, Number(commissionPct) || 20)),
        flatBonusMinor: Math.max(0, Math.round((Number(flatBonusRs) || 0) * 100)),
        minPayoutMinor: Math.max(0, Math.round((Number(minPayoutRs) || 0) * 100)),
        attributionWindowDays: Math.max(1, Math.min(365, Number(cookieDays) || 30)),
      },
      actorEmail
    );
    notify("Referral program settings saved!");
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div role="status" className="fixed bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Program Header + Master Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
            <Gift className="h-5 w-5" style={{ color: "var(--accent)" }} />
            Refer &amp; Earn Management Center
          </h2>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5">
            Track live impressions, clicks, CTR, signups, paid conversions, tiered commissions &amp; payout approvals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            updateReferralSettings({ enabled: !settings.enabled }, actorEmail);
            notify(`Referral program ${!settings.enabled ? "ENABLED" : "PAUSED"}`);
          }}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white cursor-pointer",
            settings.enabled ? "bg-emerald-600" : "bg-rose-600"
          )}
        >
          {settings.enabled ? <CheckCircle2 className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
          {settings.enabled ? "Program Active" : "Program Paused"}
        </button>
      </div>

      {/* Live Funnel KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: "Impressions", value: totals.impressions.toLocaleString("en-IN"), icon: Eye, color: "#0284C7" },
          { label: "Clicks", value: totals.clicks.toLocaleString("en-IN"), sub: `${globalMetrics.ctrPct}% CTR`, icon: MousePointerClick, color: "#7C3AED" },
          { label: "Signups", value: totals.signups.toLocaleString("en-IN"), sub: `${globalMetrics.signupRatePct}% rate`, icon: UserPlus, color: "#0D9488" },
          { label: "Conversions", value: totals.conversions.toLocaleString("en-IN"), sub: `${globalMetrics.conversionRatePct}% conv.`, icon: TrendingUp, color: "#059669" },
          { label: "Referral GMV", value: formatStudioMoney(totals.revenueMinor, "INR", { compact: true }), icon: Wallet, color: "var(--accent)" },
          { label: "Commissions", value: formatStudioMoney(totals.earnedMinor, "INR", { compact: true }), sub: `Paid ${formatStudioMoney(totals.paidMinor, "INR", { compact: true })}`, icon: Gift, color: "#EA580C" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--fg-muted)]">
                <span>{k.label}</span>
                <Icon className="h-4 w-4" style={{ color: k.color }} />
              </div>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[var(--fg)]">{k.value}</p>
              {k.sub && <p className="mt-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">{k.sub}</p>}
            </div>
          );
        })}
      </div>

      {/* Settings + Fraud Guard + Simulator */}
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={saveProgramSettings} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Commission &amp; Fraud Rules
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Base Commission (%)</span>
              <input type="number" min={0} max={80} value={commissionPct} onChange={(e) => setCommissionPct(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Flat Bonus / Conversion (₹)</span>
              <input type="number" min={0} value={flatBonusRs} onChange={(e) => setFlatBonusRs(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Minimum Payout (₹)</span>
              <input type="number" min={0} value={minPayoutRs} onChange={(e) => setMinPayoutRs(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Attribution Window (Days)</span>
              <input type="number" min={1} max={365} value={cookieDays} onChange={(e) => setCookieDays(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.fraudBlockSelfReferral}
              onChange={(e) => updateReferralSettings({ fraudBlockSelfReferral: e.target.checked }, actorEmail)}
            />
            Block self-referrals automatically (Fraud Guard)
          </label>
          <button type="submit" className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
            Save Referral Rules
          </button>
        </form>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <h3 className="text-sm font-bold text-[var(--fg)]">Commission Tiers</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {settings.tiers.map((tier) => (
              <div key={tier.name} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-center">
                <p className="text-xs font-extrabold text-[var(--fg)]">{tier.name}</p>
                <p className="text-lg font-black tabular-nums mt-0.5" style={{ color: "var(--accent)" }}>{tier.commissionPercent}%</p>
                <p className="text-[10px] text-[var(--fg-muted)]">{tier.minConversions}+ conv.</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
            <p className="text-[11px] font-bold text-[var(--fg)] flex items-center gap-1.5">
              <Play className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Live Tracking Tester (`@ananya`)
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { trackReferralEvent({ code: "ananya", type: "IMPRESSION", source: "admin_test" }); notify("+1 Impression tracked"); }} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[11px] font-bold cursor-pointer hover:border-[var(--accent)]">+1 Impression</button>
              <button type="button" onClick={() => { trackReferralEvent({ code: "ananya", type: "CLICK", source: "admin_test" }); notify("+1 Click tracked"); }} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[11px] font-bold cursor-pointer hover:border-[var(--accent)]">+1 Click</button>
              <button type="button" onClick={() => { trackReferralEvent({ code: "ananya", type: "SIGNUP", source: "admin_test", actorEmail: `lead${Date.now()}@example.com` }); notify("+1 Signup tracked"); }} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[11px] font-bold cursor-pointer hover:border-[var(--accent)]">+1 Signup</button>
              <button type="button" onClick={() => { trackReferralEvent({ code: "ananya", type: "CONVERSION", source: "admin_test", actorEmail: `buyer${Date.now()}@example.com`, amountMinor: 149900 }); notify("+1 Conversion (₹1,499) + commission credited!"); }} className="h-8 rounded-lg px-3 text-[11px] font-bold text-white cursor-pointer" style={{ backgroundColor: "#059669" }}>+1 Conversion (₹1,499)</button>
            </div>
          </div>
        </div>
      </div>

      {/* Referrers Performance Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--fg)]">Referrer Performance ({campaigns.length})</h3>
        </div>
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] uppercase tracking-wider text-[var(--fg-muted)]">
              <th className="px-4 py-3">Creator / Code</th>
              <th className="px-3 py-3">Tier</th>
              <th className="px-3 py-3">Impr.</th>
              <th className="px-3 py-3">Clicks (CTR)</th>
              <th className="px-3 py-3">Signups</th>
              <th className="px-3 py-3">Conv. (Rate)</th>
              <th className="px-3 py-3">Earned / Paid</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {campaigns.map((c) => {
              const m = computeReferralFunnelMetrics(c);
              const tier = resolveReferralTier(c.conversions, settings);
              return (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[var(--fg)]">{c.referrerName}</p>
                    <p className="text-[var(--fg-muted)]">?ref={c.code}</p>
                  </td>
                  <td className="px-3 py-3 font-bold" style={{ color: "var(--accent)" }}>{tier.name} ({tier.commissionPercent}%)</td>
                  <td className="px-3 py-3 tabular-nums font-semibold">{c.impressions.toLocaleString("en-IN")}</td>
                  <td className="px-3 py-3 tabular-nums font-semibold">{c.clicks} <span className="text-[var(--fg-muted)]">({m.ctrPct}%)</span></td>
                  <td className="px-3 py-3 tabular-nums">{c.signups}</td>
                  <td className="px-3 py-3 tabular-nums font-bold text-emerald-600">{c.conversions} <span className="text-[var(--fg-muted)] font-normal">({m.conversionRatePct}%)</span></td>
                  <td className="px-3 py-3 tabular-nums">
                    <span className="font-bold text-[var(--fg)]">{formatStudioMoney(c.earnedMinor, "INR", { compact: true })}</span>
                    <span className="text-[var(--fg-muted)]"> / {formatStudioMoney(c.paidMinor, "INR", { compact: true })}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className={cn("rounded-full px-2 py-0.5 font-bold", c.status === "ACTIVE" ? "bg-emerald-500/14 text-emerald-700" : "bg-amber-500/14 text-amber-700")}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setReferralCampaignStatus(c.id, c.status === "ACTIVE" ? "PAUSED" : "ACTIVE", actorEmail)}
                      className="h-7 rounded-lg border border-[var(--border)] px-2.5 font-semibold cursor-pointer hover:border-[var(--accent)]"
                    >
                      {c.status === "ACTIVE" ? "Pause" : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Payout Requests & Recent Events */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <h3 className="px-5 py-3.5 border-b border-[var(--border)] text-sm font-bold text-[var(--fg)]">Payout Requests ({payouts.length})</h3>
          <div className="divide-y divide-[var(--border)] text-xs">
            {payouts.length === 0 ? (
              <p className="p-6 text-center text-[var(--fg-muted)]">No payout requests yet.</p>
            ) : (
              payouts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <p className="font-bold text-[var(--fg)]">@{p.referrerHandle} · {formatStudioMoney(p.amountMinor, "INR", { compact: true })}</p>
                    <p className="text-[var(--fg-muted)]">{p.payoutDestination}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {p.status === "PENDING" ? (
                      <>
                        <button type="button" onClick={() => { resolveReferralPayout(p.id, "PAID", actorEmail, "Paid by Admin"); notify("Marked Paid!"); }} className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-white font-bold cursor-pointer"><CheckCircle2 className="h-3 w-3" /> Mark Paid</button>
                        <button type="button" onClick={() => { resolveReferralPayout(p.id, "REJECTED", actorEmail, "Rejected by Admin"); notify("Rejected payout"); }} className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-500/30 px-2 text-rose-500 font-bold cursor-pointer"><XCircle className="h-3 w-3" /></button>
                      </>
                    ) : (
                      <span className={cn("rounded-full px-2.5 py-0.5 font-bold", p.status === "PAID" ? "bg-emerald-500/14 text-emerald-700" : "bg-rose-500/14 text-rose-600")}>{p.status}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <h3 className="px-5 py-3.5 border-b border-[var(--border)] text-sm font-bold text-[var(--fg)]">Live Event Stream ({events.length})</h3>
          <div className="divide-y divide-[var(--border)] text-xs max-h-60 overflow-y-auto">
            {events.slice(0, 15).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between px-5 py-2.5">
                <span className="font-semibold text-[var(--fg)]">{ev.type} · <span className="text-[var(--fg-muted)]">?ref={ev.code}</span></span>
                <span className="text-[var(--fg-muted)] tabular-nums">
                  {ev.commissionMinor ? `+${formatStudioMoney(ev.commissionMinor, "INR")}` : ev.source}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
