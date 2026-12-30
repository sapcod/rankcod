"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Lock,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { sanitizePaymentLinkUrl } from "@/services/creator-studio/security";
import { usePlatformStore } from "@/lib/platform-store";
import {
  resolveStoreByHandle,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import {
  applyCouponDiscount,
  calculateStudioOrderBreakdown,
  formatStudioMoney,
  resolveActiveStudioPlan,
} from "@/services/creator-studio/pricing";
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

export default function OfferCheckoutPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = use(params);
  const { platform } = usePlatformStore();
  const { studio, hydrated, recordSandboxOrder } = useCreatorStudioStore();

  const normalizedHandle = decodeURIComponent(username).trim().toLowerCase().replace(/^@+/, "");
  const bioOwnerEmail =
    platform.bioPages[username]?.ownerEmail ??
    platform.bioPages[normalizedHandle]?.ownerEmail ??
    Object.values(platform.bioPages).find(
      (b) => b.username.trim().toLowerCase() === normalizedHandle
    )?.ownerEmail;

  const store = useMemo(
    () => resolveStoreByHandle(studio, normalizedHandle, bioOwnerEmail),
    [studio, normalizedHandle, bioOwnerEmail]
  );
  const offer = useMemo(
    () =>
      store
        ? studio.offers.find(
            (o) => o.storeId === store.id && o.slug === slug && o.status === "LIVE"
          )
        : undefined,
    [studio.offers, store, slug]
  );

  const slots = useMemo(() => buildUpcomingSlots(), []);
  const [selectedSlot, setSelectedSlot] = useState(slots[0]);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [receipt, setReceipt] = useState<{
    orderNumber: string;
    totalMinor: number;
    offerTitle: string;
    offerType: string;
    slotLabel?: string;
    downloadTokenUrl?: string;
  } | null>(null);

  if (!hydrated) {
    return (
      <div className="bio-scope min-h-screen flex items-center justify-center text-sm text-[var(--studio-fg-secondary)]">
        Loading offer…
      </div>
    );
  }

  if (!store || !offer) {
    return (
      <div className="bio-scope min-h-screen flex flex-col items-center justify-center px-4 text-center space-y-3">
        <h1 className="text-xl font-bold text-[var(--studio-fg)]">Offer not available</h1>
        <p className="text-sm text-[var(--studio-fg-secondary)]">
          This product may be paused or removed by the creator.
        </p>
        <Link
          href={`/bio/${encodeURIComponent(username)}`}
          className="inline-flex h-10 items-center rounded-xl bg-[var(--studio-accent)] px-4 text-sm font-semibold text-white"
        >
          Back to store
        </Link>
      </div>
    );
  }

  const isBooking = offer.type === "BOOKING";
  const isFree = offer.priceMinor === 0;
  const safeDirectPayLink =
    !isFree && offer.paymentLinkUrl && offer.paymentMode !== "DEGEPE_CHECKOUT"
      ? sanitizePaymentLinkUrl(offer.paymentLinkUrl)
      : null;
  const sub = studio.subscriptions[store.ownerEmail.toLowerCase()];
  const plan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", studio.planVersions);

  const activeCouponObj = appliedCoupon
    ? studio.coupons.find(
        (c) => c.storeId === store.id && c.code.toUpperCase() === appliedCoupon.toUpperCase()
      )
    : undefined;
  const couponResult = activeCouponObj
    ? applyCouponDiscount(offer.priceMinor, activeCouponObj)
    : { valid: false, discountMinor: 0 };

  const breakdown = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: offer.priceMinor,
    discountMinor: couponResult.valid ? couponResult.discountMinor : 0,
    platformFeeBps: plan.platformFeeBps,
    purpose: "STORE_ORDER",
  });

  function handleApplyCoupon() {
    setCouponError(null);
    const match = studio.coupons.find(
      (c) => c.storeId === store!.id && c.code.toUpperCase() === couponInput.trim().toUpperCase()
    );
    const res = applyCouponDiscount(offer!.priceMinor, match);
    if (!res.valid) {
      setCouponError(res.reason ?? "Invalid coupon.");
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(match!.code);
  }

  function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!store || !offer || !buyerEmail.trim()) return;
    const { order } = recordSandboxOrder({
      storeId: store.id,
      buyerEmail: buyerEmail.trim(),
      buyerName: buyerName.trim() || buyerEmail.split("@")[0],
      offer,
      discountMinor: breakdown.discountMinor,
      couponCode: appliedCoupon ?? undefined,
      slotStart: isBooking ? selectedSlot.start : undefined,
      slotEnd: isBooking ? selectedSlot.end : undefined,
      buyerTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
      marketingOptIn,
      attributionSource: "direct_offer",
    });

    setReceipt({
      orderNumber: order.orderNumber,
      totalMinor: order.totalPayableMinor,
      offerTitle: offer.title,
      offerType: offer.type,
      slotLabel: isBooking ? selectedSlot.label : undefined,
    });
  }

  return (
    <div className="bio-scope min-h-screen w-full">
      <div className="mx-auto max-w-[490px] min-h-screen flex flex-col bg-[var(--studio-bg)]">
        <header className="flex h-[56px] items-center justify-between bg-[var(--studio-surface)] px-4 border-b border-[var(--studio-border)]">
          <Link
            href={`/bio/${store.handle}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <StudioWordmark href="/" widthPx={96} />
        </header>

        <main className="flex-1 p-4 space-y-4">
          {receipt ? (
            <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--studio-live-bg)] text-[var(--studio-live-fg)]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-[var(--studio-fg)]">
                  {receipt.totalMinor === 0 ? "You got it!" : "Sandbox order confirmed"}
                </h1>
                <p className="text-xs text-[var(--studio-fg-secondary)]">
                  Receipt {receipt.orderNumber} · {receipt.offerTitle}
                </p>
              </div>
              {receipt.slotLabel && (
                <p className="rounded-xl bg-[var(--studio-bg)] p-3 text-sm font-semibold text-[var(--studio-fg)] flex items-center justify-center gap-2">
                  <Calendar className="h-4 w-4 text-[var(--studio-accent)]" /> {receipt.slotLabel}
                </p>
              )}
              <div className="flex flex-col gap-2">
                <Link
                  href={`/me/purchases?email=${encodeURIComponent(buyerEmail)}`}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)]"
                >
                  <Download className="h-4 w-4" /> Open in My Purchases
                </Link>
                <Link
                  href={`/bio/${store.handle}`}
                  className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[var(--studio-border)] text-xs font-semibold text-[var(--studio-fg)]"
                >
                  Back to {store.displayName}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <article className="overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
                {offer.coverUrl && (
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--studio-bg)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={offer.coverUrl} alt={offer.title} className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--studio-fg-secondary)]">
                    <span>{store.displayName}</span>
                    {store.isVerified && <VerifiedBlueBadge className="h-3.5 w-3.5" />}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-[var(--studio-fg)]">
                    {offer.title}
                  </h1>
                  <p className="text-sm font-medium text-[var(--studio-accent)]">{offer.subtitle}</p>
                  <p className="text-sm text-[var(--studio-fg-secondary)] leading-relaxed">
                    {offer.description}
                  </p>

                  <div className="mt-2 rounded-xl bg-[var(--studio-bg)] p-3 text-xs text-[var(--studio-fg-secondary)] space-y-1">
                    <p><strong className="text-[var(--studio-fg)]">What you get:</strong> {offer.fulfillmentNote}</p>
                    <p><strong className="text-[var(--studio-fg)]">Access:</strong> {offer.accessDuration}</p>
                    <p><strong className="text-[var(--studio-fg)]">Refunds:</strong> {offer.refundPolicy}</p>
                  </div>
                </div>
              </article>

              <form onSubmit={handleCheckout} className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4 space-y-4">
                <h2 className="text-base font-bold text-[var(--studio-fg)]">
                  {isFree ? "Get instant access" : "Order summary (Sandbox)"}
                </h2>

                {isBooking && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--studio-fg-secondary)] flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[var(--studio-accent)]" /> Choose a time slot (30 min)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {slots.slice(0, 6).map((slot) => (
                        <button
                          key={slot.start}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={cn(
                            "h-10 rounded-xl border px-3 text-xs font-semibold cursor-pointer text-left",
                            selectedSlot.start === slot.start
                              ? "border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]"
                              : "border-[var(--studio-border)] text-[var(--studio-fg-secondary)]"
                          )}
                        >
                          {slot.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Your name</span>
                  <input
                    id="checkout-buyer-name"
                    name="buyerName"
                    required
                    type="text"
                    autoComplete="name"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Rohan Sharma"
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Email for receipt &amp; access</span>
                  <input
                    id="checkout-buyer-email"
                    name="buyerEmail"
                    required
                    type="email"
                    autoComplete="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                  />
                </label>

                {!isFree && (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        id="checkout-coupon-code"
                        name="couponCode"
                        type="text"
                        aria-label="Coupon code"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon code (try WELCOME10)"
                        className="h-10 flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs outline-none focus:border-[var(--studio-accent)]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="h-10 rounded-xl border border-[var(--studio-border)] px-3.5 text-xs font-semibold text-[var(--studio-fg)] hover:border-[var(--studio-accent)] cursor-pointer inline-flex items-center gap-1"
                      >
                        <Tag className="h-3 w-3" /> Apply
                      </button>
                    </div>
                    {couponError && <p className="text-[11px] text-rose-600">{couponError}</p>}
                    {appliedCoupon && (
                      <p className="text-[11px] font-semibold text-[#15803D]">
                        ✓ Coupon {appliedCoupon} applied (-{formatStudioMoney(breakdown.discountMinor, offer.currency)})
                      </p>
                    )}
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-[var(--studio-fg-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                    className="mt-0.5 accent-[#EB5000]"
                  />
                  <span>Optional: Send me occasional updates and new releases from {store.displayName}.</span>
                </label>

                <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[var(--studio-fg-secondary)]">Subtotal</span>
                    <span className="font-semibold tabular-nums">{isFree ? "Free" : formatStudioMoney(breakdown.subtotalMinor, offer.currency)}</span>
                  </div>
                  {breakdown.discountMinor > 0 && (
                    <div className="flex justify-between text-[#15803D]">
                      <span>Discount</span>
                      <span className="tabular-nums">-{formatStudioMoney(breakdown.discountMinor, offer.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[var(--studio-border)] pt-1.5 text-sm font-bold text-[var(--studio-fg)]">
                    <span>Total due</span>
                    <span className="tabular-nums">{isFree ? "₹0" : formatStudioMoney(breakdown.totalPayableMinor, offer.currency)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] text-sm font-bold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
                >
                  {isFree ? (
                    "Get free download"
                  ) : (
                    <>
                      <Lock className="h-4 w-4" /> Complete sandbox order · {formatStudioMoney(breakdown.totalPayableMinor, offer.currency, { compact: true })}
                    </>
                  )}
                </button>

                {safeDirectPayLink?.valid && safeDirectPayLink.url && (
                  <a
                    href={safeDirectPayLink.url}
                    target={safeDirectPayLink.kind === "UPI" ? undefined : "_blank"}
                    rel={safeDirectPayLink.kind === "UPI" ? undefined : "noopener noreferrer"}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#059669] bg-[#059669]/10 text-sm font-bold text-[#059669] hover:bg-[#059669] hover:text-white transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {offer.paymentLinkLabel || (safeDirectPayLink.kind === "UPI" ? "Pay via UPI App" : "Pay via Direct Payment Link")}
                    {" · "}
                    {formatStudioMoney(breakdown.totalPayableMinor, offer.currency, { compact: true })}
                  </a>
                )}

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--studio-fg-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                  {isFree ? "No card required." : "Sandbox mode — no real money is charged."}
                </p>
              </form>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
