"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Megaphone,
  ClipboardCheck,
  Swords,
  CreditCard,
  Settings,
  Palette,
  FileText,
  RotateCcw,
  CheckCircle2,
  XCircle,
  PauseCircle,
  ShieldCheck,
  ExternalLink,
  Search,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { THEME_PRESETS, getThemePresetById, getTodayRotatedThemeId } from "@/config/themes";
import { loadGlobalThemeConfig, saveGlobalThemeConfig, type CustomThemeColors } from "@/components/global-theme-applier";
import { AuthGuard } from "@/components/auth-guard";
import { AdminCpcTab, AdminPlatformSettingsTab } from "@/components/admin-platform-tabs";
import { AdminTrustSafetyTab, AdminMediaManagerTab } from "@/components/admin-trust-media-tabs";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import { formatUsdCents, cn } from "@/lib/utils";

type AdminTab =
  | "overview"
  | "ads"
  | "listings"
  | "battles"
  | "cpc"
  | "platform"
  | "safety"
  | "media"
  | "transactions"
  | "gateways"
  | "theme"
  | "audit";

const GRADIENT_OPTIONS = [
  { label: "Navy → Electric Blue", value: "from-[#0B1221] via-[#172554] to-[#2563EB]" },
  { label: "Violet → Purple", value: "from-[#2E1065] via-[#4C1D95] to-[#7C3AED]" },
  { label: "Emerald → Teal", value: "from-[#064E3B] via-[#065F46] to-[#10B981]" },
  { label: "Blue → Indigo", value: "from-blue-600 to-indigo-600" },
  { label: "Rose → Orange", value: "from-rose-500 to-orange-500" },
];

function AdminPanelContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as AdminTab) || "overview";

  const {
    state,
    updateAdBanner,
    setListingStatus,
    toggleListingVerified,
    refundTransaction,
    toggleGateway,
    resetDemoData,
  } = useDemoStore();
  const { engagement } = useEngagementStore();

  const [tab, setTab] = useState<AdminTab>(
    [
      "overview",
      "ads",
      "listings",
      "battles",
      "cpc",
      "platform",
      "safety",
      "media",
      "transactions",
      "gateways",
      "theme",
      "audit",
    ].includes(initialTab)
      ? initialTab
      : "overview"
  );
  const [listingSearch, setListingSearch] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [themeCfg, setThemeCfg] = useState(() => loadGlobalThemeConfig());

  function selectThemePreset(id: string) {
    const next = { activeThemeId: id, autoRotateDaily: false, customColors: undefined };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
  }

  function updateCustomThemeColor(field: keyof CustomThemeColors, value: string) {
    const next = {
      ...themeCfg,
      autoRotateDaily: false,
      customColors: {
        ...(themeCfg.customColors ?? {}),
        [field]: value,
      },
    };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
  }

  function resetCustomThemeColors() {
    const next = {
      activeThemeId: themeCfg.activeThemeId,
      autoRotateDaily: false,
      customColors: undefined,
    };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
  }

  function toggleDailyRotation() {
    const next = {
      activeThemeId: themeCfg.activeThemeId,
      autoRotateDaily: !themeCfg.autoRotateDaily,
      customColors: themeCfg.customColors,
    };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
  }

  const grossCents = state.transactions
    .filter((t) => t.status === "SUCCEEDED")
    .reduce((sum, t) => sum + t.amountUsdCents, 0);
  const refundedCents = state.transactions
    .filter((t) => t.status === "REFUNDED")
    .reduce((sum, t) => sum + t.amountUsdCents, 0);
  const pendingCount = state.listings.filter((l) => l.status === "PENDING_REVIEW").length;
  const activeAdsCount = state.ads.filter((a) => a.isActive).length;
  const totalVotes = Object.values(engagement.listingVotes).reduce((a, b) => a + b, 0);

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    if (!q) return state.listings;
    return state.listings.filter(
      (l) =>
        l.displayName.toLowerCase().includes(q) ||
        l.platform.toLowerCase().includes(q) ||
        l.ownerEmail.toLowerCase().includes(q)
    );
  }, [state.listings, listingSearch]);

  const filteredTx = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    if (!q) return state.transactions;
    return state.transactions.filter(
      (t) =>
        t.invoiceNumber.toLowerCase().includes(q) ||
        t.listingName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.gateway.toLowerCase().includes(q)
    );
  }, [state.transactions, txSearch]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Master Admin Control Center
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)]">
            Manage Everything
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Ads, listings, creator battles, Stripe &amp; PayPal, global themes, and audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/ecosystem"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Ecosystem Controls
          </Link>
          <Link
            href="/account/profile"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
          >
            My Profile
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
          >
            View Live Site <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Visual Guide */}
      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS.admin} />

      {/* Single-Row Scrollable Navigation Tabs */}
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[var(--border)] pb-3">
        {[
          { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
          { id: "ads" as const, label: `Ads (${activeAdsCount}/${state.ads.length})`, icon: Megaphone },
          { id: "cpc" as const, label: "CPC & Fraud", icon: ShieldCheck },
          { id: "safety" as const, label: "Trust & Safety", icon: ShieldCheck },
          { id: "media" as const, label: "Media Manager", icon: Palette },
          { id: "platform" as const, label: "Plans, Hero & Icons", icon: Settings },
          { id: "listings" as const, label: `Listings (${state.listings.length})`, icon: ClipboardCheck },
          { id: "battles" as const, label: `Battles (${engagement.battles.length})`, icon: Swords },
          { id: "transactions" as const, label: `Payments (${state.transactions.length})`, icon: CreditCard },
          { id: "gateways" as const, label: "Gateways", icon: Settings },
          { id: "theme" as const, label: "Themes", icon: Palette },
          { id: "audit" as const, label: `Audit (${state.auditLogs.length})`, icon: FileText },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                active
                  ? "text-white shadow-sm"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={active ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* Quick Access to ALL Promotion Options */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              All Promotion Controls (Admin Full Access)
            </p>
            <div className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              <button type="button" onClick={() => setTab("ads")} className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer">
                Ads &amp; Banners ({state.ads.length})
              </button>
              <button type="button" onClick={() => setTab("cpc")} className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer">
                CPC Packs (6/row)
              </button>
              <button type="button" onClick={() => setTab("platform")} className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer">
                Bio Plans &amp; Hero
              </button>
              <button type="button" onClick={() => setTab("battles")} className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer">
                Battle Sponsors
              </button>
              <button type="button" onClick={() => setTab("listings")} className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer">
                Sponsored Listings
              </button>
              <Link href="/admin/payments" className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent)]">
                Gateways →
              </Link>
              <Link href="/dashboard/plans" className="shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
                Plans Center →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-xs text-[var(--fg-muted)]">Gross Revenue</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#10B981] tabular-nums">
                {formatUsdCents(grossCents, { compact: true })}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-xs text-[var(--fg-muted)]">Net Revenue</p>
              <p className="mt-1.5 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                {formatUsdCents(grossCents - refundedCents, { compact: true })}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-xs text-[var(--fg-muted)]">Pending Approvals</p>
              <p className="mt-1.5 text-2xl font-extrabold text-amber-600 tabular-nums">{pendingCount}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-xs text-[var(--fg-muted)]">Valid Free Votes</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[var(--fg)] tabular-nums">
                {totalVotes.toLocaleString("en-US")}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: `Manage All ${state.ads.length} Ads`, tab: "ads" as const, desc: "3 bottom + 3 sidebar + 5 inline spaces" },
              { label: "Approve Pending Listings", tab: "listings" as const, desc: `${pendingCount} waiting for review` },
              { label: "Stripe & PayPal Config", tab: "gateways" as const, desc: "Toggle enabled & mode" },
              { label: "Global Theme & Rotation", tab: "theme" as const, desc: "12 instant color presets" },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => setTab(card.tab)}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <p className="text-sm font-bold text-[var(--fg)]">{card.label}</p>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">{card.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ADS MANAGER */}
      {tab === "ads" && (
        <div className="space-y-6">
          {(["BOTTOM_BANNER", "SIDEBAR", "INLINE_FEED"] as const).map((placement) => {
            const ads = state.ads
              .filter((a) => a.placement === placement)
              .sort((a, b) => a.slotIndex - b.slotIndex);
            return (
              <div key={placement} className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  {placement === "BOTTOM_BANNER"
                    ? "Bottom Display Banners (3 Responsive Slots)"
                    : placement === "SIDEBAR"
                      ? "Right Sidebar Ads (3 Responsive Slots)"
                      : "Inline Feed Promo Spaces (After Every 10 Listings — #10, #20, #30, #40, #50)"}
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                  {ads.map((ad) => (
                    <div
                      key={ad.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                    >
                      <div className={cn("rounded-xl bg-gradient-to-br p-3 text-white text-xs", ad.gradient)}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold opacity-90">{ad.badge}</span>
                          <span className="text-[10px] opacity-80">{ad.clicks} clicks</span>
                        </div>
                        <p className="font-bold truncate">{ad.title}</p>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <label htmlFor={`${ad.id}-title`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Headline</label>
                          <input
                            id={`${ad.id}-title`}
                            name={`${ad.id}-title`}
                            type="text"
                            value={ad.title}
                            onChange={(e) => updateAdBanner(ad.id, { title: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor={`${ad.id}-subtitle`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Subtitle</label>
                          <textarea
                            id={`${ad.id}-subtitle`}
                            name={`${ad.id}-subtitle`}
                            rows={2}
                            value={ad.subtitle}
                            onChange={(e) => updateAdBanner(ad.id, { subtitle: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor={`${ad.id}-cta`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">CTA</label>
                            <input
                              id={`${ad.id}-cta`}
                              name={`${ad.id}-cta`}
                              type="text"
                              value={ad.ctaLabel}
                              onChange={(e) => updateAdBanner(ad.id, { ctaLabel: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor={`${ad.id}-url`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Target URL</label>
                            <input
                              id={`${ad.id}-url`}
                              name={`${ad.id}-url`}
                              type="text"
                              value={ad.targetUrl}
                              onChange={(e) => updateAdBanner(ad.id, { targetUrl: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor={`${ad.id}-gradient`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Theme</label>
                          <select
                            id={`${ad.id}-gradient`}
                            name={`${ad.id}-gradient`}
                            value={ad.gradient}
                            onChange={(e) => updateAdBanner(ad.id, { gradient: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          >
                            {GRADIENT_OPTIONS.map((g) => (
                              <option key={g.value} value={g.value}>{g.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                        <span className="text-[11px] text-[var(--fg-muted)]">{ad.impressions.toLocaleString()} views</span>
                        <button
                          type="button"
                          onClick={() => updateAdBanner(ad.id, { isActive: !ad.isActive })}
                          className={cn(
                            "rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer",
                            ad.isActive ? "bg-emerald-500/10 text-[#10B981]" : "bg-slate-500/10 text-[var(--fg-muted)]"
                          )}
                        >
                          {ad.isActive ? "Active" : "Paused"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LISTINGS */}
      {tab === "listings" && (
        <div className="space-y-3">
          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              aria-label="Search listings"
              placeholder="Search listings..."
              value={listingSearch}
              onChange={(e) => setListingSearch(e.target.value)}
              className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs"
            />
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Listing</th>
                    <th className="px-4 py-3 font-semibold">Owner</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Bid</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredListings.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-bold text-[var(--fg)]">
                          {l.displayName}
                          {l.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />}
                        </div>
                        <p className="text-[11px] text-[var(--fg-muted)]">{l.platform} · {l.category}</p>
                      </td>
                      <td className="px-4 py-3 text-[var(--fg-muted)]">{l.ownerEmail}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                            l.status === "ACTIVE" || l.status === "APPROVED"
                              ? "bg-emerald-500/10 text-[#10B981]"
                              : l.status === "PENDING_REVIEW"
                                ? "bg-amber-500/10 text-amber-600"
                                : "bg-rose-500/10 text-rose-600"
                          )}
                        >
                          {l.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                        {formatUsdCents(l.bids.ALL_TIME, { compact: true })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => toggleListingVerified(l.id)} title="Toggle Verified" className="rounded-lg border border-[var(--border)] p-1.5 cursor-pointer">
                            <ShieldCheck className={cn("h-3.5 w-3.5", l.isVerified ? "text-[#10B981]" : "text-[var(--fg-muted)]")} />
                          </button>
                          <button type="button" onClick={() => setListingStatus(l.id, "APPROVED", "Approved by admin")} title="Approve" className="rounded-lg border border-emerald-500/30 p-1.5 text-[#10B981] cursor-pointer">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setListingStatus(l.id, "SUSPENDED", "Suspended by admin")} title="Suspend" className="rounded-lg border border-amber-500/30 p-1.5 text-amber-600 cursor-pointer">
                            <PauseCircle className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setListingStatus(l.id, "REJECTED", "Policy violation")} title="Reject" className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 cursor-pointer">
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* BATTLES */}
      {tab === "battles" && (
        <div className="grid gap-4 md:grid-cols-2">
          {engagement.battles.map((b) => (
            <div key={b.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--fg)]">{b.title}</h2>
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                  {b.typeLabel}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span><strong>{b.creatorAName}</strong>: {b.votesA} free votes</span>
                <span><strong>{b.creatorBName}</strong>: {b.votesB} free votes</span>
              </div>
              <Link href="/battles" className="inline-block text-xs font-semibold hover:underline" style={{ color: "var(--accent)" }}>
                Open public battle →
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* TRANSACTIONS */}
      {tab === "transactions" && (
        <div className="space-y-3">
          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              aria-label="Search payments"
              placeholder="Search invoice, gateway, user..."
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs"
            />
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Invoice</th>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Listing</th>
                    <th className="px-4 py-3 font-semibold">Gateway</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 font-mono font-semibold">{tx.invoiceNumber}</td>
                      <td className="px-4 py-3 text-[var(--fg-muted)]">{tx.userEmail}</td>
                      <td className="px-4 py-3 font-semibold">{tx.listingName}</td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold text-white", tx.gateway === "STRIPE" ? "bg-[#635BFF]" : "bg-[#0070BA]")}>
                          {tx.gateway}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatUsdCents(tx.amountUsdCents)}</td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", tx.status === "SUCCEEDED" ? "bg-emerald-500/10 text-[#10B981]" : "bg-amber-500/10 text-amber-600")}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {tx.status === "SUCCEEDED" ? (
                          <button type="button" onClick={() => refundTransaction(tx.id)} className="rounded-full border border-rose-500/30 px-2.5 py-1 text-[10px] font-bold text-rose-600 cursor-pointer">
                            Refund
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* GATEWAYS */}
      {tab === "gateways" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs">
              <p className="font-bold text-[var(--fg)]">Full Multi-Gateway Console</p>
              <p className="text-[var(--fg-muted)]">Manage Razorpay, Cashfree, PayPal &amp; Stripe Sandbox / Live keys and webhooks on the dedicated page.</p>
            </div>
            <Link
              href="/admin/payments"
              className="rounded-full px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Full Gateway Manager →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
          {state.gateways.map((gw) => (
            <div key={gw.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold">{gw.name}</h2>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">{gw.description}</p>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-[10px] font-bold uppercase", gw.enabled ? "bg-emerald-500/10 text-[#10B981]" : "bg-rose-500/10 text-rose-600")}>
                  {gw.enabled ? "ENABLED" : "DISABLED"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs rounded-xl bg-[var(--surface-muted)]/60 p-3">
                <div><p className="text-[var(--fg-muted)]">Mode</p><p className="font-bold">{gw.mode}</p></div>
                <div><p className="text-[var(--fg-muted)]">Fee</p><p className="font-bold">{gw.feePercent}</p></div>
                <div><p className="text-[var(--fg-muted)]">Webhook</p><p className="font-bold text-[#10B981]">{gw.webhookStatus}</p></div>
                <div><p className="text-[var(--fg-muted)]">Currencies</p><p className="font-bold truncate">{gw.supportedCurrencies.join(", ")}</p></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => toggleGateway(gw.id, { enabled: !gw.enabled })} className="rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                  {gw.enabled ? `Disable ${gw.name}` : `Enable ${gw.name}`}
                </button>
                <button type="button" onClick={() => toggleGateway(gw.id, { mode: gw.mode === "SANDBOX" ? "LIVE" : "SANDBOX" })} className="rounded-full border border-[var(--border)] px-4 py-2 text-xs font-semibold cursor-pointer">
                  Switch to {gw.mode === "SANDBOX" ? "LIVE" : "SANDBOX"}
                </button>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* THEME MANAGER */}
      {tab === "theme" && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <h2 className="text-base font-bold text-[var(--fg)]">Global Color Theme &amp; Daily Rotation</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Switch between 12 lightweight CSS-variable presets instantly — zero rebuild, zero flicker.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleDailyRotation}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap",
                themeCfg.autoRotateDaily ? "bg-emerald-500/15 text-[#10B981]" : "border border-[var(--border)] text-[var(--fg-muted)]"
              )}
            >
              Daily Auto-Rotation: {themeCfg.autoRotateDaily ? "ON" : "OFF"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {THEME_PRESETS.map((preset) => {
              const resolvedId = themeCfg.autoRotateDaily ? getTodayRotatedThemeId() : themeCfg.activeThemeId;
              const isActive = preset.id === resolvedId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectThemePreset(preset.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    isActive ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20 bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)]"
                  )}
                >
                  <span className="h-9 w-9 shrink-0 rounded-xl" style={{ backgroundColor: preset.primary }} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--fg)]">{preset.name}</p>
                    <p className="font-mono text-[10px] text-[var(--fg-muted)]">{preset.primary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Admin Custom Theme Layout Color Controls */}
          {(() => {
            const base = getThemePresetById(themeCfg.activeThemeId);
            const activeColors = { ...base, ...(themeCfg.customColors ?? {}) };
            const fields: Array<{ key: keyof CustomThemeColors; label: string; group: string }> = [
              { key: "primary", label: "Primary Accent", group: "Brand" },
              { key: "hover", label: "Accent Hover", group: "Brand" },
              { key: "pageBgLight", label: "Light Page Background", group: "Light Mode" },
              { key: "surfaceMutedLight", label: "Light Muted Surface", group: "Light Mode" },
              { key: "softLight", label: "Light Badge Tint", group: "Light Mode" },
              { key: "borderLight", label: "Light Border", group: "Light Mode" },
              { key: "pageBgDark", label: "Dark Page Background", group: "Dark Mode" },
              { key: "surfaceDark", label: "Dark Card Surface", group: "Dark Mode" },
              { key: "softDark", label: "Dark Badge Tint", group: "Dark Mode" },
              { key: "borderDark", label: "Dark Border", group: "Dark Mode" },
            ];
            return (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--fg)]">Custom Layout Colors (Synced Globally)</h3>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Fine-tune exact background, surface, border &amp; accent colors across both light and dark modes. Changes save to MySQL for Web &amp; Android.
                    </p>
                  </div>
                  {themeCfg.customColors && Object.keys(themeCfg.customColors).length > 0 && (
                    <button
                      type="button"
                      onClick={resetCustomThemeColors}
                      className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      Reset to {base.name}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {fields.map((f) => {
                    const hex = activeColors[f.key] ?? "#2563EB";
                    return (
                      <label
                        key={f.key}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-1.5 cursor-pointer"
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                          {f.group}
                        </span>
                        <span className="block text-xs font-bold text-[var(--fg)] truncate">
                          {f.label}
                        </span>
                        <div className="flex items-center gap-2 pt-0.5">
                          <input
                            id={`theme-${f.key}`}
                            name={`theme-${f.key}`}
                            type="color"
                            value={hex}
                            onChange={(e) => updateCustomThemeColor(f.key, e.target.value)}
                            className="h-8 w-10 shrink-0 rounded-lg border border-[var(--border)] bg-transparent cursor-pointer"
                          />
                          <input
                            type="text"
                            readOnly
                            aria-label={`${f.label} hex color`}
                            value={hex.toUpperCase()}
                            className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 font-mono text-[11px] text-[var(--fg)] select-all"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* CPC CAMPAIGNS & FRAUD REVIEW */}
      {tab === "cpc" && <AdminCpcTab />}

      {/* TRUST & SAFETY CENTER */}
      {tab === "safety" && <AdminTrustSafetyTab />}

      {/* OPTIMIZED MEDIA MANAGER */}
      {tab === "media" && <AdminMediaManagerTab />}

      {/* PLANS, HERO SETTINGS & CATEGORY ICON PICKER */}
      {tab === "platform" && <AdminPlatformSettingsTab />}

      {/* AUDIT & SYSTEM */}
      {tab === "audit" && (
        <div className="space-y-4">
          {process.env.NODE_ENV !== "production" && (
            <div className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
              <span className="text-[var(--fg-muted)]">Restore initial sample dataset (local environment only)</span>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-1.5 font-semibold hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Local Data
              </button>
            </div>
          )}
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <div>
                  <span className="rounded bg-[var(--surface-muted)] px-2 py-0.5 font-mono font-bold mr-2" style={{ color: "var(--accent)" }}>
                    {log.action}
                  </span>
                  <strong className="text-[var(--fg)]">{log.target}</strong>
                  <p className="mt-1 text-[var(--fg-muted)]">{log.details}</p>
                </div>
                <div className="text-[11px] text-[var(--fg-muted)] whitespace-nowrap">
                  {log.actor} · {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <AuthGuard allowedRoles={["ADMIN"]}>
      <Suspense fallback={<div className="mx-auto max-w-[1200px] px-4 py-12 text-sm text-[var(--fg-muted)]">Loading Admin Panel…</div>}>
        <AdminPanelContent />
      </Suspense>
    </AuthGuard>
  );
}
