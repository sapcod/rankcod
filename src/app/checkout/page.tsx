"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Info,
  Wallet,
  ChevronDown,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { EXCHANGE_RATES, type ArenaKey, type PaymentGateway } from "@/data/demo-data";
import { formatUsdCents, formatCurrencyMinor, cn } from "@/lib/utils";

function slugToArena(slug: string | null): ArenaKey {
  const s = (slug ?? "").toLowerCase();
  if (s === "daily") return "DAILY";
  if (s === "weekly") return "WEEKLY";
  if (s === "monthly") return "MONTHLY";
  return "ALL_TIME";
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, completeBidCheckout } = useDemoStore();

  const eligibleListings = useMemo(
    () => state.listings.filter((l) => l.status === "ACTIVE" || l.status === "APPROVED"),
    [state.listings]
  );

  const initialListingId = searchParams.get("listing") ?? eligibleListings[0]?.id ?? "";
  const initialArena = slugToArena(searchParams.get("arena"));
  const initialBid = searchParams.get("bid") ?? "";

  const [listingId, setListingId] = useState(initialListingId);
  const [arena, setArena] = useState<ArenaKey>(initialArena);
  const [currency, setCurrency] = useState("USD");
  const [gateway, setGateway] = useState<PaymentGateway>("STRIPE");
  const [processing, setProcessing] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<string | null>(null);

  // Sandbox card state (never sent anywhere)
  const [cardName, setCardName] = useState("Alex Morgan");
  const [cardLast4, setCardLast4] = useState("4242 4242 4242 4242");
  const [paypalEmail, setPaypalEmail] = useState("alex@creatorstudio.io");

  const selectedListing =
    eligibleListings.find((l) => l.id === listingId) ?? eligibleListings[0];

  const currentBidCents = selectedListing?.bids[arena] ?? 0;
  const minNewBidDollars = Math.max(1, Math.floor(currentBidCents / 100) + 1);

  const [desiredBidInput, setDesiredBidInput] = useState(
    initialBid && Number(initialBid) >= minNewBidDollars ? initialBid : String(minNewBidDollars)
  );

  const desiredBidDollars = Math.max(minNewBidDollars, Math.trunc(Number(desiredBidInput) || minNewBidDollars));
  const desiredBidCents = desiredBidDollars * 100;
  const additionalUsdCents = Math.max(100, desiredBidCents - currentBidCents);

  const stripeConfig = state.gateways.find((g) => g.id === "STRIPE");
  const paypalConfig = state.gateways.find((g) => g.id === "PAYPAL");

  const feeUsdCents =
    gateway === "STRIPE"
      ? Math.round(additionalUsdCents * 0.029 + 30)
      : Math.round(additionalUsdCents * 0.0349 + 49);

  const totalUsdCents = additionalUsdCents + feeUsdCents;
  const fxRate = EXCHANGE_RATES[currency] ?? 1;
  const totalLocalMinor =
    currency === "USD" ? totalUsdCents : Math.ceil(totalUsdCents * fxRate);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedListing) return;
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 700));
    const tx = completeBidCheckout({
      listingId: selectedListing.id,
      arena,
      newBidUsdCents: desiredBidCents,
      gateway,
      currency,
    });
    setProcessing(false);
    if (tx) {
      setCompletedInvoice(tx.invoiceNumber);
    }
  }

  if (completedInvoice) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-5">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-[#10B981]">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Payment Confirmed!</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Invoice <strong className="text-[var(--fg)]">{completedInvoice}</strong> paid via{" "}
          <strong className="text-[var(--fg)]">{gateway}</strong>.{" "}
          <strong>{selectedListing?.displayName}</strong> is now ranked with a{" "}
          <strong className="text-[#2563EB]">{formatUsdCents(desiredBidCents, { compact: true })}</strong>{" "}
          bid in the <strong>{arena.replace("_", "-")}</strong> arena.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-full bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white"
          >
            View Live Leaderboard
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full border border-[var(--border)] px-6 py-2.5 text-sm font-semibold"
          >
            Transaction History
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Leaderboard
          </Link>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Checkout · Stripe &amp; PayPal
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Promote any of your social media accounts independently. Pay only the bid difference.
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <Lock className="h-3.5 w-3.5" /> Sandbox Mode (No Real Charge)
        </span>
      </div>

      <form onSubmit={handlePay} className="grid gap-6 lg:grid-cols-3">
        {/* Left: Configuration & Payment Method */}
        <div className="lg:col-span-2 space-y-5">
          {/* Step 1: Select Social Account & Arena */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
                1
              </span>
              Select Account &amp; Competition
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-listing" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                  Account / Property
                </label>
                <div className="relative">
                  <select
                    id="co-listing"
                    name="listingId"
                    value={selectedListing?.id ?? ""}
                    onChange={(e) => setListingId(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3 pr-9 py-2.5 text-sm cursor-pointer"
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
                <label htmlFor="co-arena" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                  Independent Arena
                </label>
                <div className="relative">
                  <select
                    id="co-arena"
                    name="arena"
                    value={arena}
                    onChange={(e) => setArena(e.target.value as ArenaKey)}
                    className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3 pr-9 py-2.5 text-sm cursor-pointer"
                  >
                    <option value="ALL_TIME">All-Time (Permanent)</option>
                    <option value="MONTHLY">Monthly (UTC Month)</option>
                    <option value="WEEKLY">Weekly (Mon–Sun UTC)</option>
                    <option value="DAILY">Daily (00:00–23:59 UTC)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-bid" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                  New Total Bid (USD)
                </label>
                <input
                  id="co-bid"
                  type="number"
                  min={minNewBidDollars}
                  step={1}
                  value={desiredBidInput}
                  onChange={(e) => setDesiredBidInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm font-bold text-[#2563EB]"
                />
                <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                  Current bid: <strong>{formatUsdCents(currentBidCents, { compact: true })}</strong> · Min new total:{" "}
                  <strong>${minNewBidDollars}</strong>
                </p>
              </div>
              <div>
                <label htmlFor="co-currency" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                  Checkout Currency
                </label>
                <div className="relative">
                  <select
                    id="co-currency"
                    name="currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3 pr-9 py-2.5 text-sm cursor-pointer"
                  >
                    {Object.keys(EXCHANGE_RATES).map((cur) => (
                      <option key={cur} value={cur}>
                        {cur} (1 USD = {EXCHANGE_RATES[cur]} {cur})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Payment Gateway (Stripe / PayPal) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
                2
              </span>
              Choose Payment Gateway
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={!stripeConfig?.enabled}
                onClick={() => setGateway("STRIPE")}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-50",
                  gateway === "STRIPE"
                    ? "border-[#2563EB] bg-blue-500/5 ring-2 ring-[#2563EB]/20"
                    : "border-[var(--border)] hover:border-[#2563EB]/40"
                )}
              >
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#635BFF] text-white">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Stripe</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Cards, Apple Pay, Google Pay · {stripeConfig?.feePercent}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                    {stripeConfig?.enabled ? `${stripeConfig.mode} READY` : "DISABLED"}
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={!paypalConfig?.enabled}
                onClick={() => setGateway("PAYPAL")}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-50",
                  gateway === "PAYPAL"
                    ? "border-[#0070BA] bg-sky-500/5 ring-2 ring-[#0070BA]/20"
                    : "border-[var(--border)] hover:border-[#0070BA]/40"
                )}
              >
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0070BA] text-white">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">PayPal</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    PayPal Balance &amp; International · {paypalConfig?.feePercent}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]">
                    {paypalConfig?.enabled ? `${paypalConfig.mode} READY` : "DISABLED"}
                  </span>
                </div>
              </button>
            </div>

            {gateway === "STRIPE" ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--fg)]">
                  Stripe Test Card Details (Sandbox)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="stripe-name" className="block text-[11px] text-[var(--fg-muted)] mb-1">Cardholder Name</label>
                    <input
                      id="stripe-name"
                      type="text"
                      required
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="stripe-number" className="block text-[11px] text-[var(--fg-muted)] mb-1">Card Number (Demo)</label>
                    <input
                      id="stripe-number"
                      type="text"
                      required
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] bg-sky-500/5 p-4 space-y-3">
                <p className="text-xs font-semibold text-[#0070BA]">
                  PayPal Sandbox Express Checkout
                </p>
                <div>
                  <label htmlFor="pp-email" className="block text-[11px] text-[var(--fg-muted)] mb-1">PayPal Account Email</label>
                  <input
                    id="pp-email"
                    type="email"
                    required
                    value={paypalEmail}
                    onChange={(e) => setPaypalEmail(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 sticky top-6">
            <h2 className="text-sm font-bold">Order Summary</h2>

            <div className="space-y-2.5 text-xs border-b border-[var(--border)] pb-4">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Listing</span>
                <span className="font-semibold text-[var(--fg)]">{selectedListing?.displayName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Competition</span>
                <span className="font-semibold">{arena.replace("_", "-")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Previous Bid</span>
                <span>{formatUsdCents(currentBidCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">New Total Bid</span>
                <span className="font-bold text-[#2563EB]">{formatUsdCents(desiredBidCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Bid Increment (Base)</span>
                <span className="font-semibold">{formatUsdCents(additionalUsdCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">{gateway} Processing Fee</span>
                <span>{formatUsdCents(feeUsdCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">FX Rate Snapshot</span>
                <span className="font-mono">1 USD = {fxRate} {currency}</span>
              </div>
            </div>

            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">Total Payable</p>
                <p className="text-2xl font-extrabold tracking-tight text-[var(--fg)] tabular-nums">
                  {formatCurrencyMinor(totalLocalMinor, currency)}
                </p>
                {currency !== "USD" && (
                  <p className="text-[11px] text-[var(--fg-muted)]">≈ {formatUsdCents(totalUsdCents)} USD</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={processing}
              className={cn(
                "w-full rounded-full py-3 text-sm font-bold text-white shadow-sm transition-all cursor-pointer disabled:opacity-60",
                gateway === "STRIPE"
                  ? "bg-[#635BFF] hover:bg-indigo-600"
                  : "bg-[#0070BA] hover:bg-sky-700"
              )}
            >
              {processing
                ? `Processing via ${gateway}...`
                : `Pay ${formatCurrencyMinor(totalLocalMinor, currency)} with ${gateway === "STRIPE" ? "Stripe" : "PayPal"}`}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-[var(--fg-muted)] leading-relaxed">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
              <span>
                Demo mode records the full transaction in your <button type="button" onClick={() => router.push("/dashboard")} className="text-[#2563EB] hover:underline cursor-pointer">Client Panel</button> and updates the live leaderboard instantly.
              </span>
            </div>

            <div className="flex items-start gap-1.5 rounded-lg bg-[var(--surface-muted)]/60 p-2.5 text-[10px] text-[var(--fg-muted)]">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>
                In production, payments verify via signed HMAC-SHA256 webhooks before crediting the USD ledger.
              </span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-12 text-sm text-[var(--fg-muted)]">Loading checkout…</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
