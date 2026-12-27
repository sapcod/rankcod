"use client";

import { useState, useEffect, useMemo } from "react";
import {
  X,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Download,
  Printer,
  Clock,
  AlertTriangle,
  Sparkles,
  Lock,
  Bell,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { evaluateCampaignAutoApproval } from "@/services/cpc";
import type { DemoTransaction, PaymentGateway } from "@/data/demo-data";
import { downloadInvoiceFile, printInvoiceDocument } from "@/lib/invoice";
import { formatCurrencyMinor, formatUsdCents, cn } from "@/lib/utils";

const FX_RATES: Record<string, number> = {
  USD: 1,
  INR: 84.5,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.38,
  AUD: 1.52,
};

export type CheckoutPackageItem =
  | {
      kind: "BIO_PLAN";
      id: string;
      tier: "FREE" | "STARTER" | "PRO" | "UNLIMITED";
      name: string;
      priceUsdCents: number;
      billingLabel: string;
      description: string;
      features: string[];
    }
  | {
      kind: "CPC_CAMPAIGN";
      id: string;
      name: string;
      priceUsdCents: number;
      clickCredits: number;
      billingLabel: string;
      description: string;
      features: string[];
      initialListingId?: string;
    };

export function PackageCheckoutModal({
  item,
  onClose,
  onCompleted,
}: {
  item: CheckoutPackageItem;
  onClose: () => void;
  onCompleted?: (result: { tx: DemoTransaction; pendingApproval: boolean; campaignId?: string }) => void;
}) {
  const { user } = useLocalAuth();
  const { state, recordOrderTransaction } = useDemoStore();
  const {
    changeSubscriptionPlan,
    createCpcCampaign,
    requestCampaignApproval,
  } = usePlatformStore();

  const ownerEmail = user?.email ?? state.currentUserEmail ?? "creator@degepe.com";

  const [step, setStep] = useState<"PAY" | "PROCESSING" | "DONE">("PAY");
  const [gateway, setGateway] = useState<PaymentGateway>("STRIPE");
  const [currency, setCurrency] = useState("USD");
  const [selectedListingId, setSelectedListingId] = useState<string>(
    (item.kind === "CPC_CAMPAIGN" ? item.initialListingId : undefined) ||
      state.listings.find((l) => l.ownerEmail.toLowerCase() === ownerEmail.toLowerCase())?.id ||
      state.listings[0]?.id ||
      ""
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [doneData, setDoneData] = useState<{
    tx: DemoTransaction;
    pendingApproval: boolean;
    reasons: string[];
    campaignId?: string;
  } | null>(null);
  const [notifiedAdmin, setNotifiedAdmin] = useState(false);

  const selectedListing = useMemo(
    () => state.listings.find((l) => l.id === selectedListingId) ?? state.listings[0],
    [state.listings, selectedListingId]
  );

  const approvalCheck = useMemo(() => {
    if (item.kind !== "CPC_CAMPAIGN" || !selectedListing) {
      return { autoApprove: true, reasons: [] as string[], riskLevel: "LOW" as const };
    }
    return evaluateCampaignAutoApproval({
      priceUsdCents: item.priceUsdCents,
      isVerifiedListing: Boolean(selectedListing.isVerified),
      title: selectedListing.title,
      targetUrl: selectedListing.publicUrl,
    });
  }, [item, selectedListing]);

  const rate = FX_RATES[currency] ?? 1;
  const feeUsdCents =
    item.priceUsdCents === 0
      ? 0
      : gateway === "STRIPE"
        ? Math.round(item.priceUsdCents * 0.029 + 30)
        : gateway === "PAYPAL"
          ? Math.round(item.priceUsdCents * 0.0349 + 49)
          : Math.round(item.priceUsdCents * 0.025 + 25);
  const totalUsdCents = item.priceUsdCents + feeUsdCents;
  const localTotalMinor = currency === "USD" ? totalUsdCents : Math.ceil(totalUsdCents * rate);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "PROCESSING") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  function handlePayNow() {
    setError(null);
    if (item.kind === "CPC_CAMPAIGN" && !selectedListing) {
      setError("Please select a social channel or website to promote.");
      return;
    }

    setStep("PROCESSING");

    setTimeout(() => {
      if (item.kind === "BIO_PLAN") {
        const tx = recordOrderTransaction({
          userEmail: ownerEmail,
          listingId: `plan-${item.tier.toLowerCase()}`,
          listingName: `${item.name} (${item.billingLabel})`,
          platform: "Bio Plan",
          amountUsdCents: item.priceUsdCents,
          gateway,
          currency,
          label: `Bio Subscription: ${item.name}`,
          note: note.trim() || `Monthly Bio Page Plan subscription (${item.name}) — Auto-Confirmed.`,
          status: "SUCCEEDED",
        });

        changeSubscriptionPlan(ownerEmail, item.tier);

        const result = {
          tx,
          pendingApproval: false,
          reasons: [],
        };
        setDoneData(result);
        setStep("DONE");
        onCompleted?.(result);
        return;
      }

      // CPC Campaign Checkout with Automated Policy & Approval Routing
      const check = approvalCheck;
      const pendingApproval = !check.autoApprove;
      const approvalNote = pendingApproval
        ? check.reasons.join(" ")
        : "Passed automated policy check — auto-activated.";

      const tx = recordOrderTransaction({
        userEmail: ownerEmail,
        listingId: selectedListing.id,
        listingName: `${selectedListing.displayName} — ${item.name}`,
        platform: selectedListing.platform,
        amountUsdCents: item.priceUsdCents,
        gateway,
        currency,
        label: `CPC Package: ${item.name} (${item.clickCredits.toLocaleString()} credits)`,
        note: pendingApproval
          ? `Payment received — awaiting admin approval (${approvalNote})`
          : `Auto-confirmed & activated (${item.clickCredits.toLocaleString()} verified click credits).`,
        status: "SUCCEEDED",
      });

      const created = createCpcCampaign({
        ownerEmail,
        listingId: selectedListing.id,
        listingSlug: selectedListing.slug,
        displayName: selectedListing.displayName,
        title: selectedListing.title,
        platform: selectedListing.platform,
        category: selectedListing.category,
        categorySlug: selectedListing.categorySlug,
        initials: selectedListing.initials,
        accentColor: selectedListing.accentColor,
        packageId: item.id,
        status: pendingApproval ? "PENDING_REVIEW" : "ACTIVE",
        invoiceNumber: tx.invoiceNumber,
        approvalNote,
      });

      if (!created.ok) {
        setError(created.error ?? "Unable to create campaign.");
        setStep("PAY");
        return;
      }

      const result = {
        tx,
        pendingApproval,
        reasons: check.reasons,
        campaignId: created.campaign?.id,
      };
      setDoneData(result);
      setNotifiedAdmin(pendingApproval);
      setStep("DONE");
      onCompleted?.(result);
    }, 850);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Checkout ${item.name}`}
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
      onClick={() => step !== "PROCESSING" && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
      >
        {step !== "PROCESSING" && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {step === "PAY" && (
          <>
            <div className="pr-8 space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                  <CreditCard className="h-3 w-3" />
                  {item.kind === "BIO_PLAN" ? "Bio Plan Subscription" : "CPC Campaign Checkout"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                  <Lock className="h-2.5 w-2.5" /> Secure Payment
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-[var(--fg)]">{item.name}</h2>
              <p className="text-xs text-[var(--fg-muted)]">{item.description}</p>
            </div>

            {/* Channel Picker for CPC */}
            {item.kind === "CPC_CAMPAIGN" && (
              <div className="space-y-1.5">
                <label htmlFor="chk-listing" className="text-xs font-bold text-[var(--fg-muted)]">
                  Channel / Website to Promote
                </label>
                <select
                  id="chk-listing"
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
                >
                  {state.listings.slice(0, 30).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.displayName} ({l.platform}) {l.isVerified ? "✓ Verified" : "• Unverified"}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Automated Approval Status Preview */}
            <div
              className={cn(
                "rounded-2xl border px-4 py-3 text-xs flex items-start gap-2.5",
                approvalCheck.autoApprove
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              )}
            >
              {approvalCheck.autoApprove ? (
                <Sparkles className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-bold">
                  {approvalCheck.autoApprove
                    ? "Instant Auto-Confirmation & Activation"
                    : "Admin Approval Required After Payment"}
                </p>
                <p className="text-[11px] opacity-90">
                  {approvalCheck.autoApprove
                    ? "Payment confirms immediately, your invoice is generated, and your package activates live everywhere."
                    : approvalCheck.reasons.join(" ") + " Admin is automatically notified right after payment."}
                </p>
              </div>
            </div>

            {/* Gateway & Currency */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[var(--fg-muted)]">Payment Gateway</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["STRIPE", "PAYPAL", "SKRILL"] as PaymentGateway[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGateway(g)}
                      className={cn(
                        "h-9 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors",
                        gateway === g
                          ? "border-transparent text-white"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                      )}
                      style={gateway === g ? { backgroundColor: g === "STRIPE" ? "#635BFF" : g === "PAYPAL" ? "#0070BA" : "#862165" } : undefined}
                    >
                      {g === "STRIPE" ? "Stripe" : g === "PAYPAL" ? "PayPal" : "Skrill"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-currency" className="text-xs font-bold text-[var(--fg-muted)]">
                  Currency
                </label>
                <select
                  id="chk-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD (C$)</option>
                  <option value="AUD">AUD (A$)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="chk-note" className="text-xs font-semibold text-[var(--fg-muted)]">
                Optional Note for Invoice / Admin
              </label>
              <input
                id="chk-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Company name, campaign goal, or VAT/GST reference..."
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
            </div>

            {/* Order Summary */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">{item.name} ({item.billingLabel})</span>
                <span className="font-bold tabular-nums text-[var(--fg)]">{formatUsdCents(item.priceUsdCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">{gateway} Processing Fee</span>
                <span className="tabular-nums text-[var(--fg-muted)]">{formatUsdCents(feeUsdCents)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-sm">
                <span className="font-extrabold text-[var(--fg)]">Total Due (USD)</span>
                <span className="font-black tabular-nums text-emerald-600">{formatUsdCents(totalUsdCents)}</span>
              </div>
              {currency !== "USD" && (
                <div className="flex justify-between text-[11px] text-[var(--fg-muted)]">
                  <span>Estimated local charge ({currency} @ {rate.toFixed(2)})</span>
                  <strong className="tabular-nums text-[var(--fg)]">
                    {formatCurrencyMinor(localTotalMinor, currency)}
                  </strong>
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handlePayNow}
              className="h-11 w-full rounded-xl text-sm font-bold text-white cursor-pointer hover:opacity-90 flex items-center justify-center gap-2"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <ShieldCheck className="h-4 w-4" />
              Pay {formatUsdCents(totalUsdCents)} &amp; {approvalCheck.autoApprove ? "Activate Now" : "Submit for Approval"}
            </button>
          </>
        )}

        {step === "PROCESSING" && (
          <div className="py-12 text-center space-y-4">
            <Loader2 className="h-10 w-10 mx-auto animate-spin" style={{ color: "var(--accent)" }} />
            <div className="space-y-1">
              <p className="text-base font-extrabold text-[var(--fg)]">Confirming Payment...</p>
              <p className="text-xs text-[var(--fg-muted)]">
                Generating your invoice &amp; syncing {item.name} across all dashboards.
              </p>
            </div>
          </div>
        )}

        {step === "DONE" && doneData && (
          <div className="space-y-5">
            <div className="text-center space-y-2 pt-2">
              <div
                className={cn(
                  "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl",
                  doneData.pendingApproval ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-[#10B981]"
                )}
              >
                {doneData.pendingApproval ? (
                  <Clock className="h-7 w-7" />
                ) : (
                  <CheckCircle2 className="h-7 w-7" />
                )}
              </div>
              <h2 className="text-xl font-extrabold text-[var(--fg)]">
                {doneData.pendingApproval
                  ? "Payment Received · Sent to Admin"
                  : "Payment Confirmed & Activated!"}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] max-w-sm mx-auto">
                {doneData.pendingApproval
                  ? "Your payment invoice is ready and our Admin team has been notified for quick approval."
                  : "Everything is synced live across your dashboard, Bio Page, Payments, and public listings."}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Invoice #</span>
                <span className="font-mono font-extrabold text-[var(--fg)]">{doneData.tx.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Item</span>
                <span className="font-bold text-[var(--fg)] truncate max-w-[60%]">{doneData.tx.listingName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Payment Status</span>
                <span className="font-bold text-emerald-600">{doneData.tx.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Activation Status</span>
                <span className={cn("font-bold", doneData.pendingApproval ? "text-amber-600" : "text-emerald-600")}>
                  {doneData.pendingApproval ? "PENDING ADMIN APPROVAL" : "ACTIVE LIVE"}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-sm">
                <span className="font-bold text-[var(--fg)]">Total Paid</span>
                <span className="font-black text-emerald-600">
                  {formatUsdCents(doneData.tx.amountUsdCents + doneData.tx.feeUsdCents)}
                </span>
              </div>
            </div>

            {doneData.pendingApproval && doneData.campaignId && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                  {notifiedAdmin ? "Admin approval alert sent ✓" : "Send reminder to Admin"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    requestCampaignApproval(
                      doneData.campaignId!,
                      `Creator requested priority approval for invoice ${doneData.tx.invoiceNumber}.`
                    );
                    setNotifiedAdmin(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:bg-amber-700"
                >
                  <Bell className="h-3 w-3" /> Notify Admin
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadInvoiceFile(doneData.tx, ownerEmail)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Download className="h-4 w-4" /> Download Invoice
              </button>
              <button
                type="button"
                onClick={() => printInvoiceDocument(doneData.tx, ownerEmail)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Printer className="h-4 w-4" /> Print / Save PDF
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function InvoiceViewerModal({
  tx,
  onClose,
}: {
  tx: DemoTransaction;
  onClose: () => void;
}) {
  const totalUsdCents = tx.amountUsdCents + tx.feeUsdCents + tx.taxUsdCents;
  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Degepe Payment Invoice
            </p>
            <h3 className="text-lg font-extrabold font-mono text-[var(--fg)]">
              {tx.invoiceNumber}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invoice"
            className="rounded-full p-1 hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[var(--fg-muted)]">Item / Account</span>
            <span className="font-bold text-[var(--fg)] text-right truncate">{tx.listingName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--fg-muted)]">Platform / Type</span>
            <span className="font-bold text-[var(--fg)]">{tx.platform}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--fg-muted)]">Gateway</span>
            <span className="font-bold text-[var(--fg)]">{tx.gateway}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--fg-muted)]">Status</span>
            <span
              className={cn(
                "font-bold",
                tx.status === "SUCCEEDED"
                  ? "text-emerald-600"
                  : tx.status === "REFUNDED"
                    ? "text-amber-600"
                    : "text-[var(--fg)]"
              )}
            >
              {tx.status}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--fg-muted)]">Date</span>
            <span className="font-bold text-[var(--fg)]">
              {new Date(tx.createdAt).toLocaleString()}
            </span>
          </div>
          {tx.note && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[11px] text-[var(--fg-muted)]">
              {tx.note}
            </div>
          )}
          <div className="flex justify-between border-t border-[var(--border)] pt-2">
            <span className="text-[var(--fg-muted)]">Subtotal</span>
            <span className="tabular-nums text-[var(--fg)]">{formatUsdCents(tx.amountUsdCents)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--fg-muted)]">Processing Fee</span>
            <span className="tabular-nums text-[var(--fg-muted)]">{formatUsdCents(tx.feeUsdCents)}</span>
          </div>
          <div className="flex justify-between text-sm pt-1 border-t border-[var(--border)]">
            <span className="font-bold text-[var(--fg)]">Total (USD)</span>
            <span className="font-black text-emerald-600">{formatUsdCents(totalUsdCents)}</span>
          </div>
          {tx.checkoutCurrency !== "USD" && (
            <div className="flex justify-between text-[11px] text-[var(--fg-muted)]">
              <span>Charged in {tx.checkoutCurrency}</span>
              <span className="font-bold text-[var(--fg)]">
                {formatCurrencyMinor(tx.checkoutAmountMinor, tx.checkoutCurrency)}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => downloadInvoiceFile(tx)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Download className="h-3.5 w-3.5" /> Download
          </button>
          <button
            type="button"
            onClick={() => printInvoiceDocument(tx)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>
    </div>
  );
}
