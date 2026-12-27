"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  ShieldCheck,
  Lock,
  ArrowLeft,
  Wallet,
  ChevronDown,
  RefreshCw,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Globe,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { EXCHANGE_RATES, type ArenaKey, type PaymentGateway } from "@/data/demo-data";
import { buildRankQuote } from "@/services/bidding";
import { getUtcPeriodBounds } from "@/services/competitions";
import { formatUsdCents, formatCurrencyMinor, cn } from "@/lib/utils";

function slugToArena(slug: string | null): ArenaKey {
  const s = (slug ?? "").toLowerCase();
  if (s === "daily") return "DAILY";
  if (s === "weekly") return "WEEKLY";
  if (s === "monthly") return "MONTHLY";
  return "ALL_TIME";
}

interface FxState {
  rates: Record<string, number>;
  source: string;
  isLive: boolean;
  updatedAt: string | null;
}

const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar ($)",
  INR: "Indian Rupee (₹)",
  EUR: "Euro (€)",
  GBP: "British Pound (£)",
  CAD: "Canadian Dollar (CA$)",
  AUD: "Australian Dollar (A$)",
  AED: "UAE Dirham",
  SGD: "Singapore Dollar",
  JPY: "Japanese Yen (¥)",
};

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, addListing, completeBidCheckout } = useDemoStore();
  const { platform, setCreatorMedia } = usePlatformStore();

  const [typeFilter, setTypeFilter] = useState<"ALL" | "SOCIAL" | "WEBSITE">("ALL");
  const [showAddWebsite, setShowAddWebsite] = useState(false);
  const [newSiteUrl, setNewSiteUrl] = useState("");
  const [newSiteName, setNewSiteName] = useState("");
  const [addingSite, setAddingSite] = useState(false);

  const eligibleListings = useMemo(
    () =>
      state.listings.filter((l) => {
        if (l.status !== "ACTIVE" && l.status !== "APPROVED") return false;
        const isWeb = l.platform.toLowerCase() === "website" || l.categorySlug === "website";
        if (typeFilter === "WEBSITE") return isWeb;
        if (typeFilter === "SOCIAL") return !isWeb;
        return true;
      }),
    [state.listings, typeFilter]
  );

  const initialListingId = searchParams.get("listing") ?? eligibleListings[0]?.id ?? "";
  const initialArena = slugToArena(searchParams.get("arena"));
  const initialBidParam = searchParams.get("bid");

  const [listingId, setListingId] = useState(initialListingId);
  const [arena, setArena] = useState<ArenaKey>(initialArena);
  const [currency, setCurrency] = useState("INR");
  const [gateway, setGateway] = useState<PaymentGateway>("STRIPE");
  const [processing, setProcessing] = useState(false);

  // Live FX feed state (fetched from /api/v1/fx/rates)
  const [fx, setFx] = useState<FxState>({
    rates: { ...EXCHANGE_RATES, AED: 3.6725, SGD: 1.34, JPY: 155 },
    source: "Loading live FX rates...",
    isLive: false,
    updatedAt: null,
  });
  const [fxLoading, setFxLoading] = useState(false);

  async function loadLiveFx() {
    setFxLoading(true);
    try {
      const res = await fetch("/api/v1/fx/rates");
      if (res.ok) {
        const data = (await res.json()) as FxState;
        if (data.rates && data.rates.USD === 1) {
          setFx(data);
        }
      }
    } catch {
      // keep fallback snapshot
    } finally {
      setFxLoading(false);
    }
  }

  useEffect(() => {
    void loadLiveFx();
  }, []);

  const selectedListing =
    eligibleListings.find((l) => l.id === listingId) ?? eligibleListings[0];

  const currentBidCents = selectedListing?.bids[arena] ?? 0;
  const minNewBidDollars = Math.max(1, Math.floor(currentBidCents / 100) + 1);

  const [desiredBidInput, setDesiredBidInput] = useState<string>(() => {
    const parsed = Number(initialBidParam);
    if (Number.isFinite(parsed) && parsed >= minNewBidDollars) {
      return String(Math.trunc(parsed));
    }
    return String(minNewBidDollars);
  });

  async function handleQuickAddWebsite() {
    const raw = newSiteUrl.trim();
    if (!raw || !raw.includes(".")) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let host = raw;
    try {
      host = new URL(normalized).hostname.replace(/^www\./, "");
    } catch {
      return;
    }
    setAddingSite(true);
    try {
      const created = addListing({
        displayName: newSiteName.trim() || host,
        title: `${host} — Official Website`,
        description: `Promoted official website (${normalized}).`,
        platform: "Website",
        handle: host,
        category: "Website",
        categorySlug: "website",
        countryCode: "US",
        publicUrl: normalized,
        autoApprove: true,
      });
      // Auto-fetch website favicon or logo immediately
      try {
        const res = await fetch(`/api/v1/website/icon?url=${encodeURIComponent(normalized)}`);
        if (res.ok) {
          const data = (await res.json()) as { ok?: boolean; iconUrl?: string; kind?: string };
          if (data?.ok && data.iconUrl && created?.slug) {
            setCreatorMedia(created.slug, {
              imageType: data.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE",
              src: data.iconUrl,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      } catch {
        // ignore icon fetch errors
      }
      if (created?.id) {
        setTypeFilter("ALL");
        handleListingChange(created.id);
      }
      setNewSiteUrl("");
      setNewSiteName("");
      setShowAddWebsite(false);
    } finally {
      setAddingSite(false);
    }
  }

  // Auto-sync bid input whenever user switches Account or Arena
  function handleListingChange(nextId: string) {
    setListingId(nextId);
    const nextListing = eligibleListings.find((l) => l.id === nextId);
    const nextMin = Math.max(1, Math.floor((nextListing?.bids[arena] ?? 0) / 100) + 1);
    setDesiredBidInput(String(nextMin));
  }

  function handleArenaChange(nextArena: ArenaKey) {
    setArena(nextArena);
    const nextMin = Math.max(1, Math.floor((selectedListing?.bids[nextArena] ?? 0) / 100) + 1);
    setDesiredBidInput(String(nextMin));
  }

  // Sandbox fields (never stored or transmitted)
  const [cardName, setCardName] = useState("Alex Morgan");
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [paypalEmail, setPaypalEmail] = useState("alex@creatorstudio.io");

  // LIVE computation straight from desiredBidInput (never silently stale!)
  const parsedInput = Number(desiredBidInput);
  const isBidValid = Number.isFinite(parsedInput) && Math.trunc(parsedInput) >= minNewBidDollars;
  const liveBidDollars =
    Number.isFinite(parsedInput) && parsedInput > 0 ? Math.trunc(parsedInput) : 0;
  const liveBidCents = liveBidDollars * 100;
  const additionalUsdCents = Math.max(0, liveBidCents - currentBidCents);

  const feeUsdCents =
    additionalUsdCents === 0
      ? 0
      : gateway === "STRIPE"
        ? Math.round(additionalUsdCents * 0.029 + 30)
        : gateway === "SKRILL"
          ? Math.round(additionalUsdCents * 0.0299 + 25)
          : Math.round(additionalUsdCents * 0.0349 + 49);

  const totalUsdCents = additionalUsdCents + feeUsdCents;
  const fxRate = fx.rates[currency] ?? 1;
  const totalLocalMinor =
    currency === "USD" ? totalUsdCents : Math.ceil(totalUsdCents * fxRate);

  const periodBounds = useMemo(() => getUtcPeriodBounds(arena), [arena]);
  const liveRankQuote = useMemo(() => {
    if (!selectedListing) return null;
    const rankedBoard = eligibleListings
      .filter((l) => l.bids[arena] > 0)
      .map((l) => ({
        id: l.id,
        listingId: l.id,
        currentBidUsdCents: l.bids[arena],
        firstConfirmedPaymentAt: new Date(l.firstPaidAt),
      }));
    return buildRankQuote({
      listingId: selectedListing.id,
      rankedBoard,
      targetMode: "CUSTOM",
      customTotalUsdCents: Math.max(minNewBidDollars * 100, liveBidCents),
      wholeDollarsOnly: true,
    });
  }, [selectedListing, eligibleListings, arena, minNewBidDollars, liveBidCents]);

  const availableCurrencies = Object.keys(fx.rates);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedListing || !isBidValid) return;
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 550));
    const fallbackInvoice = `CR-2026-${1006 + state.transactions.length}`;
    const tx = completeBidCheckout({
      listingId: selectedListing.id,
      arena,
      newBidUsdCents: liveBidCents,
      gateway,
      currency,
    });
    const invoiceNum = tx?.invoiceNumber ?? fallbackInvoice;
    const qs = new URLSearchParams({
      invoice: invoiceNum,
      listing: selectedListing.displayName,
      platform: selectedListing.platform,
      arena,
      bid: String(liveBidDollars),
      paidUsd: (totalUsdCents / 100).toFixed(2),
      currency,
      local: formatCurrencyMinor(totalLocalMinor, currency),
      gateway,
    });
    router.push(`/payment/success?${qs.toString()}`);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {/* Premium Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Leaderboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Promotional Checkout
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Pay only the incremental USD difference. Live FX conversion updates your Order Summary instantly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <Lock className="h-3.5 w-3.5" /> Sandbox Mode
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold",
              fx.isLive
                ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
            )}
          >
            <Globe className="h-3.5 w-3.5" /> {fx.isLive ? "Live FX" : "Cached FX"}
          </span>
        </div>
      </div>

      {liveRankQuote && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[var(--fg)]">
              {liveRankQuote.alreadyFirst
                ? "Already #1 — voluntary raise only"
                : `Estimated position: #${liveRankQuote.estimatedPosition}`}
            </span>
            <span className="text-[11px] text-[var(--fg-muted)]">
              Period: {periodBounds.periodKey}
              {periodBounds.endsAt
                ? ` (ends ${periodBounds.endsAt.toISOString().slice(0, 16).replace("T", " ")} UTC)`
                : " (never resets)"}
            </span>
          </div>
          <p className="text-[11px] text-[var(--fg-muted)]">{liveRankQuote.disclaimer}</p>
        </div>
      )}

      <form onSubmit={handlePay} className="grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* Step 1: Account, Arena & Bid */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold flex items-center gap-2.5 text-[var(--fg)]">
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  1
                </span>
                Select Profile, Arena &amp; Bid Amount
              </h2>
              {selectedListing && (
                <div className="hidden sm:flex items-center gap-2.5 text-xs">
                  <div className="relative shrink-0">
                    <CreatorAvatar
                      name={selectedListing.displayName}
                      initials={selectedListing.initials}
                      src={platform.creatorMedia[selectedListing.slug]?.src}
                      imageType={platform.creatorMedia[selectedListing.slug]?.imageType ?? "INITIALS"}
                      accentGradient={selectedListing.accentColor}
                      sizePx={30}
                      roundedClass="rounded-full"
                    />
                    <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--surface)] rounded-sm">
                      <PlatformIcon platform={selectedListing.platform} sizePx={13} />
                    </span>
                  </div>
                  <span className="font-semibold text-[var(--fg)]">{selectedListing.displayName}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1 text-[11px] font-bold">
                {(
                  [
                    { id: "ALL" as const, label: "All Properties" },
                    { id: "SOCIAL" as const, label: "Social Channels" },
                    { id: "WEBSITE" as const, label: "Websites" },
                  ]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTypeFilter(f.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 cursor-pointer transition-colors",
                      typeFilter === f.id ? "text-white" : "text-[var(--fg-muted)]"
                    )}
                    style={typeFilter === f.id ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAddWebsite((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-bold cursor-pointer hover:opacity-90"
                style={{ color: "var(--accent)" }}
              >
                <Globe className="h-3.5 w-3.5" /> {showAddWebsite ? "Close" : "+ Add Website"}
              </button>
            </div>

            {showAddWebsite && (
              <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--bg)] p-3.5 space-y-2.5 text-xs">
                <p className="font-bold text-[var(--fg)]">Promote a Website (Auto-fetches Favicon / Logo)</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    placeholder="https://yourwebsite.com"
                    value={newSiteUrl}
                    onChange={(e) => setNewSiteUrl(e.target.value)}
                    className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)]"
                  />
                  <input
                    placeholder="Website Name (optional)"
                    value={newSiteName}
                    onChange={(e) => setNewSiteName(e.target.value)}
                    className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)]"
                  />
                </div>
                <button
                  type="button"
                  disabled={addingSite || !newSiteUrl.includes(".")}
                  onClick={() => void handleQuickAddWebsite()}
                  className="h-9 rounded-xl px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {addingSite ? "Adding & Fetching Icon..." : "Add Website & Select"}
                </button>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-listing" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                  Account / Property
                </label>
                <div className="relative">
                  <select
                    id="co-listing"
                    name="listingId"
                    value={selectedListing?.id ?? ""}
                    onChange={(e) => handleListingChange(e.target.value)}
                    className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer focus:border-[var(--accent)] focus:outline-none"
                  >
                    {eligibleListings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.displayName} ({l.platform})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
              </div>

              <div>
                <label htmlFor="co-arena" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                  Independent Arena
                </label>
                <div className="relative">
                  <select
                    id="co-arena"
                    name="arena"
                    value={arena}
                    onChange={(e) => handleArenaChange(e.target.value as ArenaKey)}
                    className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="ALL_TIME">All-Time (Permanent)</option>
                    <option value="MONTHLY">Monthly (UTC Month)</option>
                    <option value="WEEKLY">Weekly (Mon–Sun UTC)</option>
                    <option value="DAILY">Daily (00:00–23:59 UTC)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
              </div>

              <div>
                <label htmlFor="co-bid" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                  New Total Bid (USD)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[var(--fg-muted)]">$</span>
                  <input
                    id="co-bid"
                    name="desiredBid"
                    type="number"
                    min={1}
                    step={1}
                    value={desiredBidInput}
                    onChange={(e) => setDesiredBidInput(e.target.value)}
                    className={cn(
                      "h-11 w-full rounded-xl border bg-[var(--bg)] pl-7 pr-3.5 text-base font-extrabold tabular-nums focus:outline-none",
                      isBidValid
                        ? "border-[var(--border)] text-[var(--fg)] focus:border-[var(--accent)]"
                        : "border-rose-500 text-rose-500"
                    )}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {[1, 10, 25, 50, 100].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() =>
                        setDesiredBidInput(String(Math.max(minNewBidDollars, liveBidDollars) + (inc === 1 && !isBidValid ? 0 : inc)))
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer tabular-nums"
                    >
                      +${inc}
                    </button>
                  ))}
                </div>
                {!isBidValid ? (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-rose-500">
                    <AlertCircle className="h-3.5 w-3.5" /> Minimum new total bid is ${minNewBidDollars.toLocaleString("en-US")} USD.
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[var(--fg-muted)] tabular-nums">
                    Current bid: <strong>{formatUsdCents(currentBidCents, { compact: true })}</strong> · Min new total:{" "}
                    <strong>${minNewBidDollars.toLocaleString("en-US")}</strong>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="co-currency" className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Checkout Currency
                  </label>
                  <button
                    type="button"
                    onClick={() => void loadLiveFx()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
                    style={{ color: "var(--accent)" }}
                  >
                    <RefreshCw className={cn("h-3 w-3", fxLoading && "animate-spin")} /> Refresh FX
                  </button>
                </div>
                <div className="relative">
                  <select
                    id="co-currency"
                    name="currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer focus:border-[var(--accent)] focus:outline-none"
                  >
                    {availableCurrencies.map((code) => (
                      <option key={code} value={code}>
                        {code} — {CURRENCY_LABELS[code] ?? code} (1 USD = {fx.rates[code]})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
                <p className="mt-1.5 text-[11px] text-[var(--fg-muted)]">
                  {fx.source}
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Payment Gateway */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2.5 text-[var(--fg)]">
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                2
              </span>
              Choose Payment Method
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              {(["STRIPE", "PAYPAL", "SKRILL"] as const).map((gwId) => {
                const gwCfg = state.gateways.find((g) => g.id === gwId);
                if (gwCfg && !gwCfg.enabled) return null;
                const active = gateway === gwId;
                const meta =
                  gwId === "STRIPE"
                    ? { label: "Stripe", desc: "Cards, Apple/Google Pay · 2.9% + $0.30", color: "#635BFF", Icon: CreditCard }
                    : gwId === "SKRILL"
                      ? { label: "Skrill", desc: "Wallet & Global Cards · 2.99% + $0.25", color: "#811E68", Icon: Wallet }
                      : { label: "PayPal", desc: "Balance & Protection · 3.49% + $0.49", color: "#0070BA", Icon: Wallet };
                const Icon = meta.Icon;
                return (
                  <button
                    key={gwId}
                    type="button"
                    onClick={() => setGateway(gwId)}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-all cursor-pointer",
                      active
                        ? "bg-[var(--accent-soft)]/25 ring-1"
                        : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/40"
                    )}
                    style={active ? { borderColor: meta.color } : undefined}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: meta.color }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {active && <CheckCircle2 className="h-4 w-4" style={{ color: meta.color }} />}
                    </div>
                    <p className="text-sm font-bold text-[var(--fg)]">{meta.label}</p>
                    <p className="text-[11px] text-[var(--fg-muted)]">{meta.desc}</p>
                  </button>
                );
              })}
            </div>

            {gateway === "STRIPE" ? (
              <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div>
                  <label htmlFor="st-name" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                    Cardholder Name (Sandbox)
                  </label>
                  <input
                    id="st-name"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label htmlFor="st-num" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                    Test Card Number
                  </label>
                  <input
                    id="st-num"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-mono text-[var(--fg)]"
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <label htmlFor="pp-email" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                  PayPal Account Email (Sandbox)
                </label>
                <input
                  id="pp-email"
                  type="email"
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Updating Order Summary */}
        <aside className="lg:sticky lg:top-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--fg)]">Order Summary</h2>
              <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
            </div>

            <div className="space-y-2.5 border-y border-[var(--border)] py-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Listing</span>
                <strong className="text-[var(--fg)] text-right truncate max-w-[180px]">
                  {selectedListing?.displayName ?? "—"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Competition</span>
                <strong className="text-[var(--fg)]">
                  {arena === "ALL_TIME" ? "All-Time" : arena === "MONTHLY" ? "Monthly" : arena === "WEEKLY" ? "Weekly" : "Daily"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Previous Bid</span>
                <span className="tabular-nums text-[var(--fg)]">{formatUsdCents(currentBidCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">New Total Bid</span>
                <strong className="tabular-nums" style={{ color: isBidValid ? "var(--accent)" : "#ef4444" }}>
                  {formatUsdCents(liveBidCents)}
                </strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border)]/60">
                <span className="text-[var(--fg-muted)]">Bid Increment (Base)</span>
                <strong className="tabular-nums text-[var(--fg)]">{formatUsdCents(additionalUsdCents)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">{gateway === "STRIPE" ? "Stripe" : gateway === "SKRILL" ? "Skrill" : "PayPal"} Processing Fee</span>
                <span className="tabular-nums text-[var(--fg)]">{formatUsdCents(feeUsdCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">FX Rate Snapshot</span>
                <span className="tabular-nums text-[var(--fg)]">1 USD = {fxRate} {currency}</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Total Payable
              </p>
              <p className="text-3xl font-extrabold tabular-nums text-[var(--fg)]">
                {formatCurrencyMinor(totalLocalMinor, currency)}
              </p>
              <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                ≈ {formatUsdCents(totalUsdCents)} USD (base + fee)
              </p>
            </div>

            <button
              type="submit"
              disabled={!isBidValid || processing}
              className={cn(
                "h-12 w-full rounded-xl text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95",
                gateway === "STRIPE" ? "bg-[#635BFF]" : gateway === "SKRILL" ? "bg-[#811E68]" : "bg-[#0070BA]"
              )}
            >
              {processing
                ? "Processing Payment..."
                : `Pay ${formatCurrencyMinor(totalLocalMinor, currency)} with ${gateway === "STRIPE" ? "Stripe" : gateway === "SKRILL" ? "Skrill" : "PayPal"}`}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-[var(--fg-muted)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
              <p>
                Sandbox mode updates your leaderboard instantly for testing. Production uses signed HMAC-SHA256 webhooks &amp; integer USD cents.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1200px] px-4 py-16 text-center text-sm text-[var(--fg-muted)]">
          Loading checkout…
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
