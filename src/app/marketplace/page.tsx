"use client";

import { useState, useMemo } from "react";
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
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import {
  useEcosystemStore,
  type MarketplaceOrder,
  type MarketplaceService,
} from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { calculateMarketplaceSplit } from "@/services/ecosystem";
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

export default function MarketplacePage() {
  const { ecosystem, createMarketplaceOrder, addService, updateOrderStatus } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [maxDaysFilter, setMaxDaysFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"RECOMMENDED" | "PRICE_ASC" | "FASTEST" | "REVISIONS">("RECOMMENDED");

  const [selected, setSelected] = useState<MarketplaceService | null>(null);
  const [note, setNote] = useState("");
  const [showPublish, setShowPublish] = useState(false);
  const [newSrv, setNewSrv] = useState({
    title: "",
    platform: "Website",
    priceDollars: 120,
    deliveryDays: 5,
    revisions: 2,
    description: "",
    deliverables: "",
  });
  const [toast, setToast] = useState<string | null>(null);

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

  const minPrice = ecosystem.services.length > 0 ? Math.min(...ecosystem.services.map((s) => s.priceCents)) : 0;
  const avgDays =
    ecosystem.services.length > 0
      ? Math.round(ecosystem.services.reduce((s, x) => s + x.deliveryDays, 0) / ecosystem.services.length)
      : 0;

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
    setToast(`Order inquiry ${order.id} created! Track status below (10% platform fee).`);
    setTimeout(() => setToast(null), 3500);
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
      priceCents: Math.max(500, Math.round(Number(newSrv.priceDollars) * 100)),
      deliveryDays: Math.max(1, Number(newSrv.deliveryDays) || 3),
      revisions: Math.max(0, Number(newSrv.revisions) || 1),
      deliverables: newSrv.deliverables.trim() || "Full deliverables with transparent #ad disclosure.",
    });
    setShowPublish(false);
    setNewSrv({ ...newSrv, title: "", description: "", deliverables: "" });
    setToast("Service published live across Marketplace & Creator Panel!");
    setTimeout(() => setToast(null), 3500);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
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
          <p className="text-sm text-[var(--fg-muted)]">
            Fixed-price Reels, YouTube integrations, threads, audio branding &amp; website reviews with transparent deliverables.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPublish(true)}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Plus className="h-4 w-4" /> Publish a Service
        </button>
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
          <p className="mt-1 text-2xl font-black tabular-nums text-emerald-600">${Math.round(minPrice / 100)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Avg Turnaround</p>
          <p className="mt-1 text-2xl font-black tabular-nums" style={{ color: "var(--accent)" }}>{avgDays} days</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Total Orders</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-[var(--fg)]">{ecosystem.orders.length}</p>
        </div>
      </div>

      {/* Advanced Search & Filter Bar */}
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
          <option value="ALL">All Platforms &amp; Websites</option>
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

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          <strong>Settlement notice:</strong> Inquiry-only workflow is active. Live marketplace payouts use approved Stripe Connect / Razorpay Route activation.
        </span>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {filteredServices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
          No services match your filter. Try clearing search or publish the first service!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredServices.map((srv) => {
            const split = calculateMarketplaceSplit(srv.priceCents, 10);
            return (
              <div
                key={srv.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--accent)]/60 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <PlatformIcon platform={srv.platform} sizePx={20} className="rounded-md" />
                      <span className="text-xs font-bold text-[var(--fg)] truncate">{srv.creatorName}</span>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                        <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" /> 4.9
                      </span>
                    </div>
                    <span className="text-xl font-black tabular-nums" style={{ color: "var(--accent)" }}>
                      ${Math.round(srv.priceCents / 100)}
                    </span>
                  </div>
                  <h2 className="text-base font-extrabold text-[var(--fg)]">{srv.title}</h2>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{srv.description}</p>
                  <p className="rounded-xl bg-[var(--bg)] p-3 text-[11px] text-[var(--fg-muted)]">
                    <strong className="text-[var(--fg)]">Deliverables:</strong> {srv.deliverables}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {srv.deliveryDays} days</span>
                    <span className="inline-flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5" /> {srv.revisions} revisions</span>
                    <span>Platform fee: ${(split.commissionCents / 100).toFixed(2)} (10%)</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(srv)}
                  className="w-full rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Send Order Inquiry
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Orders History & Live Status Management */}
      <section className="space-y-3 pt-4">
        <h2 className="text-lg font-bold text-[var(--fg)]">
          Recent Marketplace Orders ({ecosystem.orders.length})
        </h2>
        <div className="space-y-2">
          {ecosystem.orders.map((o) => (
            <div
              key={o.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <p className="font-bold text-[var(--fg)]">{o.id} · {o.serviceTitle}</p>
                <p className="text-[var(--fg-muted)]">{o.buyerName} → {o.creatorName} · {o.createdAt}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-extrabold tabular-nums">${Math.round(o.amountCents / 100)}</span>
                <select
                  aria-label={`Order ${o.id} status`}
                  value={o.status}
                  onChange={(e) => {
                    updateOrderStatus(o.id, e.target.value as MarketplaceOrder["status"]);
                    setToast(`Order ${o.id} updated to ${e.target.value}.`);
                    setTimeout(() => setToast(null), 2500);
                  }}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[10px] font-bold text-[var(--fg)]"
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
          ))}
        </div>
      </section>

      {/* Order Modal */}
      {selected && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 px-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--fg)]">Order Inquiry: {selected.title}</h3>
            <p className="text-xs text-[var(--fg-muted)]">Creator: {selected.creatorName} · Fixed price ${Math.round(selected.priceCents / 100)} · {selected.deliveryDays} days</p>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe your brief, target launch date, website/channel URL, and required #ad disclosure..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <div className="flex gap-2">
              <button type="button" onClick={submitOrder} className="flex-1 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                Confirm Inquiry
              </button>
              <button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg-muted)] cursor-pointer">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Service Modal */}
      {showPublish && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 px-4" onClick={() => setShowPublish(false)}>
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
            <input required placeholder="Service Title (e.g. Website Review & SEO Feature)" value={newSrv.title} onChange={(e) => setNewSrv({ ...newSrv, title: e.target.value })} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
            <div className="grid grid-cols-2 gap-2">
              <select value={newSrv.platform} onChange={(e) => setNewSrv({ ...newSrv, platform: e.target.value })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs text-[var(--fg)]">
                {MARKETPLACE_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <input type="number" min={5} placeholder="Price (USD)" value={newSrv.priceDollars} onChange={(e) => setNewSrv({ ...newSrv, priceDollars: Number(e.target.value) })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
              <input type="number" min={1} placeholder="Delivery Days" value={newSrv.deliveryDays} onChange={(e) => setNewSrv({ ...newSrv, deliveryDays: Number(e.target.value) })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
              <input type="number" min={0} placeholder="Revisions" value={newSrv.revisions} onChange={(e) => setNewSrv({ ...newSrv, revisions: Number(e.target.value) })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
            </div>
            <textarea rows={2} placeholder="Short description" value={newSrv.description} onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]" />
            <input placeholder="Deliverables (what buyer gets)" value={newSrv.deliverables} onChange={(e) => setNewSrv({ ...newSrv, deliverables: e.target.value })} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
            <button type="submit" className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
              Publish Service Live
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
