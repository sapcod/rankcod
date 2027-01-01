"use client";

import {
  X,
  Zap,
  ShieldCheck,
  DollarSign,
  CalendarDays,
  Users,
  CheckCircle2,
  ExternalLink,
  ClipboardList,
  AlertCircle,
  Target,
  ArrowUpRight,
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import type { BrandCampaign } from "@/lib/ecosystem-store";

interface BrandDetailModalProps {
  campaign: BrandCampaign | null;
  onClose: () => void;
  onApply: (campaign: BrandCampaign) => void;
  userEmail?: string | null;
}

export function BrandDetailModal({
  campaign,
  onClose,
  onApply,
  userEmail,
}: BrandDetailModalProps) {
  if (!campaign) return null;

  const isDirect = campaign.approvalMode === "DIRECT_APPROVED";
  const apps = campaign.applications ?? [];
  const approvedCount = apps.filter((a) => a.status === "APPROVED").length;
  const pendingCount = apps.filter((a) => a.status === "PENDING").length;
  const spotsTotal = campaign.spotsTotal ?? 10;
  const myApp = userEmail
    ? apps.find((a) => a.creatorEmail?.toLowerCase() === userEmail.toLowerCase())
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs transition-opacity duration-200"
      style={{ animation: "fadeIn 180ms ease-out" }}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl transition-all duration-200"
        style={{ animation: "scaleIn 200ms cubic-bezier(0.16, 1, 0.3, 1)" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[#0B1221] to-[#2563EB] shadow-xs">
              {campaign.bannerImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={campaign.bannerImage}
                  alt={campaign.brandName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display-hero text-base text-white">
                  {campaign.brandName.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface)] ring-1 ring-[var(--border)]">
                <PlatformIcon platform={campaign.platform} sizePx={13} />
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-[var(--fg)]">
                  {campaign.brandName}
                </span>
                {campaign.brandWebsite && (
                  <a
                    href={campaign.brandWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold hover:underline"
                    style={{ color: "var(--accent)" }}
                  >
                    Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {isDirect ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <Zap className="h-3 w-3" /> Direct Approved
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                    <ShieldCheck className="h-3 w-3" /> Manual Review
                  </span>
                )}
              </div>
              <h2 className="text-lg font-extrabold text-[var(--fg)] mt-0.5">
                {campaign.title}
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                {campaign.platform} · {campaign.category} · Status: {campaign.status}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close brand details"
            className="rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* KPIs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--fg-muted)] flex items-center gap-1">
              <DollarSign className="h-3 w-3" /> Budget
            </p>
            <p className="text-base font-extrabold tabular-nums mt-0.5" style={{ color: "var(--accent)" }}>
              ${Math.round(campaign.budgetCents / 100).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--fg-muted)] flex items-center gap-1">
              <CalendarDays className="h-3 w-3" /> Deadline
            </p>
            <p className="text-sm font-extrabold text-[var(--fg)] mt-0.5">
              {campaign.deadlineLabel}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--fg-muted)] flex items-center gap-1">
              <Users className="h-3 w-3" /> Spots
            </p>
            <p className="text-sm font-extrabold text-[var(--fg)] mt-0.5 tabular-nums">
              {approvedCount} / {spotsTotal} filled
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--fg-muted)] flex items-center gap-1">
              <Target className="h-3 w-3" /> Applicants
            </p>
            <p className="text-sm font-extrabold text-[var(--fg)] mt-0.5 tabular-nums">
              {apps.length} ({pendingCount} pending)
            </p>
          </div>
        </div>

        {/* Objective */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
            Campaign Objective
          </h3>
          <p className="text-xs text-[var(--fg)] leading-relaxed">{campaign.objective}</p>
        </div>

        {/* Deliverables & Rules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
              <ClipboardList className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              Required Deliverables
            </h3>
            <p className="text-xs text-[var(--fg)] leading-relaxed">
              {campaign.deliverables || "1x Sponsored integration + trackable bio/description link."}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
              Eligibility &amp; Brand Rules
            </h3>
            <ul className="text-xs text-[var(--fg)] space-y-1 list-disc list-inside">
              <li>{campaign.requirements || "Verified creator profile required"}</li>
              <li>Clear #ad / #sponsored disclosure mandatory</li>
              <li>Original content only; no bots or fake engagement</li>
            </ul>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          {myApp ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                myApp.status === "APPROVED"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : myApp.status === "DISAPPROVED"
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              Your Application Status: {myApp.status}
            </span>
          ) : (
            <span className="text-xs text-[var(--fg-muted)]">
              {isDirect
                ? "Instant approval enabled — start immediately after joining."
                : "Brand reviews applications within 24–48 hours."}
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
            >
              Close
            </button>
            {!myApp && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onApply(campaign);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: isDirect ? "#059669" : "var(--accent)" }}
              >
                {isDirect ? (
                  <>
                    <Zap className="h-3.5 w-3.5" /> Instant Join
                  </>
                ) : (
                  <>
                    Apply to Brand <ArrowUpRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
