"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Gift,
  MousePointerClick,
  QrCode,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Wallet,
} from "lucide-react";
import {
  DEFAULT_REFERRAL_SETTINGS,
  canRequestReferralPayout,
  computeReferralFunnelMetrics,
  resolveReferralTier,
} from "@/services/creator-studio/referrals";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { QrShareModal } from "@/components/creator-studio/studio-brand";
import { cn } from "@/lib/utils";

/**
 * Dedicated Auto-Join Affiliate Program tab for EVERY creator inside /dashboard.
 * Automatically enrolls any creator without manual approval and syncs live with Admin's Refer & Earn.
 */
export function CreatorAffiliateTab({
  ownerEmail,
  displayName,
  handleHint,
}: {
  ownerEmail: string;
  displayName: string;
  handleHint?: string;
}) {
  const {
    studio,
    hydrated,
    trackReferralEvent,
    requestReferralPayout,
  } = useCreatorStudioStore();

  const code = useMemo(() => {
    const raw = handleHint || ownerEmail.split("@")[0] || "creator";
    return raw.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "") || "creator";
  }, [handleHint, ownerEmail]);

  const settings = studio.referralSettings ?? DEFAULT_REFERRAL_SETTINGS;
  const existingCampaign = (studio.referralCampaigns ?? []).find(
    (c) =>
      c.referrerEmail.toLowerCase() === ownerEmail.toLowerCase() ||
      c.code.toLowerCase() === code
  );

  // Auto-enroll creator automatically on first visit — zero manual approval required!
  useEffect(() => {
    if (!hydrated || existingCampaign) return;
    trackReferralEvent({
      code,
      type: "IMPRESSION",
      source: "auto_enroll",
      referrerEmail: ownerEmail,
      referrerName: displayName || code,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, Boolean(existingCampaign), code]);

  const campaign = existingCampaign ?? {
    id: `refc-${code}`,
    code,
    referrerHandle: code,
    referrerEmail: ownerEmail,
    referrerName: displayName || code,
    impressions: 0,
    clicks: 0,
    uniqueClicks: 0,
    signups: 0,
    conversions: 0,
    revenueMinor: 0,
    earnedMinor: 0,
    pendingMinor: 0,
    paidMinor: 0,
    status: "ACTIVE" as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const metrics = computeReferralFunnelMetrics(campaign);
  const tier = resolveReferralTier(campaign.conversions, settings);
  const myPayouts = (studio.referralPayouts ?? []).filter(
    (p) =>
      p.referrerEmail.toLowerCase() === ownerEmail.toLowerCase() ||
      p.referrerHandle.toLowerCase() === campaign.code.toLowerCase()
  );
  const myEvents = (studio.referralEvents ?? []).filter(
    (e) => e.code.toLowerCase() === campaign.code.toLowerCase()
  );

  const refUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/register?ref=${campaign.code}`
      : `https://www.degepe.com/register?ref=${campaign.code}`;

  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [payoutDest, setPayoutDest] = useState(studio.automationConfig?.defaultUpiId ?? "");
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  function copyLink() {
    void navigator.clipboard?.writeText(refUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function submitPayout(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const check = canRequestReferralPayout({
      availableMinor: metrics.availableToWithdrawMinor,
      requestedMinor: metrics.availableToWithdrawMinor,
      settings,
    });
    if (!check.allowed) {
      return setNotice({ kind: "err", text: check.reason ?? "Cannot request payout yet." });
    }
    if (!payoutDest.trim()) {
      return setNotice({ kind: "err", text: "Enter your UPI ID or payment link." });
    }
    requestReferralPayout({
      campaignId: campaign.id,
      referrerHandle: campaign.code,
      referrerEmail: ownerEmail,
      amountMinor: metrics.availableToWithdrawMinor,
      payoutDestination: payoutDest.trim(),
    });
    setNotice({ kind: "ok", text: "Payout request sent directly to Admin!" });
  }

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div
        className="rounded-2xl p-6 text-white flex flex-wrap items-center justify-between gap-4"
        style={{ background: "linear-gradient(120deg, var(--accent) 0%, #4F46E5 55%, #059669 100%)" }}
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold">
            <CheckCircle2 className="h-3.5 w-3.5" /> Auto-Joined Affiliate · {tier.name} Tier ({tier.commissionPercent}%)
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">Creator Affiliate Program</h2>
          <p className="text-xs sm:text-sm text-white/90">
            Earn <strong>{tier.commissionPercent}% commission</strong> + <strong>₹{(settings.flatBonusMinor / 100).toFixed(0)} bonus</strong> on every referral conversion — synced live with Admin.
          </p>
        </div>
        <span className={cn("rounded-full px-3.5 py-1.5 text-xs font-bold", settings.enabled ? "bg-emerald-500 text-white" : "bg-rose-500 text-white")}>
          {settings.enabled ? "Program Active" : "Paused by Admin"}
        </span>
      </div>

      {/* Share Link Box */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">Your Personal Affiliate Link</p>
        <div className="flex flex-wrap gap-2">
          <input
            readOnly
            value={refUrl}
            aria-label="Your affiliate referral link"
            className="h-11 flex-1 min-w-[220px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-semibold text-[var(--fg)]"
          />
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied!" : "Copy Link"}
          </button>
          <button
            type="button"
            onClick={() => setShowQr(true)}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
          >
            <QrCode className="h-4 w-4" /> QR Code
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[var(--fg-muted)]">
          <span>Quick test (syncs directly to Admin):</span>
          <button
            type="button"
            onClick={() =>
              trackReferralEvent({
                code: campaign.code,
                type: "IMPRESSION",
                source: "affiliate_tab",
                referrerEmail: ownerEmail,
                referrerName: displayName,
              })
            }
            className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            +1 Impression
          </button>
          <button
            type="button"
            onClick={() =>
              trackReferralEvent({
                code: campaign.code,
                type: "CLICK",
                source: "affiliate_tab",
                referrerEmail: ownerEmail,
                referrerName: displayName,
              })
            }
            className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            +1 Click
          </button>
        </div>
      </div>

      {/* Live Funnel KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: "Impressions", value: campaign.impressions.toLocaleString("en-IN"), icon: Eye, color: "#0284C7" },
          { label: "Clicks", value: campaign.clicks.toLocaleString("en-IN"), sub: `${metrics.ctrPct}% CTR`, icon: MousePointerClick, color: "#7C3AED" },
          { label: "Signups", value: campaign.signups.toLocaleString("en-IN"), sub: `${metrics.signupRatePct}% rate`, icon: UserPlus, color: "#0D9488" },
          { label: "Conversions", value: campaign.conversions.toLocaleString("en-IN"), sub: `${metrics.conversionRatePct}% conv.`, icon: TrendingUp, color: "#059669" },
          { label: "Total Earned", value: formatStudioMoney(campaign.earnedMinor, "INR", { compact: true }), icon: Gift, color: "#EA580C" },
          { label: "Available", value: formatStudioMoney(metrics.availableToWithdrawMinor, "INR", { compact: true }), sub: `Paid ${formatStudioMoney(campaign.paidMinor, "INR", { compact: true })}`, icon: Wallet, color: "var(--accent)" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="text-[11px] font-semibold text-[var(--fg-muted)] flex items-center justify-between">
                <span>{k.label}</span>
                <Icon className="h-4 w-4" style={{ color: k.color }} />
              </p>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[var(--fg)]">{k.value}</p>
              {k.sub && <p className="text-[10px] font-semibold text-[var(--fg-muted)]">{k.sub}</p>}
            </div>
          );
        })}
      </div>

      {/* Tiers + Payout Request */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--fg)]">Commission Tiers (Managed by Admin)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {settings.tiers.map((t) => {
              const isCurrent = t.name === tier.name;
              return (
                <div
                  key={t.name}
                  className={cn(
                    "rounded-xl border p-3 text-center",
                    isCurrent ? "border-[var(--accent)] bg-[var(--accent-soft)]/50" : "border-[var(--border)] bg-[var(--bg)]"
                  )}
                >
                  <p className="text-xs font-extrabold text-[var(--fg)]">{t.name}</p>
                  <p className="text-lg font-black tabular-nums mt-0.5" style={{ color: "var(--accent)" }}>{t.commissionPercent}%</p>
                  <p className="text-[10px] text-[var(--fg-muted)]">{t.minConversions}+ conv.</p>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Attribution window: <strong>{settings.attributionWindowDays} days</strong> · Minimum payout: <strong>₹{(settings.minPayoutMinor / 100).toFixed(0)}</strong>
          </p>
        </div>

        <form onSubmit={submitPayout} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--fg)]">Withdraw Affiliate Earnings</h3>
          {notice && (
            <p className={cn("rounded-lg px-3 py-2 text-xs font-bold", notice.kind === "ok" ? "bg-emerald-500/12 text-emerald-700" : "bg-rose-500/12 text-rose-600")}>
              {notice.text}
            </p>
          )}
          <input
            value={payoutDest}
            onChange={(e) => setPayoutDest(e.target.value)}
            placeholder="Your UPI ID (e.g. yourname@okicici) or Payment Link"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
          />
          <button
            type="submit"
            className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Request Payout ({formatStudioMoney(metrics.availableToWithdrawMinor, "INR", { compact: true })})
          </button>
          <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Admin reviews &amp; settles payouts directly. Self-referrals are automatically blocked.
          </p>
        </form>
      </div>

      {/* Payout History + Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <h3 className="px-5 py-3.5 border-b border-[var(--border)] text-sm font-bold text-[var(--fg)]">Payout History ({myPayouts.length})</h3>
          <div className="divide-y divide-[var(--border)] text-xs">
            {myPayouts.length === 0 ? (
              <p className="p-6 text-center text-[var(--fg-muted)]">No payout requests yet.</p>
            ) : (
              myPayouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-bold text-[var(--fg)]">{formatStudioMoney(p.amountMinor, "INR", { compact: true })}</p>
                    <p className="text-[var(--fg-muted)]">{p.payoutDestination}</p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-0.5 font-bold", p.status === "PAID" ? "bg-emerald-500/14 text-emerald-700" : p.status === "REJECTED" ? "bg-rose-500/14 text-rose-600" : "bg-amber-500/14 text-amber-700")}>{p.status}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <h3 className="px-5 py-3.5 border-b border-[var(--border)] text-sm font-bold text-[var(--fg)]">Recent Activity ({myEvents.length})</h3>
          <div className="divide-y divide-[var(--border)] text-xs max-h-56 overflow-y-auto">
            {myEvents.length === 0 ? (
              <p className="p-6 text-center text-[var(--fg-muted)]">Share your link to start tracking impressions, clicks &amp; conversions.</p>
            ) : (
              myEvents.slice(0, 12).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between px-5 py-2.5">
                  <span className="font-semibold text-[var(--fg)]">{ev.type}</span>
                  <span className="text-[var(--fg-muted)] tabular-nums">
                    {ev.commissionMinor ? `+${formatStudioMoney(ev.commissionMinor, "INR")}` : ev.source}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showQr && <QrShareModal url={refUrl} title={`${displayName} Affiliate`} onClose={() => setShowQr(false)} />}
    </div>
  );
}
