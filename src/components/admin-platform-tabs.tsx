"use client";

import { useState } from "react";
import {
  ShieldAlert,
  RotateCcw,
  Sliders,
  Sparkles,
  Megaphone,
  Search,
  Pause,
  Play,
  Trash2,
  Plus,
  CheckCircle2,
  XCircle,
  Bell,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  MousePointerClick,
  Globe2,
} from "lucide-react";
import { usePlatformStore, type CreatorBioPageState } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { SUBSCRIPTION_PLANS } from "@/services/subscriptions";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { ALLOWLISTED_ICON_NAMES, CategoryIcon } from "@/components/category-icon";
import { CreatorAvatar, PlatformIcon, SocialLinkAvatar } from "@/components/creator-media";
import { resolveBioAvatar, resolveBioBanner } from "@/services/media";
import type { DemoListing } from "@/data/demo-data";
import { formatUsdCents, cn } from "@/lib/utils";

export function AdminCpcTab() {
  const { updateTransactionStatus } = useDemoStore();
  const {
    platform,
    updateCpcPackage,
    setCpcCampaignStatus,
    approveCpcCampaign,
    rejectCpcCampaign,
    addCpcCampaign,
    updateCpcCampaign,
    deleteCpcCampaign,
    invalidateClickAndRestoreCredit,
  } = usePlatformStore();
  const [newPromoName, setNewPromoName] = useState("");
  const [newPromoTitle, setNewPromoTitle] = useState("");
  const [newPromoPlatform, setNewPromoPlatform] = useState("YouTube");
  const [newPromoUrl, setNewPromoUrl] = useState("");
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  const pendingCampaigns = platform.cpcCampaigns.filter((c) => c.status === "PENDING_REVIEW");

  const totalCpcRevenue = platform.cpcCampaigns.reduce(
    (sum, c) => sum + c.pricePaidUsdCents,
    0
  );
  const totalValidClicks = platform.cpcCampaigns.reduce((sum, c) => sum + c.validClicks, 0);
  const totalRejected = platform.cpcCampaigns.reduce((sum, c) => sum + c.rejectedClicks, 0);

  return (
    <div className="space-y-6">
      {adminNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[#10B981]">
          {adminNotice}
        </div>
      )}

      {/* Pending Admin Approval Queue */}
      {pendingCampaigns.length > 0 && (
        <div className="rounded-2xl border border-blue-500/35 bg-blue-500/5 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-600" />
              Pending CPC Campaign Approvals ({pendingCampaigns.length})
            </h2>
            <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-bold text-blue-600">
              Action Required
            </span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {pendingCampaigns.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-bold text-[var(--fg)]">
                    {c.displayName} · {c.packageName}{" "}
                    <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                      {c.invoiceNumber ? `(${c.invoiceNumber})` : ""}
                    </span>
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    {c.ownerEmail} · {formatUsdCents(c.pricePaidUsdCents)} ({c.totalCredits.toLocaleString()} credits) · {c.platform}
                  </p>
                  {c.approvalNote && (
                    <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {c.approvalNote}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      approveCpcCampaign(c.id, "admin@degepe.com", "Approved & live across discovery.");
                      if (c.invoiceNumber) {
                        updateTransactionStatus(c.invoiceNumber, "SUCCEEDED", "Approved & activated by admin.");
                      }
                      setAdminNotice(`Approved & activated ${c.displayName} (${c.packageName}). Synced everywhere!`);
                      setTimeout(() => setAdminNotice(null), 3500);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white cursor-pointer hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      rejectCpcCampaign(c.id, "Rejected by admin policy review. Payment refunded.");
                      if (c.invoiceNumber) {
                        updateTransactionStatus(c.invoiceNumber, "REFUNDED", "Auto-refunded after campaign rejection.");
                      }
                      setAdminNotice(`Rejected ${c.displayName} and marked invoice ${c.invoiceNumber ?? ""} REFUNDED.`);
                      setTimeout(() => setAdminNotice(null), 3500);
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-[11px] font-bold text-rose-600 cursor-pointer hover:bg-rose-500/20"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject &amp; Refund
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">CPC Pack Sales (Preview)</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#10B981]">
            {formatUsdCents(totalCpcRevenue, { compact: true })}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Campaigns</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {platform.cpcCampaigns.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Valid Billed Clicks</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            {totalValidClicks}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Rejected / Fraud Filtered</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-amber-500">
            {totalRejected}
          </p>
        </div>
      </div>

      {/* CPC Packages */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
          <Megaphone className="h-4 w-4" style={{ color: "var(--accent)" }} />
          Configurable CPC Packages
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {platform.cpcPackages.map((pkg) => (
            <div key={pkg.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--fg)]">{pkg.name}</span>
                <button
                  type="button"
                  onClick={() => updateCpcPackage(pkg.id, { isActive: !pkg.isActive })}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer",
                    pkg.isActive ? "bg-emerald-500/15 text-[#10B981]" : "bg-rose-500/15 text-rose-500"
                  )}
                >
                  {pkg.isActive ? "Active" : "Paused"}
                </button>
              </div>
              <p className="font-extrabold tabular-nums text-sm text-[var(--fg)]">
                {formatUsdCents(pkg.priceUsdCents, { compact: true })} → {pkg.clickCredits.toLocaleString()} credits
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Campaigns Moderation & Add / Delete Featured Paid Promotions */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--fg)]">Featured · Paid Promotions ({platform.cpcCampaigns.length})</h2>
            <p className="text-[11px] text-[var(--fg-muted)]">Shown in a 3-column row on /creators — add, edit, pause, or delete anytime.</p>
          </div>
        </div>

        {/* Add Featured Promo Form */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
          <input
            type="text"
            placeholder="Creator / Brand Name"
            value={newPromoName}
            onChange={(e) => setNewPromoName(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            placeholder="Short Promo Headline"
            value={newPromoTitle}
            onChange={(e) => setNewPromoTitle(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          />
          <select
            value={newPromoPlatform}
            onChange={(e) => setNewPromoPlatform(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          >
            <option>YouTube</option>
            <option>Instagram</option>
            <option>TikTok</option>
            <option>X / Twitter</option>
            <option>Website</option>
          </select>
          <input
            type="text"
            placeholder="Target URL (https://...)"
            value={newPromoUrl}
            onChange={(e) => setNewPromoUrl(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              if (!newPromoName.trim() || !newPromoTitle.trim()) return;
              addCpcCampaign({
                displayName: newPromoName.trim(),
                title: newPromoTitle.trim(),
                platform: newPromoPlatform,
                category: newPromoPlatform,
                targetUrl: newPromoUrl.trim() || "/promote",
              });
              setNewPromoName("");
              setNewPromoTitle("");
              setNewPromoUrl("");
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-3.5 w-3.5" /> Add Featured
          </button>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {platform.cpcCampaigns.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={c.displayName}
                    onChange={(e) => updateCpcCampaign(c.id, { displayName: e.target.value })}
                    className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-xs font-bold text-[var(--fg)]"
                  />
                  <input
                    type="text"
                    value={c.title}
                    onChange={(e) => updateCpcCampaign(c.id, { title: e.target.value })}
                    className="min-w-[180px] flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--fg-muted)]"
                  />
                </div>
                <p className="text-[11px] text-[var(--fg-muted)] tabular-nums">
                  {c.platform} · {c.remainingCredits}/{c.totalCredits} credits · {c.validClicks} valid · {c.rejectedClicks} rejected · {c.status}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setCpcCampaignStatus(c.id, c.status === "ACTIVE" ? "PAUSED" : "ACTIVE")
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)] cursor-pointer"
                >
                  {c.status === "ACTIVE" ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {c.status === "ACTIVE" ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCpcCampaign(c.id)}
                  title="Delete Featured Promotion"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Click Fraud Review & Credit Restoration */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          Recent Click Ledger &amp; Credit Restoration
        </h2>
        <div className="divide-y divide-[var(--border)]">
          {platform.cpcClicks.slice(0, 12).map((cl) => (
            <div key={cl.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-[var(--fg)]">
                  {cl.campaignName}{" "}
                  <span className="font-normal text-[var(--fg-muted)]">· {cl.visitorKey}</span>
                </p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  {cl.billable ? "Billed (1 credit)" : `Rejected (${cl.reason ?? "FILTERED"})`}
                </p>
              </div>
              {cl.billable && !cl.invalidatedByAdmin ? (
                <button
                  type="button"
                  onClick={() => invalidateClickAndRestoreCredit(cl.id)}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-600 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Invalidate &amp; Restore
                </button>
              ) : (
                <span className="text-[11px] text-[var(--fg-muted)]">
                  {cl.invalidatedByAdmin ? "Credit restored" : "No charge"}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminPlatformSettingsTab() {
  const { platform, updateHomepageSettings, setCategoryIconOverride } = usePlatformStore();
  const [iconSearch, setIconSearch] = useState("");
  const hs = platform.homepageSettings;

  const subsList = Object.values(platform.subscriptions);
  const mrrCents = subsList
    .filter((s) => s.status === "ACTIVE")
    .reduce((sum, s) => sum + s.priceMonthlyUsdCents, 0);

  const filteredCats = INITIAL_CATEGORIES.filter((c) =>
    c.name.toLowerCase().includes(iconSearch.trim().toLowerCase())
  ).slice(0, 12);

  return (
    <div className="space-y-6">
      {/* Bio Subscriptions Overview */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Creator Bio Subscriptions (Preview Ledger)
          </h2>
          <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-[#10B981] tabular-nums">
            MRR: {formatUsdCents(mrrCents, { compact: true })}/mo
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const count = subsList.filter((s) => s.tier === plan.id && s.status === "ACTIVE").length;
            return (
              <div key={plan.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <p className="font-bold text-[var(--fg)]">{plan.name}</p>
                <p className="text-[var(--fg-muted)]">
                  {formatUsdCents(plan.priceMonthlyUsdCents, { compact: true })}/mo · {count} active
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hero, Sidebar & CPC Fairness Controls */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
          <Sliders className="h-4 w-4" style={{ color: "var(--accent)" }} />
          Homepage Layout, Hero Background &amp; Discovery Rules
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { key: "heroBgEnabled" as const, label: "Animated Colorful Social Icon Hero Background" },
            { key: "heroMobileAnimEnabled" as const, label: "Enable Hero Icon Animation on Mobile" },
            { key: "showTop6Sidebar" as const, label: "Show Top 6 Sponsored in Right Sidebar" },
            { key: "showBattleTeaserSidebar" as const, label: "Show Live Battle Teaser in Sidebar" },
            { key: "showSidebarAds" as const, label: "Show 3 Sidebar Ad Banners" },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs font-semibold text-[var(--fg)] cursor-pointer"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={hs[item.key]}
                onChange={(e) => updateHomepageSettings({ [item.key]: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          ))}
        </div>

        {/* Rich Hero Icon Animation Controls */}
        <div className="grid gap-3 sm:grid-cols-3 text-xs border-t border-[var(--border)] pt-3">
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Hero Icon Density</span>
            <select
              value={hs.heroIconDensity}
              onChange={(e) =>
                updateHomepageSettings({
                  heroIconDensity: e.target.value as "LOW" | "MEDIUM" | "HIGH",
                })
              }
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)] cursor-pointer"
            >
              <option value="LOW">Low (8 icons)</option>
              <option value="MEDIUM">Medium (14 icons)</option>
              <option value="HIGH">High (24 colorful icons)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Animation Speed</span>
            <select
              value={hs.heroAnimationSpeed}
              onChange={(e) =>
                updateHomepageSettings({
                  heroAnimationSpeed: e.target.value as "SLOW" | "NORMAL" | "LIVELY",
                })
              }
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)] cursor-pointer"
            >
              <option value="SLOW">Slow &amp; Calm</option>
              <option value="NORMAL">Balanced</option>
              <option value="LIVELY">Lively</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">
              Icon Opacity ({hs.heroIconOpacity}%)
            </span>
            <input
              type="range"
              min={10}
              max={32}
              value={hs.heroIconOpacity}
              onChange={(e) => updateHomepageSettings({ heroIconOpacity: Number(e.target.value) })}
              className="w-full h-9 accent-[var(--accent)]"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Max Top CPC Cards (up to 6)</span>
            <input
              type="number"
              min={0}
              max={6}
              value={hs.maxTopCpcAds}
              onChange={(e) => updateHomepageSettings({ maxTopCpcAds: Number(e.target.value) })}
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Inline CPC Interval (organic cards)</span>
            <input
              type="number"
              min={6}
              max={30}
              value={hs.cpcInlineInterval}
              onChange={(e) => updateHomepageSettings({ cpcInlineInterval: Number(e.target.value) })}
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Max Sponsored Cards / Page</span>
            <input
              type="number"
              min={0}
              max={12}
              value={Math.min(12, Math.max(0, hs.maxCpcPerPage))}
              onChange={(e) => updateHomepageSettings({ maxCpcPerPage: Number(e.target.value) })}
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
            />
          </label>
        </div>
      </div>

      {/* Safe Allowlisted Category Icon Picker */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--fg)]">Category Icon Manager</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Safe allowlisted Lucide icons only — inherits the active global theme color automatically.
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              placeholder="Search category..."
              value={iconSearch}
              onChange={(e) => setIconSearch(e.target.value)}
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)]"
            />
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCats.map((cat) => {
            const selectedIcon = platform.categoryIconOverrides[cat.slug] ?? cat.icon;
            return (
              <div
                key={cat.slug}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  <CategoryIcon name={selectedIcon} className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[var(--fg)]">{cat.name}</p>
                  <select
                    aria-label={`Icon for ${cat.name}`}
                    value={selectedIcon}
                    onChange={(e) => setCategoryIconOverride(cat.slug, e.target.value)}
                    className="mt-0.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px] text-[var(--fg)] cursor-pointer"
                  >
                    {ALLOWLISTED_ICON_NAMES.map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AdminBioPagesTab() {
  const {
    platform,
    saveBioPage,
    deleteBioPage,
    restoreStarterBioPages,
    removeLinkedChannelData,
  } = usePlatformStore();
  const { state: demoState, deleteListing, deleteListingsByIds } = useDemoStore();
  const { removeEngagementForListings } = useEngagementStore();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmBio, setConfirmBio] = useState<CreatorBioPageState | null>(null);
  const [cascadeChannels, setCascadeChannels] = useState(false);
  const [confirmChannel, setConfirmChannel] = useState<DemoListing | null>(null);

  const allPages = Object.values(platform.bioPages).sort(
    (a, b) => Date.parse(b.updatedAt || "0") - Date.parse(a.updatedAt || "0")
  );
  const publishedCount = allPages.filter((p) => p.published).length;
  const totalLinks = allPages.reduce((sum, p) => sum + p.links.length, 0);
  const totalClicks = allPages.reduce(
    (sum, p) => sum + p.links.reduce((ls, l) => ls + l.clicks, 0),
    0
  );

  const filteredPages = allPages.filter((p) => {
    if (statusFilter === "PUBLISHED" && !p.published) return false;
    if (statusFilter === "DRAFT" && p.published) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const linkBlob = p.links.map((l) => `${l.platform} ${l.label} ${l.url}`).join(" ");
    return `${p.username} ${p.displayName} ${p.ownerEmail} ${p.headline} ${linkBlob}`
      .toLowerCase()
      .includes(q);
  });

  function flash(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(null), 3500);
  }

  function getConnectedListings(page: CreatorBioPageState): DemoListing[] {
    const ownerLower = page.ownerEmail.toLowerCase();
    return demoState.listings.filter(
      (l) =>
        l.ownerEmail.toLowerCase() === ownerLower ||
        l.slug.toLowerCase() === page.username.toLowerCase()
    );
  }

  function toggleExpand(uname: string) {
    setExpandedMap((prev) => ({ ...prev, [uname]: !prev[uname] }));
  }

  function handleTogglePublish(page: CreatorBioPageState) {
    saveBioPage({
      ...page,
      published: !page.published,
      updatedAt: new Date().toISOString(),
    });
    flash(`@${page.username} is now ${!page.published ? "Published (Live)" : "Hidden (Draft)"}.`);
  }

  function handleToggleLinkVisibility(page: CreatorBioPageState, linkId: string) {
    const nextLinks = page.links.map((l) =>
      l.id === linkId ? { ...l, isVisible: !l.isVisible } : l
    );
    saveBioPage({
      ...page,
      links: nextLinks,
      updatedAt: new Date().toISOString(),
    });
    flash(`Updated link visibility on @${page.username}.`);
  }

  function handleDeleteBioLink(page: CreatorBioPageState, linkId: string, label: string) {
    const nextLinks = page.links.filter((l) => l.id !== linkId);
    saveBioPage({
      ...page,
      links: nextLinks,
      updatedAt: new Date().toISOString(),
    });
    flash(`Removed link "${label}" from @${page.username}.`);
  }

  function handleConfirmDeleteChannel() {
    if (!confirmChannel) return;
    const target = confirmChannel;
    deleteListing(target.id);
    removeLinkedChannelData({
      listingId: target.id,
      slug: target.slug,
      publicUrl: target.publicUrl,
    });
    removeEngagementForListings([target.id]);
    setConfirmChannel(null);
    flash(`Deleted channel "${target.displayName}" (${target.platform}) & all linked bio/CPC/vote data.`);
  }

  function handleConfirmDeleteBio() {
    if (!confirmBio) return;
    const page = confirmBio;
    const ownerListings = getConnectedListings(page);
    const ids = cascadeChannels ? ownerListings.map((l) => l.id) : [];
    const slugs = cascadeChannels ? ownerListings.map((l) => l.slug) : [];

    deleteBioPage(page.username, {
      ownerEmail: page.ownerEmail,
      channelListingIds: ids,
      channelSlugs: slugs,
      onlySingleBio: !cascadeChannels,
    });
    if (cascadeChannels && ids.length > 0) {
      deleteListingsByIds(ids);
      removeEngagementForListings(ids);
    }
    setConfirmBio(null);
    flash(
      `Deleted Bio Page @${page.username}${cascadeChannels ? ` and ${ids.length} connected channel(s)` : " (channels preserved)"}.`
    );
  }

  return (
    <div className="space-y-5">
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Total Bio Pages</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--fg)] tabular-nums">{allPages.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Published Live</p>
          <p className="mt-1 text-2xl font-extrabold text-[#10B981] tabular-nums">{publishedCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)] flex items-center gap-1">
            <Link2 className="h-3 w-3" style={{ color: "var(--accent)" }} /> Total Bio Links
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            {totalLinks}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)] flex items-center gap-1">
            <MousePointerClick className="h-3 w-3 text-blue-500" /> Total Bio Clicks
          </p>
          <p className="mt-1 text-2xl font-extrabold text-blue-600 tabular-nums">
            {totalClicks.toLocaleString("en-US")}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            aria-label="Search bio pages"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search @username, owner email, or social URL..."
            className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs text-[var(--fg)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "PUBLISHED", "DRAFT"] as const).map((st) => {
            const count =
              st === "ALL"
                ? allPages.length
                : st === "PUBLISHED"
                  ? publishedCount
                  : allPages.length - publishedCount;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer",
                  active
                    ? "text-white"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Bio Pages List */}
      {filteredPages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
          <p className="text-xs text-[var(--fg-muted)]">
            {allPages.length === 0
              ? "No bio pages currently exist in MySQL."
              : "No bio pages match your search or filter."}
          </p>
          {allPages.length === 0 && (
            <button
              type="button"
              onClick={() => {
                const n = restoreStarterBioPages();
                flash(n > 0 ? `Restored ${n} starter Bio Page(s) into MySQL!` : "Starter bio pages already exist.");
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Restore Starter Bio Pages
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPages.map((page, idx) => {
            const isExpanded = expandedMap[page.username] ?? idx === 0;
            const bannerUrl = resolveBioBanner(page, platform.bioPages);
            const avatar = resolveBioAvatar(page, platform.creatorMedia, page.linkedProfileSlug);
            const connectedListings = getConnectedListings(page);
            const pageClicks = page.links.reduce((s, l) => s + l.clicks, 0);

            return (
              <div
                key={page.username}
                className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                {/* Header Summary Bar */}
                <div className="relative h-20 w-full overflow-hidden bg-[var(--surface-muted)]">
                  {bannerUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={bannerUrl}
                      alt={`${page.displayName} banner`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className={cn("h-full w-full bg-gradient-to-r", page.coverGradient || "from-slate-800 to-slate-600")} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
                  <div className="absolute top-2.5 right-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      {page.template}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-sm",
                        page.published
                          ? "bg-emerald-500/90 text-white"
                          : "bg-amber-500/90 text-white"
                      )}
                    >
                      {page.published ? "LIVE" : "DRAFT"}
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="-mt-10 relative z-10 rounded-2xl ring-4 ring-[var(--surface)] bg-[var(--surface)] shrink-0">
                        <CreatorAvatar
                          name={page.displayName}
                          initials={page.initials}
                          src={avatar.src}
                          imageType={avatar.imageType}
                          accentGradient={page.accentColor}
                          sizePx={52}
                          roundedClass="rounded-2xl"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-[var(--fg)] truncate">
                            {page.displayName}
                          </h3>
                          <span className="font-mono text-[11px] font-bold" style={{ color: "var(--accent)" }}>
                            @{page.username}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--fg-muted)] truncate">
                          Owner: <strong className="text-[var(--fg)]">{page.ownerEmail}</strong> · {page.links.length} bio link(s) · {connectedListings.length} connected channel(s) · {pageClicks.toLocaleString()} clicks
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <a
                        href={`/bio/${page.username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)]"
                      >
                        <ExternalLink className="h-3 w-3" /> Live Bio
                      </a>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(page)}
                        className={cn(
                          "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold cursor-pointer",
                          page.published
                            ? "border-amber-500/35 text-amber-600 hover:bg-amber-500/10"
                            : "border-emerald-500/35 text-[#10B981] hover:bg-emerald-500/10"
                        )}
                      >
                        {page.published ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        {page.published ? "Hide" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExpand(page.username)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                      >
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {isExpanded ? "Collapse" : `Manage Links (${page.links.length + connectedListings.length})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCascadeChannels(false);
                          setConfirmBio(page);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 text-[11px] font-bold text-rose-600 cursor-pointer hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3 w-3" /> Delete Bio
                      </button>
                    </div>
                  </div>

                  {/* Expanded Social Connects Inspector */}
                  {isExpanded && (
                    <div className="grid gap-4 border-t border-[var(--border)] pt-4 lg:grid-cols-2">
                      {/* Left: Bio Page Links */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
                            <Link2 className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                            Bio Social &amp; Website Links ({page.links.length})
                          </p>
                        </div>
                        {page.links.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-[var(--border)] p-4 text-center text-[11px] text-[var(--fg-muted)]">
                            No links added on this Bio Page yet.
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {page.links.map((lnk) => (
                              <div
                                key={lnk.id}
                                className={cn(
                                  "flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5",
                                  !lnk.isVisible && "opacity-60"
                                )}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <SocialLinkAvatar
                                    platform={lnk.platform}
                                    label={lnk.label}
                                    src={lnk.avatarUrl}
                                    sizePx={30}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-[var(--fg)]">
                                      {lnk.label}{" "}
                                      <span className="font-normal text-[var(--fg-muted)]">
                                        ({lnk.platform})
                                      </span>
                                    </p>
                                    <a
                                      href={lnk.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block truncate text-[10.5px] text-[var(--fg-muted)] hover:underline"
                                    >
                                      {lnk.url}
                                    </a>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="mr-1 text-[10.5px] font-semibold tabular-nums text-[var(--fg-muted)]">
                                    {lnk.clicks} clicks
                                  </span>
                                  <button
                                    type="button"
                                    title={lnk.isVisible ? "Hide link" : "Show link"}
                                    onClick={() => handleToggleLinkVisibility(page, lnk.id)}
                                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                                  >
                                    {lnk.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                                  </button>
                                  <button
                                    type="button"
                                    title="Delete this link from Bio"
                                    onClick={() => handleDeleteBioLink(page, lnk.id, lnk.label)}
                                    className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Connected Directory Channels / Listings */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
                            <Globe2 className="h-3.5 w-3.5 text-blue-500" />
                            Connected Channels / Listings ({connectedListings.length})
                          </p>
                        </div>
                        {connectedListings.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-[var(--border)] p-4 text-center text-[11px] text-[var(--fg-muted)]">
                            No directory listings connected to {page.ownerEmail}.
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {connectedListings.map((lst) => (
                              <div
                                key={lst.id}
                                className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <PlatformIcon platform={lst.platform} sizePx={28} className="rounded-lg shrink-0" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <p className="truncate text-xs font-bold text-[var(--fg)]">
                                        {lst.displayName}
                                      </p>
                                      {lst.isVerified && (
                                        <ShieldCheck className="h-3 w-3 shrink-0 text-[#10B981]" />
                                      )}
                                      <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--fg-muted)]">
                                        {lst.status.replace("_", " ")}
                                      </span>
                                    </div>
                                    <a
                                      href={lst.publicUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block truncate text-[10.5px] text-[var(--fg-muted)] hover:underline"
                                    >
                                      {lst.platform} · {lst.handle}
                                    </a>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <a
                                    href={`/creator/${lst.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="View public profile"
                                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                  <button
                                    type="button"
                                    title="Delete channel & all linked data"
                                    onClick={() => setConfirmChannel(lst)}
                                    className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Delete Bio Page Modal */}
      {confirmBio && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setConfirmBio(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-rose-600">
              Delete Bio Page @{confirmBio.username}?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This permanently removes <strong>{confirmBio.displayName}</strong> (<code>@{confirmBio.username}</code>), its banner, avatar, and all{" "}
              <strong>{confirmBio.links.length}</strong> bio link(s).
            </p>
            <label className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={cascadeChannels}
                onChange={(e) => setCascadeChannels(e.target.checked)}
                className="mt-0.5 accent-rose-600"
              />
              <span>
                Also delete all <strong>{getConnectedListings(confirmBio).length}</strong> connected social channel(s)/website(s) &amp; CPC campaigns owned by{" "}
                <strong>{confirmBio.ownerEmail}</strong>
              </span>
            </label>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmBio(null)}
                className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBio}
                className="h-10 flex-1 rounded-xl bg-rose-600 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
              >
                Yes, Delete Bio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Connected Channel Modal */}
      {confirmChannel && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setConfirmChannel(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-rose-600">
              Delete Channel &ldquo;{confirmChannel.displayName}&rdquo;?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This removes <strong>{confirmChannel.platform}</strong> (<code>{confirmChannel.handle}</code>) from the directory, deletes matching bio links, uploaded media, CPC campaigns, votes, and follows.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmChannel(null)}
                className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteChannel}
                className="h-10 flex-1 rounded-xl bg-rose-600 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
              >
                Yes, Delete Channel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
