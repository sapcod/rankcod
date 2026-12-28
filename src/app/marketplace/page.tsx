"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  Search,
  Plus,
  X,
  Star,
  Sparkles,
  Briefcase,
  LayoutDashboard,
  Lock,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type BrandCurrency,
  type MarketplaceOrder,
  type MarketplaceService,
} from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";

const MARKETPLACE_PLATFORMS = [
  "YouTube",
  "Instagram",
  "X",
  "TikTok",
  "Spotify",
  "LinkedIn",
  "Twitch",
  "Substack",
  "Website",
];

const ORDER_STATUS_BADGE: Record<MarketplaceOrder["status"], string> = {
  INQUIRY: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  ACCEPTED: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  IN_PROGRESS: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  SUBMITTED: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  DISPUTED: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

export default function MarketplacePage() {
  const {
    ecosystem,
    createMarketplaceOrder,
    addService,
    deleteService,
    updateOrderStatus,
  } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [maxDaysFilter, setMaxDaysFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"RECOMMENDED" | "PRICE_ASC" | "FASTEST" | "REVISIONS">("RECOMMENDED");

  const [selected, setSelected] = useState<MarketplaceService | null>(null);
  const [note, setNote] = useState("");
  const [showPublish, setShowPublish] = useState(false);
  const [newSrv, setNewSrv] = useState<{
    title: string;
    platform: string;
    currency: BrandCurrency;
    priceAmount: number;
    deliveryDays: number;
    revisions: number;
    description: string;
    deliverables: string;
  }>({
    title: "",
    platform: "YouTube",
    currency: "USD",
    priceAmount: 150,
    deliveryDays: 5,
    revisions: 2,
    description: "",
    deliverables: "",
  });
  const [toast, setToast] = useState<string | null>(null);

  const feePct = ecosystem.brandPlatformFeePct ?? 10;

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ecosystem.services.filter((srv) => {
      if (platformFilter !== "ALL" && srv.platform.toLowerCase() !== platformFilter.toLowerCase()) return false;
      if (maxDaysFilter !== "ALL" && srv.deliveryDays > Number(maxDaysFilter)) return false;
      if (!q) return true;
      return `${srv.title} ${srv.creatorName} ${srv.platform} ${srv.description} ${srv.deliverables}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "PRICE_ASC") return a.priceCents - b.priceCents;
      if (sortBy === "FASTEST") return a.deliveryDays - b.deliveryDays;
      if (sortBy === "REVISIONS") return b.revisions - a.revisions;
      return 0;
    });
  }, [ecosystem.services, query, platformFilter, maxDaysFilter, sortBy]);

  const usdServices = ecosystem.services.filter((s) => (s.currency ?? "USD") === "USD");
  const minUsd = usdServices.length > 0 ? Math.min(...usdServices.map((s) => s.priceCents)) : 0;
  const avgDays =
    ecosystem.services.length > 0
      ? Math.round(ecosystem.services.reduce((s, x) => s + x.deliveryDays, 0) / ecosystem.services.length)
      : 0;

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  function submitOrder() {
    if (!selected) return;
    if (!user) {
      openAuthModal("login", "/marketplace");
      return;
    }
    const order = createMarketplaceOrder(
      selected,
      user.displayName,
      note.trim() || "Brand collaboration inquiry"
    );
    setSelected(null);
    setNote("");
    setToast(`Order inquiry ${order.id} created! Synced to Creator, Brand & Admin panels.`);
    setTimeout(() => setToast(null), 4000);
  }

  function handlePublishService(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", "/marketplace");
      return;
    }
    if (!newSrv.title.trim()) return;
    addService({
      creatorName: user.displayName,
      creatorSlug: user.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: newSrv.title.trim(),
      description: newSrv.description.trim() || "Fixed-price creator or website service.",
      platform: newSrv.platform,
      category: newSrv.platform,
      currency: newSrv.currency,
      priceCents: Math.max(100, Math.round(Number(newSrv.priceAmount) * 100)),
      deliveryDays: Math.max(1, Number(newSrv.deliveryDays) || 3),
      revisions: Math.max(0, Number(newSrv.revisions) || 1),
      deliverables:
        newSrv.deliverables.trim() || "Full deliverables with transparent #ad disclosure.",
    });
    setShowPublish(false);
    setNewSrv({ ...newSrv, title: "", description: "", deliverables: "" });
    setToast("Service published live across Marketplace, Creator & Admin panels!");
    setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold"
            style={{ color: "var(--accent)" }}
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Creator Services Marketplace
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Hire Creators &amp; Website Partners
          </h1>
          <p className="text-sm text-[var(--fg-muted)] max-w-2xl">
            Fixed-price YouTube integrations, Instagram Reels, X threads &amp; website reviews with USD/INR pricing, transparent {feePct}% fee splits, and full panel sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/brand"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)]"
          >
            <Briefcase className="h-3.5 w-3.5" /> Brand Panel
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)]"
          >
            <LayoutDashboard className="h-3.5 w-3.5" /> Creator Panel
          </Link>
          <button
            type="button"
            onClick={() => setShowPublish(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-4 w-4" /> Publish a Service
          </button>
        </div>
      </div>

      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS.marketplace} />

      {/* Marketplace KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Active Services</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-[var(--fg)]">{ecosystem.services.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Starting From</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-emerald-600">
            {minUsd > 0 ? formatCampaignMoney(minUsd, "USD") : "$0"}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Avg Turnaround</p>
          <p className="mt-1 text-2xl font-black tabular-nums" style={{ color: "var(--accent)" }}>
            {avgDays} days
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Synced Orders</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-[var(--fg)]">{ecosystem.orders.length}</p>
        </div>
      </div>

      {/* How It Works & Panel Integration */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="text-xs font-extrabold text-[var(--fg)] mb-3 flex items-center gap-1.5">
          <Lock className="h-4 w-4 text-emerald-500" />
          How Marketplace Works Across All Panels
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {[
            {
              step: "1. Browse & Send Inquiry",
              desc: "Brands & agencies filter services by platform, delivery time, and USD/INR pricing.",
            },
            {
              step: "2. Creator Delivers Work",
              desc: "Orders appear live in the Creator Panel & Brand Panel with milestone status updates.",
            },
            {
              step: `3. Admin Oversight (${feePct}% Fee)`,
              desc: "Admin tracks disputes, verifies deliverables, and settles creator net payouts safely.",
            },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="font-extrabold text-[var(--fg)]">{item.step}</p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Reels, YouTube, Website reviews, SEO..."
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-xs text-[var(--fg)]"
          />
        </div>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="ALL">All Platforms</option>
          {MARKETPLACE_PLATFORMS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={maxDaysFilter}
          onChange={(e) => setMaxDaysFilter(e.target.value)}
          className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="ALL">Any Delivery</option>
          <option value="3">Express (≤ 3 days)</option>
          <option value="7">Standard (≤ 7 days)</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
        >
          <option value="RECOMMENDED">Recommended</option>
          <option value="PRICE_ASC">Lowest Price</option>
          <option value="FASTEST">Fastest Delivery</option>
          <option value="REVISIONS">Most Revisions</option>
        </select>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Services Grid — 4 Cards per Single Row */}
      {filteredServices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
          No services match your filter. Try clearing search or publish a new service!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredServices.map((srv) => {
            const cur = srv.currency ?? "USD";
            const feeCents = Math.round((srv.priceCents * feePct) / 100);
            const creatorNetCents = Math.max(0, srv.priceCents - feeCents);
            return (
              <article
                key={srv.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col gap-3 shadow-xs hover:border-[var(--accent)]/60 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlatformIcon platform={srv.platform} sizePx={20} className="rounded-md shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[var(--fg)] truncate">
                        {srv.creatorName}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">
                        {srv.platform} · {srv.category}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                    <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" /> 4.9
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-sm font-extrabold text-[var(--fg)] leading-snug">
                    {srv.title}
                  </h2>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed line-clamp-3">
                    {srv.description}
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--bg)] p-2.5 text-[11px] text-[var(--fg-muted)] leading-relaxed">
                  <strong className="text-[var(--fg)]">Deliverables:</strong> {srv.deliverables}
                </div>

                {/* Bottom Aligned Pricing & CTA */}
                <div className="mt-auto space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {srv.deliveryDays} days
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <RefreshCw className="h-3 w-3" /> {srv.revisions} rev
                    </span>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-[var(--fg-muted)]">Fixed Price</p>
                      <p className="text-base font-black tabular-nums" style={{ color: "var(--accent)" }}>
                        {formatCampaignMoney(srv.priceCents, cur)}
                      </p>
                    </div>
                    <div className="text-right text-[10px] text-[var(--fg-muted)]">
                      <p>Fee ({feePct}%): {formatCampaignMoney(feeCents, cur)}</p>
                      <p className="font-bold text-emerald-600">
                        Creator: {formatCampaignMoney(creatorNetCents, cur)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelected(srv)}
                      className="flex-1 inline-flex h-9 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      Send Inquiry <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => deleteService(srv.id)}
                        aria-label="Delete service"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Orders History & Live Status Management */}
      <section className="space-y-3 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--fg)]">
              Recent Marketplace Orders ({ecosystem.orders.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Live order pipeline synced with Creator Panel, Brand Panel, and Admin Escrow Control.
            </p>
          </div>
          <Link
            href="/brands"
            className="text-xs font-bold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Browse Brand Campaigns →
          </Link>
        </div>

        <div className="space-y-2.5">
          {ecosystem.orders.map((o) => {
            const cur = o.currency ?? "USD";
            return (
              <div
                key={o.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-[var(--fg-muted)]">
                      {o.id}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${ORDER_STATUS_BADGE[o.status]}`}>
                      {o.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="font-extrabold text-[var(--fg)]">{o.serviceTitle}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    <strong className="text-[var(--fg)]">{o.buyerName}</strong> →{" "}
                    <strong className="text-[var(--fg)]">{o.creatorName}</strong> · {o.createdAt}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-black tabular-nums text-[var(--fg)]">
                      {formatCampaignMoney(o.amountCents, cur)}
                    </p>
                    <p className="text-[10px] text-[var(--fg-muted)]">
                      Fee: {formatCampaignMoney(o.commissionCents, cur)}
                    </p>
                  </div>
                  <select
                    aria-label={`Order ${o.id} status`}
                    value={o.status}
                    onChange={(e) => {
                      updateOrderStatus(o.id, e.target.value as MarketplaceOrder["status"]);
                      setToast(`Order ${o.id} updated to ${e.target.value}.`);
                      setTimeout(() => setToast(null), 2500);
                    }}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg)]"
                  >
                    <option value="INQUIRY">INQUIRY</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="SUBMITTED">SUBMITTED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="DISPUTED">DISPUTED</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Settlement Notice */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          <strong>Settlement Notice:</strong> Marketplace inquiries sync directly to Brand, Creator, and Admin panels. Live payouts settle through verified escrow with transparent {feePct}% platform commission.
        </span>
      </div>

      {/* Order Modal */}
      {selected && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 px-4 backdrop-blur-xs" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Order Inquiry</h3>
                <p className="text-xs text-[var(--fg-muted)]">{selected.title}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-[var(--bg)] p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Creator</span>
                <strong className="text-[var(--fg)]">{selected.creatorName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Fixed Price</span>
                <strong className="tabular-nums text-[var(--fg)]">
                  {formatCampaignMoney(selected.priceCents, selected.currency ?? "USD")}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Platform Fee ({feePct}%)</span>
                <span className="tabular-nums text-[var(--fg-muted)]">
                  {formatCampaignMoney(Math.round((selected.priceCents * feePct) / 100), selected.currency ?? "USD")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Delivery</span>
                <strong className="text-[var(--fg)]">{selected.deliveryDays} days · {selected.revisions} revisions</strong>
              </div>
            </div>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe your brief, target launch date, website/channel URL, and required #ad disclosure..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <div className="flex gap-2">
              <button type="button" onClick={submitOrder} className="flex-1 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                Confirm Inquiry
              </button>
              <button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-xs font-bold text-[var(--fg-muted)] cursor-pointer">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Service Modal */}
      {showPublish && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 px-4 backdrop-blur-xs" onClick={() => setShowPublish(false)}>
          <form
            onSubmit={handlePublishService}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} /> Publish Service
              </h3>
              <button type="button" onClick={() => setShowPublish(false)} className="p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              required
              placeholder="Service Title (e.g. Website Review & SEO Feature)"
              value={newSrv.title}
              onChange={(e) => setNewSrv({ ...newSrv, title: e.target.value })}
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newSrv.platform}
                onChange={(e) => setNewSrv({ ...newSrv, platform: e.target.value })}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs text-[var(--fg)]"
              >
                {MARKETPLACE_PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                {(["USD", "INR"] as const).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setNewSrv({ ...newSrv, currency: cur })}
                    className={`rounded-lg text-[11px] font-extrabold cursor-pointer ${
                      newSrv.currency === cur ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
                    }`}
                  >
                    {cur === "USD" ? "$ USD" : "₹ INR"}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={5}
                placeholder={`Price (${newSrv.currency})`}
                value={newSrv.priceAmount}
                onChange={(e) => setNewSrv({ ...newSrv, priceAmount: Number(e.target.value) })}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
              <input
                type="number"
                min={1}
                placeholder="Delivery Days"
                value={newSrv.deliveryDays}
                onChange={(e) => setNewSrv({ ...newSrv, deliveryDays: Number(e.target.value) })}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
            </div>
            <input
              type="number"
              min={0}
              placeholder="Included Revisions"
              value={newSrv.revisions}
              onChange={(e) => setNewSrv({ ...newSrv, revisions: Number(e.target.value) })}
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
            <textarea
              rows={2}
              placeholder="Short description of what you offer..."
              value={newSrv.description}
              onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]"
            />
            <textarea
              rows={2}
              placeholder="Deliverables (what buyer gets)..."
              value={newSrv.deliverables}
              onChange={(e) => setNewSrv({ ...newSrv, deliverables: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]"
            />
            <button
              type="submit"
              className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Publish Service Live
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
