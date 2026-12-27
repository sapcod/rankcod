"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Download,
  ExternalLink,
  Check,
  Sparkles,
  Tag,
  MessageSquare,
  AlertCircle,
  Play,
  Users,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  calculateStudioOrderBreakdown,
  comparePlanSavingsMinor,
  formatStudioMoney,
  resolveActiveStudioPlan,
} from "@/services/creator-studio/pricing";
import { matchAutomationRule } from "@/services/creator-studio/workflow";
import type {
  StudioAutomationRule,
  StudioBillingInterval,
  StudioCoupon,
  StudioOffer,
  StudioOfferType,
  StudioPlanCode,
  StudioState,
  StudioStore,
} from "@/services/creator-studio/types";
import { cn } from "@/lib/utils";

const OFFER_TYPE_LABELS: Record<StudioOfferType, string> = {
  DIGITAL_DOWNLOAD: "Digital download",
  COURSE: "Course",
  BOOKING: "1:1 Booking",
  EVENT: "Webinar / Event",
  MEMBERSHIP: "Membership",
  LEAD_MAGNET: "Free lead magnet",
  TIP: "Tip / Support",
};

export function StudioSellTab({
  store,
  studio,
  offers,
  onUpsertOffer,
  onUpsertCoupon,
}: {
  store: StudioStore;
  studio: StudioState;
  offers: StudioOffer[];
  onUpsertOffer: (offer: StudioOffer, syncBlock?: boolean) => void;
  onUpsertCoupon: (coupon: StudioCoupon) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [priceRs, setPriceRs] = useState("499");
  const [type, setType] = useState<StudioOfferType>("DIGITAL_DOWNLOAD");
  const [couponCode, setCouponCode] = useState("");
  const [couponPct, setCouponPct] = useState("10");

  const sub = studio.subscriptions[store.ownerEmail.toLowerCase()];
  const activePlan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", studio.planVersions);
  const previewAmountMinor = Math.max(0, Math.round((Number(priceRs) || 0) * 100));
  const feePreview = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: previewAmountMinor,
    platformFeeBps: activePlan.platformFeeBps,
  });

  const storeCoupons = studio.coupons.filter((c) => c.storeId === store.id);
  const liveCount = offers.filter((o) => o.status === "LIVE").length;

  function handleCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 50) || `offer-${Date.now().toString(36)}`;
    const isPaid = previewAmountMinor > 0;
    const status = isPaid && !store.payoutConnected && studio.flags.liveCheckoutEnabled ? "DRAFT" : "LIVE";
    onUpsertOffer(
      {
        id: `offer-${Date.now().toString(36)}`,
        storeId: store.id,
        slug,
        type,
        title: title.trim(),
        subtitle: subtitle.trim() || OFFER_TYPE_LABELS[type],
        description: subtitle.trim() || `Delivered securely from ${store.displayName}.`,
        currency: store.currency,
        priceMinor: type === "LEAD_MAGNET" ? 0 : previewAmountMinor,
        priceVersion: 1,
        status,
        fulfillmentNote:
          type === "BOOKING"
            ? "Pick a time slot and receive confirmation."
            : "Instant secure access via My Purchases.",
        accessDuration: "Lifetime access",
        refundPolicy: "See seller terms before checkout.",
        salesCount: 0,
        createdAt: now,
        updatedAt: now,
      },
      true
    );
    setTitle("");
    setSubtitle("");
    setShowAdd(false);
  }

  function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!couponCode.trim()) return;
    onUpsertCoupon({
      id: `cpn-${Date.now().toString(36)}`,
      storeId: store.id,
      code: couponCode.trim().toUpperCase(),
      discountType: "PERCENT",
      discountValue: Math.min(90, Math.max(1, Number(couponPct) || 10)),
      maxRedemptions: 100,
      perCustomerLimit: 1,
      redeemedCount: 0,
      isActive: true,
    });
    setCouponCode("");
    setShowCouponForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-bold tracking-[-0.025em] text-[var(--studio-fg)]">Sell</h1>
          <p className="text-sm text-[var(--studio-fg-secondary)]">
            {liveCount} live offer{liveCount === 1 ? "" : "s"} · Plan: {activePlan.name} ({activePlan.platformFeeBps / 100}% fee on eligible sales)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCouponForm((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 text-sm font-semibold text-[var(--studio-fg)] hover:border-[var(--studio-border-strong)] cursor-pointer"
          >
            <Tag className="h-4 w-4 text-[var(--studio-accent)]" /> Coupon
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[var(--studio-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add offer
          </button>
        </div>
      </div>

      {!store.payoutConnected && (
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 text-[var(--studio-accent)] mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-[var(--studio-fg)]">Sandbox selling active — Connect payments for live payouts</p>
            <p className="text-xs text-[var(--studio-fg-secondary)]">
              Free pages and lead magnets work immediately. Live Razorpay Route linked-account settlement activates after merchant KYC approval.
            </p>
          </div>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreateOffer} className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--studio-fg)]">Add new offer</h2>
            <button type="button" onClick={() => setShowAdd(false)} className="p-1 text-[var(--studio-fg-muted)] cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Offer type</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as StudioOfferType)}
                className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)]"
              >
                {Object.entries(OFFER_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Price (INR)</span>
              <input
                type="number"
                min={0}
                value={type === "LEAD_MAGNET" ? "0" : priceRs}
                disabled={type === "LEAD_MAGNET"}
                onChange={(e) => setPriceRs(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)] disabled:opacity-60"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Title</span>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Reels Kit"
                className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Short subtitle</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. 20 editable templates"
                className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)]"
              />
            </label>
          </div>

          {type !== "LEAD_MAGNET" && previewAmountMinor > 0 && (
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-[var(--studio-bg)] p-3 text-xs">
              <div>
                <p className="text-[var(--studio-fg-muted)]">Customer pays</p>
                <p className="font-bold text-[var(--studio-fg)] tabular-nums">{formatStudioMoney(feePreview.totalPayableMinor, "INR")}</p>
              </div>
              <div>
                <p className="text-[var(--studio-fg-muted)]">Degepe fee ({activePlan.platformFeeBps / 100}%)</p>
                <p className="font-bold text-[var(--studio-accent)] tabular-nums">{formatStudioMoney(feePreview.platformFeeMinor, "INR")}</p>
              </div>
              <div>
                <p className="text-[var(--studio-fg-muted)]">Est. earnings*</p>
                <p className="font-bold text-[#15803D] tabular-nums">{formatStudioMoney(feePreview.sellerNetMinor, "INR")}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex h-11 items-center rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
          >
            Save &amp; add to My Page
          </button>
        </form>
      )}

      {showCouponForm && (
        <form onSubmit={handleCreateCoupon} className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
          <label className="block space-y-1 flex-1 min-w-[160px]">
            <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Coupon code</span>
            <input
              required
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="DIWALI20"
              className="h-10 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)]"
            />
          </label>
          <label className="block space-y-1 w-28">
            <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">% off</span>
            <input
              type="number"
              min={1}
              max={90}
              value={couponPct}
              onChange={(e) => setCouponPct(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)]"
            />
          </label>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[var(--studio-accent)] px-4 text-sm font-semibold text-white cursor-pointer"
          >
            Create coupon
          </button>
        </form>
      )}

      {/* Catalog table */}
      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] divide-y divide-[var(--studio-border)]">
        {offers.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm text-[var(--studio-fg-muted)]">
            Add your first product to start selling from your bio.
          </div>
        ) : (
          offers.map((offer) => (
            <div key={offer.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--studio-bg)]">
                {offer.coverUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={offer.coverUrl} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-[var(--studio-fg)] truncate">{offer.title}</p>
                  <span className="rounded-full bg-[var(--studio-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--studio-fg-secondary)]">
                    {OFFER_TYPE_LABELS[offer.type]}
                  </span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", offer.status === "LIVE" ? "bg-[var(--studio-live-bg)] text-[var(--studio-live-fg)]" : "bg-[var(--studio-bg)] text-[var(--studio-fg-muted)]")}>
                    {offer.status}
                  </span>
                </div>
                <p className="text-xs text-[var(--studio-fg-secondary)] mt-0.5">
                  {offer.subtitle} · {offer.salesCount} sale{offer.salesCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-[var(--studio-accent)] tabular-nums">
                  {offer.priceMinor === 0 ? "Free" : formatStudioMoney(offer.priceMinor, offer.currency, { compact: true })}
                </p>
                <Link
                  href={`/bio/${store.handle}/p/${offer.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--studio-fg-secondary)] hover:text-[var(--studio-accent)]"
                >
                  Open page <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      {storeCoupons.length > 0 && (
        <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--studio-fg-muted)] mb-2">Active coupons</p>
          <div className="flex flex-wrap gap-2">
            {storeCoupons.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--studio-fg)]">
                <Tag className="h-3 w-3 text-[var(--studio-accent)]" /> {c.code} · {c.discountType === "PERCENT" ? `${c.discountValue}% off` : formatStudioMoney(c.discountValue, "INR")} ({c.redeemedCount} used)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StudioAudienceTab({
  store,
  studio,
  offers,
  onUpsertAutomation,
}: {
  store: StudioStore;
  studio: StudioState;
  offers: StudioOffer[];
  onUpsertAutomation: (rule: StudioAutomationRule) => void;
}) {
  const contacts = studio.contacts.filter((c) => c.storeId === store.id);
  const rules = studio.automations.filter((a) => a.storeId === store.id);

  const [simComment, setSimComment] = useState("Send me the GUIDE please!");
  const [simHandle, setSimHandle] = useState("@traveller_rohan");
  const [simResult, setSimResult] = useState<string | null>(null);
  const [newRuleKw, setNewRuleKw] = useState("");
  const [newRuleReply, setNewRuleReply] = useState("");
  const [showNewRule, setShowNewRule] = useState(false);

  function runSimulator() {
    const match = matchAutomationRule({
      commentText: simComment,
      commenterHandle: simHandle,
      creatorHandle: store.handle,
      rules,
      triggerType: "COMMENT",
    });
    if (match.matched && match.rule) {
      setSimResult(`✓ Matched rule "${match.rule.name}" via keyword "${match.matchedKeyword}". Simulated reply (NOT sent externally): "${match.rule.replyMessage}"`);
    } else {
      setSimResult(match.reason ?? "No enabled rule matched.");
    }
  }

  function addRule(e: React.FormEvent) {
    e.preventDefault();
    const keywords = newRuleKw.split(",").map((k) => k.trim()).filter(Boolean);
    if (keywords.length === 0 || !newRuleReply.trim()) return;
    onUpsertAutomation({
      id: `auto-${Date.now().toString(36)}`,
      storeId: store.id,
      name: `${keywords[0].toUpperCase()} Auto-Reply`,
      triggerType: "COMMENT",
      postLabel: "Selected Reel / Post",
      keywords,
      replyMessage: newRuleReply.trim(),
      offerId: offers[0]?.id,
      priority: rules.length + 1,
      status: "ENABLED",
      stats: { triggered: 0, sent: 0, clicked: 0, failed: 0, suppressed: 0, attributedOrders: 0 },
      createdAt: new Date().toISOString(),
    });
    setNewRuleKw("");
    setNewRuleReply("");
    setShowNewRule(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-bold tracking-[-0.025em] text-[var(--studio-fg)]">Audience</h1>
          <p className="text-sm text-[var(--studio-fg-secondary)]">
            {contacts.length} contact{contacts.length === 1 ? "" : "s"} · Transactional delivery is separated from marketing consent.
          </p>
        </div>
        <a
          href={`/api/v1/studio/contacts/export?storeId=${encodeURIComponent(store.id)}`}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 text-sm font-semibold text-[var(--studio-fg)] hover:border-[var(--studio-border-strong)]"
        >
          <Download className="h-4 w-4 text-[var(--studio-accent)]" /> Export CSV
        </a>
      </div>

      {/* Contacts */}
      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[var(--studio-border)] px-5 py-3.5">
          <Users className="h-4 w-4 text-[var(--studio-accent)]" />
          <h2 className="text-base font-bold text-[var(--studio-fg)]">Contacts</h2>
        </div>
        {contacts.length === 0 ? (
          <div className="py-10 px-4 text-center text-sm text-[var(--studio-fg-muted)]">
            No contacts yet. Share a free guide or offer to build your list.
          </div>
        ) : (
          <div className="divide-y divide-[var(--studio-border)] overflow-x-auto">
            {contacts.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--studio-fg)]">{c.name}</p>
                  <p className="text-xs text-[var(--studio-fg-secondary)]">{c.email} · {c.source}</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className={cn("rounded-full px-2.5 py-0.5 font-semibold", c.marketingConsent ? "bg-[var(--studio-live-bg)] text-[var(--studio-live-fg)]" : "bg-[var(--studio-bg)] text-[var(--studio-fg-muted)]")}>
                    {c.marketingConsent ? "Opted in" : "Transactional only"}
                  </span>
                  <span className="font-semibold tabular-nums text-[var(--studio-fg)]">
                    {formatStudioMoney(c.totalSpentMinor, "INR", { compact: true })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AutoDM Section */}
      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[var(--studio-accent)]" />
              <h2 className="text-base font-bold text-[var(--studio-fg)]">AutoDM &amp; Comment Replies</h2>
              <span className="rounded-full bg-[var(--studio-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--studio-accent)]">
                Dev simulator
              </span>
            </div>
            <p className="text-xs text-[var(--studio-fg-secondary)]">
              Connect Meta Graph API with approved permissions for live sends. Test comment matching safely here without sending real messages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewRule((v) => !v)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--studio-accent)] px-3.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New rule
          </button>
        </div>

        {showNewRule && (
          <form onSubmit={addRule} className="rounded-xl bg-[var(--studio-bg)] p-4 space-y-3">
            <input
              required
              type="text"
              value={newRuleKw}
              onChange={(e) => setNewRuleKw(e.target.value)}
              placeholder="Keywords (comma separated, e.g. GUIDE, link, bhejo)"
              className="h-10 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none focus:border-[var(--studio-accent)]"
            />
            <textarea
              required
              rows={2}
              value={newRuleReply}
              onChange={(e) => setNewRuleReply(e.target.value)}
              placeholder="Approved reply message…"
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3 text-sm outline-none focus:border-[var(--studio-accent)]"
            />
            <button type="submit" className="h-10 rounded-lg bg-[var(--studio-accent)] px-4 text-xs font-semibold text-white cursor-pointer">
              Save enabled rule
            </button>
          </form>
        )}

        <div className="space-y-3">
          {rules.map((r) => (
            <div key={r.id} className="rounded-xl border border-[var(--studio-border)] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--studio-fg)]">
                  When someone comments{" "}
                  <span className="rounded bg-[var(--studio-accent-soft)] px-1.5 py-0.5 text-[var(--studio-accent)]">
                    {r.keywords.join(" / ")}
                  </span>{" "}
                  on <span className="underline">{r.postLabel}</span>, send them this reply.
                </p>
                <span className="rounded-full bg-[var(--studio-live-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--studio-live-fg)]">
                  {r.status}
                </span>
              </div>
              <p className="text-xs text-[var(--studio-fg-secondary)]">
                Triggered: {r.stats.triggered} · Sent: {r.stats.sent} · Clicked: {r.stats.clicked} · Suppressed: {r.stats.suppressed}
              </p>
            </div>
          ))}
        </div>

        {/* Local comment simulator */}
        <div className="rounded-xl border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-bg)] p-4 space-y-3">
          <p className="text-xs font-semibold text-[var(--studio-fg)] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[var(--studio-accent)]" /> Test a comment (no message sent)
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={simHandle}
              onChange={(e) => setSimHandle(e.target.value)}
              placeholder="@handle"
              className="h-10 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none"
            />
            <input
              type="text"
              value={simComment}
              onChange={(e) => setSimComment(e.target.value)}
              placeholder="Comment text"
              className="h-10 sm:col-span-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-sm outline-none"
            />
          </div>
          <button
            type="button"
            onClick={runSimulator}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 text-xs font-semibold text-[var(--studio-fg)] hover:border-[var(--studio-accent)] cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-[var(--studio-accent)]" /> Simulate match
          </button>
          {simResult && (
            <p className="rounded-lg bg-[var(--studio-surface)] border border-[var(--studio-border)] p-3 text-xs text-[var(--studio-fg-secondary)]">
              {simResult}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function StudioEarningsTab({
  store,
  studio,
  onSwitchPlan,
}: {
  store: StudioStore;
  studio: StudioState;
  onSwitchPlan: (code: StudioPlanCode, interval: StudioBillingInterval) => void;
}) {
  const [calcSalesRs, setCalcSalesRs] = useState("10000");
  const sub = studio.subscriptions[store.ownerEmail.toLowerCase()];
  const activeCode: StudioPlanCode = sub?.planCode ?? "FREE";
  const storeOrders = studio.orders.filter((o) => o.storeId === store.id && o.purpose === "STORE_ORDER");
  const succeeded = storeOrders.filter((o) => o.status === "SUCCEEDED" || o.status === "PARTIALLY_REFUNDED");
  const totalGrossMinor = succeeded.reduce((s, o) => s + o.totalPayableMinor, 0);
  const totalFeesMinor = succeeded.reduce((s, o) => s + o.platformFeeMinor, 0);
  const totalNetMinor = succeeded.reduce((s, o) => s + o.sellerNetMinor, 0);
  const savings = comparePlanSavingsMinor(Math.max(0, Math.round((Number(calcSalesRs) || 0) * 100)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] font-bold tracking-[-0.025em] text-[var(--studio-fg)]">Earnings</h1>
        <p className="text-sm text-[var(--studio-fg-secondary)]">
          Store earnings are strictly separated from Degepe sponsored leaderboard bids.
        </p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--studio-border)]">
        <div className="p-5">
          <p className="text-xs font-medium text-[var(--studio-fg-secondary)]">Gross sales ({succeeded.length} orders)</p>
          <p className="mt-1 text-2xl font-bold text-[var(--studio-fg)] tabular-nums">{formatStudioMoney(totalGrossMinor, "INR", { compact: true })}</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[var(--studio-fg-secondary)]">Degepe platform fees</p>
          <p className="mt-1 text-2xl font-bold text-[var(--studio-accent)] tabular-nums">{formatStudioMoney(totalFeesMinor, "INR")}</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[var(--studio-fg-secondary)]">Seller net proceeds</p>
          <p className="mt-1 text-2xl font-bold text-[#15803D] tabular-nums">{formatStudioMoney(totalNetMinor, "INR", { compact: true })}</p>
        </div>
      </div>

      {/* Plans + Fee Calculator */}
      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--studio-fg)]">Studio Plans &amp; Fee Calculator (INR Sandbox)</h2>
            <p className="text-xs text-[var(--studio-fg-secondary)]">
              Illustrative India sandbox rates. Existing USD Bio subscriptions remain unchanged.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-fg-secondary)]">
            Monthly sales (₹)
            <input
              type="number"
              min={0}
              value={calcSalesRs}
              onChange={(e) => setCalcSalesRs(e.target.value)}
              className="h-9 w-28 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 text-sm text-[var(--studio-fg)] tabular-nums"
            />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {studio.planVersions
            .filter((p) => p.isActive)
            .map((plan) => {
              const isCurrent = activeCode === plan.code;
              return (
                <div
                  key={`${plan.code}-${plan.version}`}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-4 space-y-3",
                    isCurrent
                      ? "border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]/50"
                      : "border-[var(--studio-border)] bg-[var(--studio-bg)]"
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-[var(--studio-fg)]">{plan.name}</h3>
                      <span className="text-xs font-bold text-[var(--studio-accent)]">
                        {plan.platformFeeBps / 100}% fee
                      </span>
                    </div>
                    <p className="text-xl font-bold text-[var(--studio-fg)] tabular-nums">
                      {formatStudioMoney(plan.priceMonthlyMinor, "INR", { compact: true })}
                      <span className="text-xs font-normal text-[var(--studio-fg-muted)]">/mo</span>
                    </p>
                    <p className="text-xs text-[var(--studio-fg-secondary)]">{plan.tagline}</p>
                  </div>
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => onSwitchPlan(plan.code, "MONTHLY")}
                    className={cn(
                      "h-10 w-full rounded-lg text-xs font-semibold cursor-pointer disabled:cursor-default",
                      isCurrent
                        ? "bg-[var(--studio-surface)] border border-[var(--studio-border)] text-[var(--studio-fg-secondary)]"
                        : "bg-[var(--studio-accent)] text-white hover:bg-[var(--studio-accent-hover)]"
                    )}
                  >
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5" /> Active plan</span>
                    ) : (
                      `Switch to ${plan.name}`
                    )}
                  </button>
                </div>
              );
            })}
        </div>

        <p className="text-xs text-[var(--studio-fg-secondary)] rounded-xl bg-[var(--studio-bg)] p-3">
          At {formatStudioMoney(Math.round((Number(calcSalesRs) || 0) * 100), "INR", { compact: true })}/mo eligible sales (excluding taxes &amp; gateway charges):
          Free (5%) fee = <strong>{formatStudioMoney(savings.freeFeeMinor, "INR")}</strong>, Pro (2%) fee = <strong>{formatStudioMoney(savings.proFeeMinor, "INR")}</strong> — saving{" "}
          <strong>{formatStudioMoney(savings.feeSavingsMinor, "INR")}</strong> vs ₹299/mo Pro subscription.
        </p>
      </div>

      {/* Orders list */}
      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--studio-border)] px-5 py-3.5">
          <h2 className="text-base font-bold text-[var(--studio-fg)]">Recent orders</h2>
          <span className="inline-flex items-center gap-1 text-xs text-[var(--studio-fg-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" /> Immutable ledger
          </span>
        </div>
        {storeOrders.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--studio-fg-muted)]">No orders yet.</div>
        ) : (
          <div className="divide-y divide-[var(--studio-border)]">
            {storeOrders.slice(0, 12).map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--studio-fg)]">{o.orderNumber} · {o.items.map((i) => i.title).join(", ")}</p>
                  <p className="text-xs text-[var(--studio-fg-secondary)]">{o.buyerEmail} · {o.attributionSource}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-bold text-[var(--studio-fg)]">{formatStudioMoney(o.totalPayableMinor, o.currency, { compact: true })}</p>
                  <p className="text-[11px] text-[var(--studio-fg-muted)]">Net {formatStudioMoney(o.sellerNetMinor, o.currency)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
