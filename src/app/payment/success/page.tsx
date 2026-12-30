"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Trophy,
  LayoutDashboard,
  Sparkles,
  Download,
  ShieldCheck,
  Receipt,
  Mail,
  ExternalLink,
  BookOpen,
  Calendar,
  ShoppingBag,
  GraduationCap,
  XCircle,
  RotateCcw,
  FileText,
  ArrowLeft,
} from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import {
  formatBytesLabel,
  getFileBadgeLabel,
  triggerFileDownload,
} from "@/services/creator-studio/file-upload";
import { sanitizeSafeExternalUrl } from "@/services/creator-studio/security";

interface ServerOrderTx {
  invoiceNumber: string;
  purpose: string;
  mode: string;
  status: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amountMinor: number;
  subtotalMinor: number;
  taxMinor: number;
  feeMinor: number;
  currency: string;
  itemTitle: string;
  itemRefId: string | null;
  payerName: string | null;
  payerEmail: string;
  metadata: Record<string, unknown> | null;
  paidAt: string | null;
  createdAt: string;
}

function safeRelativeRetry(raw: string | null): string {
  if (!raw) return "/checkout";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/checkout";
}

function formatMoney(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(minor / 100);
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`;
  }
}

function PaymentSuccessContent() {
  const sp = useSearchParams();
  const { studio } = useCreatorStudioStore();

  const statusParam = (sp.get("status") || "success").toLowerCase();
  const isPending = sp.get("pending") === "1";
  const invoice = sp.get("invoice") || "";

  const [serverTx, setServerTx] = useState<ServerOrderTx | null>(null);

  useEffect(() => {
    if (!invoice || invoice.startsWith("DG-2026-DEMO") || invoice.startsWith("CR-2026")) return;
    let active = true;
    fetch(`/api/v1/payments/order-details?invoice=${encodeURIComponent(invoice)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; transaction?: ServerOrderTx | null } | null) => {
        if (active && data?.ok && data.transaction) setServerTx(data.transaction);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [invoice]);

  const isFailed = statusParam === "failed" || serverTx?.status === "FAILED";

  const purpose = serverTx?.purpose || "";
  const kindParam = (sp.get("kind") || "").toUpperCase();
  const isStorePurchase =
    kindParam === "PRODUCT" ||
    kindParam === "COURSE" ||
    kindParam === "BOOKING" ||
    purpose === "BIO_PRODUCT" ||
    purpose === "BIO_COURSE";

  const offerId = sp.get("offerId") || serverTx?.itemRefId || "";
  const offerSlug = sp.get("offerSlug") || (typeof serverTx?.metadata?.offerSlug === "string" ? serverTx.metadata.offerSlug : "");
  const sellerHandle = sp.get("sellerHandle") || (typeof serverTx?.metadata?.sellerHandle === "string" ? serverTx.metadata.sellerHandle : "");

  const matchedOffer = useMemo(() => {
    if (offerId) {
      const byId = studio.offers.find((o) => o.id === offerId);
      if (byId) return byId;
    }
    if (offerSlug) {
      const bySlug = studio.offers.find((o) => o.slug === offerSlug);
      if (bySlug) return bySlug;
    }
    return undefined;
  }, [studio.offers, offerId, offerSlug]);

  const matchedStore = useMemo(() => {
    if (matchedOffer) return studio.stores[matchedOffer.storeId];
    if (sellerHandle) {
      return Object.values(studio.stores).find(
        (s) => s.handle.toLowerCase() === sellerHandle.toLowerCase()
      );
    }
    return undefined;
  }, [matchedOffer, studio.stores, sellerHandle]);

  const itemTitle =
    sp.get("listing") || serverTx?.itemTitle || matchedOffer?.title || "Your Order";
  const itemTypeLabel =
    sp.get("platform") ||
    (kindParam === "COURSE" || purpose === "BIO_COURSE"
      ? "Online Course"
      : kindParam === "BOOKING"
        ? "Service / 1:1 Booking"
        : kindParam === "PRODUCT" || purpose === "BIO_PRODUCT"
          ? "Digital Product"
          : "Promotional Order");
  const arena = (sp.get("arena") || (typeof serverTx?.metadata?.arena === "string" ? serverTx.metadata.arena : "QUARTERLY")).replace("_", "-");
  const bid = sp.get("bid") || "";
  const paidUsd = sp.get("paidUsd") || "";
  const currency = sp.get("currency") || serverTx?.currency || matchedOffer?.currency || "INR";
  const localLabel =
    sp.get("local") ||
    (serverTx ? formatMoney(serverTx.amountMinor, serverTx.currency) : paidUsd ? `$${paidUsd}` : "Paid");
  const subtotalLabel =
    sp.get("subtotal") ||
    (serverTx && serverTx.subtotalMinor > 0 ? formatMoney(serverTx.subtotalMinor, serverTx.currency) : "");
  const couponCode =
    sp.get("coupon") || (typeof serverTx?.metadata?.couponCode === "string" ? serverTx.metadata.couponCode : "");
  const discountLabel =
    sp.get("discount") || (typeof serverTx?.metadata?.discountLabel === "string" ? serverTx.metadata.discountLabel : "");
  const gateway = sp.get("gateway") || (serverTx ? "RAZORPAY" : "STRIPE");
  const mode = sp.get("mode") || serverTx?.mode || "";
  const buyerEmail = sp.get("email") || serverTx?.payerEmail || "";
  const buyerName = sp.get("name") || serverTx?.payerName || "";
  const rzpOrderId = sp.get("rzpOrder") || serverTx?.razorpayOrderId || "";
  const rzpPaymentId = sp.get("rzpPayment") || serverTx?.razorpayPaymentId || "";
  const bookingSlot =
    sp.get("slot") || (typeof serverTx?.metadata?.bookingSlotLabel === "string" ? serverTx.metadata.bookingSlotLabel : "");
  const sellerName =
    sp.get("seller") ||
    matchedStore?.displayName ||
    (typeof serverTx?.metadata?.sellerName === "string" ? serverTx.metadata.sellerName : "");
  const supportEmail =
    matchedOffer?.supportEmail ||
    (typeof serverTx?.metadata?.supportEmail === "string" ? serverTx.metadata.supportEmail : "support@degepe.com");
  const rawDeliveryUrl =
    matchedOffer?.deliveryUrl ||
    (typeof serverTx?.metadata?.deliveryUrl === "string" ? serverTx.metadata.deliveryUrl : "");
  const safeDeliveryUrl = rawDeliveryUrl ? sanitizeSafeExternalUrl(rawDeliveryUrl) : null;
  const failReason = sp.get("reason") || "The payment could not be completed.";
  const retryUrl = safeRelativeRetry(
    sp.get("retryUrl") ||
      (sellerHandle && offerSlug ? `/bio/${encodeURIComponent(sellerHandle)}/p/${encodeURIComponent(offerSlug)}` : "/checkout")
  );

  // If status=failed was passed to /payment/success or /payment/thanks
  if (isFailed) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
          <div className="bg-rose-500/10 border-b border-rose-500/20 px-6 py-8 text-center space-y-3">
            <div className="flex justify-center pb-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/degepe-logo-uploaded.png" alt="DEGEPE" className="h-8 w-auto object-contain" />
            </div>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md">
              <XCircle className="h-8 w-8" />
            </div>
            <span className="inline-block rounded-full bg-rose-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Payment Failed
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
              Payment Could Not Be Completed
            </h1>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)] max-w-md mx-auto">
              {failReason} Your account has not been permanently charged. If any amount was debited, it auto-refunds within 5–7 business days.
            </p>
          </div>
          <div className="p-6 sm:p-8 space-y-5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs space-y-2">
              {invoice && (
                <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Reference #</span><strong className="font-mono text-[var(--fg)]">{invoice}</strong></div>
              )}
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Item</span><strong className="text-[var(--fg)] text-right">{itemTitle}</strong></div>
              <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Attempted Amount</span><strong className="text-rose-600">{localLabel}</strong></div>
              {rzpOrderId && <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Order ID</span><strong className="font-mono text-[var(--fg)]">{rzpOrderId}</strong></div>}
              {buyerEmail && <div className="flex justify-between"><span className="text-[var(--fg-muted)]">Email</span><strong className="text-[var(--fg)]">{buyerEmail}</strong></div>}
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
                href="/contact"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--fg)]"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:py-14 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        {/* Top Accent Banner with Official Company Logo */}
        <div
          className={
            isPending
              ? "bg-amber-500/10 border-b border-amber-500/25 px-6 py-7 text-center space-y-3"
              : "bg-emerald-500/10 border-b border-emerald-500/20 px-6 py-7 text-center space-y-3"
          }
        >
          <div className="flex justify-center pb-1">
            <Link href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/degepe-logo-uploaded.png" alt="DEGEPE" className="h-8 sm:h-9 w-auto object-contain" />
            </Link>
          </div>
          <div
            className={
              isPending
                ? "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md"
                : "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#10B981] text-white shadow-md"
            }
          >
            {isPending ? <Clock className="h-8 w-8" /> : <CheckCircle2 className="h-8 w-8" />}
          </div>
          <span
            className={
              isPending
                ? "inline-block rounded-full bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300"
                : "inline-block rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#10B981]"
            }
          >
            {isPending
              ? "Pending Admin Approval · Not Live Yet"
              : isStorePurchase
                ? "Payment Confirmed · Order Ready"
                : "Payment Confirmed · Verified Ledger Credit"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            {isPending
              ? "Payment Request Submitted!"
              : isStorePurchase
                ? "Thank You for Your Purchase!"
                : "You're Live on the Leaderboard!"}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--fg-muted)] max-w-lg mx-auto">
            {isPending ? (
              <>
                Our admin team will verify your payment before activating your{" "}
                <strong className="text-[var(--fg)]">{arena}</strong> rank. You&apos;ll receive an email confirmation once approved.
              </>
            ) : isStorePurchase ? (
              <>
                Your order for <strong className="text-[var(--fg)]">{itemTitle}</strong> is confirmed! All details, access links, and your tax invoice are ready below.
              </>
            ) : (
              <>
                Your promotional contribution has been confirmed for the{" "}
                <strong className="text-[var(--fg)]">{arena}</strong> leaderboard arena.
              </>
            )}
          </p>

          {buyerEmail && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-white/80 dark:bg-black/20 px-3.5 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
              <Mail className="h-3.5 w-3.5" />
              Receipt &amp; full details sent to <strong>{buyerEmail}</strong>
            </div>
          )}
        </div>

        {/* Full Order + Product/Service Delivery Details */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Instant Access / Downloads / Course / Booking Card */}
          {isStorePurchase && !isPending && (
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
                  {kindParam === "COURSE" || purpose === "BIO_COURSE" ? (
                    <GraduationCap className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <ShoppingBag className="h-4 w-4 text-emerald-600" />
                  )}
                  Your Product / Service Access
                </h2>
                {matchedOffer?.accessDuration && (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {matchedOffer.accessDuration}
                  </span>
                )}
              </div>

              {matchedOffer?.description && (
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  {matchedOffer.description}
                </p>
              )}

              {bookingSlot && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-bold text-[var(--fg)]">
                  <Calendar className="h-4 w-4" style={{ color: "var(--accent)" }} />
                  Booked Slot: {bookingSlot}
                </div>
              )}

              {matchedOffer?.uploadedFiles && matchedOffer.uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" /> Instant Downloads Ready ({matchedOffer.uploadedFiles.length})
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {matchedOffer.uploadedFiles.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => triggerFileDownload(f)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-bold text-[var(--fg)] hover:border-emerald-500 cursor-pointer transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Download className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span className="truncate">{getFileBadgeLabel(f.name, f.mimeType)} · {f.name}</span>
                        </span>
                        <span className="text-[10px] text-[var(--fg-muted)] shrink-0 tabular-nums">
                          {formatBytesLabel(f.sizeBytes)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {safeDeliveryUrl?.valid && safeDeliveryUrl.url && (
                <a
                  href={safeDeliveryUrl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" /> Open Delivery / Course Access Link
                </a>
              )}

              {matchedOffer?.lessons && matchedOffer.lessons.length > 0 && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-1.5 text-xs">
                  <p className="font-bold text-[var(--fg)] flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                    Unlocked Course Curriculum ({matchedOffer.lessons.length} lessons)
                  </p>
                  <div className="grid sm:grid-cols-2 gap-1 pt-0.5 text-[11px] text-[var(--fg-muted)]">
                    {matchedOffer.lessons.map((l, idx) => (
                      <p key={l.id} className="truncate">
                        {idx + 1}. {l.title} {l.durationLabel ? `(${l.durationLabel})` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {matchedOffer?.fulfillmentNote && (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  <strong className="text-[var(--fg)]">Access Note:</strong> {matchedOffer.fulfillmentNote}
                </p>
              )}
              {matchedOffer?.refundPolicy && (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  <strong className="text-[var(--fg)]">Refund Policy:</strong> {matchedOffer.refundPolicy}
                </p>
              )}
            </div>
          )}

          {/* Complete Digital Receipt */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <Receipt className="h-3.5 w-3.5" /> Order Receipt &amp; Payment Info
              </span>
              <span className="font-mono font-bold text-[var(--fg)]">{invoice || "CONFIRMED"}</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Item</span>
                <strong className="text-[var(--fg)] text-right">{itemTitle}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Category</span>
                <strong className="text-[var(--fg)] text-right">{itemTypeLabel}</strong>
              </div>
              {sellerName && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Creator / Seller</span>
                  <strong className="text-[var(--fg)] text-right">
                    {sellerName}{sellerHandle ? ` (@${sellerHandle})` : ""}
                  </strong>
                </div>
              )}
              {!isStorePurchase && bid && (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--fg-muted)]">Competition Arena</span>
                    <strong className="text-[var(--fg)]">{arena}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--fg-muted)]">New Confirmed Bid</span>
                    <strong className="tabular-nums" style={{ color: "var(--accent)" }}>${bid}.00 USD</strong>
                  </div>
                </>
              )}
              {buyerName && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Customer Name</span>
                  <strong className="text-[var(--fg)] text-right">{buyerName}</strong>
                </div>
              )}
              {buyerEmail && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Email</span>
                  <strong className="text-[var(--fg)] text-right truncate max-w-[200px]">{buyerEmail}</strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Payment Gateway</span>
                <strong className="text-[var(--fg)]">{gateway}{mode ? ` (${mode})` : ""}</strong>
              </div>
              {rzpPaymentId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Payment ID</span>
                  <strong className="font-mono text-[var(--fg)] text-right">{rzpPaymentId}</strong>
                </div>
              )}
              {rzpOrderId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Order ID</span>
                  <strong className="font-mono text-[var(--fg)] text-right">{rzpOrderId}</strong>
                </div>
              )}
              {subtotalLabel && (
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">Subtotal</span>
                  <strong className="tabular-nums text-[var(--fg)]">{subtotalLabel}</strong>
                </div>
              )}
              {couponCode && discountLabel && (
                <div className="flex justify-between gap-2 text-emerald-600">
                  <span>Coupon ({couponCode})</span>
                  <strong className="tabular-nums">-{discountLabel}</strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-muted)]">Support</span>
                <a href={`mailto:${supportEmail}`} className="font-semibold underline text-[var(--fg)]">
                  {supportEmail}
                </a>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[var(--border)]">
              <span className="text-sm font-bold text-[var(--fg)]">
                {isPending ? "Total Submitted (Pending)" : "Total Paid"}
              </span>
              <strong
                className={
                  isPending
                    ? "text-lg tabular-nums text-amber-600"
                    : "text-lg tabular-nums text-[#10B981]"
                }
              >
                {localLabel}
                {paidUsd && currency !== "USD" && (
                  <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">(≈ ${paidUsd} USD)</span>
                )}
              </strong>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {isStorePurchase ? (
              <>
                <Link
                  href={`/me/purchases${buyerEmail ? `?email=${encodeURIComponent(buyerEmail)}` : ""}`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Download className="h-4 w-4" /> Open My Purchases
                </Link>
                <Link
                  href={sellerHandle ? `/bio/${encodeURIComponent(sellerHandle)}` : "/"}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to {sellerName || "Store"}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Trophy className="h-4 w-4" /> View Live Leaderboard
                </Link>
                <Link
                  href="/dashboard?tab=transactions"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard &amp; History
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[var(--fg-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)] hover:underline cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Print / Save Receipt PDF
              </button>
              {invoice && (
                <Link
                  href={`/invoice/${encodeURIComponent(invoice)}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#EB5000] hover:underline"
                >
                  <Receipt className="h-3.5 w-3.5" /> Open Tax Invoice →
                </Link>
              )}
            </div>
            <Link href="/dashboard/plans" className="inline-flex items-center gap-1 font-semibold hover:underline" style={{ color: "var(--accent)" }}>
              <Sparkles className="h-3.5 w-3.5" /> Explore Plans →
            </Link>
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-[var(--surface-muted)]/60 p-3 text-[11px] text-[var(--fg-muted)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
            Keep your invoice number ({invoice || "saved in your email"}) handy for support or future access recovery at any time via My Purchases.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1200px] px-4 py-20 text-center text-sm text-[var(--fg-muted)]">Loading your order receipt…</div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
