"use client";

import {
  X,
  BadgeCheck,
  Building2,
  MapPin,
  Globe,
  ExternalLink,
  Users,
  Clock,
  Star,
  CheckCircle2,
  DollarSign,
  Briefcase,
  ShieldCheck,
  Zap,
  ArrowUpRight,
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import { formatCampaignMoney, type AgencyProfile } from "@/lib/ecosystem-store";

interface AgencyDetailModalProps {
  agency: AgencyProfile | null;
  onClose: () => void;
  onInquire: (agency: AgencyProfile) => void;
}

export function AgencyDetailModal({
  agency,
  onClose,
  onInquire,
}: AgencyDetailModalProps) {
  if (!agency) return null;

  const initials = agency.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[calc(var(--vvh,100dvh)-1.5rem)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl cr-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean 16:9 Banner Header */}
        <div className="relative flex aspect-[16/9] max-h-56 w-full items-center justify-center overflow-hidden border-b border-[var(--border)] bg-[#0b1221]">
          {agency.bannerImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={agency.bannerImage}
              alt={agency.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-display-hero text-4xl text-white/80 tracking-tight">
              {initials}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close agency details"
            className="absolute right-3.5 top-3.5 rounded-xl bg-black/65 p-1.5 text-white hover:bg-black/85 cursor-pointer backdrop-blur-xs"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Agency Identity */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              {agency.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={agency.logoUrl}
                  alt={agency.name}
                  className="h-14 w-14 rounded-2xl border border-[var(--border)] object-cover shadow-xs"
                />
              ) : (
                <span
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-black text-white shadow-xs"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {initials}
                </span>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    {agency.name}
                    {agency.verified && (
                      <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-[#10B981]" />
                    )}
                  </h2>
                  {agency.approvalMode === "DIRECT_PARTNER" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <Zap className="h-3 w-3" /> Fast-Track Partner
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
                      <ShieldCheck className="h-3 w-3" /> Curated Review
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-[var(--fg-muted)] mt-0.5">
                  {agency.tagline}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {agency.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <PlatformIcon platform={agency.primaryPlatform} sizePx={13} className="rounded-sm" />
                    {agency.primaryPlatform} Focus
                  </span>
                  {agency.website && (
                    <a
                      href={agency.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      <Globe className="h-3 w-3" /> Website <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <Users className="h-3 w-3" /> Active Roster
              </p>
              <p className="text-base font-extrabold tabular-nums text-[var(--fg)] mt-0.5">
                {agency.rosterSize}+ Creators
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <DollarSign className="h-3 w-3" /> Avg Commission
              </p>
              <p className="text-base font-extrabold tabular-nums mt-0.5" style={{ color: "var(--accent)" }}>
                {agency.avgCommissionPct}% Split
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <Briefcase className="h-3 w-3" /> Campaigns
              </p>
              <p className="text-base font-extrabold tabular-nums text-[var(--fg)] mt-0.5">
                {agency.completedCampaigns} Done
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                <Star className="h-3 w-3 text-amber-500" /> Rating / SLA
              </p>
              <p className="text-base font-extrabold tabular-nums text-[var(--fg)] mt-0.5">
                {agency.rating.toFixed(1)} · {agency.responseSla}
              </p>
            </div>
          </div>

          {/* About */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> About Agency
            </h3>
            <p className="text-xs text-[var(--fg)] leading-relaxed">
              {agency.description}
            </p>
          </div>

          {/* Specialties */}
          <div className="flex flex-wrap gap-1.5">
            {agency.specialties.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-bold text-[var(--fg)]"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Featured Roster Preview */}
          {agency.featuredRoster && agency.featuredRoster.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                Featured Roster Talent
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {agency.featuredRoster.map((r) => (
                  <div
                    key={`${r.name}-${r.platform}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlatformIcon platform={r.platform} sizePx={18} className="rounded-md" />
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--fg)] truncate">{r.name}</p>
                        <p className="text-[10.5px] text-[var(--fg-muted)]">
                          {r.platform} · {r.niche}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                      {r.followers}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Consent Guarantee Strip */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 flex items-center gap-2.5 text-xs">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#10B981]" />
            <p className="text-[var(--fg)]">
              <strong>Consent-First &amp; Transparent Splits:</strong> Every creator on this roster explicitly authorizes representation and receives snapshotted commission payouts.
            </p>
          </div>

          {/* Footer CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div>
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">
                Starting Campaign Retainer
              </p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">
                {formatCampaignMoney(agency.startingRetainerCents, agency.currency)}
                <span className="text-[11px] font-semibold text-[var(--fg-muted)] ml-1">
                  · Typical reply {agency.responseSla}
                </span>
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
                  onInquire(agency);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Request Pitch / Inquire <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
