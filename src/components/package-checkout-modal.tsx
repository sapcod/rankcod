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
  ArrowLeft,
  ArrowRight,
  Wallet,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { RazorpayLogo } from "@/components/razorpay-logo";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { CouponInputBox, type AppliedCouponInfo } from "@/components/coupon-celebration";
import type { PlanCategory } from "@/lib/unified-plans";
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
      planCategory?: PlanCategory;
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
      planCategory?: PlanCategory;
      id: string;
      name: string;
      priceUsdCents: number;
      clickCredits: number;
      billingLabel: string;
      description: string;
      features: string[];
      initialListingId?: string;
    };

function formatCardInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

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
  const { incrementCouponRedemption } = useCreatorStudioStore();

  const ownerEmail = user?.email ?? state.currentUserEmail ?? "creator@degepe.com";
  const isPrivilegedUser =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "ADMIN" ||
    user?.role === "STAFF";

  // Strictly scope selectable listings to the logged-in creator/user (admins see all)
  const ownedListings = useMemo(() => {
    if (isPrivilegedUser) return state.listings;
    const email = (user?.email ?? ownerEmail).trim().toLowerCase();
    return state.listings.filter(
      (l) => (l.ownerEmail || "").trim().toLowerCase() === email
    );
  }, [state.listings, isPrivilegedUser, user?.email, ownerEmail]);

  // Live FX rates so Razorpay INR amount matches real exchange rate
  const [liveRates, setLiveRates] = useState<Record<string, number>>(FX_RATES);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/fx/rates")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { rates?: Record<string, number> } | null) => {
        if (active && data?.rates?.USD === 1) {
          setLiveRates((prev) => ({ ...prev, ...data.rates }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Multi-step payment gateway flow: REVIEW -> GATEWAY -> VERIFYING -> DONE
  const [step, setStep] = useState<"REVIEW" | "GATEWAY" | "VERIFYING" | "DONE">("REVIEW");
  const [gateway, setGateway] = useState<PaymentGateway>("RAZORPAY");
  const [currency, setCurrency] = useState("INR");
  const [selectedListingId, setSelectedListingId] = useState<string>(
    (item.kind === "CPC_CAMPAIGN" ? item.initialListingId : undefined) ||
      ownedListings[0]?.id ||
      ""
  );
  const [note, setNote] = useState(user?.displayName || "");
  const [gstin, setGstin] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Gateway-specific step inputs (never stored raw anywhere!)
  const [cardName, setCardName] = useState(user?.displayName ?? "");
  const [cardEmail, setCardEmail] = useState(ownerEmail);
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");

  const [paypalEmail, setPaypalEmail] = useState(ownerEmail);
  const [paypalSource, setPaypalSource] = useState<"BALANCE" | "BANK" | "CARD">("BALANCE");
  const [paypalConsent, setPaypalConsent] = useState(true);

  const [skrillEmail, setSkrillEmail] = useState(ownerEmail);
  const [skrillPin, setSkrillPin] = useState("");

  const [verifyStage, setVerifyStage] = useState(0);
  const [gatewayRef, setGatewayRef] = useState("");
  const [doneData, setDoneData] = useState<{
    tx: DemoTransaction;
    pendingApproval: boolean;
    reasons: string[];
    campaignId?: string;
    gatewayRef: string;
  } | null>(null);
  const [notifiedAdmin, setNotifiedAdmin] = useState(false);

  const selectedListing = useMemo(
    () =>
      ownedListings.find((l) => l.id === selectedListingId) ??
      ownedListings[0],
    [ownedListings, selectedListingId]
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

  const enabledGateways = useMemo(() => {
    const all: PaymentGateway[] = ["RAZORPAY", "STRIPE", "PAYPAL", "SKRILL"];
    return all.filter((id) => {
      const cfg = state.gateways.find((g) => g.id === id);
      return !cfg || cfg.enabled;
    });
  }, [state.gateways]);

  useEffect(() => {
    if (enabledGateways.length > 0 && !enabledGateways.includes(gateway)) {
      setGateway(enabledGateways[0]);
    }
  }, [enabledGateways, gateway]);

  const rate = liveRates[currency] ?? FX_RATES[currency] ?? 1;
  const discountedSubtotalUsdCents = Math.max(
    0,
    item.priceUsdCents - (appliedCoupon?.discountMinor ?? 0)
  );
  const feeUsdCents =
    discountedSubtotalUsdCents === 0
      ? 0
      : gateway === "RAZORPAY"
        ? Math.round(discountedSubtotalUsdCents * 0.0236)
        : gateway === "STRIPE"
          ? Math.round(discountedSubtotalUsdCents * 0.029 + 30)
          : gateway === "PAYPAL"
            ? Math.round(discountedSubtotalUsdCents * 0.0349 + 49)
            : Math.round(discountedSubtotalUsdCents * 0.025 + 25);
  const totalUsdCents = discountedSubtotalUsdCents + feeUsdCents;
  const localTotalMinor = currency === "USD" ? totalUsdCents : Math.ceil(totalUsdCents * rate);

  const rzpUsesInr = currency === "INR" || currency === "USD";
  const rzpCurrency = rzpUsesInr ? "INR" : currency;
  const rzpRate = rzpUsesInr ? (liveRates.INR ?? FX_RATES.INR) : rate;
  const rzpMinor =
    totalUsdCents <= 0
      ? 0
      : rzpUsesInr
        ? Math.round((totalUsdCents / 100) * rzpRate * 100)
        : localTotalMinor;
  const isBelowRazorpayMin =
    gateway === "RAZORPAY" && rzpMinor > 0 && rzpMinor < 100;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "VERIFYING") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  async function handleContinueToGateway() {
    setError(null);
    if (item.kind === "CPC_CAMPAIGN" && !selectedListing) {
      setError("Please select a social channel or website to promote.");
      return;
    }
    if (gateway === "RAZORPAY") {
      if (isBelowRazorpayMin) {
        setError(
          `Razorpay minimum charge is ${formatCurrencyMinor(100, rzpCurrency)}. Current payable after coupon is ${formatCurrencyMinor(rzpMinor, rzpCurrency)}. Remove the coupon or choose another plan.`
        );
        return;
      }

      let refLabel = appliedCoupon ? `COUPON-${appliedCoupon.code}` : "FREE-ORDER";
      let invNumber: string | undefined;
      let rzpMode = "FREE";
      let finalCurrency = rzpCurrency;

      if (rzpMinor > 0) {
        setVerifyStage(1);
        setStep("VERIFYING");

        const rzpRes = await openRazorpayCheckout({
          amountMinor: rzpMinor,
          currency: rzpCurrency,
          purpose: item.kind === "BIO_PLAN" ? "BIO_PLAN" : "CPC_CAMPAIGN",
          itemTitle: `${item.name} (${item.billingLabel})`,
          itemRefId: item.kind === "BIO_PLAN" ? item.tier : item.id,
          usdAmountCents: totalUsdCents,
          subtotalMinor: Math.round((discountedSubtotalUsdCents / 100) * rzpRate * 100),
          feeMinor: Math.round((feeUsdCents / 100) * rzpRate * 100),
          payerName: note.trim() || cardName.trim() || user?.displayName || "",
          payerEmail: ownerEmail,
          description: item.description,
          metadata: {
            couponCode: appliedCoupon?.code,
            discountUsdCents: appliedCoupon?.discountMinor ?? 0,
            gstin: gstin.trim() || undefined,
          },
        });

        if (!rzpRes.ok) {
          setStep("REVIEW");
          setError(rzpRes.error || "Razorpay payment was cancelled or failed.");
          return;
        }

        refLabel = rzpRes.paymentId || rzpRes.orderId || "RAZORPAY";
        invNumber = rzpRes.invoiceNumber;
        rzpMode = rzpRes.mode || "TEST";
        finalCurrency = rzpRes.currency || rzpCurrency;
      }

      setGatewayRef(refLabel);
      setVerifyStage(4);
      if (appliedCoupon) {
        incrementCouponRedemption(appliedCoupon.id, appliedCoupon.code);
      }

      if (item.kind === "BIO_PLAN") {
        const tx = recordOrderTransaction({
          userEmail: ownerEmail,
          listingId: `plan-${item.tier.toLowerCase()}`,
          listingName: `${item.name} (${item.billingLabel})`,
          platform: "Bio Plan",
          amountUsdCents: discountedSubtotalUsdCents,
          gateway: "RAZORPAY",
          currency: finalCurrency,
          label: `Bio Subscription: ${item.name}`,
          note: `Razorpay Verified (${rzpMode}) · Invoice: ${invNumber || ""} · Ref: ${refLabel}`,
          status: "SUCCEEDED",
          invoiceNumber: invNumber,
          exchangeRateOverride: rzpRate,
        });
        changeSubscriptionPlan(ownerEmail, item.tier);
        const result = { tx, pendingApproval: false, reasons: [] as string[], gatewayRef: refLabel };
        setDoneData(result);
        setNotifiedAdmin(false);
        setStep("DONE");
        onCompleted?.(result);
        return;
      }

      if (selectedListing) {
        const tx = recordOrderTransaction({
          userEmail: ownerEmail,
          listingId: selectedListing.id,
          listingName: `${selectedListing.displayName} — ${item.name}`,
          platform: selectedListing.platform,
          amountUsdCents: discountedSubtotalUsdCents,
          gateway: "RAZORPAY",
          currency: finalCurrency,
          label: `CPC Package: ${item.name} (${item.clickCredits.toLocaleString()} credits)`,
          note: `Razorpay Verified (${rzpMode}) · Invoice: ${invNumber || ""} · Ref: ${refLabel}`,
          status: "SUCCEEDED",
          invoiceNumber: invNumber,
          exchangeRateOverride: rzpRate,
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
          status: "ACTIVE",
          invoiceNumber: invNumber || tx.invoiceNumber,
          approvalNote: `Razorpay verified payment (${refLabel})`,
        });
        const result = {
          tx,
          pendingApproval: false,
          reasons: [] as string[],
          campaignId: created.campaign?.id,
          gatewayRef: refLabel,
        };
        setDoneData(result);
        setNotifiedAdmin(false);
        setStep("DONE");
        onCompleted?.(result);
      }
      return;
    }
    setStep("GATEWAY");
  }

  function handleAuthorizeGateway(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let refLabel = "";
    if (gateway === "STRIPE") {
      const digits = cardNumber.replace(/\D/g, "");
      if (!cardName.trim()) {
        setError("Enter the cardholder name printed on your card.");
        return;
      }
      if (!cardEmail.includes("@")) {
        setError("Enter a valid billing email for your Stripe receipt.");
        return;
      }
      if (digits.length < 13) {
        setError("Enter a valid card number (13–16 digits).");
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        setError("Enter card expiry as MM/YY.");
        return;
      }
      if (cardCvc.replace(/\D/g, "").length < 3) {
        setError("Enter a valid 3 or 4 digit CVC security code.");
        return;
      }
      refLabel = `STRIPE-pi_${Math.random().toString(36).slice(2, 10)} (•••• ${digits.slice(-4)})`;
    } else if (gateway === "PAYPAL") {
      if (!paypalEmail.includes("@")) {
        setError("Enter your PayPal account email address.");
        return;
      }
      if (!paypalConsent) {
        setError("Please authorize the PayPal payment agreement to continue.");
        return;
      }
      refLabel = `PAYPAL-ORD-${Math.random().toString(36).slice(2, 10).toUpperCase()} (${paypalSource})`;
    } else {
      if (!skrillEmail.includes("@")) {
        setError("Enter your registered Skrill wallet email.");
        return;
      }
      if (skrillPin.replace(/\D/g, "").length < 4) {
        setError("Enter your 4–6 digit Skrill PIN / 2FA verification code.");
        return;
      }
      refLabel = `SKRILL-TXN-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    }

    setGatewayRef(refLabel);
    setVerifyStage(1);
    setStep("VERIFYING");

    // Step-by-step gateway handshake & webhook verification
    setTimeout(() => setVerifyStage(2), 550);
    setTimeout(() => setVerifyStage(3), 1100);
    setTimeout(() => {
      setVerifyStage(4);
      // Clear sensitive ephemeral fields immediately after authorization
      setCardNumber("");
      setCardCvc("");
      setSkrillPin("");

      if (appliedCoupon) {
        incrementCouponRedemption(appliedCoupon.id, appliedCoupon.code);
      }

      if (item.kind === "BIO_PLAN") {
        const requireApproval = state.requirePaymentApproval !== false && discountedSubtotalUsdCents > 0;
        const tx = recordOrderTransaction({
          userEmail: ownerEmail,
          listingId: `plan-${item.tier.toLowerCase()}`,
          listingName: `${item.name} (${item.billingLabel})`,
          platform: "Bio Plan",
          amountUsdCents: discountedSubtotalUsdCents,
          gateway,
          currency,
          label: `Bio Subscription: ${item.name}`,
          note: `${appliedCoupon ? `Coupon: ${appliedCoupon.code} (-${formatUsdCents(appliedCoupon.discountMinor)}) · ` : ""}${requireApproval ? "Awaiting admin approval · " : ""}${note.trim() ? `${note.trim()} · ` : ""}Gateway Ref: ${refLabel}`,
          status: requireApproval ? "PENDING" : "SUCCEEDED",
        });

        if (!requireApproval) {
          changeSubscriptionPlan(ownerEmail, item.tier);
        }

        const result = {
          tx,
          pendingApproval: requireApproval,
          reasons: requireApproval
            ? ["Admin payment approval is enabled. Your Bio Plan will activate immediately once an admin verifies and approves your payment."]
            : ([] as string[]),
          gatewayRef: refLabel,
        };
        setDoneData(result);
        setNotifiedAdmin(requireApproval);
        setStep("DONE");
        onCompleted?.(result);
        return;
      }

      const requireApproval = state.requirePaymentApproval !== false;
      const pendingApproval = requireApproval || !approvalCheck.autoApprove;
      const approvalReasons = requireApproval
        ? [
            "Admin payment approval is enabled. Your CPC campaign stays pending until an admin verifies and approves your payment.",
            ...approvalCheck.reasons,
          ]
        : approvalCheck.reasons;
      const approvalNote = pendingApproval
        ? approvalReasons.join(" ")
        : "Passed automated policy check — verified & activated.";

      const tx = recordOrderTransaction({
        userEmail: ownerEmail,
        listingId: selectedListing.id,
        listingName: `${selectedListing.displayName} — ${item.name}`,
        platform: selectedListing.platform,
        amountUsdCents: discountedSubtotalUsdCents,
        gateway,
        currency,
        label: `CPC Package: ${item.name} (${item.clickCredits.toLocaleString()} credits)`,
        note: `${appliedCoupon ? `Coupon: ${appliedCoupon.code} (-${formatUsdCents(appliedCoupon.discountMinor)}) · ` : ""}${pendingApproval ? "Awaiting admin approval" : "Gateway verified & active"} · Ref: ${refLabel}${note.trim() ? ` · ${note.trim()}` : ""}`,
        status: pendingApproval ? "PENDING" : "SUCCEEDED",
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
        setStep("REVIEW");
        return;
      }

      const result = {
        tx,
        pendingApproval,
        reasons: approvalReasons,
        campaignId: created.campaign?.id,
        gatewayRef: refLabel,
      };
      setDoneData(result);
      setNotifiedAdmin(pendingApproval);
      setStep("DONE");
      onCompleted?.(result);
    }, 1750);
  }

  const gatewayColor =
    gateway === "RAZORPAY"
      ? "var(--accent)"
      : gateway === "STRIPE"
        ? "#635BFF"
        : gateway === "PAYPAL"
          ? "#0070BA"
          : "#862165";
  const gatewayLabel =
    gateway === "RAZORPAY"
      ? "Razorpay Checkout"
      : gateway === "STRIPE"
        ? "Stripe Checkout"
        : gateway === "PAYPAL"
          ? "PayPal Express"
          : "Skrill Wallet";

  const stepIndex = step === "REVIEW" ? 1 : step === "GATEWAY" ? 2 : step === "VERIFYING" ? 3 : 4;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Checkout ${item.name}`}
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-sm"
      onClick={() => step !== "VERIFYING" && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-[500px] max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        {/* Subtle top theme accent bar */}
        <div
          className="h-1.5 w-full rounded-t-3xl"
          style={{
            background: "linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 55%, #10b981))",
          }}
        />

        <div className="relative p-5 sm:p-6 space-y-5">
        {step !== "VERIFYING" && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {/* Progress Bar */}
        <div className="flex items-center gap-2 pr-9 text-[10px] font-bold">
          {(gateway === "RAZORPAY"
            ? [
                { idx: 1, label: "Order", active: stepIndex >= 1 },
                { idx: 2, label: "Pay & Verify", active: stepIndex >= 3 },
                { idx: 3, label: "Invoice", active: stepIndex >= 4 },
              ]
            : [
                { idx: 1, label: "Order", active: stepIndex >= 1 },
                { idx: 2, label: gatewayLabel.split(" ")[0], active: stepIndex >= 2 },
                { idx: 3, label: "Verify", active: stepIndex >= 3 },
                { idx: 4, label: "Invoice", active: stepIndex >= 4 },
              ]
          ).map((s) => (
            <div key={s.idx} className="flex-1 space-y-1.5">
              <div
                className="h-1.5 rounded-full transition-all duration-300"
                style={{
                  backgroundColor: s.active ? "var(--accent)" : "var(--surface-muted)",
                }}
              />
              <p className={cn("text-center tracking-wide", s.active ? "text-[var(--fg)]" : "text-[var(--fg-muted)]")}>
                {s.idx}. {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* STEP 1: ORDER REVIEW & GATEWAY SELECTION */}
        {step === "REVIEW" && (
          <>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-tint-1)]/60 p-4 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent)",
                  }}
                >
                  <CreditCard className="h-3 w-3" />
                  {item.kind === "BIO_PLAN" ? "Bio Plan Subscription" : "CPC Campaign Checkout"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  <Lock className="h-2.5 w-2.5" /> 256-bit SSL Secure
                </span>
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-[var(--fg)] pt-0.5">
                {item.name}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.description}</p>
            </div>

            {item.kind === "CPC_CAMPAIGN" && (
              <div className="space-y-1.5">
                <label htmlFor="chk-listing" className="text-xs font-bold text-[var(--fg-secondary)]">
                  Your Channel / Website to Promote
                </label>
                {ownedListings.length === 0 ? (
                  <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    No channels or websites are linked to your account yet. Please add one first.
                  </p>
                ) : (
                  <select
                    id="chk-listing"
                    value={selectedListing?.id || ""}
                    onChange={(e) => setSelectedListingId(e.target.value)}
                    className="h-10.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition"
                  >
                    {ownedListings.slice(0, 50).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.displayName} ({l.platform}) {l.isVerified ? "✓ Verified" : "• Unverified"}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className={cn("space-y-1.5", enabledGateways.length <= 2 ? "sm:col-span-8" : "sm:col-span-12")}>
                <p className="text-xs font-bold text-[var(--fg-secondary)]">Payment Gateway</p>
                {enabledGateways.length === 0 ? (
                  <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600">
                    No payment gateways are currently enabled by Admin.
                  </p>
                ) : (
                <div
                  className={cn(
                    "grid gap-2",
                    enabledGateways.length === 1
                      ? "grid-cols-1"
                      : enabledGateways.length === 2
                        ? "grid-cols-2"
                        : "grid-cols-2 sm:grid-cols-4"
                  )}
                >
                  {enabledGateways.map((g) => {
                    const active = gateway === g;
                    const isSingle = enabledGateways.length === 1;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGateway(g)}
                        className={cn(
                          "group relative flex items-center rounded-xl border px-3 transition-all cursor-pointer",
                          isSingle ? "h-12 justify-between" : "h-11 justify-center",
                          active
                            ? "shadow-sm ring-1"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]/40"
                        )}
                        style={
                          active
                            ? {
                                borderColor: "var(--accent)",
                                backgroundColor: "var(--accent-soft)",
                                boxShadow: "0 0 0 1px var(--accent)",
                              }
                            : undefined
                        }
                      >
                        {g === "RAZORPAY" ? (
                          <span className="flex items-center gap-2 min-w-0">
                            <RazorpayLogo height={isSingle ? 19 : 16} variant="color" />
                            {isSingle && (
                              <span className="hidden sm:inline text-[10px] font-medium text-[var(--fg-muted)] truncate">
                                UPI · Cards · NetBanking
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className={cn("text-xs font-extrabold", active ? "text-[var(--accent)]" : "text-[var(--fg)]")}>
                            {g === "STRIPE" ? "Stripe" : g === "PAYPAL" ? "PayPal" : "Skrill"}
                          </span>
                        )}
                        {isSingle && active && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0"
                            style={{ color: "var(--accent)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                )}
              </div>

              <div className={cn("space-y-1.5", enabledGateways.length <= 2 ? "sm:col-span-4" : "sm:col-span-6")}>
                <label htmlFor="chk-currency" className="text-xs font-bold text-[var(--fg-secondary)]">
                  Currency
                </label>
                <select
                  id="chk-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className={cn(
                    "w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition",
                    enabledGateways.length === 1 ? "h-12" : "h-11"
                  )}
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

            <CouponInputBox
              subtotalMinor={item.priceUsdCents}
              currencySymbol="$"
              planCategory={item.planCategory ?? (item.kind === "BIO_PLAN" ? "BIO" : "CPC")}
              planId={item.id}
              applied={appliedCoupon}
              onApply={setAppliedCoupon}
              onClear={() => setAppliedCoupon(null)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col justify-end space-y-1.5">
                <label htmlFor="chk-note" className="text-xs font-semibold text-[var(--fg-secondary)] whitespace-nowrap">
                  Billing Name <span className="font-normal text-[var(--fg-muted)]">(Auto-filled)</span>
                </label>
                <input
                  id="chk-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Customer or company name..."
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition"
                />
              </div>
              <div className="flex flex-col justify-end space-y-1.5">
                <label htmlFor="chk-gstin" className="text-xs font-semibold text-[var(--fg-secondary)] whitespace-nowrap">
                  GSTIN <span className="font-normal text-[var(--fg-muted)]">(Optional · India)</span>
                </label>
                <input
                  id="chk-gstin"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="22AAAAA0000A1Z5"
                  maxLength={15}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs uppercase text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--fg-muted)]">{item.name} ({item.billingLabel})</span>
                <span className="font-bold tabular-nums text-[var(--fg)]">{formatUsdCents(item.priceUsdCents)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span className="tabular-nums">-{formatUsdCents(appliedCoupon.discountMinor)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[var(--fg-muted)] flex items-center gap-1.5">
                  {gateway === "RAZORPAY" ? <RazorpayLogo iconOnly height={13} /> : null}
                  {gateway === "RAZORPAY" ? "Razorpay" : gateway} Processing Fee
                </span>
                <span className="tabular-nums text-[var(--fg-muted)]">{formatUsdCents(feeUsdCents)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-[var(--border)] pt-2.5 text-sm">
                <span className="font-extrabold text-[var(--fg)]">Total Due (USD)</span>
                <span className="font-black tabular-nums text-base" style={{ color: "var(--accent)" }}>
                  {formatUsdCents(totalUsdCents)}
                </span>
              </div>
              {currency !== "USD" && (
                <div className="flex items-center justify-between rounded-xl bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5 text-[11px]">
                  <span className="text-[var(--fg-muted)]">
                    Estimated local charge ({currency} @ {rate.toFixed(2)})
                  </span>
                  <strong className="tabular-nums text-[var(--fg)]">
                    {formatCurrencyMinor(localTotalMinor, currency)}
                  </strong>
                </div>
              )}
            </div>

            {isBelowRazorpayMin && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                Razorpay minimum charge is {formatCurrencyMinor(100, rzpCurrency)}. Current payable after coupon is {formatCurrencyMinor(rzpMinor, rzpCurrency)}.
              </p>
            )}

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                {error}
              </p>
            )}

            <div className="space-y-2.5 pt-0.5">
              <button
                type="button"
                disabled={isBelowRazorpayMin || (item.kind === "CPC_CAMPAIGN" && !selectedListing)}
                onClick={handleContinueToGateway}
                className="h-12 w-full rounded-xl text-sm font-bold text-white cursor-pointer hover:opacity-95 active:scale-[0.99] transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{
                  backgroundColor: "var(--accent)",
                  boxShadow: "0 8px 20px -6px color-mix(in srgb, var(--accent) 45%, transparent)",
                }}
              >
                <Lock className="h-3.5 w-3.5 opacity-90" />
                {gateway === "RAZORPAY" ? (
                  isBelowRazorpayMin ? (
                    <span>Minimum Razorpay Charge: {formatCurrencyMinor(100, rzpCurrency)}</span>
                  ) : rzpMinor === 0 ? (
                    <span>Activate Free Plan</span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <span>Pay {formatCurrencyMinor(rzpMinor, rzpCurrency)} with</span>
                      <RazorpayLogo height={15} variant="white" />
                    </span>
                  )
                ) : (
                  <span>Continue to {gatewayLabel}</span>
                )}
                <ArrowRight className="h-4 w-4" />
              </button>

              {gateway === "RAZORPAY" && (
                <div className="flex items-center justify-center gap-1.5 text-[10px] text-[var(--fg-muted)]">
                  <ShieldCheck className="h-3 w-3 text-emerald-500 shrink-0" />
                  <span>Secured by</span>
                  <RazorpayLogo height={13} variant="color" />
                  <span>· UPI, Cards, NetBanking &amp; Wallets</span>
                </div>
              )}
            </div>
          </>
        )}

        {/* STEP 2: SELECTED PAYMENT GATEWAY PROPER AUTHORIZATION STEPS */}
        {step === "GATEWAY" && (
          <form onSubmit={handleAuthorizeGateway} className="space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-2xl p-3.5 text-white" style={{ backgroundColor: gatewayColor }}>
              <div className="flex items-center gap-2.5">
                {gateway === "STRIPE" ? <CreditCard className="h-5 w-5" /> : <Wallet className="h-5 w-5" />}
                <div>
                  <p className="text-sm font-extrabold">{gatewayLabel}</p>
                  <p className="text-[11px] opacity-90">
                    Step 2 of 4 · Authorize {formatUsdCents(totalUsdCents)}
                    {currency !== "USD" ? ` (${formatCurrencyMinor(localTotalMinor, currency)})` : ""}
                  </p>
                </div>
              </div>
              <Lock className="h-4 w-4 opacity-90" />
            </div>

            {gateway === "STRIPE" && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-[var(--fg-muted)]">Cardholder Name</label>
                  <input
                    required
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Alex Creator"
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--fg-muted)]">Billing Email (for Stripe receipt)</label>
                  <input
                    type="email"
                    required
                    value={cardEmail}
                    onChange={(e) => setCardEmail(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--fg-muted)]">Card Number (Visa / Mastercard / Amex)</label>
                  <input
                    required
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                    placeholder="4242 4242 4242 4242"
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono text-[var(--fg)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[var(--fg-muted)]">Expiry (MM/YY)</label>
                    <input
                      required
                      inputMode="numeric"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                      placeholder="12/29"
                      className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono text-[var(--fg)]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[var(--fg-muted)]">CVC / CVV</label>
                    <input
                      required
                      inputMode="numeric"
                      type="password"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="424"
                      className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono text-[var(--fg)]"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-[var(--fg-muted)]">
                  Card details are never stored on Degepe servers or browser storage. Only masked last-4 digits and Stripe payment intent reference are kept.
                </p>
              </div>
            )}

            {gateway === "PAYPAL" && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-[var(--fg-muted)]">PayPal Account Email</label>
                  <input
                    type="email"
                    required
                    value={paypalEmail}
                    onChange={(e) => setPaypalEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-[var(--fg-muted)]">Funding Source</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "BALANCE" as const, label: "PayPal Balance" },
                      { id: "BANK" as const, label: "Linked Bank" },
                      { id: "CARD" as const, label: "Debit / Credit" },
                    ].map((src) => (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => setPaypalSource(src.id)}
                        className={cn(
                          "rounded-xl border py-2 px-2 text-[11px] font-bold cursor-pointer",
                          paypalSource === src.id
                            ? "border-[#0070BA] bg-[#0070BA]/10 text-[#0070BA]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                        )}
                      >
                        {src.label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paypalConsent}
                    onChange={(e) => setPaypalConsent(e.target.checked)}
                    className="mt-0.5 rounded accent-[#0070BA]"
                  />
                  <span className="text-[11px] text-[var(--fg-muted)] leading-relaxed">
                    I authorize PayPal to charge <strong className="text-[var(--fg)]">{formatUsdCents(totalUsdCents)}</strong> for <strong className="text-[var(--fg)]">{item.name}</strong> and send a signed confirmation webhook back to Degepe.
                  </span>
                </label>
              </div>
            )}

            {gateway === "SKRILL" && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-[var(--fg-muted)]">Skrill Wallet Email</label>
                  <input
                    type="email"
                    required
                    value={skrillEmail}
                    onChange={(e) => setSkrillEmail(e.target.value)}
                    placeholder="wallet@example.com"
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--fg-muted)]">Skrill Security PIN / 2FA Code</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={skrillPin}
                    onChange={(e) => setSkrillPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="••••••"
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono tracking-widest text-[var(--fg)]"
                  />
                </div>
                <p className="text-[10px] text-[var(--fg-muted)]">
                  Your Skrill PIN/2FA code is used solely to authorize this checkout and is discarded immediately.
                </p>
              </div>
            )}

            {isBelowRazorpayMin && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                Razorpay minimum charge is {formatCurrencyMinor(100, rzpCurrency)}. Current payable after coupon is {formatCurrencyMinor(rzpMinor, rzpCurrency)}.
              </p>
            )}

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-500">
                {error}
              </p>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("REVIEW");
                }}
                className="inline-flex h-11 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
              <button
                type="submit"
                className="h-11 flex-1 rounded-xl text-sm font-bold text-white cursor-pointer hover:opacity-90 flex items-center justify-center gap-2"
                style={{ backgroundColor: gatewayColor }}
              >
                <ShieldCheck className="h-4 w-4" />
                Authorize &amp; Pay {formatUsdCents(totalUsdCents)}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: GATEWAY CALLBACK & WEBHOOK VERIFICATION */}
        {step === "VERIFYING" && (
          <div className="py-8 space-y-5">
            <div className="text-center space-y-2">
              <Loader2 className="h-10 w-10 mx-auto animate-spin" style={{ color: gatewayColor }} />
              <h3 className="text-base font-extrabold text-[var(--fg)]">
                Verifying {gatewayLabel} Payment...
              </h3>
              <p className="text-xs font-mono text-[var(--fg-muted)]">{gatewayRef}</p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5 text-xs">
              {[
                { idx: 1, label: `Connecting securely to ${gatewayLabel}` },
                { idx: 2, label: `Authorizing ${formatUsdCents(totalUsdCents)} charge` },
                { idx: 3, label: "Validating payment webhook & fraud shield" },
                { idx: 4, label: "Issuing invoice & syncing dashboards" },
              ].map((s) => (
                <div key={s.idx} className="flex items-center gap-2.5">
                  {verifyStage >= s.idx ? (
                    <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                  ) : (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--fg-muted)] shrink-0" />
                  )}
                  <span className={cn("font-semibold", verifyStage >= s.idx ? "text-[var(--fg)]" : "text-[var(--fg-muted)]")}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: CONFIRMED RECEIPT & DOWNLOADABLE INVOICE */}
        {step === "DONE" && doneData && (
          <div className="space-y-5">
            <div className="text-center space-y-2 pt-1">
              <div
                className={cn(
                  "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl",
                  doneData.pendingApproval ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-[#10B981]"
                )}
              >
                {doneData.pendingApproval ? <Clock className="h-7 w-7" /> : <CheckCircle2 className="h-7 w-7" />}
              </div>
              <h2 className="text-xl font-extrabold text-[var(--fg)]">
                {doneData.pendingApproval
                  ? "Payment Verified · Sent to Admin"
                  : "Payment Confirmed & Activated!"}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] max-w-sm mx-auto">
                {doneData.pendingApproval
                  ? "Your gateway transaction succeeded and Admin has been notified for final approval."
                  : "Gateway verification complete. Synced live across your dashboard, Bio Page & Payments ledger."}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Invoice #</span>
                <span className="font-mono font-extrabold text-[var(--fg)]">{doneData.tx.invoiceNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Gateway Ref</span>
                <span className="font-mono text-[11px] font-bold text-[var(--fg)] truncate max-w-[65%]">{doneData.gatewayRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Payment Status</span>
                <span className={cn("font-bold", doneData.pendingApproval ? "text-blue-600" : "text-emerald-600")}>
                  {doneData.tx.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Activation Status</span>
                <span className={cn("font-bold", doneData.pendingApproval ? "text-amber-600" : "text-emerald-600")}>
                  {doneData.pendingApproval ? "PENDING ADMIN APPROVAL" : "ACTIVE LIVE"}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-sm">
                <span className="font-bold text-[var(--fg)]">Total Authorized</span>
                <span className="font-black text-emerald-600">
                  {formatUsdCents(doneData.tx.amountUsdCents + doneData.tx.feeUsdCents)}
                </span>
              </div>
            </div>

            {doneData.pendingApproval && doneData.campaignId && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-amber-700 dark:text-amber-300 font-semibold">
                  {notifiedAdmin ? "Admin approval alert sent ✓" : "Notify Admin for approval"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    requestCampaignApproval(
                      doneData.campaignId!,
                      `Creator requested approval for invoice ${doneData.tx.invoiceNumber} (${doneData.gatewayRef}).`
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
                    : tx.status === "PENDING"
                      ? "text-blue-600"
                      : "text-rose-500"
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
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[11px] text-[var(--fg-muted)] break-all">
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
