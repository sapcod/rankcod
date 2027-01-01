"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  XCircle,
  RotateCcw,
  ShieldAlert,
  ArrowLeft,
  HelpCircle,
  Mail,
} from "lucide-react";

function safeRelativeRetry(raw: string | null): string {
  if (!raw) return "/checkout";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/checkout";
}

function PaymentFailureContent() {
  const sp = useSearchParams();
  const invoice = sp.get("invoice") || "";
  const itemTitle = sp.get("listing") || "Your Order";
  const itemType = sp.get("platform") || "Online Purchase";
  const sellerName = sp.get("seller") || "";
  const sellerHandle = sp.get("sellerHandle") || "";
  const paidLocal = sp.get("paidLocal") || (sp.get("paidUsd") ? `$${sp.get("paidUsd")}` : "");
  const gateway = sp.get("gateway") || "RAZORPAY";
  const mode = sp.get("mode") || "";
  const rzpOrderId = sp.get("rzpOrder") || "";
  const rzpPaymentId = sp.get("rzpPayment") || "";
  const buyerEmail = sp.get("email") || "";
  const reason = sp.get("reason") || "Your payment could not be completed or was declined by your bank/payment provider.";
  const retryUrl = safeRelativeRetry(sp.get("retryUrl"));

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:py-14 sm:px-6">
      <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        {/* Top Failure Banner */}
        <div className="bg-rose-500/10 border-b border-rose-500/20 px-6 py-8 text-center space-y-3">
          <div className="flex justify-center pb-1">
            <Link href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/degepe-logo-uploaded.png" alt="DEGEPE" className="h-8 sm:h-9 w-auto object-contain" />
            </Link>
          </div>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md">
            <XCircle className="h-8 w-8" />
          </div>
          <span className="inline-block rounded-full bg-rose-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            Payment Failed · Not Charged
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Payment Failed
          </h1>
          <p className="text-xs sm:text-sm text-[var(--fg-muted)] max-w-md mx-auto">
            {reason}
          </p>
          {buyerEmail && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-white/80 dark:bg-black/20 px-3.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-200">
              <Mail className="h-3.5 w-3.5" />
              Failure notice &amp; retry link sent to <strong>{buyerEmail}</strong>
            </div>
          )}
        </div>

        {/* Attempted Order Details */}
        <div className="p-6 sm:p-8 space-y-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-2.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] border-b border-[var(--border)] pb-2">
              Transaction Details
            </p>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Item</span>
              <strong className="text-[var(--fg)] text-right">{itemTitle}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Category</span>
              <strong className="text-[var(--fg)]">{itemType}</strong>
            </div>
            {sellerName && (
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Creator / Seller</span>
                <strong className="text-[var(--fg)]">
                  {sellerName}{sellerHandle ? ` (@${sellerHandle})` : ""}
                </strong>
              </div>
            )}
            {paidLocal && (
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Attempted Amount</span>
                <strong className="tabular-nums text-rose-600">{paidLocal}</strong>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Payment Gateway</span>
              <strong className="text-[var(--fg)]">{gateway}{mode ? ` (${mode})` : ""}</strong>
            </div>
            {invoice && (
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Reference #</span>
                <strong className="font-mono text-[var(--fg)]">{invoice}</strong>
              </div>
            )}
            {rzpOrderId && (
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Order ID</span>
                <strong className="font-mono text-[var(--fg)]">{rzpOrderId}</strong>
              </div>
            )}
            {rzpPaymentId && (
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Payment ID</span>
                <strong className="font-mono text-[var(--fg)]">{rzpPaymentId}</strong>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>No money was permanently charged.</strong> If your bank, card, or UPI app deducted an amount, it is automatically reversed within 5–7 business days.
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link
              href={retryUrl}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <RotateCcw className="h-4 w-4" /> Retry Payment
            </Link>
            <Link
              href={sellerHandle ? `/bio/${encodeURIComponent(sellerHandle)}` : "/"}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              <ArrowLeft className="h-4 w-4" /> Back to {sellerName || "Home"}
            </Link>
          </div>

          <div className="text-center pt-1">
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <HelpCircle className="h-3.5 w-3.5" /> Still having trouble? Contact Support →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailurePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-[var(--fg-muted)]">Loading payment status…</div>}>
      <PaymentFailureContent />
    </Suspense>
  );
}
