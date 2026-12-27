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
} from "lucide-react";
import { usePlatformStore } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { SUBSCRIPTION_PLANS } from "@/services/subscriptions";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { ALLOWLISTED_ICON_NAMES, CategoryIcon } from "@/components/category-icon";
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
