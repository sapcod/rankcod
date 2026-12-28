"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Save,
  Copy,
  Check,
  RefreshCw,
  Download,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Search,
  Zap,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminRzpConfig {
  enabled: boolean;
  mode: "TEST" | "LIVE";
  testKeyId: string;
  liveKeyId: string;
  hasTestSecret: boolean;
  hasLiveSecret: boolean;
  hasWebhookSecret: boolean;
  enableLeaderboard: boolean;
  enableBioStore: boolean;
  enablePlans: boolean;
  enableCpc: boolean;
  defaultCurrency: string;
  taxPercent: number;
  invoicePrefix: string;
  businessName: string;
  businessEmail: string;
  businessGstin: string;
  businessAddress: string;
  source: "DATABASE" | "ENV" | "MEMORY";
}

interface AdminRzpTx {
  id: string;
  invoiceNumber: string;
  purpose: string;
  mode: string;
  status: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amountMinor: number;
  refundedMinor: number;
  currency: string;
  itemTitle: string;
  payerName: string | null;
  payerEmail: string;
  createdAt: string;
}

interface AdminRzpStats {
  totalCount: number;
  capturedCount: number;
  failedCount: number;
  refundedCount: number;
  liveRevenueMinor: number;
  testRevenueMinor: number;
  refundedMinor: number;
}

function fmt(minor: number, currency = "INR") {
  const sym = currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  return `${sym}${(minor / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AdminRazorpayConfigPanel() {
  const [cfg, setCfg] = useState<AdminRzpConfig | null>(null);
  const [testSecret, setTestSecret] = useState("");
  const [liveSecret, setLiveSecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function loadConfig() {
    try {
      const res = await fetch("/api/admin/razorpay/config");
      const data = await res.json();
      if (data?.ok && data.config) setCfg(data.config);
    } catch {
      setError("Failed to load Razorpay config.");
    }
  }

  useEffect(() => {
    void loadConfig();
  }, []);

  async function handleSave() {
    if (!cfg) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/razorpay/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...cfg,
          ...(testSecret.trim() ? { testKeySecret: testSecret.trim() } : {}),
          ...(liveSecret.trim() ? { liveKeySecret: liveSecret.trim() } : {}),
          ...(webhookSecret.trim() ? { webhookSecret: webhookSecret.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Could not save Razorpay settings.");
      } else {
        setCfg(data.config);
        setTestSecret("");
        setLiveSecret("");
        setWebhookSecret("");
        setNotice(`Saved to ${data.config.source}. Active mode: ${data.config.mode}.`);
      }
    } catch {
      setError("Network error while saving Razorpay config.");
    } finally {
      setSaving(false);
    }
  }

  function copyWebhookUrl() {
    const url = `${window.location.origin}/api/razorpay/webhook`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (!cfg) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs text-[var(--fg-muted)]">
        Loading Razorpay database configuration…
      </div>
    );
  }

  return (
    <div className="rounded-3xl border-2 border-[#EB5000]/35 bg-[var(--surface)] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EB5000] text-white">
              <Zap className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-extrabold text-[var(--fg)]">
              Razorpay Master Control (DB-Backed)
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
              <Database className="h-3 w-3" /> {cfg.source}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Manage Test ↔ Live keys (AES-256 encrypted in MySQL), enabled modules, GST/tax, invoice prefix, and webhook secret.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCfg({ ...cfg, mode: cfg.mode === "TEST" ? "LIVE" : "TEST" })}
            className={cn(
              "h-9 rounded-full px-4 text-xs font-extrabold cursor-pointer transition-colors",
              cfg.mode === "LIVE"
                ? "bg-emerald-600 text-white"
                : "bg-amber-500 text-white"
            )}
          >
            {cfg.mode === "LIVE" ? "● LIVE MODE" : "● TEST MODE"}
          </button>
          <button
            type="button"
            onClick={() => setCfg({ ...cfg, enabled: !cfg.enabled })}
            className={cn(
              "h-9 rounded-full border px-3.5 text-xs font-bold cursor-pointer",
              cfg.enabled
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-600"
            )}
          >
            {cfg.enabled ? "Enabled" : "Disabled"}
          </button>
        </div>
      </div>

      {cfg.mode === "LIVE" && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            <strong>LIVE MODE selected:</strong> Ensure you enter your <code>rzp_live_...</code> Key ID &amp; Secret and verify your webhook before accepting real payments.
          </span>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {/* TEST KEYS */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3 text-xs">
          <p className="font-extrabold text-amber-600 uppercase tracking-wider text-[11px]">Test Mode Credentials</p>
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">Test Key ID</label>
            <input
              value={cfg.testKeyId}
              onChange={(e) => setCfg({ ...cfg, testKeyId: e.target.value })}
              placeholder="rzp_test_..."
              className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">
              Test Key Secret {cfg.hasTestSecret && <span className="text-emerald-600">(Saved)</span>}
            </label>
            <input
              type="password"
              value={testSecret}
              onChange={(e) => setTestSecret(e.target.value)}
              placeholder={cfg.hasTestSecret ? "Leave blank to keep saved secret" : "Enter Test Key Secret"}
              className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-xs"
            />
          </div>
        </div>

        {/* LIVE KEYS */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3 text-xs">
          <p className="font-extrabold text-emerald-600 uppercase tracking-wider text-[11px]">Live Mode Credentials</p>
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">Live Key ID</label>
            <input
              value={cfg.liveKeyId}
              onChange={(e) => setCfg({ ...cfg, liveKeyId: e.target.value })}
              placeholder="rzp_live_..."
              className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">
              Live Key Secret {cfg.hasLiveSecret && <span className="text-emerald-600">(Saved)</span>}
            </label>
            <input
              type="password"
              value={liveSecret}
              onChange={(e) => setLiveSecret(e.target.value)}
              placeholder={cfg.hasLiveSecret ? "Leave blank to keep saved secret" : "Enter Live Key Secret"}
              className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* Webhook & Module Toggles */}
      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5">
          <p className="font-bold text-[var(--fg)]">Webhook Endpoint</p>
          <div className="flex gap-2">
            <input
              readOnly
              value="/api/razorpay/webhook"
              className="h-9 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-[11px]"
            />
            <button
              type="button"
              onClick={copyWebhookUrl}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-bold cursor-pointer hover:border-[#EB5000]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">
              Webhook Secret {cfg.hasWebhookSecret && <span className="text-emerald-600">(Saved)</span>}
            </label>
            <input
              type="password"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder="Razorpay Dashboard → Webhooks secret"
              className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-xs"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5">
          <p className="font-bold text-[var(--fg)]">Active Razorpay Modules</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: "enableLeaderboard" as const, label: "Leaderboard Sponsorship" },
              { key: "enableBioStore" as const, label: "Bio Store & Courses" },
              { key: "enablePlans" as const, label: "Creator Plans" },
              { key: "enableCpc" as const, label: "CPC Ad Campaigns" },
            ].map((m) => (
              <label key={m.key} className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg[m.key]}
                  onChange={(e) => setCfg({ ...cfg, [m.key]: e.target.checked })}
                />
                <span className="font-semibold text-[11px]">{m.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Invoice & Tax Settings */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div>
          <label className="block font-semibold text-[var(--fg-muted)]">Business Name</label>
          <input value={cfg.businessName} onChange={(e) => setCfg({ ...cfg, businessName: e.target.value })} className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--fg-muted)]">Support Email</label>
          <input value={cfg.businessEmail} onChange={(e) => setCfg({ ...cfg, businessEmail: e.target.value })} className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--fg-muted)]">Invoice Prefix</label>
          <input value={cfg.invoicePrefix} onChange={(e) => setCfg({ ...cfg, invoicePrefix: e.target.value.toUpperCase() })} className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--fg-muted)]">GST / Tax %</label>
          <input type="number" min={0} max={50} value={cfg.taxPercent} onChange={(e) => setCfg({ ...cfg, taxPercent: Number(e.target.value) })} className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 tabular-nums" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold text-[var(--fg-muted)]">GSTIN / Tax ID (Optional)</label>
          <input value={cfg.businessGstin} onChange={(e) => setCfg({ ...cfg, businessGstin: e.target.value })} placeholder="22AAAAA0000A1Z5" className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold text-[var(--fg-muted)]">Billing Address (Printed on Invoices)</label>
          <input value={cfg.businessAddress} onChange={(e) => setCfg({ ...cfg, businessAddress: e.target.value })} placeholder="Company address..." className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3" />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#EB5000] px-6 text-xs font-extrabold text-white cursor-pointer hover:opacity-95 disabled:opacity-60"
        >
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Razorpay Settings"}
        </button>
      </div>
    </div>
  );
}

export function AdminRazorpayTransactionsPanel() {
  const [txs, setTxs] = useState<AdminRzpTx[]>([]);
  const [stats, setStats] = useState<AdminRzpStats | null>(null);
  const [source, setSource] = useState<string>("MEMORY");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ status: statusFilter, mode: modeFilter, q });
      const res = await fetch(`/api/admin/razorpay/transactions?${sp.toString()}`);
      const data = await res.json();
      if (data?.ok) {
        setTxs(data.transactions || []);
        setStats(data.stats || null);
        setSource(data.source || "MEMORY");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, modeFilter]);

  async function handleRefund(tx: AdminRzpTx) {
    if (!tx.razorpayPaymentId) return;
    const remaining = tx.amountMinor - tx.refundedMinor;
    if (remaining <= 0) return;
    if (!confirm(`Refund ${fmt(remaining, tx.currency)} for ${tx.invoiceNumber} via Razorpay API?`)) return;
    const res = await fetch("/api/admin/razorpay/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentId: tx.razorpayPaymentId,
        orderId: tx.razorpayOrderId,
        amountMinor: remaining,
        reason: `Admin refund for ${tx.invoiceNumber}`,
      }),
    });
    const data = await res.json();
    if (data?.ok) {
      setNotice(`Refunded ${tx.invoiceNumber} (Refund ID: ${data.refundId}).`);
      void load();
    } else {
      setNotice(data?.error || "Refund failed.");
    }
  }

  function exportCsv() {
    const header = ["Invoice", "Date", "Mode", "Status", "Purpose", "Item", "Payer Email", "Order ID", "Payment ID", "Currency", "Amount", "Refunded"];
    const rows = txs.map((t) => [
      t.invoiceNumber,
      t.createdAt,
      t.mode,
      t.status,
      t.purpose,
      `"${t.itemTitle.replace(/"/g, '""')}"`,
      t.payerEmail,
      t.razorpayOrderId,
      t.razorpayPaymentId || "",
      t.currency,
      (t.amountMinor / 100).toFixed(2),
      (t.refundedMinor / 100).toFixed(2),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `degepe-razorpay-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-extrabold text-[var(--fg)]">
            Real Razorpay Transactions &amp; Invoices
          </h3>
          <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
            Source: {source}
          </span>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={load} className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold cursor-pointer">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button type="button" onClick={exportCsv} className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#EB5000] px-3 text-xs font-bold text-white cursor-pointer">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[var(--fg-muted)]">Live Revenue (INR)</p>
            <p className="text-xl font-extrabold text-emerald-600 tabular-nums mt-1">{fmt(stats.liveRevenueMinor, "INR")}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[var(--fg-muted)]">Test Revenue (INR)</p>
            <p className="text-xl font-extrabold text-amber-600 tabular-nums mt-1">{fmt(stats.testRevenueMinor, "INR")}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[var(--fg-muted)]">Captured / Total</p>
            <p className="text-xl font-extrabold tabular-nums mt-1">{stats.capturedCount} / {stats.totalCount}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[var(--fg-muted)]">Refunded ({stats.refundedCount})</p>
            <p className="text-xl font-extrabold text-rose-600 tabular-nums mt-1">{fmt(stats.refundedMinor, "INR")}</p>
          </div>
        </div>
      )}

      {notice && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void load()}
            placeholder="Search invoice, order_id, payment_id, email..."
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3"
          />
        </div>
        <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-semibold">
          <option value="ALL">All Modes</option>
          <option value="TEST">TEST</option>
          <option value="LIVE">LIVE</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-semibold">
          <option value="ALL">All Statuses</option>
          <option value="CAPTURED">CAPTURED</option>
          <option value="CREATED">CREATED</option>
          <option value="FAILED">FAILED</option>
          <option value="REFUNDED">REFUNDED</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-semibold">Invoice</th>
                <th className="px-4 py-3 font-semibold">Payer</th>
                <th className="px-4 py-3 font-semibold">Item / Purpose</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-[var(--fg-muted)]">Loading transactions…</td></tr>
              ) : txs.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-[var(--fg-muted)]">No Razorpay transactions recorded yet.</td></tr>
              ) : (
                txs.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold">{t.invoiceNumber}</p>
                      <p className="text-[10px] font-mono text-[var(--fg-muted)]">{t.razorpayOrderId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{t.payerName || "Customer"}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">{t.payerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{t.itemTitle}</p>
                      <p className="text-[10px] text-[var(--fg-muted)]">{t.purpose.replace(/_/g, " ")}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", t.mode === "LIVE" ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700")}>
                        {t.mode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{fmt(t.amountMinor, t.currency)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", t.status === "CAPTURED" ? "bg-emerald-500/15 text-emerald-700" : t.status === "REFUNDED" ? "bg-rose-500/15 text-rose-600" : "bg-amber-500/15 text-amber-700")}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Link href={`/invoice/${encodeURIComponent(t.invoiceNumber)}`} target="_blank" className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] font-bold hover:border-[#EB5000]">
                        <ExternalLink className="h-3 w-3" /> Invoice
                      </Link>
                      {t.status === "CAPTURED" && t.razorpayPaymentId && (
                        <button type="button" onClick={() => handleRefund(t)} className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 px-2.5 py-1 text-[10px] font-bold text-rose-600 cursor-pointer">
                          <RotateCcw className="h-3 w-3" /> Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
