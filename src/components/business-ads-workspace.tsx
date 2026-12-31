"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
  Megaphone,
  MousePointerClick,
  Eye,
  ShieldCheck,
  Package,
  BarChart3,
  UploadCloud,
  Loader2,
  ImageIcon,
  X,
  Pause,
  Play,
  Trash2,
  Download,
  ExternalLink,
  Search,
  Ban,
  Plus,
  Copy,
  Sparkles,
  ArrowRight,
  Zap,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { PanelAreaChart, PanelKpiCard } from "@/components/panel-charts";
import { useDemoStore } from "@/lib/demo-store";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type AdvertiserCampaign,
  type AdvertiserFormat,
  type BrandCurrency,
} from "@/lib/ecosystem-store";
import { DEFAULT_CPC_PACKAGES, computeEffectiveCpcCents } from "@/services/cpc";

export type AdsSubTab =
  | "campaigns"
  | "placements"
  | "packages"
  | "analytics"
  | "fraud";

export const AD_FORMAT_LABELS: Record<AdvertiserFormat, string> = {
  DISPLAY_BANNER: "Display Banner",
  CPC_FEATURED: "Featured CPC",
  SPONSORED_LEADERBOARD: "Sponsored Arena",
  INLINE_FEED: "Inline Feed",
};

const PLACEMENT_OPTIONS: Array<{
  name: string;
  size: string;
  estCtr: string;
  format: AdvertiserFormat;
  description: string;
}> = [
  {
    name: "Creators Directory (Top Row)",
    size: "Responsive Card",
    estCtr: "3.4% – 5.2%",
    format: "CPC_FEATURED",
    description: "High-intent spotlight pinned above organic creator discovery results.",
  },
  {
    name: "Bottom Featured Banner (1200×600)",
    size: "1200 × 600 px",
    estCtr: "1.8% – 2.9%",
    format: "DISPLAY_BANNER",
    description: "Full-width rich visual banner across directory and leaderboard footers.",
  },
  {
    name: "Right Sidebar Sticky (600×500)",
    size: "600 × 500 px",
    estCtr: "2.1% – 3.5%",
    format: "DISPLAY_BANNER",
    description: "Persistent sticky slot visible while users browse creator profiles.",
  },
  {
    name: "Inline Feed (Every 10 Items)",
    size: "Native Card",
    estCtr: "2.6% – 4.1%",
    format: "INLINE_FEED",
    description: "Native in-feed placement blending naturally inside creator grids.",
  },
  {
    name: "Monthly Sponsored Leaderboard",
    size: "Arena Row",
    estCtr: "4.0% – 6.4%",
    format: "SPONSORED_LEADERBOARD",
    description: "Top sponsored rank badge inside Daily/Weekly/Monthly arenas.",
  },
];

function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface BusinessAdsWorkspaceProps {
  businessName: string;
  initialSubTab?: AdsSubTab;
  onToast: (msg: string) => void;
  onSwitchToCampaigns?: () => void;
}

export function BusinessAdsWorkspace({
  businessName,
  initialSubTab = "campaigns",
  onToast,
  onSwitchToCampaigns,
}: BusinessAdsWorkspaceProps) {
  const { state } = useDemoStore();
  const {
    ecosystem,
    addAdCampaign,
    toggleAdCampaignStatus,
    deleteAdCampaign,
    purchaseCpcCredits,
  } = useEcosystemStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [subTab, setSubTab] = useState<AdsSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Campaign launcher state
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<AdvertiserFormat>("CPC_FEATURED");
  const [placement, setPlacement] = useState(PLACEMENT_OPTIONS[0].name);
  const [targetUrl, setTargetUrl] = useState("");
  const [currency, setCurrency] = useState<BrandCurrency>("USD");
  const [budgetAmount, setBudgetAmount] = useState(50);
  const [creditAlloc, setCreditAlloc] = useState(250);
  const [deadlineLabel, setDeadlineLabel] = useState("30 days");
  const [notes, setNotes] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // Filters
  const [campSearch, setCampSearch] = useState("");
  const [campFormatFilter, setCampFormatFilter] = useState<"ALL" | AdvertiserFormat>("ALL");
  const [campStatusFilter, setCampStatusFilter] = useState<"ALL" | AdvertiserCampaign["status"]>("ALL");

  const adCampaigns = ecosystem.adCampaigns ?? [];
  const creditBalance = ecosystem.advertiserCredits ?? 0;

  const totalImpressions = adCampaigns.reduce((s, c) => s + c.impressions, 0);
  const totalValidClicks = adCampaigns.reduce((s, c) => s + c.validClicks, 0);
  const totalBlocked = adCampaigns.reduce((s, c) => s + c.invalidClicksBlocked, 0);
  const activeCount = adCampaigns.filter((c) => c.status === "ACTIVE").length;
  const totalSpendUsdCents = adCampaigns
    .filter((c) => c.currency === "USD")
    .reduce((s, c) => s + c.spentCents, 0);
  const avgCtr =
    totalImpressions > 0
      ? ((totalValidClicks / totalImpressions) * 100).toFixed(2)
      : "0.00";
  const effectiveCpc =
    totalValidClicks > 0 && totalSpendUsdCents > 0
      ? `$${(totalSpendUsdCents / 100 / totalValidClicks).toFixed(2)}`
      : "$0.00";

  const filteredCampaigns = useMemo(() => {
    const q = campSearch.trim().toLowerCase();
    return adCampaigns.filter((c) => {
      if (campFormatFilter !== "ALL" && c.format !== campFormatFilter) return false;
      if (campStatusFilter !== "ALL" && c.status !== campStatusFilter) return false;
      if (
        q &&
        !`${c.title} ${c.advertiserName} ${c.placement}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [adCampaigns, campSearch, campFormatFilter, campStatusFilter]);

  const clicksSeries = useMemo(() => {
    if (totalValidClicks === 0 && totalBlocked === 0) {
      return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => ({
        label,
        value: 0,
        secondary: 0,
      }));
    }
    const ratios = [0.62, 0.71, 0.68, 0.85, 0.91, 0.96, 1.0];
    return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, idx) => ({
      label,
      value: Math.round((totalValidClicks / 7) * ratios[idx]),
      secondary: Math.round((totalBlocked / 7) * ratios[idx]),
    }));
  }, [totalValidClicks, totalBlocked]);

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      onToast("Please select a valid JPEG, PNG, WebP, or AVIF image (SVG blocked).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onToast("Image exceeds 5 MB upload limit.");
      return;
    }
    setUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "BANNER");
      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      const uploadedUrl = data?.asset?.dataUrl || data?.url;
      if (!res.ok || !uploadedUrl) {
        onToast(data?.error || "Banner upload failed.");
      } else {
        setBannerImage(uploadedUrl);
        onToast("Ad creative uploaded & optimized!");
      }
    } catch {
      onToast("Banner upload failed. Please try again.");
    } finally {
      setUploadingBanner(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleLaunchCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      onToast("Please enter an ad campaign title.");
      return;
    }
    addAdCampaign({
      advertiserName: businessName || "Business Partner",
      title: title.trim(),
      format,
      placement,
      targetUrl: targetUrl.trim() || "https://degepe.com",
      bannerImage: bannerImage || undefined,
      currency,
      budgetCents: Math.max(100, Math.round(budgetAmount * 100)),
      totalCredits: Math.max(0, Math.round(creditAlloc)),
      deadlineLabel: deadlineLabel.trim() || "30 days",
      notes: notes.trim() || undefined,
      status: "ACTIVE",
    });
    setTitle("");
    setNotes("");
    setBannerImage("");
    onToast(`Ad campaign "${title.trim()}" launched live!`);
  }

  function handleDuplicateCampaign(c: AdvertiserCampaign) {
    addAdCampaign({
      advertiserName: c.advertiserName,
      title: `${c.title} (Copy)`,
      format: c.format,
      placement: c.placement,
      targetUrl: c.targetUrl,
      bannerImage: c.bannerImage,
      currency: c.currency,
      budgetCents: c.budgetCents,
      totalCredits: c.totalCredits,
      deadlineLabel: c.deadlineLabel,
      notes: c.notes,
      status: "ACTIVE",
    });
    onToast(`Duplicated "${c.title}"!`);
  }

  function handleExportCsv() {
    downloadCsv(
      "business-ads-performance-report.csv",
      [
        "ID",
        "Business",
        "Title",
        "Format",
        "Placement",
        "Currency",
        "Budget",
        "Impressions",
        "Valid Clicks",
        "Bots Blocked",
        "CTR %",
        "Status",
      ],
      adCampaigns.map((c) => {
        const ctr =
          c.impressions > 0
            ? ((c.validClicks / c.impressions) * 100).toFixed(2)
            : "0.00";
        return [
          c.id,
          c.advertiserName,
          c.title,
          AD_FORMAT_LABELS[c.format],
          c.placement,
          c.currency,
          (c.budgetCents / 100).toFixed(2),
          c.impressions,
          c.validClicks,
          c.invalidClicksBlocked,
          ctr,
          c.status,
        ];
      })
    );
    onToast("Exported Paid Ads performance CSV!");
  }

  function handleSelectPlacement(p: (typeof PLACEMENT_OPTIONS)[number]) {
    setPlacement(p.name);
    setFormat(p.format);
    setSubTab("campaigns");
    onToast(`Selected "${p.name}" slot — configure your ad below!`);
  }

  const subTabs: Array<{
    id: AdsSubTab;
    label: string;
    icon: typeof Megaphone;
    badge?: string | number;
  }> = [
    { id: "campaigns", label: "Campaigns & Launcher", icon: Megaphone, badge: adCampaigns.length },
    { id: "placements", label: "Ad Placements", icon: Layers, badge: PLACEMENT_OPTIONS.length },
    { id: "packages", label: "Credit Packs", icon: Package, badge: creditBalance },
    { id: "analytics", label: "Analytics & ROI", icon: BarChart3 },
    { id: "fraud", label: "Fraud Shield", icon: ShieldCheck, badge: totalBlocked > 0 ? totalBlocked : undefined },
  ];

  return (
    <div className="space-y-5">
      {/* Unified Cross-Channel Banner */}
      <div className="flex flex-col gap-3 rounded-3xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-rose-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" /> Unified Business Ads Engine
            </span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              {activeCount} Live
            </span>
          </div>
          <h2 className="text-base font-extrabold text-[var(--fg)]">
            Paid Ads, CPC &amp; Display Banners
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Run high-converting CPC spotlights, banners, and sponsored arena slots using your unified Business Credit Wallet — with real-time bot-click protection.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSwitchToCampaigns && (
            <button
              type="button"
              onClick={onSwitchToCampaigns}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              Creator Campaigns <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setSubTab("placements")}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Layers className="h-3.5 w-3.5" /> View Ad Slots
          </button>
        </div>
      </div>

      {/* Paid Ads KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <PanelKpiCard
          label="Business Ad Credits"
          value={creditBalance.toLocaleString()}
          icon={Zap}
          iconTone="violet"
          sub="Unified CPC click balance"
          onClick={() => setSubTab("packages")}
        />
        <PanelKpiCard
          label="Impressions"
          value={totalImpressions.toLocaleString()}
          icon={Eye}
          iconTone="blue"
          sub={`${avgCtr}% avg CTR`}
          onClick={() => setSubTab("analytics")}
        />
        <PanelKpiCard
          label="Valid Clicks"
          value={totalValidClicks.toLocaleString()}
          icon={MousePointerClick}
          iconTone="emerald"
          sub={`Est. eCPC ${effectiveCpc}`}
          onClick={() => setSubTab("analytics")}
        />
        <PanelKpiCard
          label="Bots Blocked"
          value={totalBlocked.toLocaleString()}
          icon={ShieldCheck}
          iconTone="amber"
          statusDot="#10b981"
          statusLabel="Fraud Shield On"
          onClick={() => setSubTab("fraud")}
        />
      </div>

      {/* Sub-navigation Pills */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
        {subTabs.map((t) => {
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
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              }`}
              style={active ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {t.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-[var(--surface-muted)] text-[var(--fg)]"
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB: CAMPAIGNS & LAUNCHER */}
      {subTab === "campaigns" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Launcher Form */}
          <form
            onSubmit={handleLaunchCampaign}
            className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  <Plus className="h-4 w-4" style={{ color: "var(--accent)" }} /> Launch Paid Ad
                </h3>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Goes live immediately with fraud-shield tracking.
                </p>
              </div>
              <div className="flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px] font-bold">
                {(["USD", "INR"] as BrandCurrency[]).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setCurrency(cur)}
                    className={`rounded-md px-2.5 py-1 cursor-pointer ${
                      currency === cur ? "text-white" : "text-[var(--fg-muted)]"
                    }`}
                    style={currency === cur ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Campaign Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Summer Creator Drop — Top Banner"
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as AdvertiserFormat)}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs text-[var(--fg)]"
                >
                  {(Object.keys(AD_FORMAT_LABELS) as AdvertiserFormat[]).map((f) => (
                    <option key={f} value={f}>
                      {AD_FORMAT_LABELS[f]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Duration</label>
                <input
                  value={deadlineLabel}
                  onChange={(e) => setDeadlineLabel(e.target.value)}
                  placeholder="30 days"
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">Placement Slot</label>
              <select
                value={placement}
                onChange={(e) => setPlacement(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs text-[var(--fg)]"
              >
                {PLACEMENT_OPTIONS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} ({p.estCtr} CTR)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Budget ({currency})
                </label>
                <input
                  type="number"
                  min={1}
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(Number(e.target.value))}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Click Credits
                </label>
                <input
                  type="number"
                  min={0}
                  value={creditAlloc}
                  onChange={(e) => setCreditAlloc(Number(e.target.value))}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Destination URL
              </label>
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://yourbrand.com/offer"
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
            </div>

            {/* Creative Upload */}
            <div>
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Ad Creative / Banner (optional)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleBannerUpload}
                className="hidden"
              />
              {bannerImage ? (
                <div className="relative mt-1.5 overflow-hidden rounded-xl border border-[var(--border)]">
                  <img
                    src={bannerImage}
                    alt="Ad preview"
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setBannerImage("")}
                    className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingBanner}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] py-3 text-xs font-semibold text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {uploadingBanner ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-4 w-4" /> Upload Banner Creative
                    </>
                  )}
                </button>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Internal Notes (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Audience targeting notes, promo code..."
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            {/* Live Mini Preview */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <span>Live Ad Preview</span>
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-700 dark:text-amber-300">
                  Sponsored
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] overflow-hidden">
                  {bannerImage ? (
                    <img src={bannerImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="h-4 w-4 text-[var(--fg-muted)]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold text-[var(--fg)]">
                    {title.trim() || "Your Campaign Title"}
                  </div>
                  <div className="truncate text-[10px] text-[var(--fg-muted)]">
                    {businessName} · {AD_FORMAT_LABELS[format]} · {placement}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="h-10 w-full rounded-xl text-xs font-extrabold text-white hover:opacity-90 cursor-pointer flex items-center justify-center gap-1.5"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Megaphone className="h-3.5 w-3.5" /> Launch Ad Campaign
            </button>
          </form>

          {/* Active Campaigns List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
                <input
                  value={campSearch}
                  onChange={(e) => setCampSearch(e.target.value)}
                  placeholder="Search ads, slots..."
                  className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)]"
                />
              </div>
              <select
                value={campFormatFilter}
                onChange={(e) =>
                  setCampFormatFilter(e.target.value as "ALL" | AdvertiserFormat)
                }
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs text-[var(--fg)]"
              >
                <option value="ALL">All Formats</option>
                {(Object.keys(AD_FORMAT_LABELS) as AdvertiserFormat[]).map((f) => (
                  <option key={f} value={f}>
                    {AD_FORMAT_LABELS[f]}
                  </option>
                ))}
              </select>
              <select
                value={campStatusFilter}
                onChange={(e) =>
                  setCampStatusFilter(
                    e.target.value as "ALL" | AdvertiserCampaign["status"]
                  )
                }
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs text-[var(--fg)]"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="DRAFT">Draft</option>
                <option value="EXHAUSTED">Exhausted</option>
              </select>
            </div>

            {filteredCampaigns.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-2">
                <Megaphone className="mx-auto h-7 w-7 text-[var(--fg-muted)]" />
                <p className="text-sm font-bold text-[var(--fg)]">No matching ad campaigns</p>
                <p className="text-xs text-[var(--fg-muted)]">
                  Launch a new paid ad campaign on the left or clear your filters.
                </p>
              </div>
            ) : (
              filteredCampaigns.map((c) => {
                const ctr =
                  c.impressions > 0
                    ? ((c.validClicks / c.impressions) * 100).toFixed(2)
                    : "0.00";
                const spendPct =
                  c.budgetCents > 0
                    ? Math.min(100, Math.round((c.spentCents / c.budgetCents) * 100))
                    : 0;
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.status === "ACTIVE"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : c.status === "PAUSED"
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : "bg-slate-500/15 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {c.status}
                          </span>
                          <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            {AD_FORMAT_LABELS[c.format]}
                          </span>
                          <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
                            {c.deadlineLabel}
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-[var(--fg)] truncate">
                          {c.title}
                        </h4>
                        <p className="text-[11px] text-[var(--fg-muted)]">
                          {c.advertiserName} · {c.placement}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            toggleAdCampaignStatus(c.id);
                            onToast(
                              c.status === "ACTIVE"
                                ? `Paused "${c.title}"`
                                : `Resumed "${c.title}"`
                            );
                          }}
                          title={c.status === "ACTIVE" ? "Pause" : "Resume"}
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          {c.status === "ACTIVE" ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateCampaign(c)}
                          title="Duplicate campaign"
                          className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteAdCampaign(c.id);
                            onToast(`Deleted "${c.title}"`);
                          }}
                          title="Delete"
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <div className="text-[var(--fg-muted)]">Budget</div>
                        <div className="font-extrabold text-[var(--fg)]">
                          {formatCampaignMoney(c.budgetCents, c.currency)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <div className="text-[var(--fg-muted)]">Impressions</div>
                        <div className="font-extrabold text-[var(--fg)]">
                          {c.impressions.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <div className="text-[var(--fg-muted)]">Valid Clicks</div>
                        <div className="font-extrabold text-[var(--fg)]">
                          {c.validClicks.toLocaleString()} ({ctr}%)
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--bg)] px-2.5 py-2">
                        <div className="text-[var(--fg-muted)]">Bots Blocked</div>
                        <div className="font-extrabold text-rose-600 dark:text-rose-400">
                          {c.invalidClicksBlocked}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-semibold text-[var(--fg-muted)]">
                        <span>Spend Utilization</span>
                        <span>{spendPct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${spendPct}%`, backgroundColor: "var(--accent)" }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB: PLACEMENTS */}
      {subTab === "placements" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PLACEMENT_OPTIONS.map((p) => (
            <div
              key={p.name}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                    {AD_FORMAT_LABELS[p.format]}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Est. {p.estCtr} CTR
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[var(--fg)]">{p.name}</h3>
                <p className="text-xs text-[var(--fg-muted)]">{p.description}</p>
                <div className="text-[11px] font-semibold text-[var(--fg)]">
                  Format Size: <span className="text-[var(--fg-muted)]">{p.size}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSelectPlacement(p)}
                className="h-9 w-full rounded-xl text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Launch in this Slot
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUB-TAB: CREDIT PACKAGES */}
      {subTab === "packages" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--fg)]">
                Unified Business Ad Credit Wallet
              </h3>
              <p className="text-xs text-[var(--fg-muted)]">
                Top up once and spend click credits across Featured CPC, Banners &amp; Inline Feed campaigns.
              </p>
            </div>
            <div className="rounded-xl bg-[var(--accent-soft)] px-4 py-2 text-right">
              <div className="text-[10px] font-bold uppercase text-[var(--fg-muted)]">
                Available Credits
              </div>
              <div className="text-xl font-black text-[var(--fg)]">
                {creditBalance.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {DEFAULT_CPC_PACKAGES.map((pkg) => {
              const effCpc = computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits);
              return (
                <div
                  key={pkg.id}
                  className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[var(--fg)]">{pkg.name}</span>
                      {pkg.badge && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          {pkg.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-black text-[var(--fg)]">
                      ${(pkg.priceUsdCents / 100).toFixed(0)}
                    </div>
                    <p className="text-xs font-bold text-[var(--accent)]">
                      {pkg.clickCredits.toLocaleString()} valid clicks
                    </p>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      Effective rate: ${(effCpc / 100).toFixed(3)} / click · Fraud refund included
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      purchaseCpcCredits(pkg.clickCredits, pkg.name);
                      onToast(`Added +${pkg.clickCredits.toLocaleString()} click credits to your Business Wallet!`);
                    }}
                    className="h-9 w-full rounded-xl text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Add {pkg.clickCredits.toLocaleString()} Credits
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB: ANALYTICS & ROI */}
      {subTab === "analytics" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <PanelAreaChart
              title="Weekly Click Performance"
              subtitle="Valid human clicks over the last 7 days with Fraud Shield active."
              badgeLabel={`${avgCtr}% Avg CTR`}
              data={clicksSeries.map((pt) => ({ label: pt.label, value: pt.value }))}
              height={220}
            />
          </div>

          <div className="lg:col-span-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Channel Summary</h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl bg-[var(--bg)] px-3 py-2.5">
                <span className="text-[var(--fg-muted)]">Active Paid Ads</span>
                <strong className="text-[var(--fg)]">{activeCount}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[var(--bg)] px-3 py-2.5">
                <span className="text-[var(--fg-muted)]">Total Impressions</span>
                <strong className="text-[var(--fg)]">{totalImpressions.toLocaleString()}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[var(--bg)] px-3 py-2.5">
                <span className="text-[var(--fg-muted)]">Valid Human Clicks</span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {totalValidClicks.toLocaleString()}
                </strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[var(--bg)] px-3 py-2.5">
                <span className="text-[var(--fg-muted)]">Est. eCPC</span>
                <strong className="text-[var(--fg)]">{effectiveCpc}</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-[var(--bg)] px-3 py-2.5">
                <span className="text-[var(--fg-muted)]">Network Creators Reachable</span>
                <strong className="text-[var(--fg)]">{state.listings.length}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB: FRAUD SHIELD */}
      {subTab === "fraud" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Click-Fraud Shield Protection
              </h3>
              <p className="text-xs text-[var(--fg-muted)]">
                Automated IP velocity guard, bot signature filtering, and duplicate click deduplication protect every credit you spend.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Active Protection
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="text-[11px] font-bold text-[var(--fg-muted)]">Invalid Clicks Blocked</div>
              <div className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">
                {totalBlocked.toLocaleString()}
              </div>
              <div className="mt-1 text-[11px] text-[var(--fg-muted)]">
                Credits automatically refunded
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="text-[11px] font-bold text-[var(--fg-muted)]">Human Traffic Rate</div>
              <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {totalValidClicks + totalBlocked > 0
                  ? `${Math.round((totalValidClicks / (totalValidClicks + totalBlocked)) * 100)}%`
                  : "100%"}
              </div>
              <div className="mt-1 text-[11px] text-[var(--fg-muted)]">
                Verified real user clicks
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="text-[11px] font-bold text-[var(--fg-muted)]">Deduplication Window</div>
              <div className="mt-1 text-2xl font-black text-[var(--fg)]">24h</div>
              <div className="mt-1 text-[11px] text-[var(--fg-muted)]">
                Per-visitor &amp; IP fingerprint
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--fg)]">
              <Ban className="h-4 w-4 text-rose-500" /> Guard Rules Active
            </div>
            <ul className="grid gap-1.5 text-xs text-[var(--fg-muted)] sm:grid-cols-2">
              <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Duplicate IP click suppression (24h)</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Headless crawler &amp; scraper filtering</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Burst velocity rate limiting</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Automatic credit refund on flagged hits</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
