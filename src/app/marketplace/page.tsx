"use client";

import { useState } from "react";
import { ShoppingBag, Clock, RefreshCw, CheckCircle2, ShieldCheck } from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore, type MarketplaceService } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { calculateMarketplaceSplit } from "@/services/ecosystem";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";

export default function MarketplacePage() {
  const { ecosystem, createMarketplaceOrder } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [selected, setSelected] = useState<MarketplaceService | null>(null);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  function submitOrder() {
    if (!selected) return;
    if (!user) {
      openAuthModal("login", "/marketplace");
      return;
    }
    const order = createMarketplaceOrder(selected, user.displayName, note.trim() || "Brand collaboration inquiry");
    setSelected(null);
    setNote("");
    setToast(`Order inquiry ${order.id} created! Settlement uses approved providers (10% platform fee).`);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <ShoppingBag className="h-3.5 w-3.5" /> Creator Services Marketplace
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Hire Creators Directly</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Fixed-price Reels, YouTube integrations, threads, and audio branding with transparent deliverables &amp; disclosure rules.
        </p>
      </div>

      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS.marketplace} />

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>
          <strong>Settlement notice:</strong> Inquiry-only workflow is active. Live marketplace payouts require approved Stripe Connect / Razorpay Route activation. No custodial wallet or escrow is operated.
        </span>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ecosystem.services.map((srv) => {
          const split = calculateMarketplaceSplit(srv.priceCents, 10);
          return (
            <div key={srv.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PlatformIcon platform={srv.platform} sizePx={18} className="rounded-full" />
                    <span className="text-xs font-bold text-[var(--fg)]">{srv.creatorName}</span>
                  </div>
                  <span className="text-lg font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    ${Math.round(srv.priceCents / 100)}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[var(--fg)]">{srv.title}</h2>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{srv.description}</p>
                <p className="rounded-xl bg-[var(--bg)] p-3 text-[11px] text-[var(--fg-muted)]">
                  <strong className="text-[var(--fg)]">Deliverables:</strong> {srv.deliverables}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {srv.deliveryDays} days</span>
                  <span className="inline-flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5" /> {srv.revisions} revisions</span>
                  <span>Fee: ${(split.commissionCents / 100).toFixed(2)} (10%)</span>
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

      {/* Orders History */}
      <section className="space-y-3 pt-4">
        <h2 className="text-lg font-bold text-[var(--fg)]">Recent Marketplace Orders ({ecosystem.orders.length})</h2>
        <div className="space-y-2">
          {ecosystem.orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-[var(--fg)]">{o.id} · {o.serviceTitle}</p>
                <p className="text-[var(--fg-muted)]">{o.buyerName} → {o.creatorName} · {o.createdAt}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-extrabold tabular-nums">${Math.round(o.amountCents / 100)}</span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                  {o.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 px-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--fg)]">Order Inquiry: {selected.title}</h3>
            <p className="text-xs text-[var(--fg-muted)]">Creator: {selected.creatorName} · Fixed price ${Math.round(selected.priceCents / 100)}</p>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe your brief, target launch date, and required #ad disclosure..."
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
    </div>
  );
}
