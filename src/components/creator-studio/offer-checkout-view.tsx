"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { sanitizePaymentLinkUrl } from "@/services/creator-studio/security";
import { resolveActiveBioPage, usePlatformStore } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { useLocalAuth } from "@/lib/client-auth";
import {
  resolveCanonicalCreatorHandle,
  resolveCleanCreatorName,
  resolveCleanOfferDescription,
  resolveStoreByHandle,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import {
  calculateStudioOrderBreakdown,
  formatStudioMoney,
  resolveActiveStudioPlan,
  validateCouponForCheckout,
} from "@/services/creator-studio/pricing";
import type { StudioCoupon } from "@/services/creator-studio/types";
import {
  formatBytesLabel,
  getFileBadgeLabel,
} from "@/services/creator-studio/file-upload";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { CouponCelebrationOverlay } from "@/components/coupon-celebration";
import {
  StudioWordmark,
  VerifiedBlueBadge,
} from "@/components/creator-studio/studio-brand";
import { cn } from "@/lib/utils";
import "@/components/creator-studio/studio.css";

function buildUpcomingSlots(): Array<{ start: string; end: string; label: string }> {
  const slots: Array<{ start: string; end: string; label: string }> = [];
  const base = new Date();
  base.setHours(11, 0, 0, 0);
  for (let d = 1; d <= 3; d += 1) {
    for (const hr of [11, 15, 17]) {
      const start = new Date(base.getTime() + d * 86400_000);
      start.setHours(hr, 0, 0, 0);
      const end = new Date(start.getTime() + 30 * 60_000);
      slots.push({
        start: start.toISOString(),
        end: end.toISOString(),
        label: start.toLocaleString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }
  }
  return slots;
}

export function OfferCheckoutView({
  username,
  slug,
  returnTo = "bio",
}: {
  username: string;
  slug: string;
  returnTo?: "bio" | "store";
}) {
  const router = useRouter();
  const { user } = useLocalAuth();
  const { platform } = usePlatformStore();
  const { state: demoState } = useDemoStore();
  const { studio, hydrated, recordSandboxOrder } = useCreatorStudioStore();

  const normalizedHandle = decodeURIComponent(username).trim().toLowerCase().replace(/^@+/, "");
  const directBio =
    platform.bioPages[username] ??
    platform.bioPages[normalizedHandle] ??
    Object.values(platform.bioPages).find(
      (b) => b.username.trim().toLowerCase() === normalizedHandle
    );

  const store = useMemo(
    () => resolveStoreByHandle(studio, normalizedHandle, directBio?.ownerEmail),
    [studio, normalizedHandle, directBio?.ownerEmail]
  );

  // ALWAYS resolve the creator's primary Bio Page (never fall back to an auto-generated email handle like @sapcodcom!)
  const canonicalBio = useMemo(
    () =>
      directBio ??
      (store?.legacyBioUsername ? platform.bioPages[store.legacyBioUsername] : undefined) ??
      resolveActiveBioPage(platform.bioPages, store?.ownerEmail, normalizedHandle),
    [directBio, store?.legacyBioUsername, store?.ownerEmail, platform.bioPages, normalizedHandle]
  );

  const canonicalHandle = resolveCanonicalCreatorHandle({
    bioUsername: canonicalBio?.username,
    store,
    fallback: normalizedHandle,
  });

  const matchedListing = useMemo(
    () =>
      demoState.listings.find(
        (l) =>
          l.slug.toLowerCase() === canonicalHandle ||
          l.handle.replace(/^@+/, "").toLowerCase() === canonicalHandle ||
          (store?.ownerEmail && l.ownerEmail.toLowerCase() === store.ownerEmail.toLowerCase())
      ),
    [demoState.listings, canonicalHandle, store?.ownerEmail]
  );

  const creatorDisplayName = resolveCleanCreatorName(
    [
      canonicalBio?.displayName,
      matchedListing?.displayName,
      store?.publishedSnapshot?.displayName,
      store?.displayName,
    ],
    canonicalHandle,
    [store?.handle, store?.ownerEmail?.split("@")[0]]
  );

  const creatorIsVerified = Boolean(store?.isVerified || matchedListing?.isVerified);

  const offer = useMemo(
    () =>
      store
        ? studio.offers.find(
            (o) => o.storeId === store.id && o.slug === slug && o.status === "LIVE"
          )
        : undefined,
    [studio.offers, store, slug]
  );

  // Redirect duplicate/alias handles (e.g. /bio/sapcodcom/p/item -> /bio/sanjeev/p/item)
  useEffect(() => {
    if (!hydrated || !store) return;
    if (canonicalHandle && normalizedHandle && canonicalHandle !== normalizedHandle) {
      const base = returnTo === "store" ? "store" : "bio";
      router.replace(`/${base}/${encodeURIComponent(canonicalHandle)}/p/${encodeURIComponent(slug)}`);
    }
  }, [hydrated, store, canonicalHandle, normalizedHandle, returnTo, slug, router]);

  const slots = useMemo(() => buildUpcomingSlots(), []);
  const [selectedSlot, setSelectedSlot] = useState(slots[0]);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [appliedCouponObj, setAppliedCouponObj] = useState<StudioCoupon | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [celebrateCoupon, setCelebrateCoupon] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Auto-prefill for logged-in users (still works seamlessly for guests!)
  useEffect(() => {
    if (user?.displayName && !buyerName) setBuyerName(user.displayName);
    if (user?.email && !buyerEmail) setBuyerEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.displayName, user?.email]);

  const backHref =
    returnTo === "store"
      ? `/store/${encodeURIComponent(canonicalHandle)}`
      : `/bio/${encodeURIComponent(canonicalHandle)}`;
  const backLabel =
    returnTo === "store"
      ? `Back to Store (@${canonicalHandle})`
      : `Back to @${canonicalHandle}`;

  if (!hydrated) {
    return (
      <div className="bio-scope min-h-screen flex items-center justify-center text-sm text-[var(--studio-fg-secondary)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading secure checkout…
      </div>
    );
  }

  if (!store || !offer) {
    return (
      <div className="bio-scope min-h-screen flex flex-col items-center justify-center px-4 text-center space-y-3">
        <h1 className="text-xl font-bold text-[var(--studio-fg)]">Offer not available</h1>
        <p className="text-sm text-[var(--studio-fg-secondary)]">
          This product, course, or service may be paused or removed by the creator.
        </p>
        <Link
          href={backHref}
          className="inline-flex h-10 items-center rounded-xl bg-[var(--studio-accent)] px-4 text-sm font-semibold text-white"
        >
          {backLabel}
        </Link>
      </div>
    );
  }

  const isBooking = offer.type === "BOOKING";
  const isCourse = offer.type === "COURSE";
  const isFree = offer.priceMinor === 0;
  const allowCoupons = offer.allowCoupons !== false && !isFree;
  const currentCheckoutPath = `/${returnTo === "store" ? "store" : "bio"}/${encodeURIComponent(canonicalHandle)}/p/${encodeURIComponent(offer.slug)}`;
  const safeDirectPayLink =
    !isFree && offer.paymentLinkUrl && offer.paymentMode !== "DEGEPE_CHECKOUT"
      ? sanitizePaymentLinkUrl(offer.paymentLinkUrl)
      : null;

  const hasCompare =
    typeof offer.compareAtPriceMinor === "number" && offer.compareAtPriceMinor > offer.priceMinor;
  const discountPct = hasCompare
    ? Math.round(((offer.compareAtPriceMinor! - offer.priceMinor) / offer.compareAtPriceMinor!) * 100)
    : 0;

  const sub = studio.subscriptions[store.ownerEmail.toLowerCase()];
  const plan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", studio.planVersions);

  // Match creator-store coupons OR admin GLOBAL/ALL coupons (respecting STORE category scope)
  const couponResult = appliedCoupon
    ? validateCouponForCheckout(
        offer.priceMinor,
        appliedCouponObj ? [appliedCouponObj, ...studio.coupons] : studio.coupons,
        appliedCoupon,
        { storeId: store.id, planCategory: "STORE" }
      )
    : { valid: false, discountMinor: 0 };

  const breakdown = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: offer.priceMinor,
    discountMinor: couponResult.valid ? couponResult.discountMinor : 0,
    platformFeeBps: plan.platformFeeBps,
    purpose: "STORE_ORDER",
  });

  const finalMinor = breakdown.totalPayableMinor;
  const isFinalFree = finalMinor === 0;
  const itemTypeLabel = isCourse
    ? "Online Course"
    : isBooking
      ? "Service / 1:1 Booking"
      : offer.type === "EVENT"
        ? "Live Event"
        : offer.type === "MEMBERSHIP"
          ? "Membership"
          : "Digital Product";

  const purposeCode = isCourse ? "BIO_COURSE" : "BIO_PRODUCT";

  async function handleApplyCoupon() {
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError("Enter a coupon code to apply.");
      return;
    }

    const localRes = validateCouponForCheckout(
      offer!.priceMinor,
      studio.coupons,
      code,
      { storeId: store!.id, planCategory: "STORE" }
    );
    if (localRes.valid && localRes.coupon) {
      setAppliedCoupon(localRes.coupon.code);
      setAppliedCouponObj(localRes.coupon);
      setCelebrateCoupon(true);
      return;
    }

    // Fallback to live server-side validation for newly created/synced admin coupons
    setCheckingCoupon(true);
    try {
      const resp = await fetch("/api/v1/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          code,
          subtotalMinor: offer!.priceMinor,
          storeId: store!.id,
          planCategory: "STORE",
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          valid?: boolean;
          coupon?: StudioCoupon;
          reason?: string;
        };
        if (data.valid && data.coupon) {
          setAppliedCoupon(data.coupon.code);
          setAppliedCouponObj(data.coupon);
          setCelebrateCoupon(true);
          return;
        }
        if (data.reason && data.reason !== "Coupon code not found.") {
          setCouponError(data.reason);
          setAppliedCoupon(null);
          setAppliedCouponObj(null);
          return;
        }
      }
    } catch {
      // fall through to local error message
    } finally {
      setCheckingCoupon(false);
    }

    setCouponError(localRes.reason ?? "Invalid or expired coupon code.");
    setAppliedCoupon(null);
    setAppliedCouponObj(null);
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setAppliedCouponObj(null);
    setCouponInput("");
    setCouponError(null);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!store || !offer) return;
    setCheckoutError(null);

    const cleanName = buyerName.trim() || buyerEmail.split("@")[0];
    const cleanEmail = buyerEmail.trim().toLowerCase();
    if (!cleanEmail.includes("@")) {
      setCheckoutError("Please enter a valid email address for receipt and access.");
      return;
    }

    if (!isFinalFree && finalMinor < 100 && !safeDirectPayLink) {
      setCheckoutError(
        `Minimum payable amount for online payment is ${formatStudioMoney(100, offer.currency)}. Please remove or change the coupon.`
      );
      return;
    }

    setProcessing(true);
    let rzpOrderId: string | undefined;
    let rzpPaymentId: string | undefined;
    let rzpInvoice: string | undefined;
    let rzpMode: string | undefined;

    const includedItems: string[] = [
      ...(offer.highlights ?? []).slice(0, 5),
      ...(offer.uploadedFiles ?? []).map(
        (f) => `File: ${f.name} (${formatBytesLabel(f.sizeBytes)})`
      ),
      ...(offer.lessons && offer.lessons.length > 0
        ? [`Course curriculum: ${offer.lessons.length} lessons`]
        : []),
    ];

    // Paid order -> launch real Razorpay checkout
    if (!isFinalFree) {
      const rzpRes = await openRazorpayCheckout({
        amountMinor: finalMinor,
        currency: offer.currency || "INR",
        purpose: purposeCode,
        itemTitle: offer.title,
        itemRefId: offer.id,
        subtotalMinor: offer.priceMinor,
        payerName: cleanName,
        payerEmail: cleanEmail,
        payerContact: buyerPhone.trim() || undefined,
        description: `${creatorDisplayName} (@${canonicalHandle}) · ${itemTypeLabel}`,
        metadata: {
          storeId: store.id,
          sellerName: creatorDisplayName,
          sellerHandle: canonicalHandle,
          offerId: offer.id,
          offerSlug: offer.slug,
          returnTo,
          itemDescription: resolveCleanOfferDescription(
            offer.description || offer.subtitle || "",
            creatorDisplayName,
            [store?.handle, store?.ownerEmail?.split("@")[0]]
          ).slice(0, 320),
          accessDuration: offer.accessDuration,
          refundPolicy: offer.refundPolicy,
          fulfillmentNote: offer.fulfillmentNote,
          deliveryUrl: offer.deliveryUrl,
          supportEmail: offer.supportEmail,
          couponCode: appliedCoupon ?? undefined,
          discountLabel:
            breakdown.discountMinor > 0
              ? formatStudioMoney(breakdown.discountMinor, offer.currency)
              : undefined,
          bookingSlotLabel: isBooking ? selectedSlot.label : undefined,
        },
      });

      if (!rzpRes.ok) {
        setProcessing(false);
        if (rzpRes.cancelled) {
          setCheckoutError("Payment window was closed. You were not charged — click Pay securely whenever you're ready.");
          return;
        }

        const failRef = rzpRes.invoiceNumber || `FAIL-${Date.now().toString(36).toUpperCase()}`;
        const amountLabel = formatStudioMoney(finalMinor, offer.currency);

        void fetch("/api/v1/payments/order-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "FAILED",
            to: cleanEmail,
            buyerName: cleanName,
            invoiceNumber: failRef,
            orderId: rzpRes.orderId,
            paymentId: rzpRes.paymentId,
            purpose: purposeCode,
            itemTitle: offer.title,
            itemTypeLabel,
            sellerName: creatorDisplayName,
            sellerHandle: canonicalHandle,
            amountLabel,
            gateway: "RAZORPAY",
            mode: rzpRes.mode,
            reason: rzpRes.error || "Payment could not be completed.",
            retryUrl: currentCheckoutPath,
          }),
        }).catch(() => {});

        const failQs = new URLSearchParams({
          invoice: failRef,
          listing: offer.title,
          platform: itemTypeLabel,
          seller: creatorDisplayName,
          sellerHandle: canonicalHandle,
          offerSlug: offer.slug,
          paidLocal: amountLabel,
          currency: offer.currency,
          gateway: "RAZORPAY",
          email: cleanEmail,
          reason: rzpRes.error || "Payment could not be completed.",
          retryUrl: currentCheckoutPath,
          ...(rzpRes.orderId ? { rzpOrder: rzpRes.orderId } : {}),
          ...(rzpRes.paymentId ? { rzpPayment: rzpRes.paymentId } : {}),
          ...(rzpRes.mode ? { mode: rzpRes.mode } : {}),
        });
        router.push(`/payment/failure?${failQs.toString()}`);
        return;
      }

      rzpOrderId = rzpRes.orderId;
      rzpPaymentId = rzpRes.paymentId;
      rzpInvoice = rzpRes.invoiceNumber;
      rzpMode = rzpRes.mode;
    }

    const { order } = recordSandboxOrder({
      storeId: store.id,
      buyerEmail: cleanEmail,
      buyerName: cleanName,
      offer,
      discountMinor: breakdown.discountMinor,
      couponCode: appliedCoupon ?? undefined,
      slotStart: isBooking ? selectedSlot.start : undefined,
      slotEnd: isBooking ? selectedSlot.end : undefined,
      buyerTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
      marketingOptIn,
      attributionSource: returnTo === "store" ? "dedicated_store" : "dedicated_checkout",
    });

    const invoiceNum = rzpInvoice || order.orderNumber;
    const totalLabel = formatStudioMoney(finalMinor, offer.currency);
    const subtotalLabel = formatStudioMoney(offer.priceMinor, offer.currency);
    const discountLabel =
      breakdown.discountMinor > 0
        ? formatStudioMoney(breakdown.discountMinor, offer.currency)
        : undefined;

    if (isFinalFree) {
      void fetch("/api/v1/payments/order-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "SUCCESS",
          to: cleanEmail,
          buyerName: cleanName,
          invoiceNumber: invoiceNum,
          orderId: order.id,
          purpose: purposeCode,
          itemTitle: offer.title,
          itemTypeLabel,
          itemDescription: resolveCleanOfferDescription(
            offer.description || offer.subtitle,
            creatorDisplayName,
            [store?.handle, store?.ownerEmail?.split("@")[0]]
          ),
          sellerName: creatorDisplayName,
          sellerHandle: canonicalHandle,
          amountLabel: isFree ? "FREE" : `${totalLabel} (100% off)`,
          subtotalLabel,
          discountLabel,
          couponCode: appliedCoupon ?? undefined,
          gateway: isFree ? "FREE" : "COUPON",
          accessDuration: offer.accessDuration,
          refundPolicy: offer.refundPolicy,
          fulfillmentNote: offer.fulfillmentNote,
          deliveryUrl: offer.deliveryUrl,
          includedItems,
          bookingSlotLabel: isBooking ? selectedSlot.label : undefined,
          supportEmail: offer.supportEmail,
        }),
      }).catch(() => {});
    }

    const successQs = new URLSearchParams({
      status: "success",
      kind: isCourse ? "COURSE" : isBooking ? "BOOKING" : "PRODUCT",
      invoice: invoiceNum,
      listing: offer.title,
      platform: itemTypeLabel,
      seller: creatorDisplayName,
      sellerHandle: canonicalHandle,
      offerId: offer.id,
      offerSlug: offer.slug,
      email: cleanEmail,
      name: cleanName,
      subtotal: subtotalLabel,
      local: totalLabel,
      currency: offer.currency,
      gateway: isFinalFree ? (isFree ? "FREE" : "COUPON") : "RAZORPAY",
      ...(appliedCoupon && discountLabel
        ? { coupon: appliedCoupon, discount: discountLabel }
        : {}),
      ...(isBooking ? { slot: selectedSlot.label } : {}),
      ...(rzpOrderId ? { rzpOrder: rzpOrderId } : {}),
      ...(rzpPaymentId ? { rzpPayment: rzpPaymentId } : {}),
      ...(rzpMode ? { mode: rzpMode } : {}),
    });

    router.push(`/payment/success?${successQs.toString()}`);
  }

  return (
    <div className="bio-scope min-h-screen w-full">
      <CouponCelebrationOverlay
        active={celebrateCoupon}
        code={appliedCoupon ?? ""}
        savedLabel={
          appliedCoupon ? formatStudioMoney(breakdown.discountMinor, offer.currency) : ""
        }
        onDone={() => setCelebrateCoupon(false)}
      />

      <div className="mx-auto max-w-[1040px] min-h-screen flex flex-col bg-[var(--studio-bg)] sm:border-x sm:border-[var(--studio-border)]">
        {/* Clean Header */}
        <header className="flex h-[56px] items-center justify-between bg-[var(--studio-surface)] px-4 sm:px-6 border-b border-[var(--studio-border)]">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]"
          >
            <ArrowLeft className="h-4 w-4" /> {backLabel}
          </Link>
          <StudioWordmark href="/" widthPx={98} />
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
            <Lock className="h-3.5 w-3.5" /> Secure Checkout
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* LEFT: Complete Product / Course / Service Summary */}
            <article className="lg:col-span-6 overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] shadow-xs">
              {offer.coverUrl && (
                <div className="relative h-[150px] sm:h-[185px] w-full overflow-hidden bg-[var(--studio-bg)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={offer.coverUrl}
                    alt={offer.title}
                    className="h-full w-full object-cover object-center"
                  />
                  {hasCompare && discountPct > 0 && (
                    <span className="absolute top-3 left-3 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
              )}

              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: "var(--studio-accent)" }}
                  >
                    {isCourse ? <GraduationCap className="h-3 w-3" /> : <ShoppingBag className="h-3 w-3" />}
                    {itemTypeLabel}
                  </span>
                  <Link
                    href={backHref}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--studio-fg-secondary)] hover:text-[var(--studio-accent)]"
                  >
                    {creatorDisplayName}
                    {creatorIsVerified && <VerifiedBlueBadge className="h-3.5 w-3.5" />}
                  </Link>
                  {offer.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      <Sparkles className="h-2.5 w-2.5" /> Featured
                    </span>
                  )}
                </div>

                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--studio-fg)] leading-snug">
                    {offer.title}
                  </h1>
                  {offer.subtitle && (
                    <p className="mt-1 text-sm font-semibold" style={{ color: "var(--studio-accent)" }}>
                      {offer.subtitle}
                    </p>
                  )}
                  {offer.description && (
                    <p className="mt-2 text-xs sm:text-[13px] text-[var(--studio-fg-secondary)] leading-relaxed whitespace-pre-line">
                      {resolveCleanOfferDescription(offer.description, creatorDisplayName, [
                        store?.handle,
                        store?.ownerEmail?.split("@")[0],
                      ])}
                    </p>
                  )}
                </div>

                {offer.highlights && offer.highlights.length > 0 && (
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 space-y-1.5 text-xs">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      What&apos;s Included
                    </p>
                    {offer.highlights.map((h, i) => (
                      <p key={i} className="flex items-start gap-1.5 text-[var(--studio-fg)]">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
                        <span>{h}</span>
                      </p>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5">
                    <p className="text-[9.5px] font-bold uppercase text-[var(--studio-fg-muted)] flex items-center gap-1">
                      <Clock className="h-2.5 w-2.5" /> Access Duration
                    </p>
                    <p className="font-bold text-[var(--studio-fg)] mt-0.5">{offer.accessDuration || "Lifetime access"}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5">
                    <p className="text-[9.5px] font-bold uppercase text-[var(--studio-fg-muted)] flex items-center gap-1">
                      <ShieldCheck className="h-2.5 w-2.5 text-emerald-500" /> License
                    </p>
                    <p className="font-bold text-[var(--studio-fg)] mt-0.5">{offer.licenseType || "Personal Use"}</p>
                  </div>
                  {offer.uploadedFiles && offer.uploadedFiles.length > 0 && (
                    <div className="col-span-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 space-y-1">
                      <p className="text-[9.5px] font-bold uppercase text-[var(--studio-fg-muted)] flex items-center gap-1">
                        <FileText className="h-2.5 w-2.5" /> {offer.uploadedFiles.length} Digital File{offer.uploadedFiles.length === 1 ? "" : "s"} Included
                      </p>
                      {offer.uploadedFiles.map((f) => (
                        <p key={f.id} className="truncate font-semibold text-[var(--studio-fg)]">
                          {getFileBadgeLabel(f.name, f.mimeType)} · {f.name} ({formatBytesLabel(f.sizeBytes)})
                        </p>
                      ))}
                    </div>
                  )}
                  {offer.lessons && offer.lessons.length > 0 && (
                    <div className="col-span-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5">
                      <p className="text-[9.5px] font-bold uppercase text-[var(--studio-fg-muted)] flex items-center gap-1">
                        <BookOpen className="h-2.5 w-2.5" /> {offer.lessons.length} Course Lesson{offer.lessons.length === 1 ? "" : "s"}
                      </p>
                      <p className="mt-0.5 text-[var(--studio-fg-secondary)]">
                        {offer.lessons.slice(0, 4).map((l) => l.title).join(" · ")}
                        {offer.lessons.length > 4 ? ` +${offer.lessons.length - 4} more` : ""}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-[var(--studio-bg)] p-3 text-[11px] text-[var(--studio-fg-secondary)] space-y-1">
                  <p><strong className="text-[var(--studio-fg)]">Delivery:</strong> {offer.fulfillmentNote || "Instant access delivered immediately after checkout."}</p>
                  {offer.refundPolicy && <p><strong className="text-[var(--studio-fg)]">Refunds:</strong> {offer.refundPolicy}</p>}
                  {offer.supportEmail && <p><strong className="text-[var(--studio-fg)]">Support:</strong> {offer.supportEmail}</p>}
                </div>
              </div>
            </article>

            {/* RIGHT: Proper Checkout Form + Coupon + Razorpay Payment */}
            <form
              onSubmit={handleCheckout}
              className="lg:col-span-6 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 sm:p-6 space-y-4 shadow-sm lg:sticky lg:top-6"
            >
              <div className="border-b border-[var(--studio-border)] pb-3">
                <h2 className="text-lg font-extrabold text-[var(--studio-fg)]">
                  {isFinalFree ? "Complete Free Access" : "Complete Your Checkout"}
                </h2>
                <p className="text-xs text-[var(--studio-fg-muted)] mt-0.5">
                  {user
                    ? `Signed in as ${user.email}. Instant confirmation email will be sent.`
                    : "Guest checkout supported — enter your email to receive your receipt & instant access."}
                </p>
              </div>

              {isBooking && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--studio-fg)] flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" style={{ color: "var(--studio-accent)" }} /> Choose a Time Slot
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {slots.slice(0, 6).map((slot) => (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={cn(
                          "h-10 rounded-xl border px-3 text-xs font-semibold cursor-pointer text-left transition-colors",
                          selectedSlot.start === slot.start
                            ? "border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]"
                            : "border-[var(--studio-border)] text-[var(--studio-fg-secondary)] hover:border-[var(--studio-fg-muted)]"
                        )}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[var(--studio-fg-secondary)]">Full Name *</span>
                  <input
                    id="checkout-buyer-name"
                    name="buyerName"
                    required
                    type="text"
                    autoComplete="name"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Rohan Sharma"
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[var(--studio-fg-secondary)]">Phone (Optional)</span>
                  <input
                    id="checkout-buyer-phone"
                    name="buyerPhone"
                    type="tel"
                    autoComplete="tel"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[var(--studio-fg-secondary)]">
                  Email for Receipt &amp; Instant Access *
                </span>
                <input
                  id="checkout-buyer-email"
                  name="buyerEmail"
                  required
                  type="email"
                  autoComplete="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="arjun.sharma@gmail.com"
                  className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                />
              </label>

              {allowCoupons && (
                <div className="rounded-2xl border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-bg)] p-3 space-y-2">
                  <p className="text-[11px] font-bold text-[var(--studio-fg)] flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" style={{ color: "var(--studio-accent)" }} /> Have a Coupon Code?
                  </p>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" />
                        {appliedCoupon} applied · Saved {formatStudioMoney(breakdown.discountMinor, offer.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <X className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        id="checkout-coupon-code"
                        name="couponCode"
                        type="text"
                        aria-label="Coupon code"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleApplyCoupon();
                          }
                        }}
                        placeholder="Enter coupon code"
                        className="h-10 flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs font-mono uppercase outline-none focus:border-[var(--studio-accent)]"
                      />
                      <button
                        type="button"
                        disabled={checkingCoupon}
                        onClick={() => void handleApplyCoupon()}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--studio-accent)] px-4 text-xs font-bold text-[var(--studio-accent)] hover:bg-[var(--studio-accent)] hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {checkingCoupon ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        {checkingCoupon ? "Checking" : "Apply"}
                      </button>
                    </div>
                  )}
                  {couponError && <p className="text-[11px] font-semibold text-rose-600">{couponError}</p>}
                </div>
              )}

              <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-4 text-xs space-y-2">
                {hasCompare && (
                  <div className="flex justify-between text-[var(--studio-fg-muted)]">
                    <span>Original Price (MRP)</span>
                    <span className="line-through tabular-nums">
                      {formatStudioMoney(offer.compareAtPriceMinor!, offer.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--studio-fg-secondary)]">Subtotal</span>
                  <span className="font-bold text-[var(--studio-fg)] tabular-nums">
                    {isFree ? "Free" : formatStudioMoney(breakdown.subtotalMinor, offer.currency)}
                  </span>
                </div>
                {breakdown.discountMinor > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-600">
                    <span>Coupon Discount ({appliedCoupon})</span>
                    <span className="tabular-nums">-{formatStudioMoney(breakdown.discountMinor, offer.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[var(--studio-border)] pt-2.5 text-base font-extrabold text-[var(--studio-fg)]">
                  <span>Total Payable</span>
                  <span className="tabular-nums" style={{ color: "var(--studio-accent)" }}>
                    {isFinalFree ? formatStudioMoney(0, offer.currency, { compact: true }) : formatStudioMoney(finalMinor, offer.currency)}
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-[11px] text-[var(--studio-fg-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 accent-[var(--studio-accent)]"
                />
                <span>Send me updates and new releases from {creatorDisplayName} (optional).</span>
              </label>

              {checkoutError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
                  {checkoutError}
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] text-sm font-extrabold text-white shadow-sm hover:bg-[var(--studio-accent-hover)] disabled:opacity-60 cursor-pointer transition-colors"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isFinalFree ? "Unlocking access…" : "Opening secure payment…"}
                  </>
                ) : isFinalFree ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Complete Order &amp; Get Access
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" /> Pay securely · {formatStudioMoney(finalMinor, offer.currency, { compact: true })}
                  </>
                )}
              </button>

              {safeDirectPayLink?.valid && safeDirectPayLink.url && (
                <a
                  href={safeDirectPayLink.url}
                  target={safeDirectPayLink.kind === "UPI" ? undefined : "_blank"}
                  rel={safeDirectPayLink.kind === "UPI" ? undefined : "noopener noreferrer"}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#059669] bg-[#059669]/10 text-xs font-bold text-[#059669] hover:bg-[#059669] hover:text-white transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  {offer.paymentLinkLabel || (safeDirectPayLink.kind === "UPI" ? "Pay via UPI App" : "Pay via Direct Payment Link")}
                  {" · "}
                  {formatStudioMoney(finalMinor, offer.currency, { compact: true })}
                </a>
              )}

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--studio-fg-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                {isFinalFree
                  ? "No payment required. Instant confirmation email sent."
                  : "256-bit encrypted checkout via Razorpay · Automatic receipt & delivery email."}
              </p>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
