"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  BarChart3,
  Bookmark,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  GitCompare,
  Globe,
  Lock,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { PanelAreaChart, PanelBarChart, PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import type { DemoListing } from "@/data/demo-data";
import {
  formatCampaignMoney,
  type AdvertiserCampaign,
  type BrandCampaign,
  type BrandDeal,
} from "@/lib/ecosystem-store";
import type { CreatorMediaState } from "@/lib/platform-store";

export function exportCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/*  Creator-Facing Brief Preview Modal (100% In-Panel)                        */
/* -------------------------------------------------------------------------- */

export function BrandCampaignPreviewModal({
  campaign,
  feePct,
  spentCents,
  onClose,
  onEdit,
}: {
  campaign: BrandCampaign;
  feePct: number;
  spentCents: number;
  onClose: () => void;
  onEdit?: () => void;
}) {
  const cur = campaign.currency ?? "USD";
  const remaining = Math.max(0, campaign.budgetCents - spentCents);
  const feeCents = Math.round((campaign.budgetCents * feePct) / 100);
  const netCents = Math.max(0, campaign.budgetCents - feeCents);
  const pctLeft = campaign.budgetCents > 0 ? Math.round((remaining / campaign.budgetCents) * 100) : 0;
  const initials = (campaign.brandName || "BP")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xl"
      >
        <div className="relative h-44 sm:h-52 w-full overflow-hidden rounded-t-3xl bg-gradient-to-br from-[#0B1221] via-[#172554] to-[#1e1b4b]">
          {campaign.bannerImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={campaign.bannerImage}
              alt={campaign.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/80">
              <Briefcase className="h-10 w-10 opacity-60" />
              <p className="text-xs font-semibold tracking-wide uppercase opacity-75">
                Creator Brief Preview
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-3 py-1 text-[10.5px] font-bold text-white backdrop-blur-xs">
            <Eye className="h-3 w-3" /> Creator View Preview
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black text-white"
                style={{ backgroundColor: "var(--accent, #143df5)" }}
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--fg)] truncate">
                  {campaign.brandName}
                  <BadgeCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--fg-muted)] mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <PlatformIcon platform={campaign.platform} sizePx={13} />
                    {campaign.platform}
                  </span>
                  <span>·</span>
                  <span>{campaign.category}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" /> Due {campaign.deadlineLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {campaign.approvalMode === "DIRECT_APPROVED" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Zap className="h-3 w-3" /> Instant Approval
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-1 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300">
                  <ShieldCheck className="h-3 w-3" /> Manual Review
                </span>
              )}
              <span className="rounded-full bg-[var(--bg)] border border-[var(--border)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fg)]">
                {campaign.status}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-extrabold text-[var(--fg)] leading-snug">
              {campaign.title}
            </h3>
            <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
              {campaign.objective}
            </p>
          </div>

          {/* Transparent Creator Payout Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-4">
            <div>
              <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Campaign Budget</p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">
                {formatCampaignMoney(campaign.budgetCents, cur)}
              </p>
              <p className="text-[10px] text-[var(--fg-muted)]">
                {formatCampaignMoney(remaining, cur)} remaining ({pctLeft}%)
              </p>
            </div>
            <div>
              <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">
                Escrow Protection ({feePct}%)
              </p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg-muted)]">
                −{formatCampaignMoney(feeCents, cur)}
              </p>
              <p className="text-[10px] text-[var(--fg-muted)]">Held until proof approved</p>
            </div>
            <div>
              <p className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                Creator Net Payout
              </p>
              <p className="text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCampaignMoney(netCents, cur)}
              </p>
              <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                Direct settlement on approval
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <p className="text-[11px] font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Deliverables
              </p>
              <p className="text-xs text-[var(--fg-muted)] whitespace-pre-line leading-relaxed">
                {campaign.deliverables || "No specific deliverables listed yet."}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <p className="text-[11px] font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#143df5]" /> Creator Requirements
              </p>
              <p className="text-xs text-[var(--fg-muted)] whitespace-pre-line leading-relaxed">
                {campaign.requirements || "Verified creator profile recommended."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 text-[11px] text-emerald-800 dark:text-emerald-300">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Lock className="h-3.5 w-3.5" /> Protected with Degepe Escrow &amp; mandatory #ad/#sponsored compliance
            </span>
            <span className="font-bold">
              {(campaign.applications ?? []).filter((a) => a.status === "APPROVED").length}/{campaign.spotsTotal ?? 10} spots filled
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-[var(--border)]">
            {campaign.brandWebsite && (
              <a
                href={campaign.brandWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              >
                <Globe className="h-3.5 w-3.5" /> Website <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#143df5]/40 bg-[#e9efff] dark:bg-[#143df5]/20 px-4 py-2 text-xs font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
              >
                Edit Campaign
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent, #143df5)" }}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  In-Panel Marketplace Preview (Replaces leaving to /brands)                */
/* -------------------------------------------------------------------------- */

export function BrandMarketplacePreview({
  campaigns,
  brandDeals,
  feePct,
  onCreateCampaign,
  onPreviewCampaign,
  onEditCampaign,
}: {
  campaigns: BrandCampaign[];
  brandDeals: BrandDeal[];
  feePct: number;
  onCreateCampaign: () => void;
  onPreviewCampaign: (c: BrandCampaign) => void;
  onEditCampaign: (c: BrandCampaign) => void;
}) {
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState<"ALL" | "DIRECT_APPROVED" | "MANUAL">("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "BUDGET_DESC" | "BUDGET_ASC">("NEWEST");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = campaigns.filter((c) => {
      if (platformFilter !== "ALL" && c.platform.toLowerCase() !== platformFilter.toLowerCase()) return false;
      const isDirect = c.approvalMode === "DIRECT_APPROVED";
      if (approvalFilter === "DIRECT_APPROVED" && !isDirect) return false;
      if (approvalFilter === "MANUAL" && isDirect) return false;
      if (q && !`${c.brandName} ${c.title} ${c.objective} ${c.platform} ${c.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (sortBy === "BUDGET_DESC") return [...list].sort((a, b) => b.budgetCents - a.budgetCents);
    if (sortBy === "BUDGET_ASC") return [...list].sort((a, b) => a.budgetCents - b.budgetCents);
    return list;
  }, [campaigns, query, platformFilter, approvalFilter, sortBy]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#e9efff] dark:bg-[#143df5]/20 px-2.5 py-0.5 text-[10.5px] font-bold text-[#143df5] dark:text-[#86a8ff]">
            <Eye className="h-3 w-3" /> Live In-Panel Preview
          </span>
          <h2 className="text-base font-extrabold text-[var(--fg)]">
            Creator-Facing Marketplace View ({filtered.length})
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Inspect exactly how your briefs, net creator payouts, and compliance badges appear to creators — without leaving your panel.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateCampaign}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
          style={{ backgroundColor: "var(--accent, #143df5)" }}
        >
          + Publish New Brief
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-3.5">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search briefs, niche, brand..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]"
          />
        </div>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="ALL">All Platforms</option>
          <option value="YouTube">YouTube</option>
          <option value="Instagram">Instagram</option>
          <option value="TikTok">TikTok</option>
          <option value="X">X</option>
          <option value="LinkedIn">LinkedIn</option>
          <option value="Website">Website</option>
        </select>
        <select
          value={approvalFilter}
          onChange={(e) => setApprovalFilter(e.target.value as "ALL" | "DIRECT_APPROVED" | "MANUAL")}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="ALL">All Approval Types</option>
          <option value="DIRECT_APPROVED">Instant Approval</option>
          <option value="MANUAL">Manual Review</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "NEWEST" | "BUDGET_DESC" | "BUDGET_ASC")}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="NEWEST">Sort: Latest</option>
          <option value="BUDGET_DESC">Budget: High to Low</option>
          <option value="BUDGET_ASC">Budget: Low to High</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f4f6fc] dark:bg-[var(--bg)] text-slate-400">
            <Briefcase className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-extrabold text-[var(--fg)]">No live briefs yet</h3>
          <p className="mx-auto max-w-md text-xs text-[var(--fg-muted)]">
            Create your first real brand campaign to preview how it appears to verified creators with escrow-protected payouts.
          </p>
          <button
            type="button"
            onClick={onCreateCampaign}
            className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent, #143df5)" }}
          >
            Create First Campaign
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const cur = c.currency ?? "USD";
            const spent = brandDeals
              .filter((d) => d.campaignId === c.id && d.status !== "REFUNDED")
              .reduce((s, d) => s + d.amountCents, 0);
            const remaining = Math.max(0, c.budgetCents - spent);
            const netCreator = Math.round((c.budgetCents * (100 - feePct)) / 100);
            const pctLeft = c.budgetCents > 0 ? Math.round((remaining / c.budgetCents) * 100) : 0;

            return (
              <article
                key={c.id}
                className="overflow-hidden rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] flex flex-col shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-all"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e1b4b]">
                  {c.bannerImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.bannerImage} alt={c.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-white/70">
                      <PlatformIcon platform={c.platform} sizePx={28} />
                      <span className="text-[11px] font-bold">{c.category || c.platform}</span>
                    </div>
                  )}
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    {c.status}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--fg)] truncate">
                      <PlatformIcon platform={c.platform} sizePx={15} />
                      <span className="truncate">{c.brandName}</span>
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    </span>
                    <span className="text-[10.5px] font-semibold text-[var(--fg-muted)] whitespace-nowrap">
                      Due {c.deadlineLabel}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-[var(--fg)] leading-snug line-clamp-2">
                    {c.title}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)] line-clamp-2">{c.objective}</p>

                  <div className="mt-auto space-y-2.5 pt-2">
                    <div className="flex items-center justify-between rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-[11px]">
                      <span className="font-semibold text-[var(--fg-muted)]">Creator takes home</span>
                      <strong className="font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCampaignMoney(netCreator, cur)}
                      </strong>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10.5px] text-[var(--fg-muted)]">
                        <span>Budget remaining</span>
                        <strong className="tabular-nums text-[var(--fg)]">{pctLeft}%</strong>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${pctLeft}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onPreviewCampaign(c)}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Brief View
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCampaign(c)}
                        className="inline-flex h-9 items-center justify-center gap-1 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: "var(--accent, #143df5)" }}
                      >
                        Manage Brief
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  In-Panel Creators Discovery, Shortlist & Side-by-Side Compare             */
/* -------------------------------------------------------------------------- */

export type CreatorHubSubTab = "discover" | "shortlist" | "compare";

export function BrandCreatorsHub({
  creators,
  creatorMedia,
  listingVotes,
  campaigns,
  shortlistedIds,
  initialSubTab = "discover",
  onToggleShortlist,
  onInviteCreator,
  onToast,
}: {
  creators: DemoListing[];
  creatorMedia: Record<string, CreatorMediaState>;
  listingVotes: Record<string, number>;
  campaigns: BrandCampaign[];
  shortlistedIds: string[];
  initialSubTab?: CreatorHubSubTab;
  onToggleShortlist: (creatorId: string) => void;
  onInviteCreator: (creator: DemoListing, campaignId: string, note: string) => void;
  onToast: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<CreatorHubSubTab>(initialSubTab);
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    creators.slice(0, 3).map((c) => c.id)
  );
  const [quickViewCreator, setQuickViewCreator] = useState<DemoListing | null>(null);
  const [inviteTarget, setInviteTarget] = useState<DemoListing | null>(null);
  const [inviteCampaignId, setInviteCampaignId] = useState<string>(campaigns[0]?.id ?? "");
  const [inviteNote, setInviteNote] = useState("");

  // Sync sub-tab when header button clicks Compare
  const [lastInit, setLastInit] = useState<CreatorHubSubTab>(initialSubTab);
  if (lastInit !== initialSubTab) {
    setLastInit(initialSubTab);
    setSubTab(initialSubTab);
  }

  const platforms = useMemo(
    () => Array.from(new Set(creators.map((c) => c.platform))).sort(),
    [creators]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return creators.filter((c) => {
      if (subTab === "shortlist" && !shortlistedIds.includes(c.id)) return false;
      if (platformFilter !== "ALL" && c.platform.toLowerCase() !== platformFilter.toLowerCase()) return false;
      if (verifiedOnly && !c.isVerified) return false;
      if (q && !`${c.displayName} ${c.handle} ${c.platform} ${c.category} ${c.countryCode}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [creators, subTab, shortlistedIds, platformFilter, verifiedOnly, query]);

  const compareList = useMemo(
    () => creators.filter((c) => compareIds.includes(c.id)).slice(0, 4),
    [creators, compareIds]
  );
  const maxVotes = Math.max(1, ...compareList.map((c) => listingVotes[c.id] ?? 0));
  const maxClicks = Math.max(1, ...compareList.map((c) => c.outboundClicks ?? 0));

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        onToast("You can compare up to 4 creators side by side.");
        return prev;
      }
      return [...prev, id];
    });
  }

  function submitInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteTarget) return;
    const chosenId = inviteCampaignId || campaigns[0]?.id;
    if (!chosenId) {
      onToast("Create a brand campaign first to send an invitation.");
      return;
    }
    onInviteCreator(inviteTarget, chosenId, inviteNote.trim());
    setInviteTarget(null);
    setInviteNote("");
  }

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "discover", label: "Discover Creators", icon: Users, count: creators.length },
              { id: "shortlist", label: "Saved Shortlist", icon: Bookmark, count: shortlistedIds.length },
              { id: "compare", label: "Side-by-Side Compare", icon: GitCompare, count: compareList.length },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "text-white shadow-xs"
                    : "border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
                style={active ? { backgroundColor: "var(--accent, #143df5)" } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-[#f4f6fc] dark:bg-[var(--bg)] text-[var(--fg)]"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {subTab !== "compare" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search creators..."
                className="h-9 rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)]"
              />
            </div>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="h-9 rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]"
            >
              <option value="ALL">All Platforms</option>
              {platforms.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setVerifiedOnly((v) => !v)}
              className={`h-9 inline-flex items-center gap-1 rounded-xl border px-3 text-xs font-bold cursor-pointer ${
                verifiedOnly
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)]"
              }`}
            >
              <BadgeCheck className="h-3.5 w-3.5" /> Verified
            </button>
          </div>
        )}
      </div>

      {/* DISCOVER & SHORTLIST */}
      {subTab !== "compare" && (
        filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
            <Users className="mx-auto h-7 w-7 text-slate-400" />
            <p className="text-sm font-extrabold text-[var(--fg)]">
              {subTab === "shortlist" ? "No shortlisted creators yet" : "No matching creators found"}
            </p>
            <p className="text-xs text-[var(--fg-muted)]">
              {subTab === "shortlist"
                ? "Bookmark creators from Discover to organize your campaign outreach shortlist."
                : "Try adjusting your search or platform filter."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((cr) => {
              const saved = shortlistedIds.includes(cr.id);
              const compared = compareIds.includes(cr.id);
              const votes = listingVotes[cr.id] ?? 0;
              return (
                <div
                  key={cr.id}
                  className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 flex flex-col gap-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/45 transition-all"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <CreatorAvatar
                        name={cr.displayName}
                        initials={cr.initials}
                        src={creatorMedia[cr.slug]?.src}
                        imageType={creatorMedia[cr.slug]?.imageType ?? "INITIALS"}
                        accentGradient={cr.accentColor}
                        sizePx={46}
                        roundedClass="rounded-2xl"
                      />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-sm font-extrabold text-[var(--fg)] truncate">
                          {cr.displayName}
                          {cr.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                        </p>
                        <p className="truncate text-[11px] text-[var(--fg-muted)]">
                          {cr.handle} · {cr.platform}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleShortlist(cr.id)}
                      aria-label={saved ? "Remove from shortlist" : "Save to shortlist"}
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border cursor-pointer transition-colors ${
                        saved
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-600"
                          : "border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={saved ? "currentColor" : "none"} />
                    </button>
                  </div>

                  <p className="text-xs text-[var(--fg-muted)] line-clamp-2 min-h-[32px]">
                    {cr.description || cr.title || `${cr.category} creator on ${cr.platform}`}
                  </p>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-2.5 text-center text-[11px]">
                    <div>
                      <p className="text-[10px] text-[var(--fg-muted)]">Votes</p>
                      <p className="font-extrabold tabular-nums text-[var(--fg)]">{votes}</p>
                    </div>
                    <div className="border-x border-[var(--border)]">
                      <p className="text-[10px] text-[var(--fg-muted)]">Clicks</p>
                      <p className="font-extrabold tabular-nums text-[var(--fg)]">{cr.outboundClicks}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[var(--fg-muted)]">Country</p>
                      <p className="font-extrabold text-[var(--fg)]">{cr.countryCode || "—"}</p>
                    </div>
                  </div>

                  <div className="mt-auto grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setQuickViewCreator(cr)}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border)] text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      <Eye className="h-3 w-3" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(cr.id)}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        compared
                          ? "border-[#143df5] bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]"
                          : "border-[var(--border)] text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                      }`}
                    >
                      <GitCompare className="h-3 w-3" /> {compared ? "Added" : "Compare"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInviteTarget(cr);
                        setInviteCampaignId(campaigns[0]?.id ?? "");
                      }}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: "var(--accent, #143df5)" }}
                    >
                      <Send className="h-3 w-3" /> Invite
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* SIDE-BY-SIDE COMPARE (100% IN-PANEL) */}
      {subTab === "compare" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  <GitCompare className="h-4 w-4 text-[#143df5]" /> Compare Creators Side by Side (up to 4)
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Compare organic votes, clicks, verification, platform, and invite the best fit — right inside your panel.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> Organic Metrics Only
              </span>
            </div>

            {creators.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {creators.slice(0, 14).map((c) => {
                  const sel = compareIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCompare(c.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                        sel
                          ? "border-[#143df5] bg-[#143df5] text-white"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      <PlatformIcon platform={c.platform} sizePx={12} />
                      {c.displayName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {compareList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
              Select 2 to 4 creators above or from Discover to compare them side by side.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-[#edf1f9] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)]">
                  <tr>
                    <th className="p-4 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] w-40">
                      Metric
                    </th>
                    {compareList.map((c) => (
                      <th key={c.id} className="p-4">
                        <div className="flex items-center gap-2.5">
                          <CreatorAvatar
                            name={c.displayName}
                            initials={c.initials}
                            src={creatorMedia[c.slug]?.src}
                            imageType={creatorMedia[c.slug]?.imageType ?? "INITIALS"}
                            accentGradient={c.accentColor}
                            sizePx={36}
                            roundedClass="rounded-xl"
                          />
                          <div className="min-w-0">
                            <p className="font-extrabold text-[var(--fg)] truncate flex items-center gap-1">
                              {c.displayName}
                              {c.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                            </p>
                            <p className="text-[10.5px] font-normal text-[var(--fg-muted)] truncate">
                              {c.handle}
                            </p>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f9] dark:divide-[var(--border)]">
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">Platform</td>
                    {compareList.map((c) => (
                      <td key={c.id} className="p-4 font-semibold text-[var(--fg)]">
                        <span className="inline-flex items-center gap-1.5">
                          <PlatformIcon platform={c.platform} sizePx={15} /> {c.platform}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">Category</td>
                    {compareList.map((c) => (
                      <td key={c.id} className="p-4 text-[var(--fg)]">{c.category}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">Country</td>
                    {compareList.map((c) => (
                      <td key={c.id} className="p-4 font-semibold text-[var(--fg)]">{c.countryCode || "Global"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">Verification</td>
                    {compareList.map((c) => (
                      <td key={c.id} className="p-4">
                        {c.isVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </span>
                        ) : (
                          <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--fg-muted)]">
                            Pending
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">
                      <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" /> Organic Votes</span>
                    </td>
                    {compareList.map((c) => {
                      const v = listingVotes[c.id] ?? 0;
                      return (
                        <td key={c.id} className="p-4 space-y-1.5">
                          <span className="font-extrabold tabular-nums text-[var(--fg)]">{v.toLocaleString()}</span>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                            <div className="h-full rounded-full bg-[#143df5]" style={{ width: `${Math.round((v / maxVotes) * 100)}%` }} />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">Profile Clicks</td>
                    {compareList.map((c) => (
                      <td key={c.id} className="p-4 space-y-1.5">
                        <span className="font-extrabold tabular-nums text-[var(--fg)]">{c.outboundClicks.toLocaleString()}</span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round((c.outboundClicks / maxClicks) * 100)}%` }} />
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-[var(--fg-muted)]">Action</td>
                    {compareList.map((c) => (
                      <td key={c.id} className="p-4">
                        <button
                          type="button"
                          onClick={() => {
                            setInviteTarget(c);
                            setInviteCampaignId(campaigns[0]?.id ?? "");
                          }}
                          className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
                          style={{ backgroundColor: "var(--accent, #143df5)" }}
                        >
                          <Send className="h-3 w-3" /> Invite
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CREATOR QUICK VIEW MODAL (IN-PANEL) */}
      {quickViewCreator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setQuickViewCreator(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <CreatorAvatar
                  name={quickViewCreator.displayName}
                  initials={quickViewCreator.initials}
                  src={creatorMedia[quickViewCreator.slug]?.src}
                  imageType={creatorMedia[quickViewCreator.slug]?.imageType ?? "INITIALS"}
                  accentGradient={quickViewCreator.accentColor}
                  sizePx={56}
                  roundedClass="rounded-2xl"
                />
                <div>
                  <h3 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    {quickViewCreator.displayName}
                    {quickViewCreator.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-500" />}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)]">
                    {quickViewCreator.handle} · {quickViewCreator.platform} · {quickViewCreator.countryCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickViewCreator(null)}
                className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="rounded-2xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-3.5 text-xs text-[var(--fg)] leading-relaxed">
              {quickViewCreator.description || quickViewCreator.title || "Verified creator on Degepe."}
            </p>

            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <div className="rounded-xl border border-[var(--border)] p-2.5">
                <p className="text-[10px] text-[var(--fg-muted)]">Category</p>
                <p className="font-bold text-[var(--fg)] truncate">{quickViewCreator.category}</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-2.5">
                <p className="text-[10px] text-[var(--fg-muted)]">Organic Votes</p>
                <p className="font-extrabold tabular-nums text-[var(--fg)]">{listingVotes[quickViewCreator.id] ?? 0}</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] p-2.5">
                <p className="text-[10px] text-[var(--fg-muted)]">Clicks</p>
                <p className="font-extrabold tabular-nums text-[var(--fg)]">{quickViewCreator.outboundClicks}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              {quickViewCreator.publicUrl && (
                <a
                  href={quickViewCreator.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  Channel <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  onToggleShortlist(quickViewCreator.id);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5" />
                {shortlistedIds.includes(quickViewCreator.id) ? "Shortlisted" : "Shortlist"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = quickViewCreator;
                  setQuickViewCreator(null);
                  setInviteTarget(target);
                  setInviteCampaignId(campaigns[0]?.id ?? "");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent, #143df5)" }}
              >
                <Send className="h-3.5 w-3.5" /> Invite to Campaign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INVITE TO CAMPAIGN MODAL */}
      {inviteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setInviteTarget(null)}
        >
          <form
            onSubmit={submitInvite}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  Invite {inviteTarget.displayName}
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Send a direct campaign invitation with transparent brief details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="rounded-lg p-1 text-[var(--fg-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {campaigns.length === 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
                Create a campaign first so you can invite {inviteTarget.displayName} to collaborate.
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                    Select Campaign
                  </label>
                  <select
                    value={inviteCampaignId || campaigns[0]?.id}
                    onChange={(e) => setInviteCampaignId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)]"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({formatCampaignMoney(c.budgetCents, c.currency ?? "USD")})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                    Personal Note to Creator
                  </label>
                  <textarea
                    rows={3}
                    value={inviteNote}
                    onChange={(e) => setInviteNote(e.target.value)}
                    placeholder="Share why you'd love to collaborate and any timeline details..."
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={campaigns.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: "var(--accent, #143df5)" }}
              >
                <Send className="h-3.5 w-3.5" /> Send Invitation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Real Business Analytics & ROI (Zero Dummy Numbers)                        */
/* -------------------------------------------------------------------------- */

export function BrandAnalyticsPanel({
  campaigns,
  brandDeals,
  adCampaigns,
  onToast,
}: {
  campaigns: BrandCampaign[];
  brandDeals: BrandDeal[];
  adCampaigns: AdvertiserCampaign[];
  onToast: (msg: string) => void;
}) {
  const allApps = campaigns.flatMap((c) => c.applications ?? []);
  const approvedApps = allApps.filter((a) => a.status === "APPROVED").length;
  const approvalRate = allApps.length > 0 ? Math.round((approvedApps / allApps.length) * 100) : 0;

  const totalUsdEscrow = brandDeals
    .filter((d) => d.currency === "USD" && d.status !== "REFUNDED")
    .reduce((s, d) => s + d.amountCents, 0);
  const totalInrEscrow = brandDeals
    .filter((d) => d.currency === "INR" && d.status !== "REFUNDED")
    .reduce((s, d) => s + d.amountCents, 0);

  const totalImpressions = adCampaigns.reduce((s, c) => s + c.impressions, 0);
  const totalClicks = adCampaigns.reduce((s, c) => s + c.validClicks, 0);
  const avgCtr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : "0.00";
  const hasAnyData = campaigns.length > 0 || brandDeals.length > 0 || adCampaigns.length > 0;

  function exportFullReport() {
    exportCsvFile(
      "degepe-business-analytics.csv",
      ["Metric", "Value"],
      [
        ["Total Creator Campaigns", campaigns.length],
        ["Active Campaigns", campaigns.filter((c) => c.status === "OPEN").length],
        ["Total Applications", allApps.length],
        ["Approved Applications", approvedApps],
        ["Approval Rate %", approvalRate],
        ["Escrow Deals", brandDeals.length],
        ["USD Escrow Total", (totalUsdEscrow / 100).toFixed(2)],
        ["INR Escrow Total", (totalInrEscrow / 100).toFixed(2)],
        ["Paid Ad Campaigns", adCampaigns.length],
        ["Total Ad Impressions", totalImpressions],
        ["Total Valid Clicks", totalClicks],
        ["Average CTR %", avgCtr],
      ]
    );
    onToast("Exported Business Analytics report CSV!");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#143df5]" /> Business Analytics &amp; ROI
          </h2>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5">
            Live metrics computed strictly from your real campaigns, escrow deals, and paid ads — zero placeholder numbers.
          </p>
        </div>
        <button
          type="button"
          onClick={exportFullReport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" /> Export Report CSV
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <PanelKpiCard
          label="Approval Rate"
          value={`${approvalRate}%`}
          icon={CheckCircle2}
          iconTone="emerald"
          sub={`${approvedApps} / ${allApps.length} applications`}
        />
        <PanelKpiCard
          label="Escrow Volume (USD)"
          value={formatCampaignMoney(totalUsdEscrow, "USD")}
          icon={Lock}
          iconTone="blue"
          sub={totalInrEscrow > 0 ? `+ ${formatCampaignMoney(totalInrEscrow, "INR")}` : "Protected deals"}
        />
        <PanelKpiCard
          label="Ad Impressions"
          value={totalImpressions.toLocaleString()}
          icon={Eye}
          iconTone="violet"
          sub={`${adCampaigns.length} ad campaigns`}
        />
        <PanelKpiCard
          label="Average Ad CTR"
          value={`${avgCtr}%`}
          icon={Sparkles}
          iconTone="amber"
          sub={`${totalClicks.toLocaleString()} valid clicks`}
        />
      </div>

      {!hasAnyData ? (
        <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
          <BarChart3 className="mx-auto h-7 w-7 text-slate-400" />
          <p className="text-sm font-extrabold text-[var(--fg)]">No analytics data yet</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Once you launch a creator campaign or paid ad, real performance charts and ROI metrics will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelBarChart
            title="Campaign funnel breakdown"
            subtitle="Live counts across every workflow stage."
            items={[
              { label: "Campaigns", value: campaigns.length, color: "#143df5" },
              { label: "Apps", value: allApps.length, color: "#8b5cf6" },
              { label: "Approved", value: approvedApps, color: "#10b981" },
              { label: "Escrow", value: brandDeals.length, color: "#f59e0b" },
              { label: "Paid Ads", value: adCampaigns.length, color: "#0284c7" },
            ]}
          />
          <PanelDonutChart
            title="Deal status distribution"
            subtitle="Escrow states across all real deals."
            centerValue={String(brandDeals.length)}
            centerLabel="Deals"
            segments={
              brandDeals.length === 0
                ? [{ label: "No deals yet", value: 1, color: "#e2e8f0", displayValue: "0" }]
                : [
                    {
                      label: "Pending Fund",
                      value: brandDeals.filter((d) => d.status === "PENDING_FUNDING").length,
                      color: "#94a3b8",
                      displayValue: `${brandDeals.filter((d) => d.status === "PENDING_FUNDING").length}`,
                    },
                    {
                      label: "In Escrow",
                      value: brandDeals.filter((d) => d.status === "FUNDED_IN_ESCROW").length,
                      color: "#143df5",
                      displayValue: `${brandDeals.filter((d) => d.status === "FUNDED_IN_ESCROW").length}`,
                    },
                    {
                      label: "Released",
                      value: brandDeals.filter((d) => d.status === "RELEASED_TO_CREATOR").length,
                      color: "#10b981",
                      displayValue: `${brandDeals.filter((d) => d.status === "RELEASED_TO_CREATOR").length}`,
                    },
                  ]
            }
          />
          <div className="lg:col-span-2">
            <PanelAreaChart
              title="Paid ad valid clicks by campaign"
              subtitle="Exact click counts from your launched ad campaigns."
              data={
                adCampaigns.length > 0
                  ? adCampaigns.map((c) => ({
                      label: c.title.slice(0, 10),
                      value: c.validClicks,
                      secondary: c.invalidClicksBlocked,
                    }))
                  : [{ label: "No ads", value: 0, secondary: 0 }]
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
