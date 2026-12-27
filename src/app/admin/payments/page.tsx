"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldAlert,
  Copy,
  Check,
  CreditCard,
  Wallet,
  Landmark,
  Zap,
  AlertTriangle,
  Save,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import { cn } from "@/lib/utils";

type GatewayCode = "RAZORPAY" | "CASHFREE" | "PAYPAL" | "STRIPE" | "SKRILL";

interface GatewaySettingsItem {
  code: GatewayCode;
  name: string;
  regionLabel: string;
  feeNote: string;
  currencies: string[];
  enabled: boolean;
  mode: "SANDBOX" | "LIVE";
  sandboxKeyId: string;
  sandboxSecretKey: string;
  liveKeyId: string;
  liveSecretKey: string;
  webhookSecret: string;
}

const STORAGE_KEY = "crestrank_payment_gateways_v1";

const DEFAULT_GATEWAYS: GatewaySettingsItem[] = [
  {
    code: "RAZORPAY",
    name: "Razorpay",
    regionLabel: "India (UPI, Cards, NetBanking) + International",
    feeNote: "~2% domestic / ~3% international",
    currencies: ["INR", "USD", "EUR", "GBP"],
    enabled: true,
    mode: "SANDBOX",
    sandboxKeyId: "",
    sandboxSecretKey: "",
    liveKeyId: "",
    liveSecretKey: "",
    webhookSecret: "",
  },
  {
    code: "CASHFREE",
    name: "Cashfree Payments",
    regionLabel: "India (UPI, Cards, Wallets) + Cross-Border",
    feeNote: "~1.9% – 2.5% per transaction",
    currencies: ["INR", "USD"],
    enabled: true,
    mode: "SANDBOX",
    sandboxKeyId: "",
    sandboxSecretKey: "",
    liveKeyId: "",
    liveSecretKey: "",
    webhookSecret: "",
  },
  {
    code: "PAYPAL",
    name: "PayPal Business",
    regionLabel: "Global Balance, Cards & Buyer Protection",
    feeNote: "~3.49% + $0.49 international",
    currencies: ["USD", "EUR", "GBP", "CAD", "AUD"],
    enabled: true,
    mode: "SANDBOX",
    sandboxKeyId: "",
    sandboxSecretKey: "",
    liveKeyId: "",
    liveSecretKey: "",
    webhookSecret: "",
  },
  {
    code: "STRIPE",
    name: "Stripe",
    regionLabel: "Global Cards, Apple Pay & Google Pay (Eligibility Required)",
    feeNote: "~2.9% + $0.30 international",
    currencies: ["USD", "EUR", "GBP", "CAD", "AUD", "INR"],
    enabled: true,
    mode: "SANDBOX",
    sandboxKeyId: "",
    sandboxSecretKey: "",
    liveKeyId: "",
    liveSecretKey: "",
    webhookSecret: "",
  },
  {
    code: "SKRILL",
    name: "Skrill",
    regionLabel: "Global Wallet, Cards & Rapid Transfer (Merchant Email + MQI Secret)",
    feeNote: "~2.99% + $0.25 per transaction",
    currencies: ["USD", "EUR", "GBP", "INR", "CAD", "AUD"],
    enabled: true,
    mode: "SANDBOX",
    sandboxKeyId: "",
    sandboxSecretKey: "",
    liveKeyId: "",
    liveSecretKey: "",
    webhookSecret: "",
  },
];

const GATEWAY_ICONS: Record<GatewayCode, typeof CreditCard> = {
  RAZORPAY: Zap,
  CASHFREE: Landmark,
  PAYPAL: Wallet,
  STRIPE: CreditCard,
  SKRILL: Wallet,
};

const GATEWAY_COLORS: Record<GatewayCode, string> = {
  RAZORPAY: "bg-[#072654]",
  CASHFREE: "bg-[#6D28D9]",
  PAYPAL: "bg-[#0070BA]",
  STRIPE: "bg-[#635BFF]",
  SKRILL: "bg-[#811E68]",
};

export default function AdminPaymentsPage() {
  return (
    <AuthGuard allowedRoles={["ADMIN"]}>
      <AdminPaymentsContent />
    </AuthGuard>
  );
}

function AdminPaymentsContent() {
  const [gateways, setGateways] = useState<GatewaySettingsItem[]>(DEFAULT_GATEWAYS);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GatewaySettingsItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged = [
            ...parsed,
            ...DEFAULT_GATEWAYS.filter((dg) => !parsed.some((pg) => pg.code === dg.code)),
          ];
          setGateways(merged);
        }
      }
    } catch {
      // keep defaults
    }
  }, []);

  function updateField<K extends keyof GatewaySettingsItem>(
    code: GatewayCode,
    field: K,
    value: GatewaySettingsItem[K]
  ) {
    setGateways((prev) => prev.map((g) => (g.code === code ? { ...g, [field]: value } : g)));
  }

  function saveAll() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(gateways));
    } catch {
      // ignore
    }
    setSavedMsg("Gateway settings saved locally. Use server environment variables for real production secrets.");
    setTimeout(() => setSavedMsg(null), 3500);
  }

  function copyWebhook(code: GatewayCode) {
    const url = `${window.location.origin}/api/v1/payments/webhook?provider=${code.toLowerCase()}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Panel
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)]">
            Payment Gateways Manager
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Configure <strong className="text-[var(--fg)]">Razorpay, Cashfree, PayPal &amp; Stripe</strong> — switch independently between Sandbox and Live modes.
          </p>
        </div>

        <button
          type="button"
          onClick={saveAll}
          className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white cursor-pointer hover:opacity-90"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Save className="h-4 w-4" /> Save All Settings
        </button>
      </div>

      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS["payments-admin"]} />

      {/* Security Warning Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
        <p>
          <strong>Production Security Notice:</strong> Never store real Live secret keys in browser storage or Git. Use this panel to manage configuration and test modes — store actual production API secrets exclusively in your server&rsquo;s encrypted environment variables (`RAZORPAY_KEY_SECRET`, `CASHFREE_SECRET_KEY`, `PAYPAL_CLIENT_SECRET`, `STRIPE_SECRET_KEY`). Only activate Live gateways after merchant account approval &amp; India RBI/FEMA compliance check.
        </p>
      </div>

      {savedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-[#10B981]"
        >
          <Check className="h-4 w-4" /> {savedMsg}
        </div>
      )}

      {/* 4 Gateway Management Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        {gateways.map((gw) => {
          const Icon = GATEWAY_ICONS[gw.code];
          const isLive = gw.mode === "LIVE";
          return (
            <section
              key={gw.code}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white",
                      GATEWAY_COLORS[gw.code]
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-[var(--fg)]">{gw.name}</h2>
                    <p className="text-xs text-[var(--fg-muted)]">{gw.regionLabel}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateField(gw.code, "enabled", !gw.enabled)}
                  className={cn(
                    "rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer transition-colors",
                    gw.enabled
                      ? "bg-emerald-500/15 text-[#10B981]"
                      : "bg-slate-500/15 text-[var(--fg-muted)]"
                  )}
                >
                  {gw.enabled ? "Enabled" : "Disabled"}
                </button>
              </div>

              {/* Sandbox / Live Mode Switch */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                  <ShieldAlert className={cn("h-4 w-4", isLive ? "text-emerald-500" : "text-amber-500")} />
                  <span>Active Mode: {gw.mode}</span>
                </div>
                <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5">
                  {(["SANDBOX", "LIVE"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateField(gw.code, "mode", m)}
                      className={cn(
                        "rounded-full px-3.5 py-1 text-[11px] font-bold cursor-pointer transition-colors",
                        gw.mode === m
                          ? m === "LIVE"
                            ? "bg-[#10B981] text-white"
                            : "bg-amber-500 text-white"
                          : "text-[var(--fg-muted)]"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sandbox & Live Keys */}
              <form onSubmit={(e) => e.preventDefault()} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${gw.code}-key`} className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                      {isLive ? "Live Key / Client ID" : "Sandbox Key / Client ID"}
                    </label>
                    <input
                      id={`${gw.code}-key`}
                      name={`${gw.code}-key`}
                      type="text"
                      placeholder={isLive ? `live_${gw.code.toLowerCase()}_key` : `test_${gw.code.toLowerCase()}_key`}
                      value={isLive ? gw.liveKeyId : gw.sandboxKeyId}
                      onChange={(e) =>
                        updateField(gw.code, isLive ? "liveKeyId" : "sandboxKeyId", e.target.value)
                      }
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${gw.code}-secret`} className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                      {isLive ? "Live Secret (env recommended)" : "Sandbox Secret"}
                    </label>
                    <input
                      id={`${gw.code}-secret`}
                      name={`${gw.code}-secret`}
                      type="password"
                      autoComplete="new-password"
                      placeholder="••••••••••••"
                      value={isLive ? gw.liveSecretKey : gw.sandboxSecretKey}
                      onChange={(e) =>
                        updateField(
                          gw.code,
                          isLive ? "liveSecretKey" : "sandboxSecretKey",
                          e.target.value
                        )
                      }
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor={`${gw.code}-wh`} className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                    Webhook Signing Secret
                  </label>
                  <input
                    id={`${gw.code}-wh`}
                    name={`${gw.code}-wh`}
                    type="password"
                    autoComplete="new-password"
                    placeholder="whsec_..."
                    value={gw.webhookSecret}
                    onChange={(e) => updateField(gw.code, "webhookSecret", e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-mono"
                  />
                </div>
              </form>

              {/* Webhook Endpoint Copy Row */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[11px]">
                <code className="truncate text-[var(--fg-muted)]">
                  /api/v1/payments/webhook?provider={gw.code.toLowerCase()}
                </code>
                <button
                  type="button"
                  onClick={() => copyWebhook(gw.code)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  {copiedCode === gw.code ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                  {copiedCode === gw.code ? "Copied" : "Copy"}
                </button>
              </div>

              {/* Meta Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)] pt-1">
                <span>Currencies: <strong className="text-[var(--fg)]">{gw.currencies.join(", ")}</strong></span>
                <span>{gw.feeNote}</span>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
