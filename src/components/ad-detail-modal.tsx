"use client";

import {
  X,
  Megaphone,
  Eye,
  MousePointerClick,
  ShieldCheck,
  ExternalLink,
  CalendarDays,
  CheckCircle2,
  Ban,
  ArrowUpRight,
  BadgeCheck,
} from "lucide-react";
import { formatCampaignMoney, type AdvertiserCampaign } from "@/lib/ecosystem-store";

interface AdDetailModalProps {
  campaign: AdvertiserCampaign | null;
  onClose: () => void;
  onLaunchSimilar: (campaign: AdvertiserCampaign) => void;
}

const FORMAT_LABELS: Record<AdvertiserCampaign["format"], string> = {
  DISPLAY_BANNER: "Display Banner",
  CPC_FEATURED: "Featured CPC Ad",
  SPONSORED_LEADERBOARD: "Sponsored Leaderboard",
  INLINE_FEED: "Inline Feed Slot",
};

export function AdDetailModal({
  campaign,
  onClose,
  onLaunchSimilar,
}: AdDetailModalProps) {
  if (!campaign) return null;

  const ctr =
    campaign.impressions > 0
      ? ((campaign.validClicks / campaign.impressions) * 100).toFixed(2)
      : "0.00";
  const pctUsed =
    campaign.totalCredits > 0
      ? Math.min(100, Math.round((campaign.usedCredits / campaign.totalCredits) * 100))
      : 0;
  const remainingCredits = Math.max(0, campaign.totalCredits - campaign.usedCredits);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[calc(var(--vvh,100dvh)-1.5rem)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl cr-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex aspect-[16/9] max-h-56 w-full items-center justify-center overflow-hidden border-b border-[var(--border)] bg-[#0b1221]">
          {campaign.bannerImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={campaign.bannerImage}
              alt={campaign.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-display-hero text-4xl text-white/80">
              {(campaign.advertiserName || "AD").slice(0, 2).toUpperCase()}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad details"
            className="absolute right-3.5 top-3.5 rounded-xl bg-black/65 p-1.5 text-white hover:bg-black/85 cursor-pointer backdrop-blur-xs"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[var(--fg)]">
                  {campaign.advertiserName}
                  <BadgeCheck className="h-4 w-4 text-[#10B981]" />
                </span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                  {FORMAT_LABELS[campaign.format]}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    campaign.status === "ACTIVE"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : campaign.status === "PAUSED"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-slate-500/15 text-[var(--fg-muted)]"
                  }`}
                >
                  ● {campaign.status}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-[var(--fg)]">{campaign.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Megaphone className="h-3 w-3" /> {campaign.placement}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" /> Ends {campaign.deadlineLabel}
                </span>
              </p>
            </div>
            {campaign.targetUrl && (
              <a
                href={campaign.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold hover:border-[var(--accent)]"
                style={{ color: "var(--accent)" }}
              >
                Visit Landing <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <Eye className="h-3 w-3" /> Impressions
              </p>
              <p className="text-base font-extrabold tabular-nums text-[var(--fg)] mt-0.5">
                {campaign.impressions.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <MousePointerClick className="h-3 w-3" /> Valid Clicks
              </p>
              <p className="text-base font-extrabold tabular-nums mt-0.5" style={{ color: "var(--accent)" }}>
                {campaign.validClicks.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Verified CTR</p>
              <p className="text-base font-extrabold tabular-nums text-emerald-600 mt-0.5">
                {ctr}%
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <Ban className="h-3 w-3 text-rose-500" /> Bots Blocked
              </p>
              <p className="text-base font-extrabold tabular-nums text-rose-600 mt-0.5">
                {campaign.invalidClicksBlocked.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Credit Usage Bar */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--fg-muted)]">Click Credit Delivery</span>
              <span className="font-extrabold tabular-nums text-[var(--fg)]">
                {remainingCredits.toLocaleString()} / {campaign.totalCredits.toLocaleString()} remaining
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${100 - pctUsed}%`,
                  backgroundColor: pctUsed > 85 ? "#F43F5E" : pctUsed > 60 ? "#F59E0B" : "#10B981",
                }}
              />
            </div>
          </div>

          {campaign.notes && (
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              <strong className="text-[var(--fg)]">Campaign Note:</strong> {campaign.notes}
            </p>
          )}

          {/* Fraud Shield Notice */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 flex items-center gap-2.5 text-xs">
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-[#10B981]" />
            <p className="text-[var(--fg)]">
              <strong>Click-Fraud Shield Active:</strong> Signed impression tokens, self-click exclusion &amp; 10-minute duplicate deduplication protect this campaign budget.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div>
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Campaign Budget</p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">
                {formatCampaignMoney(campaign.budgetCents, campaign.currency)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] px-4 text-xs font-bold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLaunchSimilar(campaign);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Launch Similar Ad <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
