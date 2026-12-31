"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Bookmark,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  GitCompare,
  Globe,
  Handshake,
  Lock,
  MapPin,
  Megaphone,
  Plus,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import {
  PanelAreaChart,
  PanelBarChart,
  PanelDonutChart,
  PanelKpiCard,
} from "@/components/panel-charts";
import type { DemoListing } from "@/data/demo-data";
import {
  formatCampaignMoney,
  type AdvertiserCampaign,
  type AgencyDeal,
  type AgencyPitchDeck,
  type AgencyProfile,
  type AgencyRosterMember,
  type BrandCurrency,
  type BrandPaymentMethod,
} from "@/lib/ecosystem-store";
import type { CreatorMediaState } from "@/lib/platform-store";

export function exportAgencyCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/*  1. Big Agency Pain Points → Unique Degepe Solutions + Revenue Engine      */
/* -------------------------------------------------------------------------- */

export interface AgencyProblemSolution {
  id: string;
  tag: string;
  problemTitle: string;
  painImpact: string;
  solutionTitle: string;
  solutionDetail: string;
  revenueDriver: string;
  ctaLabel: string;
  targetTab:
    | "deals"
    | "roster"
    | "pitches"
    | "creators"
    | "campaigns"
    | "ads"
    | "plans"
    | "analytics";
  accent: string;
}

export const AGENCY_PROBLEM_SOLUTIONS: AgencyProblemSolution[] = [
  {
    id: "escrow-splits",
    tag: "Payments & Cashflow",
    problemTitle: "Multi-creator payouts, Net-60 delays & split sheet errors",
    painImpact: "Agencies lose 10–14 hrs/week reconciling Excel sheets, GST/TDS deductions & chasing late brand invoices.",
    solutionTitle: "Multi-Creator Escrow + Immutable Split Ledger",
    solutionDetail:
      "Lock Degepe settlement fee & agency commission ONCE at deal creation. Track brand escrow deposits, per-creator payouts, and print GST/invoice statements instantly.",
    revenueDriver: "Generates Escrow Settlement Fee (configurable in Admin) on every settled agency deal.",
    ctaLabel: "Open Deal Escrow",
    targetTab: "deals",
    accent: "#143df5",
  },
  {
    id: "consent-poaching",
    tag: "Trust & Compliance",
    problemTitle: "Unauthorized pitching & talent poaching disputes",
    painImpact: "Rival agencies pitch the same creator without written approval, causing lost brand trust and legal friction.",
    solutionTitle: "Consent-First Representation Lock",
    solutionDetail:
      "Every invited creator stays PENDING_CONSENT until they explicitly authorize your agency from their Creator Dashboard. Locked creators cannot be pitched in proposals or deals.",
    revenueDriver: "Drives Verified Agency Plan upgrades & trust-badged profile visibility.",
    ctaLabel: "Manage Roster Lock",
    targetTab: "roster",
    accent: "#059669",
  },
  {
    id: "exclusivity-scope",
    tag: "Contracts & Rights",
    problemTitle: "Exclusivity clashes, unpaid ad usage rights & endless revisions",
    painImpact: "Brands reuse creator reels as paid ads for months without paying whitelisting fees, or drag campaigns through 6+ unpaid revisions.",
    solutionTitle: "Usage Rights Vault + Exclusivity Conflict Detector",
    solutionDetail:
      "Every deal tracks usage-rights window, whitelisting rights, exclusivity niche alerts (warns automatically if a creator is double-booked), #ad compliance & revision caps.",
    revenueDriver: "Included in Pro & Enterprise Agency SaaS plans with auditable Admin logs.",
    ctaLabel: "Inspect Deal Contracts",
    targetTab: "deals",
    accent: "#7c3aed",
  },
  {
    id: "pitch-fatigue",
    tag: "Sales Velocity",
    problemTitle: "4–6 hours wasted building PDF pitch decks per brand inquiry",
    painImpact: "By the time an agency manually formats slides with follower stats, fast brands book a competing agency.",
    solutionTitle: "1-Click Client Pitch Builder + Live Brief Sync",
    solutionDetail:
      "Pull verified creators straight from your roster or Degepe directory, compare side-by-side in-panel, generate a shareable pitch proposal in 60 seconds, and pitch directly into /brand briefs.",
    revenueDriver: "Converts more /brand briefs into escrow-settled deals + Featured CPC boost demand.",
    ctaLabel: "Build Pitch Deck",
    targetTab: "pitches",
    accent: "#d97706",
  },
  {
    id: "lead-gen-margin",
    tag: "Inbound Growth & Margin",
    problemTitle: "Cold outreach fatigue & blind per-creator profitability",
    painImpact: "Large agencies don't know which creators deliver real net margin vs. which clients eat team hours, and struggle for high-ticket inbound leads.",
    solutionTitle: "Sponsored Directory Boosts + Net Margin Analytics",
    solutionDetail:
      "Boost your verified agency profile at the top of /agencies via CPC credits, track real gross-to-net agency profit per deal, and eliminate unprofitable retainers.",
    revenueDriver: "Direct CPC Ad Credit packs, Sponsored Directory slots & Agency SaaS recurring revenue.",
    ctaLabel: "Launch Paid Boost",
    targetTab: "ads",
    accent: "#e11d48",
  },
];

export function AgencySolutionsBlueprint({
  platformFeePct,
  onNavigateTab,
}: {
  platformFeePct: number;
  onNavigateTab: (tab: AgencyProblemSolution["targetTab"]) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-gradient-to-br from-[#f8faff] via-white to-[#f5f3ff] dark:from-[var(--surface)] dark:via-[var(--surface)] dark:to-[var(--bg)] p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9efff] dark:bg-[#143df5]/20 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#143df5] dark:text-[#86a8ff]">
              <Sparkles className="h-3 w-3" /> Industry Problem → Solution Blueprint
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--fg)]">
              Why Top Talent Agencies Switch to Degepe
            </h2>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Every module below was engineered to eliminate a real, expensive bottleneck faced by mid-to-enterprise creator agencies — while generating sustainable platform revenue through SaaS plans, escrow settlement fees, and sponsored growth boosts.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-4 py-3 text-right shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Live Escrow Fee
            </p>
            <p className="text-2xl font-black tabular-nums text-[#143df5] dark:text-[#86a8ff]">
              {platformFeePct}%
            </p>
            <p className="text-[10px] text-[var(--fg-muted)]">Admin-controlled rate</p>
          </div>
        </div>
      </div>

      {/* Problem → Solution Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {AGENCY_PROBLEM_SOLUTIONS.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 flex flex-col gap-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/45 transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold text-white"
                style={{ backgroundColor: item.accent }}
              >
                0{idx + 1} · {item.tag}
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab(item.targetTab)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#143df5] dark:text-[#86a8ff] hover:underline cursor-pointer"
              >
                {item.ctaLabel} <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-3 space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Real Agency Problem
              </p>
              <p className="text-xs font-extrabold text-[var(--fg)]">{item.problemTitle}</p>
              <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">{item.painImpact}</p>
            </div>

            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3 space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Degepe Unique Solution
              </p>
              <p className="text-xs font-extrabold text-[var(--fg)]">{item.solutionTitle}</p>
              <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">{item.solutionDetail}</p>
            </div>

            <div className="mt-auto flex items-center gap-2 rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-[11px]">
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-[#143df5]" />
              <span className="text-[var(--fg-muted)]">
                <strong className="text-[var(--fg)]">Revenue Engine:</strong> {item.revenueDriver}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Multi-Stream Project Revenue Architecture */}
      <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-emerald-500" /> Degepe Ecosystem Revenue Streams from Agencies
            </h3>
            <p className="text-[11px] text-[var(--fg-muted)]">
              4 compounding monetization layers synced live with Admin Plans &amp; Unified Ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("plans")}
            className="inline-flex items-center gap-1 rounded-xl bg-[#143df5] px-3.5 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
          >
            View Agency Plans <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
          {[
            {
              title: "Agency SaaS Plans",
              metric: "Monthly / Annual",
              desc: "Recurring subscriptions for higher roster limits, team seats, verified badges & pitch tools.",
              action: () => onNavigateTab("plans"),
            },
            {
              title: "Escrow Settlement Fee",
              metric: `${platformFeePct}% per settled deal`,
              desc: "Platform fee snapshotted once on agency-managed brand deals settled via Admin Escrow.",
              action: () => onNavigateTab("deals"),
            },
            {
              title: "Sponsored Directory Boosts",
              metric: "CPC Credit Packs",
              desc: "Agencies buy paid placements on /agencies & directories to capture inbound brand retainers.",
              action: () => onNavigateTab("ads"),
            },
            {
              title: "Cross-Panel Brief Deals",
              metric: "Brand Escrow Fee",
              desc: "When an agency pitches roster talent into /brand campaigns, standard escrow fees apply automatically.",
              action: () => onNavigateTab("campaigns"),
            },
          ].map((s) => (
            <button
              key={s.title}
              type="button"
              onClick={s.action}
              className="rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-4 text-left space-y-1.5 hover:border-[#143df5] cursor-pointer transition-colors"
            >
              <p className="text-[10.5px] font-extrabold text-[#143df5] dark:text-[#86a8ff]">{s.metric}</p>
              <p className="font-extrabold text-[var(--fg)]">{s.title}</p>
              <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">{s.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. In-Panel Creator Discovery, Shortlist, Compare & 1-Click Roster Invite */
/* -------------------------------------------------------------------------- */

export type AgencyCreatorSubTab = "discover" | "shortlist" | "compare";

export function AgencyCreatorDiscoveryHub({
  creators,
  creatorMedia,
  listingVotes,
  roster,
  shortlistedIds,
  initialSubTab = "discover",
  onToggleShortlist,
  onInviteToRoster,
  onToast,
}: {
  creators: DemoListing[];
  creatorMedia: Record<string, CreatorMediaState>;
  listingVotes: Record<string, number>;
  roster: AgencyRosterMember[];
  shortlistedIds: string[];
  initialSubTab?: AgencyCreatorSubTab;
  onToggleShortlist: (creatorId: string) => void;
  onInviteToRoster: (creator: DemoListing, commissionPct: number, tier: "FLAGSHIP" | "PRO" | "RISING") => void;
  onToast: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<AgencyCreatorSubTab>(initialSubTab);
  const [lastInit, setLastInit] = useState<AgencyCreatorSubTab>(initialSubTab);
  if (lastInit !== initialSubTab) {
    setLastInit(initialSubTab);
    setSubTab(initialSubTab);
  }

  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    creators.slice(0, 3).map((c) => c.id)
  );
  const [inviteTarget, setInviteTarget] = useState<DemoListing | null>(null);
  const [inviteCommission, setInviteCommission] = useState(15);
  const [inviteTier, setInviteTier] = useState<"FLAGSHIP" | "PRO" | "RISING">("PRO");
  const [quickView, setQuickView] = useState<DemoListing | null>(null);

  const rosterHandles = useMemo(
    () => new Set(roster.map((m) => m.handle.toLowerCase())),
    [roster]
  );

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "discover", label: "Discover Creators", icon: Users, count: creators.length },
              { id: "shortlist", label: "Shortlist", icon: Bookmark, count: shortlistedIds.length },
              { id: "compare", label: "Compare Side-by-Side", icon: GitCompare, count: compareList.length },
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

      {subTab !== "compare" && (
        filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
            <Users className="mx-auto h-7 w-7 text-slate-400" />
            <p className="text-sm font-extrabold text-[var(--fg)]">
              {subTab === "shortlist" ? "No shortlisted creators yet" : "No creators match your filters"}
            </p>
            <p className="text-xs text-[var(--fg-muted)]">
              {subTab === "shortlist"
                ? "Bookmark creators to shortlist talent before sending consent-first roster invitations."
                : "Try clearing search or platform filters to view all live creators."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((cr) => {
              const saved = shortlistedIds.includes(cr.id);
              const compared = compareIds.includes(cr.id);
              const inRoster = rosterHandles.has(cr.handle.toLowerCase());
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
                      onClick={() => setQuickView(cr)}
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
                      disabled={inRoster}
                      onClick={() => {
                        setInviteTarget(cr);
                        setInviteCommission(15);
                        setInviteTier("PRO");
                      }}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-lg text-[11px] font-bold text-white cursor-pointer disabled:bg-emerald-600/80 disabled:cursor-default hover:opacity-90"
                      style={!inRoster ? { backgroundColor: "var(--accent, #143df5)" } : undefined}
                    >
                      {inRoster ? (
                        <>
                          <Check className="h-3 w-3" /> Roster
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3 w-3" /> Recruit
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {subTab === "compare" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  <GitCompare className="h-4 w-4 text-[#143df5]" /> Side-by-Side Roster Comparison (up to 4)
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Compare verified creators before pitching to brands or sending a consent-first roster invitation.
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
              Select up to 4 creators from Discover to compare metrics side by side.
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
                    {compareList.map((c) => {
                      const inRoster = rosterHandles.has(c.handle.toLowerCase());
                      return (
                        <td key={c.id} className="p-4">
                          <button
                            type="button"
                            disabled={inRoster}
                            onClick={() => setInviteTarget(c)}
                            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer disabled:bg-emerald-600/80 disabled:cursor-default"
                            style={!inRoster ? { backgroundColor: "var(--accent, #143df5)" } : undefined}
                          >
                            {inRoster ? "In Roster" : "Invite to Roster"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick View Modal */}
      {quickView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setQuickView(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <CreatorAvatar
                  name={quickView.displayName}
                  initials={quickView.initials}
                  src={creatorMedia[quickView.slug]?.src}
                  imageType={creatorMedia[quickView.slug]?.imageType ?? "INITIALS"}
                  accentGradient={quickView.accentColor}
                  sizePx={54}
                  roundedClass="rounded-2xl"
                />
                <div>
                  <h3 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    {quickView.displayName}
                    {quickView.isVerified && <BadgeCheck className="h-4 w-4 text-emerald-500" />}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)]">
                    {quickView.handle} · {quickView.platform} · {quickView.countryCode || "Global"}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setQuickView(null)} className="p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="rounded-2xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-3.5 text-xs text-[var(--fg)] leading-relaxed">
              {quickView.description || quickView.title || "Verified creator on Degepe."}
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
              {quickView.publicUrl && (
                <a
                  href={quickView.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  Channel <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                disabled={rosterHandles.has(quickView.handle.toLowerCase())}
                onClick={() => {
                  const target = quickView;
                  setQuickView(null);
                  setInviteTarget(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:bg-emerald-600/80"
                style={{ backgroundColor: "var(--accent, #143df5)" }}
              >
                <UserPlus className="h-3.5 w-3.5" /> Send Roster Invite
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Consent-First Invite Modal */}
      {inviteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setInviteTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onInviteToRoster(inviteTarget, inviteCommission, inviteTier);
              setInviteTarget(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  Invite {inviteTarget.displayName} to Roster
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Creator stays PENDING_CONSENT until they explicitly approve in their dashboard.
                </p>
              </div>
              <button type="button" onClick={() => setInviteTarget(null)} className="p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Agency Commission %</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={inviteCommission}
                  onChange={(e) => setInviteCommission(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)] font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Roster Tier</label>
                <select
                  value={inviteTier}
                  onChange={(e) => setInviteTier(e.target.value as "FLAGSHIP" | "PRO" | "RISING")}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]"
                >
                  <option value="FLAGSHIP">Flagship</option>
                  <option value="PRO">Pro</option>
                  <option value="RISING">Rising</option>
                </select>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
              <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>
                Representation invite links directly to <strong>{inviteTarget.ownerEmail || inviteTarget.handle}</strong>. Zero unauthorized account control.
              </span>
            </div>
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
              >
                <Send className="h-3.5 w-3.5" /> Send Consent Invite
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. 1-Click Client Pitch Deck Builder                                      */
/* -------------------------------------------------------------------------- */

export function AgencyPitchDeckBuilder({
  agencyName,
  roster,
  pitchDecks,
  consentLockEnabled,
  onCreateDeck,
  onUpdateDeck,
  onDeleteDeck,
  onConvertToDeal,
  onToast,
}: {
  agencyName: string;
  roster: AgencyRosterMember[];
  pitchDecks: AgencyPitchDeck[];
  consentLockEnabled: boolean;
  onCreateDeck: (deck: Omit<AgencyPitchDeck, "id" | "shareCode" | "status" | "createdAt">) => void;
  onUpdateDeck: (id: string, patch: Partial<Omit<AgencyPitchDeck, "id">>) => void;
  onDeleteDeck: (id: string) => void;
  onConvertToDeal: (deck: AgencyPitchDeck) => void;
  onToast: (msg: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [targetBrand, setTargetBrand] = useState("");
  const [goal, setGoal] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [currency, setCurrency] = useState<BrandCurrency>("USD");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customEstimate, setCustomEstimate] = useState<number>(0);
  const [notes, setNotes] = useState("");

  const availableRoster = consentLockEnabled
    ? roster.filter((m) => m.consentStatus === "AUTHORIZED")
    : roster;

  const autoEstimateCents = useMemo(
    () =>
      roster
        .filter((m) => selectedIds.includes(m.id))
        .reduce((s, m) => s + (m.baseRateCents ?? 100000), 0),
    [roster, selectedIds]
  );

  function toggleMember(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !targetBrand.trim()) return;
    const picked = roster.filter((m) => selectedIds.includes(m.id));
    const totalEstimateCents =
      customEstimate > 0 ? Math.round(customEstimate) * 100 : autoEstimateCents || 250000;
    onCreateDeck({
      title: title.trim(),
      targetBrand: targetBrand.trim(),
      campaignGoal: goal.trim() || "High-converting creator partnership with transparent #ad compliance.",
      platform,
      currency,
      totalEstimateCents,
      memberIds: picked.map((m) => m.id),
      memberNames: picked.length > 0 ? picked.map((m) => m.creatorName) : ["TBD Roster"],
      notes: notes.trim() || undefined,
    });
    setTitle("");
    setTargetBrand("");
    setGoal("");
    setSelectedIds([]);
    setCustomEstimate(0);
    setNotes("");
    onToast("Client pitch proposal created!");
  }

  function copyPitchSummary(deck: AgencyPitchDeck) {
    const text = [
      `🎯 PROPOSAL: ${deck.title}`,
      `Prepared by: ${agencyName} (Verified on Degepe)`,
      `Client Brand: ${deck.targetBrand}`,
      `Platform: ${deck.platform}`,
      `Estimated Package: ${formatCampaignMoney(deck.totalEstimateCents, deck.currency)}`,
      `Talent Roster: ${deck.memberNames.join(", ")}`,
      `Goal: ${deck.campaignGoal}`,
      `Protection: Escrow-backed milestones + #ad compliance + immutable split ledger`,
      `Reference Code: ${deck.shareCode}`,
    ].join("\n");
    void navigator.clipboard?.writeText(text);
    onToast(`Copied proposal summary (${deck.shareCode}) to clipboard!`);
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-[#143df5]" /> 1-Click Brand Pitch Proposal Builder
            </h2>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Stop spending hours on PDF slides — assemble verified roster talent, auto-estimate budget, copy/share, or convert into an active escrow deal.
            </p>
          </div>
          {consentLockEnabled && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              <Lock className="h-3 w-3" /> Consent Lock ON (Only Authorized Talent)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Proposal title (e.g. Q1 Tech Launch)"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
          />
          <input
            required
            value={targetBrand}
            onChange={(e) => setTargetBrand(e.target.value)}
            placeholder="Target brand name"
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
          />
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]"
          >
            <option>YouTube</option>
            <option>Instagram</option>
            <option>TikTok</option>
            <option>X</option>
            <option>LinkedIn</option>
          </select>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as BrandCurrency)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 font-bold text-[var(--fg)]"
            >
              <option value="USD">USD</option>
              <option value="INR">INR</option>
            </select>
            <input
              type="number"
              min={0}
              value={customEstimate || ""}
              onChange={(e) => setCustomEstimate(Number(e.target.value) || 0)}
              placeholder={`Auto (${Math.round(autoEstimateCents / 100)})`}
              className="col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
            />
          </div>
        </div>

        <input
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Campaign objective, deliverables & expected ROI..."
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
        />

        <div className="space-y-2">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">
            Select Talent for Proposal ({selectedIds.length} selected)
          </p>
          {availableRoster.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-[11px] text-[var(--fg-muted)]">
              {consentLockEnabled && roster.length > 0
                ? "All current roster creators are PENDING_CONSENT. Authorize them first (or toggle Consent Lock in Security) to include them in pitches."
                : "No roster creators yet. Invite creators from the Roster or Discover tab first."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableRoster.map((m) => {
                const active = selectedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMember(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? "border-[#143df5] bg-[#143df5] text-white"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                    }`}
                  >
                    <PlatformIcon platform={m.platform} sizePx={12} />
                    {m.creatorName}
                    {m.consentStatus === "AUTHORIZED" && <CheckCircle2 className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-xs text-[var(--fg-muted)]">
            Estimated Package:{" "}
            <strong className="text-[var(--fg)] tabular-nums">
              {formatCampaignMoney(
                customEstimate > 0 ? Math.round(customEstimate) * 100 : autoEstimateCents,
                currency
              )}
            </strong>
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" /> Create Proposal
          </button>
        </div>
      </form>

      {pitchDecks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-10 text-center space-y-2">
          <FileText className="mx-auto h-7 w-7 text-slate-400" />
          <p className="text-sm font-extrabold text-[var(--fg)]">No client pitch proposals yet</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Build your first multi-creator proposal above to win brand retainers faster.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pitchDecks.map((deck) => (
            <div
              key={deck.id}
              className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3 text-xs shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                    {deck.shareCode} · {deck.platform}
                  </span>
                  <h3 className="text-sm font-extrabold text-[var(--fg)] mt-0.5">{deck.title}</h3>
                  <p className="text-[11px] text-[var(--fg-muted)]">For {deck.targetBrand}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    deck.status === "ACCEPTED"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : deck.status === "SENT"
                        ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                        : "bg-slate-500/15 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {deck.status}
                </span>
              </div>

              <p className="text-[var(--fg-muted)] line-clamp-2">{deck.campaignGoal}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-3">
                <div>
                  <p className="text-[10px] font-bold text-[var(--fg-muted)]">Talent Included</p>
                  <p className="font-bold text-[var(--fg)]">{deck.memberNames.join(", ")}</p>
                </div>
                <p className="text-sm font-extrabold tabular-nums text-[#143df5] dark:text-[#86a8ff]">
                  {formatCampaignMoney(deck.totalEstimateCents, deck.currency)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyPitchSummary(deck)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]"
                  >
                    <Copy className="h-3 w-3" /> Copy Summary
                  </button>
                  {deck.status === "DRAFT" && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateDeck(deck.id, { status: "SENT" });
                        onToast(`Marked "${deck.title}" as SENT.`);
                      }}
                      className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer"
                    >
                      Mark Sent
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onConvertToDeal(deck)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
                  >
                    <Handshake className="h-3 w-3" /> Convert to Deal
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteDeck(deck.id)}
                  className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. Real Agency Margin & Revenue Analytics (Zero Dummy Numbers)            */
/* -------------------------------------------------------------------------- */

export function AgencyAnalyticsPanel({
  roster,
  deals,
  inquiries,
  adCampaigns,
  platformFeePct,
  onToast,
}: {
  roster: AgencyRosterMember[];
  deals: AgencyDeal[];
  inquiries: Array<{ status: string }>;
  adCampaigns: AdvertiserCampaign[];
  platformFeePct: number;
  onToast: (msg: string) => void;
}) {
  const authorized = roster.filter((m) => m.consentStatus === "AUTHORIZED").length;
  const consentRate = roster.length > 0 ? Math.round((authorized / roster.length) * 100) : 0;
  const settledDeals = deals.filter((d) => d.status === "SETTLED");
  const convertedInq = inquiries.filter((i) => i.status === "CONVERTED").length;
  const conversionRate =
    inquiries.length > 0 ? Math.round((convertedInq / inquiries.length) * 100) : 0;

  const usdGross = deals.filter((d) => d.currency === "USD").reduce((s, d) => s + d.grossBudgetCents, 0);
  const usdAgency = deals.filter((d) => d.currency === "USD").reduce((s, d) => s + d.agencyShareCents, 0);
  const usdPlatFee = deals.filter((d) => d.currency === "USD").reduce((s, d) => s + (d.platformFeeCents ?? 0), 0);
  const inrGross = deals.filter((d) => d.currency === "INR").reduce((s, d) => s + d.grossBudgetCents, 0);
  const inrAgency = deals.filter((d) => d.currency === "INR").reduce((s, d) => s + d.agencyShareCents, 0);

  const hasData = roster.length > 0 || deals.length > 0 || inquiries.length > 0 || adCampaigns.length > 0;

  function exportReport() {
    exportAgencyCsv(
      "degepe-agency-analytics.csv",
      ["Metric", "Value"],
      [
        ["Managed Creators", roster.length],
        ["Authorized Creators", authorized],
        ["Consent Rate %", consentRate],
        ["Total Client Deals", deals.length],
        ["Settled Deals", settledDeals.length],
        ["Inquiry Conversion Rate %", conversionRate],
        ["USD Gross Pipeline", (usdGross / 100).toFixed(2)],
        ["USD Agency Net Commission", (usdAgency / 100).toFixed(2)],
        ["USD Degepe Settlement Fee", (usdPlatFee / 100).toFixed(2)],
        ["INR Gross Pipeline", (inrGross / 100).toFixed(2)],
        ["INR Agency Net Commission", (inrAgency / 100).toFixed(2)],
        ["Current Settlement Fee %", platformFeePct],
      ]
    );
    onToast("Exported Agency Analytics & Margin CSV!");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#143df5]" /> Agency Profit, Margin &amp; Platform Analytics
          </h2>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5">
            Real numbers calculated strictly from your managed roster, deals, inquiries, and paid directory boosts — zero placeholder stats.
          </p>
        </div>
        <button
          type="button"
          onClick={exportReport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" /> Export Margin CSV
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <PanelKpiCard
          label="Agency Net Revenue (USD)"
          value={formatCampaignMoney(usdAgency, "USD")}
          icon={DollarSign}
          iconTone="emerald"
          sub={inrAgency > 0 ? `+ ${formatCampaignMoney(inrAgency, "INR")}` : "Commission earned"}
        />
        <PanelKpiCard
          label="Escrow Settlement Fee"
          value={formatCampaignMoney(usdPlatFee, "USD")}
          icon={ShieldCheck}
          iconTone="blue"
          sub={`${platformFeePct}% Degepe protection fee`}
        />
        <PanelKpiCard
          label="Consent Health"
          value={`${consentRate}%`}
          icon={Lock}
          iconTone="violet"
          sub={`${authorized} / ${roster.length} authorized`}
        />
        <PanelKpiCard
          label="Inquiry Conversion"
          value={`${conversionRate}%`}
          icon={TrendingUp}
          iconTone="amber"
          sub={`${convertedInq} / ${inquiries.length} inquiries`}
        />
      </div>

      {!hasData ? (
        <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
          <BarChart3 className="mx-auto h-7 w-7 text-slate-400" />
          <p className="text-sm font-extrabold text-[var(--fg)]">No analytics data yet</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Invite creators, convert inquiries, or launch a client deal to populate live profitability charts automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PanelBarChart
            title="Roster tier composition"
            subtitle="Live breakdown across Flagship, Pro & Rising talent."
            items={[
              {
                label: "Flagship",
                value: roster.filter((m) => m.tier === "FLAGSHIP").length,
                color: "#d97706",
              },
              {
                label: "Pro",
                value: roster.filter((m) => m.tier === "PRO").length,
                color: "#143df5",
              },
              {
                label: "Rising",
                value: roster.filter((m) => m.tier === "RISING").length,
                color: "#10b981",
              },
              {
                label: "Deals",
                value: deals.length,
                color: "#7c3aed",
              },
            ]}
          />
          <PanelDonutChart
            title="Deal pipeline status"
            subtitle="Escrow & execution progress across client deals."
            centerValue={String(deals.length)}
            centerLabel="Deals"
            segments={
              deals.length === 0
                ? [{ label: "No deals yet", value: 1, color: "#e2e8f0", displayValue: "0" }]
                : [
                    {
                      label: "Proposal",
                      value: deals.filter((d) => d.status === "PROPOSAL").length,
                      color: "#94a3b8",
                      displayValue: `${deals.filter((d) => d.status === "PROPOSAL").length}`,
                    },
                    {
                      label: "Active",
                      value: deals.filter((d) => d.status === "ACTIVE").length,
                      color: "#143df5",
                      displayValue: `${deals.filter((d) => d.status === "ACTIVE").length}`,
                    },
                    {
                      label: "Settled",
                      value: settledDeals.length,
                      color: "#10b981",
                      displayValue: `${settledDeals.length}`,
                    },
                    {
                      label: "Disputed",
                      value: deals.filter((d) => d.status === "DISPUTED").length,
                      color: "#e11d48",
                      displayValue: `${deals.filter((d) => d.status === "DISPUTED").length}`,
                    },
                  ]
            }
          />
          <div className="lg:col-span-2">
            <PanelAreaChart
              title="Paid directory boosts & clicks"
              subtitle="Live performance from your active /agencies sponsored placements."
              data={
                adCampaigns.length > 0
                  ? adCampaigns.map((c) => ({
                      label: c.title.slice(0, 12),
                      value: c.validClicks,
                      secondary: c.invalidClicksBlocked,
                    }))
                  : [{ label: "No boosts", value: 0, secondary: 0 }]
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. In-Panel Public /agencies Listing Preview                              */
/* -------------------------------------------------------------------------- */

export function AgencyPublicPreviewPanel({
  profile,
  rosterCount,
  avgCommission,
  onEditProfile,
  onBoostListing,
}: {
  profile: AgencyProfile | undefined;
  rosterCount: number;
  avgCommission: number;
  onEditProfile: () => void;
  onBoostListing: () => void;
}) {
  if (!profile) {
    return (
      <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-3">
        <Building2 className="mx-auto h-8 w-8 text-slate-400" />
        <h3 className="text-base font-extrabold text-[var(--fg)]">Your agency profile isn&apos;t published yet</h3>
        <p className="mx-auto max-w-md text-xs text-[var(--fg-muted)]">
          Complete your agency name, tagline, logo, and starting retainer inside Profile &amp; Password to publish live to <code className="font-mono">/agencies</code>.
        </p>
        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-5 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
        >
          Complete Profile to Publish
        </button>
      </div>
    );
  }

  const initials = profile.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#e9efff] dark:bg-[#143df5]/20 px-2.5 py-0.5 text-[10.5px] font-bold text-[#143df5] dark:text-[#86a8ff]">
            <Eye className="h-3 w-3" /> Live In-Panel Showcase Preview
          </span>
          <h2 className="text-base font-extrabold text-[var(--fg)] mt-1">
            How Brands &amp; Creators See You on /agencies
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Exact live preview synced from your Agency Profile — boost your card to rank at the top of the directory.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEditProfile}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={onBoostListing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
          >
            <Megaphone className="h-3.5 w-3.5" /> Boost Placement
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-md">
        <div className="relative h-40 w-full bg-gradient-to-br from-[#0B1221] via-[#172554] to-[#312e81] overflow-hidden">
          {profile.bannerImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.bannerImage} alt={profile.name} className="h-full w-full object-cover opacity-90" />
          )}
          <span className="absolute right-3 top-3 rounded-full bg-black/65 px-3 py-1 text-[10.5px] font-bold text-white backdrop-blur-xs">
            {profile.status}
          </span>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {profile.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.logoUrl} alt={profile.name} className="h-14 w-14 rounded-2xl border border-[var(--border)] object-cover" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#143df5] text-base font-black text-white">
                  {initials}
                </span>
              )}
              <div>
                <h3 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  {profile.name}
                  {profile.verified && <BadgeCheck className="h-4.5 w-4.5 text-emerald-500" />}
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">{profile.tagline}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {profile.location}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> SLA {profile.responseSla}</span>
                  <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 text-amber-500 fill-amber-500" /> {profile.rating.toFixed(1)}</span>
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
              <Zap className="h-3 w-3" /> Verified Partner
            </span>
          </div>

          <p className="text-xs text-[var(--fg)] leading-relaxed">{profile.description}</p>

          <div className="flex flex-wrap gap-1.5">
            {profile.specialties.map((s) => (
              <span key={s} className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-bold text-[var(--fg)]">
                {s}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-3.5 text-center text-xs">
            <div>
              <p className="text-[10px] font-bold text-[var(--fg-muted)]">Roster</p>
              <p className="font-extrabold text-[var(--fg)]">{Math.max(profile.rosterSize, rosterCount)}+ Creators</p>
            </div>
            <div className="border-x border-[var(--border)]">
              <p className="text-[10px] font-bold text-[var(--fg-muted)]">Avg Split</p>
              <p className="font-extrabold text-[#143df5]">{avgCommission || profile.avgCommissionPct}% Fee</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[var(--fg-muted)]">Starting At</p>
              <p className="font-extrabold text-emerald-600">
                {formatCampaignMoney(profile.startingRetainerCents, profile.currency)}
              </p>
            </div>
          </div>

          {profile.website && (
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#143df5] hover:underline"
            >
              <Globe className="h-3.5 w-3.5" /> {profile.website} <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  6. Deal Contract, Exclusivity Conflict, Checklist & Escrow Payout Modal   */
/* -------------------------------------------------------------------------- */

export function AgencyDealDetailModal({
  deal,
  allDeals,
  agencyName,
  onClose,
  onUpdateDeal,
  onFundEscrow,
  onToast,
}: {
  deal: AgencyDeal;
  allDeals: AgencyDeal[];
  agencyName: string;
  onClose: () => void;
  onUpdateDeal: (id: string, patch: Partial<Omit<AgencyDeal, "id">>) => void;
  onFundEscrow: (id: string, method: BrandPaymentMethod, ref?: string) => void;
  onToast: (msg: string) => void;
}) {
  const [newCheckLabel, setNewCheckLabel] = useState("");
  const [payMethod, setPayMethod] = useState<BrandPaymentMethod>("RAZORPAY_UPI");
  const [payRef, setPayRef] = useState("");

  const terms = deal.contractTerms ?? {};
  const revUsed = deal.revisionsUsed ?? 0;
  const revLimit = terms.revisionLimit ?? 2;
  const scopeCreep = revUsed >= revLimit;
  const checklist = deal.deliverableChecklist ?? [];
  const doneCount = checklist.filter((i) => i.done).length;
  const splits = deal.creatorSplits ?? [];

  // Exclusivity conflict check across other active deals
  const conflicts = useMemo(() => {
    const excl = (terms.exclusivityCategory ?? "").trim().toLowerCase();
    if (!excl) return [];
    return allDeals.filter((other) => {
      if (other.id === deal.id || other.status === "SETTLED") return false;
      const otherExcl = (other.contractTerms?.exclusivityCategory ?? "").trim().toLowerCase();
      if (!otherExcl || otherExcl !== excl) return false;
      return other.rosterMemberIds.some((id) => deal.rosterMemberIds.includes(id));
    });
  }, [allDeals, deal.id, deal.rosterMemberIds, terms.exclusivityCategory]);

  function toggleChecklist(itemId: string) {
    const next = checklist.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i));
    onUpdateDeal(deal.id, { deliverableChecklist: next });
  }

  function addChecklistItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newCheckLabel.trim()) return;
    onUpdateDeal(deal.id, {
      deliverableChecklist: [
        ...checklist,
        { id: `chk-${Date.now()}`, label: newCheckLabel.trim(), done: false },
      ],
    });
    setNewCheckLabel("");
  }

  function toggleCreatorPaid(memberId: string) {
    const next = splits.map((s) =>
      s.rosterMemberId === memberId ? { ...s, paid: !s.paid } : s
    );
    onUpdateDeal(deal.id, { creatorSplits: next });
    onToast("Updated creator payout status.");
  }

  function printStatement() {
    const html = `<!doctype html><html><head><title>Statement ${deal.invoiceNumber || deal.id}</title>
    <style>body{font-family:system-ui,sans-serif;padding:32px;color:#0f172a;max-width:720px;margin:0 auto;}
    h1{font-size:20px;margin-bottom:4px;} .muted{color:#64748b;font-size:12px;}
    table{width:100%;border-collapse:collapse;margin-top:20px;font-size:13px;}
    th,td{border-bottom:1px solid #e2e8f0;padding:10px 8px;text-align:left;}
    .right{text-align:right;} .badge{display:inline-block;padding:4px 10px;border-radius:99px;background:#eef2ff;color:#143df5;font-weight:700;font-size:11px;}</style></head>
    <body><h1>${agencyName} — Settlement Statement</h1>
    <p class="muted">Invoice: ${deal.invoiceNumber || deal.id} · Brand: ${deal.brandName} · Campaign: ${deal.campaignTitle} · Due: ${deal.deadlineLabel}</p>
    <p class="badge">Escrow Status: ${deal.escrowStatus || "UNFUNDED"} · Deal Status: ${deal.status}</p>
    <table><tr><th>Item</th><th class="right">Amount (${deal.currency})</th></tr>
    <tr><td>Gross Brand Budget</td><td class="right">${formatCampaignMoney(deal.grossBudgetCents, deal.currency)}</td></tr>
    <tr><td>Degepe Escrow Settlement Fee (${deal.platformFeePct ?? 3}%)</td><td class="right">−${formatCampaignMoney(deal.platformFeeCents ?? 0, deal.currency)}</td></tr>
    <tr><td>Agency Management Commission (${deal.agencyCommissionPct}%)</td><td class="right">${formatCampaignMoney(deal.agencyShareCents, deal.currency)}</td></tr>
    <tr><td><strong>Creator Payout Pool</strong></td><td class="right"><strong>${formatCampaignMoney(deal.creatorPoolCents, deal.currency)}</strong></td></tr></table>
    <p class="muted" style="margin-top:20px;">Usage Rights: ${terms.usageRightsDays ?? 30} days · Whitelisting: ${terms.whitelistingIncluded ? "Yes" : "No"} · Exclusivity: ${terms.exclusivityCategory || "None"} (${terms.exclusivityDays ?? 0}d) · Revision Cap: ${revUsed}/${revLimit}</p>
    <script>window.print();</script></body></html>`;
    const win = window.open("", "_blank", "width=800,height=700");
    if (win) {
      win.document.write(html);
      win.document.close();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div>
            <p className="font-mono text-[10.5px] font-bold text-[var(--fg-muted)]">
              {deal.invoiceNumber || deal.id} · {deal.platform} · Due {deal.deadlineLabel}
            </p>
            <h3 className="text-lg font-extrabold text-[var(--fg)]">{deal.campaignTitle}</h3>
            <p className="text-xs text-[var(--fg-muted)]">
              Brand: <strong className="text-[var(--fg)]">{deal.brandName}</strong> · Talent:{" "}
              <strong className="text-[var(--fg)]">{deal.rosterMemberNames.join(", ")}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={printStatement}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]"
            >
              <Printer className="h-3.5 w-3.5" /> Statement
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[var(--fg-muted)] cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Exclusivity Conflict Alert */}
        {conflicts.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">Exclusivity Conflict Detected!</p>
              <p>
                Assigned creator overlaps with active deal{" "}
                <strong>{conflicts.map((c) => `"${c.campaignTitle}" (${c.brandName})`).join(", ")}</strong>{" "}
                in exclusivity category <strong>{terms.exclusivityCategory}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Escrow & Immutable Split Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-4 text-xs">
          <div>
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">Gross Budget</p>
            <p className="text-base font-extrabold tabular-nums text-[var(--fg)]">
              {formatCampaignMoney(deal.grossBudgetCents, deal.currency)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">
              Degepe Fee ({deal.platformFeePct ?? 3}%)
            </p>
            <p className="text-base font-extrabold tabular-nums text-[#143df5]">
              −{formatCampaignMoney(deal.platformFeeCents ?? 0, deal.currency)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">
              Agency Fee ({deal.agencyCommissionPct}%)
            </p>
            <p className="text-base font-extrabold tabular-nums text-violet-600 dark:text-violet-400">
              {formatCampaignMoney(deal.agencyShareCents, deal.currency)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Creator Pool</p>
            <p className="text-base font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatCampaignMoney(deal.creatorPoolCents, deal.currency)}
            </p>
          </div>
        </div>

        {/* Fund Escrow Bar */}
        {deal.escrowStatus !== "FUNDED_IN_ESCROW" && deal.escrowStatus !== "RELEASED" ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-blue-500/30 bg-blue-500/5 p-3.5 text-xs">
            <Lock className="h-4 w-4 text-[#143df5] shrink-0" />
            <span className="font-bold text-[var(--fg)] mr-auto">Mark Brand Escrow Deposit Received:</span>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as BrandPaymentMethod)}
              className="rounded-lg border border-[var(--border)] bg-white dark:bg-[var(--bg)] px-2 py-1.5 text-[11px] font-bold"
            >
              <option value="RAZORPAY_UPI">UPI / Razorpay</option>
              <option value="STRIPE_CARD">Card / Stripe</option>
              <option value="BANK_ESCROW">Bank Wire</option>
            </select>
            <input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="UTR / Ref (optional)"
              className="w-36 rounded-lg border border-[var(--border)] bg-white dark:bg-[var(--bg)] px-2.5 py-1.5 text-[11px]"
            />
            <button
              type="button"
              onClick={() => {
                onFundEscrow(deal.id, payMethod, payRef);
                onToast("Escrow marked funded & deal activated!");
              }}
              className="rounded-lg bg-[#143df5] px-3.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
            >
              Confirm Escrow
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
            <span className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Escrow Status: {deal.escrowStatus}
            </span>
            {deal.paymentReference && <span className="font-mono text-[11px]">Ref: {deal.paymentReference}</span>}
          </div>
        )}

        {/* Usage Rights Vault + Revision Scope-Creep Tracker */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
            <p className="font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-violet-500" /> Usage Rights &amp; Exclusivity Vault
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-[var(--fg-muted)]">Usage Rights: </span>
                <strong className="text-[var(--fg)]">{terms.usageRightsDays ?? 30} days</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Whitelisting: </span>
                <strong className="text-[var(--fg)]">{terms.whitelistingIncluded ? "Included" : "Not Included"}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Exclusivity: </span>
                <strong className="text-[var(--fg)]">{terms.exclusivityCategory || "None"}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">#ad Disclosure: </span>
                <strong className="text-emerald-600">{terms.adDisclosureRequired === false ? "Optional" : "Mandatory"}</strong>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-[var(--fg)]">Revision Scope-Creep Guard</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  scopeCreep
                    ? "bg-rose-500/15 text-rose-600"
                    : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {revUsed} / {revLimit} used
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
              <div
                className={`h-full rounded-full transition-all ${scopeCreep ? "bg-rose-500" : "bg-[#143df5]"}`}
                style={{ width: `${Math.min(100, Math.round((revUsed / Math.max(1, revLimit)) * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] text-[var(--fg-muted)]">
                {scopeCreep ? "Cap reached — charge extra revision fee!" : "Within contracted revision limit."}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onUpdateDeal(deal.id, { revisionsUsed: Math.max(0, revUsed - 1) })}
                  className="rounded-lg border border-[var(--border)] px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateDeal(deal.id, { revisionsUsed: revUsed + 1 })}
                  className="rounded-lg bg-[#143df5] px-2.5 py-0.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  + Log Revision
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Deliverable Checklist */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-emerald-500" /> Execution &amp; Compliance Checklist
            </p>
            <span className="text-[11px] font-bold text-[var(--fg-muted)]">
              {doneCount}/{checklist.length} done
            </span>
          </div>
          <div className="space-y-1.5">
            {checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleChecklist(item.id)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3 py-2 text-left cursor-pointer hover:border-[#143df5]/40"
              >
                <span
                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full ${
                    item.done ? "bg-emerald-500 text-white" : "border border-slate-300 dark:border-[var(--border)]"
                  }`}
                >
                  {item.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                </span>
                <span className={item.done ? "line-through text-[var(--fg-muted)]" : "font-semibold text-[var(--fg)]"}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
          <form onSubmit={addChecklistItem} className="flex gap-2 pt-1">
            <input
              value={newCheckLabel}
              onChange={(e) => setNewCheckLabel(e.target.value)}
              placeholder="Add deliverable or compliance check..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--fg)]"
            />
            <button type="submit" className="rounded-xl bg-[#143df5] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer">
              Add
            </button>
          </form>
        </div>

        {/* Multi-Creator Split Payout Tracker */}
        {splits.length > 0 && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5 text-xs">
            <p className="font-extrabold text-[var(--fg)]">Multi-Creator Payout Split Tracker</p>
            <div className="space-y-1.5">
              {splits.map((sp) => (
                <div
                  key={sp.rosterMemberId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3 py-2"
                >
                  <div>
                    <span className="font-bold text-[var(--fg)]">{sp.creatorName}</span>
                    <span className="text-[var(--fg-muted)] ml-2">{sp.sharePct}% of pool</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <strong className="tabular-nums text-[var(--fg)]">
                      {formatCampaignMoney(sp.amountCents, deal.currency)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => toggleCreatorPaid(sp.rosterMemberId)}
                      className={`rounded-full px-3 py-1 text-[10.5px] font-bold cursor-pointer ${
                        sp.paid
                          ? "bg-emerald-600 text-white"
                          : "border border-[var(--border)] text-[var(--fg-muted)] hover:border-emerald-500"
                      }`}
                    >
                      {sp.paid ? "Paid ✓" : "Mark Paid"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
