"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import {
  comparePlanSavingsMinor,
  formatStudioMoney,
  resolveActiveStudioPlan,
} from "@/services/creator-studio/pricing";
import type {
  StudioCoupon,
  StudioOrder,
  StudioState,
  StudioStore,
} from "@/services/creator-studio/types";
import { cn } from "@/lib/utils";

type PaymentsSubTab = "overview" | "coupons" | "transactions" | "checkout";

export function StorePaymentsHub({
  store,
  studio,
  publicBioHandle,
  onSwitchPlan,
  onSaveDefaults,
  onUpsertCoupon,
  onDeleteCoupon,
  onToggleCoupon,
  onNotify,
}: {
  store: StudioStore;
  studio: StudioState;
  publicBioHandle?: string;
  onSwitchPlan: (code: "FREE" | "PRO" | "AGENCY") => void;
  onSaveDefaults: (upi: string, link: string) => void;
  onUpsertCoupon: (coupon: StudioCoupon) => void;
  onDeleteCoupon: (couponId: string) => void;
  onToggleCoupon: (couponId: string) => void;
  onNotify: (msg: string) => void;
}) {
  const resolvedPublicHandle = publicBioHandle || store.legacyBioUsername || store.handle;
  const [subTab, setSubTab] = useState<PaymentsSubTab>("overview");
  const [upi, setUpi] = useState(studio.automationConfig?.defaultUpiId ?? "");
  const [link, setLink] = useState(studio.automationConfig?.defaultPaymentLinkUrl ?? "");
  const [salesRs, setSalesRs] = useState("25000");

  // Coupon form state
  const [cCode, setCCode] = useState("");
  const [cType, setCType] = useState<"PERCENT" | "FIXED_MINOR">("PERCENT");
  const [cVal, setCVal] = useState("20");
  const [cMax, setCMax] = useState("50");
  const [cPerUser, setCPerUser] = useState("1");
  const [cExpiry, setCExpiry] = useState("");
  const [cErr, setCErr] = useState<string | null>(null);

  // Transactions filter + receipt preview
  const [txSearch, setTxSearch] = useState("");
  const [txStatus, setTxStatus] = useState<string>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<StudioOrder | null>(null);

  const sub = studio.subscriptions[store.ownerEmail.toLowerCase()];
  const activePlan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", studio.planVersions);
  const savings = comparePlanSavingsMinor(Math.max(0, Math.round((Number(salesRs) || 0) * 100)));

  const storeOrders = useMemo(
    () =>
      studio.orders
        .filter((o) => o.storeId === store.id && o.purpose === "STORE_ORDER")
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [studio.orders, store.id]
  );

  const storeCoupons = useMemo(
    () => studio.coupons.filter((c) => c.storeId === store.id),
    [studio.coupons, store.id]
  );

  const successfulOrders = storeOrders.filter(
    (o) => o.status === "SUCCEEDED" || o.status === "PARTIALLY_REFUNDED"
  );
  const grossMinor = successfulOrders.reduce((s, o) => s + o.totalPayableMinor, 0);
  const feeMinor = successfulOrders.reduce((s, o) => s + o.platformFeeMinor, 0);
  const netMinor = successfulOrders.reduce((s, o) => s + o.sellerNetMinor, 0);
  const avgOrderMinor = successfulOrders.length > 0 ? Math.round(grossMinor / successfulOrders.length) : 0;
  const activeCouponsCount = storeCoupons.filter((c) => c.isActive).length;

  const filteredOrders = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return storeOrders.filter((o) => {
      if (txStatus !== "ALL" && o.status !== txStatus) return false;
      if (!q) return true;
      const itemText = o.items.map((i) => i.title).join(" ");
      return `${o.orderNumber} ${o.buyerName} ${o.buyerEmail} ${o.couponCode ?? ""} ${itemText}`
        .toLowerCase()
        .includes(q);
    });
  }, [storeOrders, txSearch, txStatus]);

  function handleAddCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCErr(null);
    const code = cCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (code.length < 3) return setCErr("Coupon code must be at least 3 characters.");
    if (storeCoupons.some((c) => c.code.toUpperCase() === code)) {
      return setCErr(`Coupon "${code}" already exists.`);
    }
    const rawVal = Number(cVal);
    if (!Number.isFinite(rawVal) || rawVal <= 0) return setCErr("Enter a valid discount value.");
    if (cType === "PERCENT" && rawVal > 100) return setCErr("Percentage cannot exceed 100%.");

    onUpsertCoupon({
      id: `cpn-${Date.now().toString(36)}`,
      storeId: store.id,
      code,
      discountType: cType,
      discountValue: cType === "PERCENT" ? Math.round(rawVal) : Math.round(rawVal * 100),
      maxRedemptions: cMax.trim() ? Math.max(1, Math.trunc(Number(cMax))) : null,
      perCustomerLimit: Math.max(1, Math.trunc(Number(cPerUser) || 1)),
      redeemedCount: 0,
      expiresAt: cExpiry ? new Date(`${cExpiry}T23:59:59Z`).toISOString() : undefined,
      isActive: true,
    });
    setCCode("");
    setCExpiry("");
    onNotify(`Created coupon "${code}"!`);
  }

  function exportOrdersCsv() {
    const headers = [
      "OrderNumber",
      "Date",
      "BuyerName",
      "BuyerEmail",
      "Items",
      "Coupon",
      "Status",
      "Currency",
      "Gross",
      "Discount",
      "PlatformFee",
      "SellerNet",
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.createdAt,
      `"${o.buyerName.replace(/"/g, '""')}"`,
      o.buyerEmail,
      `"${o.items.map((i) => i.title).join(" | ").replace(/"/g, '""')}"`,
      o.couponCode ?? "",
      o.status,
      o.currency,
      (o.totalPayableMinor / 100).toFixed(2),
      (o.discountMinor / 100).toFixed(2),
      (o.platformFeeMinor / 100).toFixed(2),
      (o.sellerNetMinor / 100).toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${store.handle}-transactions.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("Transactions CSV downloaded!");
  }

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: "Gross Sales", value: formatStudioMoney(grossMinor, store.currency, { compact: true }) },
          { label: "Platform Fee", value: formatStudioMoney(feeMinor, store.currency, { compact: true }) },
          { label: "Net Earnings", value: formatStudioMoney(netMinor, store.currency, { compact: true }), accent: true },
          { label: "Total Orders", value: String(storeOrders.length) },
          { label: "Avg Order Value", value: formatStudioMoney(avgOrderMinor, store.currency, { compact: true }) },
          { label: "Active Coupons", value: String(activeCouponsCount) },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">{k.label}</p>
            <p
              className={cn("mt-1 text-xl font-black tabular-nums", k.accent ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--fg)]")}
            >
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "overview" as const, label: "Payments & Gateways", icon: Wallet },
          { id: "coupons" as const, label: `Coupons (${storeCoupons.length})`, icon: Tag },
          { id: "transactions" as const, label: `Transaction History (${storeOrders.length})`, icon: Receipt },
          { id: "checkout" as const, label: "Checkout Test & Rules", icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-xs font-bold cursor-pointer transition-colors",
                subTab === t.id
                  ? "border-transparent text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]"
              )}
              style={subTab === t.id ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: PAYMENTS & GATEWAYS */}
      {subTab === "overview" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">Default Payment Link &amp; UPI Setup</h2>
              <p className="text-xs text-[var(--fg-muted)]">Save once — auto-fills on every new Digital Product &amp; Course.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">UPI ID (Direct India Payments)</span>
                <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@okicici" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">Default Payment Link (Razorpay / Cashfree / Stripe / PayPal)</span>
                <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://rzp.io/l/... or https://payments.cashfree.com/..." className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[var(--fg-muted)]">
                Need gateway help or payout verification? Email <a href="mailto:support@degepe.com" className="font-bold underline">support@degepe.com</a>
              </span>
              <button
                type="button"
                onClick={() => onSaveDefaults(upi, link)}
                className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save Payment Defaults
              </button>
            </div>
          </div>

          {/* Supported Gateways Info Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "Razorpay", fee: "~2% + GST (Domestic)", note: "UPI, Cards, NetBanking, Wallets & Global Cards.", badge: "Recommended · India" },
              { name: "Cashfree Payments", fee: "~1.95% + GST", note: "UPI, Cards, PayLater & Cross-border settlement.", badge: "Fast Settlement" },
              { name: "Stripe", fee: "~2.9% + $0.30", note: "Global Cards, Apple Pay & Google Pay.", badge: "Global" },
              { name: "PayPal / UPI Link", fee: "Direct / ~3.49%", note: "Paste PayPal.me or upi:// links per offer.", badge: "Instant Link" },
            ].map((gw) => (
              <div key={gw.name} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1.5">
                <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                  {gw.badge}
                </span>
                <p className="text-sm font-extrabold text-[var(--fg)]">{gw.name}</p>
                <p className="text-[11px] font-semibold text-emerald-600">{gw.fee}</p>
                <p className="text-[11px] text-[var(--fg-muted)] leading-snug">{gw.note}</p>
              </div>
            ))}
          </div>

          {/* Studio Plans & Fee Calculator */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[var(--fg)]">Studio Plans &amp; Profit Calculator (INR)</h3>
              <label className="text-xs font-semibold text-[var(--fg-muted)] flex items-center gap-2">
                Est. Monthly Sales (₹)
                <input
                  type="number"
                  value={salesRs}
                  onChange={(e) => setSalesRs(e.target.value)}
                  className="h-8 w-28 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs text-[var(--fg)] tabular-nums"
                />
              </label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {studio.planVersions
                .filter((p) => p.isActive)
                .map((p) => {
                  const current = activePlan.code === p.code;
                  return (
                    <div
                      key={`${p.code}-${p.version}`}
                      className={cn(
                        "rounded-2xl border p-4 space-y-2.5",
                        current ? "border-[var(--accent)] bg-[var(--accent-soft)]/30" : "border-[var(--border)] bg-[var(--bg)]"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{p.name}</span>
                        <span className="text-xs font-extrabold" style={{ color: "var(--accent)" }}>
                          {p.platformFeeBps / 100}% fee
                        </span>
                      </div>
                      <p className="text-xl font-black tabular-nums">
                        {p.priceMonthlyMinor === 0 ? "Free" : `${formatStudioMoney(p.priceMonthlyMinor, "INR", { compact: true })}/mo`}
                      </p>
                      <button
                        type="button"
                        disabled={current}
                        onClick={() => onSwitchPlan(p.code)}
                        className={cn(
                          "h-9 w-full rounded-xl text-xs font-bold cursor-pointer",
                          current ? "bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border)]" : "text-white"
                        )}
                        style={!current ? { backgroundColor: "var(--accent)" } : undefined}
                      >
                        {current ? "Active Plan" : `Switch to ${p.name}`}
                      </button>
                    </div>
                  );
                })}
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              At ₹{(Number(salesRs) || 0).toLocaleString("en-IN")}/mo sales: Free fee ={" "}
              <strong>{formatStudioMoney(savings.freeFeeMinor, "INR")}</strong>, Pro fee ={" "}
              <strong>{formatStudioMoney(savings.proFeeMinor, "INR")}</strong> (save{" "}
              <strong className="text-emerald-600">{formatStudioMoney(savings.feeSavingsMinor, "INR")}</strong> vs ₹299/mo Pro).
            </p>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: COUPONS */}
      {subTab === "coupons" && (
        <div className="space-y-4">
          <form onSubmit={handleAddCoupon} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
                  <Tag className="h-4 w-4" style={{ color: "var(--accent)" }} /> Create Discount Coupon
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">Buyers can apply active codes directly inside your /bio/{store.handle} checkout.</p>
              </div>
              <button
                type="button"
                onClick={() => setCCode(`SAVE${Math.floor(10 + Math.random() * 89)}`)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-bold cursor-pointer hover:border-[var(--accent)]"
              >
                <Sparkles className="h-3 w-3" /> Random Code
              </button>
            </div>
            {cErr && <p className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-600">{cErr}</p>}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <label className="space-y-1 lg:col-span-2">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">Coupon Code *</span>
                <input value={cCode} onChange={(e) => setCCode(e.target.value.toUpperCase())} placeholder="LAUNCH20" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono font-bold uppercase" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">Type</span>
                <select value={cType} onChange={(e) => setCType(e.target.value as "PERCENT" | "FIXED_MINOR")} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs font-semibold">
                  <option value="PERCENT">% Off</option>
                  <option value="FIXED_MINOR">Flat ({store.currency === "INR" ? "₹" : "$"})</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">Value</span>
                <input type="number" min={1} value={cVal} onChange={(e) => setCVal(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-bold tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">Max Uses</span>
                <input type="number" min={1} value={cMax} onChange={(e) => setCMax(e.target.value)} placeholder="∞" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-[var(--fg-secondary)]">Expiry Date</span>
                <input type="date" value={cExpiry} onChange={(e) => setCExpiry(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs" />
              </label>
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-[var(--fg-muted)] flex items-center gap-2">
                Per buyer limit:
                <input type="number" min={1} max={10} value={cPerUser} onChange={(e) => setCPerUser(e.target.value)} className="h-8 w-16 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-xs text-[var(--fg)]" />
              </label>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Plus className="h-4 w-4" /> Create Coupon
              </button>
            </div>
          </form>

          {storeCoupons.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--fg-muted)]">
              No coupons yet. Create your first discount code above (e.g. LAUNCH20).
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {storeCoupons.map((c) => {
                const label =
                  c.discountType === "PERCENT"
                    ? `${c.discountValue}% OFF`
                    : `${formatStudioMoney(c.discountValue, store.currency, { compact: true })} OFF`;
                const pct = c.maxRedemptions ? Math.min(100, Math.round((c.redeemedCount / c.maxRedemptions) * 100)) : 0;
                return (
                  <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-sm font-black" style={{ color: "var(--accent)" }}>
                          {c.code}
                        </span>
                        <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(c.code);
                            onNotify(`Copied ${c.code}`);
                          }}
                          title="Copy Code"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleCoupon(c.id)}
                          title="Toggle Active"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] cursor-pointer"
                        >
                          {c.isActive ? (
                            <ToggleRight className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <ToggleLeft className="h-4 w-4 text-[var(--fg-muted)]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCoupon(c.id);
                            onNotify(`Deleted ${c.code}`);
                          }}
                          title="Delete Coupon"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                      <span>
                        Used {c.redeemedCount} / {c.maxRedemptions ?? "∞"} · Limit {c.perCustomerLimit}/buyer
                      </span>
                      <span>{c.expiresAt ? `Exp: ${c.expiresAt.slice(0, 10)}` : "No expiry"}</span>
                    </div>
                    {c.maxRedemptions && (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg)]">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: "var(--accent)" }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: TRANSACTION HISTORY */}
      {subTab === "transactions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Search order #, buyer, product, coupon…"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={txStatus}
                onChange={(e) => setTxStatus(e.target.value)}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUCCEEDED">Succeeded</option>
                <option value="PENDING">Pending</option>
                <option value="REFUNDED">Refunded</option>
                <option value="PARTIALLY_REFUNDED">Partially Refunded</option>
                <option value="FAILED">Failed</option>
              </select>
              <button
                type="button"
                onClick={exportOrdersCsv}
                disabled={filteredOrders.length === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold cursor-pointer hover:border-[var(--accent)] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60 uppercase tracking-wider text-[var(--fg-muted)]">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-3 py-3">Buyer</th>
                  <th className="px-3 py-3">Product / Course</th>
                  <th className="px-3 py-3">Coupon</th>
                  <th className="px-3 py-3 text-right">Gross</th>
                  <th className="px-3 py-3 text-right">Fee</th>
                  <th className="px-3 py-3 text-right">Net</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-xs text-[var(--fg-muted)]">
                      No transactions found yet. Share your /bio/{store.handle} store link to make your first sale!
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[var(--surface-muted)]/35">
                      <td className="px-4 py-3 font-mono font-bold">
                        {o.orderNumber}
                        <p className="font-sans text-[10px] font-normal text-[var(--fg-muted)]">{o.createdAt.slice(0, 10)}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-[var(--fg)]">{o.buyerName}</p>
                        <p className="text-[10.5px] text-[var(--fg-muted)]">{o.buyerEmail}</p>
                      </td>
                      <td className="px-3 py-3 max-w-[190px] truncate font-medium">
                        {o.items.map((i) => i.title).join(", ")}
                      </td>
                      <td className="px-3 py-3">
                        {o.couponCode ? (
                          <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                            {o.couponCode}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums">{formatStudioMoney(o.totalPayableMinor, o.currency)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-amber-600">{formatStudioMoney(o.platformFeeMinor, o.currency)}</td>
                      <td className="px-3 py-3 text-right font-extrabold tabular-nums text-emerald-600">{formatStudioMoney(o.sellerNetMinor, o.currency)}</td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            o.status === "SUCCEEDED"
                              ? "bg-emerald-500/14 text-emerald-700"
                              : o.status === "PENDING"
                                ? "bg-amber-500/14 text-amber-700"
                                : "bg-rose-500/14 text-rose-600"
                          )}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[10.5px] font-bold cursor-pointer hover:border-[var(--accent)]"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CHECKOUT TEST & COMPLIANCE */}
      {subTab === "checkout" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[var(--fg)]">Test Live Storefront Checkout</h3>
            <p className="text-xs text-[var(--fg-muted)]">
              Preview your buyer checkout experience including uploaded PDFs, coupon discounts, and Degepee Payment Gateway on <code>/bio/{resolvedPublicHandle}</code>.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/bio/${resolvedPublicHandle}`}
                target="_blank"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Open Public Store <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/sell"
                className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] px-4 text-xs font-bold"
              >
                View /sell Page
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 text-xs">
            <h3 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Seller Compliance Checklist
            </h3>
            <ul className="space-y-1.5 text-[var(--fg-secondary)]">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Electronic delivery only (no physical shipping)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Refund &amp; cancellation terms shown before checkout</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Razorpay / Cashfree / Stripe / PayPal compliant links</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Buyer &amp; seller support: support@degepe.com</li>
            </ul>
          </div>
        </div>
      )}

      {/* RECEIPT MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs font-bold" style={{ color: "var(--accent)" }}>
                  {selectedOrder.orderNumber}
                </p>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Order Receipt</h3>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5 border-y border-[var(--border)] py-3">
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Buyer</span><span className="font-bold">{selectedOrder.buyerName}</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Email</span><span>{selectedOrder.buyerEmail}</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Status</span><span className="font-bold">{selectedOrder.status}</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Items</span><span className="font-semibold text-right">{selectedOrder.items.map((i) => i.title).join(", ")}</span></div>
              {selectedOrder.couponCode && (
                <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Coupon</span><span className="font-mono font-bold">{selectedOrder.couponCode} (-{formatStudioMoney(selectedOrder.discountMinor, selectedOrder.currency)})</span></div>
              )}
              <div className="flex justify-between pt-2 border-t border-[var(--border)]/60"><span className="text-[var(--fg-muted)]">Total Paid</span><span className="font-black text-sm">{formatStudioMoney(selectedOrder.totalPayableMinor, selectedOrder.currency)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Platform Fee</span><span className="text-amber-600">{formatStudioMoney(selectedOrder.platformFeeMinor, selectedOrder.currency)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Seller Net</span><span className="font-black text-emerald-600">{formatStudioMoney(selectedOrder.sellerNetMinor, selectedOrder.currency)}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="h-9 rounded-xl border border-[var(--border)] px-4 font-bold cursor-pointer">
                Print Receipt
              </button>
              <button type="button" onClick={() => setSelectedOrder(null)} className="h-9 rounded-xl px-4 font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
