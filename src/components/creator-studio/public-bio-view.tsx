"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Share,
  Mail,
  Briefcase,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  HelpCircle,
  Lock,
  ShieldCheck,
  ShoppingBag,
  GraduationCap,
  X,
  Download,
  Globe,
  Link2,
  MousePointerClick,
  User,
  LayoutGrid,
} from "lucide-react";
import { SocialLinkAvatar } from "@/components/creator-media";
import {
  applyCouponDiscount,
  formatStudioMoney,
} from "@/services/creator-studio/pricing";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { CouponCelebrationOverlay } from "@/components/coupon-celebration";
import {
  formatBytesLabel,
  getFileBadgeLabel,
  triggerFileDownload,
} from "@/services/creator-studio/file-upload";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import {
  sanitizePaymentLinkUrl,
  sanitizeSafeExternalUrl,
} from "@/services/creator-studio/security";
import type {
  StudioOffer,
  StudioPageRevision,
  StudioStore,
} from "@/services/creator-studio/types";
import {
  InstagramOutlineIcon,
  StudioWordmark,
  VerifiedBlueBadge,
  XOutlineIcon,
  YoutubeOutlineIcon,
} from "./studio-brand";
import { cn } from "@/lib/utils";
import "./studio.css";

function getOfferCtaLabel(offer: StudioOffer): string {
  if (offer.priceMinor === 0) return "Get free";
  const price = formatStudioMoney(offer.priceMinor, offer.currency, { compact: true });
  return offer.type === "COURSE" ? `Enroll ${price}` : `Buy ${price}`;
}

export interface PublicBioSocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  avatarUrl?: string;
  clicks: number;
}

/**
 * Unified Public Creator Bio + Store + Inline Checkout Sheet.
 * Default "All" view (when both links and offers exist) shows Social Channels
 * and Digital Products & Courses on ONE scrollable page — with quick filter
 * tabs for "Bio & Links" and "Store".
 */
export function StudioPublicBioView({
  store,
  snapshot,
  offers,
  legacyLinks = [],
  defaultTab,
  isOwner = false,
  initialBuySlug,
  onOfferClick,
  onLegacyLinkClick,
  onQuickCheckout,
}: {
  store: StudioStore;
  snapshot: StudioPageRevision;
  offers: StudioOffer[];
  legacyLinks?: PublicBioSocialLink[];
  defaultTab?: "all" | "bio" | "store";
  isOwner?: boolean;
  initialBuySlug?: string | null;
  onOfferClick?: (offerId: string) => void;
  onLegacyLinkClick?: (linkId: string) => void;
  onQuickCheckout?: (input: {
    offer: StudioOffer;
    buyerName: string;
    buyerEmail: string;
  }) => { orderNumber: string; totalMinor: number };
}) {
  const allowedOffers = offers.filter(
    (o) => o.status === "LIVE" && (o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
  );

  // Combine legacy creator_bio_pages links + any published Studio LINK blocks (deduped by URL)
  const bioLinks: Array<PublicBioSocialLink & { source: "legacy" | "block" }> = [];
  const seenUrls = new Set<string>();
  for (const link of legacyLinks) {
    const clean = sanitizeSafeExternalUrl(link.url);
    if (!clean.valid || !clean.url) continue;
    const key = clean.url.toLowerCase().replace(/\/+$/, "");
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    bioLinks.push({ ...link, url: clean.url, source: "legacy" });
  }
  for (const block of [...snapshot.blocks].sort((a, b) => a.displayOrder - b.displayOrder)) {
    if (!block.isVisible || block.type !== "LINK" || !block.targetUrl) continue;
    const clean = sanitizeSafeExternalUrl(block.targetUrl);
    if (!clean.valid || !clean.url) continue;
    const key = clean.url.toLowerCase().replace(/\/+$/, "");
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    bioLinks.push({
      id: block.id,
      platform: block.subtitle || "Link",
      label: block.title || block.targetUrl,
      url: clean.url,
      avatarUrl: block.thumbnailUrl,
      clicks: 0,
      source: "block",
    });
  }

  const hasBoth = bioLinks.length > 0 && allowedOffers.length > 0;
  const resolvedDefaultTab: "all" | "bio" | "store" =
    initialBuySlug
      ? "store"
      : defaultTab ?? (hasBoth ? "all" : allowedOffers.length > 0 ? "store" : "bio");

  const [activeTab, setActiveTab] = useState<"all" | "bio" | "store">(resolvedDefaultTab);
  const [userPickedTab, setUserPickedTab] = useState(false);

  // If both links & offers become available after hydration, show the combined All view by default
  useEffect(() => {
    if (!userPickedTab && !initialBuySlug && !defaultTab) {
      if (hasBoth && activeTab !== "all") setActiveTab("all");
      else if (!hasBoth && allowedOffers.length > 0 && activeTab === "bio") setActiveTab("store");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasBoth, allowedOffers.length, bioLinks.length]);

  const [copied, setCopied] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [storeFilter, setStoreFilter] = useState<"ALL" | "DIGITAL_DOWNLOAD" | "COURSE">("ALL");
  const [activeOffer, setActiveOffer] = useState<StudioOffer | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [receipt, setReceipt] = useState<{ orderNumber: string; totalMinor: number; offer: StudioOffer } | null>(null);

  const digitalCount = allowedOffers.filter((o) => o.type === "DIGITAL_DOWNLOAD").length;
  const courseCount = allowedOffers.filter((o) => o.type === "COURSE").length;

  const displayedOffers =
    storeFilter === "ALL"
      ? allowedOffers
      : allowedOffers.filter((o) => o.type === storeFilter);

  const featuredOffer =
    storeFilter === "ALL" ? displayedOffers[0] : undefined;
  const remainingOffers = featuredOffer
    ? displayedOffers.filter((o) => o.id !== featuredOffer.id)
    : displayedOffers;

  const showBioSection = activeTab === "all" || activeTab === "bio";
  const showStoreSection = activeTab === "all" || activeTab === "store";

  function selectTab(next: "all" | "bio" | "store") {
    setUserPickedTab(true);
    setActiveTab(next);
  }

  useEffect(() => {
    if (!initialBuySlug) return;
    const matched = allowedOffers.find((o) => o.slug === initialBuySlug);
    if (matched) {
      setActiveTab("store");
      setActiveOffer(matched);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBuySlug]);

  function openCheckout(offer: StudioOffer) {
    onOfferClick?.(offer.id);
    setReceipt(null);
    setActiveOffer(offer);
  }

  async function handleShare() {
    setShareOpen(true);
  }

  async function handleNativeDeviceShare() {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://www.degepe.com/bio/${store.handle}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: snapshot.displayName, url: shareUrl });
        return;
      }
    } catch {
      // ignore cancel
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  function safeHref(raw?: string): string | null {
    if (!raw) return null;
    const res = sanitizeSafeExternalUrl(raw);
    return res.valid && res.url ? res.url : null;
  }

  const igHref = safeHref(snapshot.socialLinks.instagram);
  const ytHref = safeHref(snapshot.socialLinks.youtube);
  const xHref = safeHref(snapshot.socialLinks.x);
  const webHref = safeHref(snapshot.socialLinks.website);
  const mailHref = snapshot.socialLinks.email ? safeHref(`mailto:${snapshot.socialLinks.email}`) : null;

  const { studio } = useCreatorStudioStore();
  const [shareOpen, setShareOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountMinor: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [payingRzp, setPayingRzp] = useState(false);
  const [checkoutErr, setCheckoutErr] = useState<string | null>(null);
  const [celebrateCoupon, setCelebrateCoupon] = useState(false);

  const safeDirectPay =
    activeOffer && activeOffer.priceMinor > 0 && activeOffer.paymentLinkUrl && activeOffer.paymentMode !== "DEGEPE_CHECKOUT"
      ? sanitizePaymentLinkUrl(activeOffer.paymentLinkUrl)
      : null;

  const finalOfferMinor = activeOffer
    ? Math.max(0, activeOffer.priceMinor - (appliedCoupon?.discountMinor ?? 0))
    : 0;

  function handleApplyCoupon() {
    if (!activeOffer) return;
    setCouponError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const match = studio.coupons.find(
      (c) =>
        (c.storeId === store.id || c.storeId === "GLOBAL" || c.storeId === "ALL") &&
        c.code.toUpperCase() === code
    );
    const res = applyCouponDiscount(activeOffer.priceMinor, match);
    if (!res.valid) {
      setAppliedCoupon(null);
      setCouponError(res.reason ?? "Invalid coupon code.");
      return;
    }
    setAppliedCoupon({ code, discountMinor: res.discountMinor });
    setCelebrateCoupon(true);
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeOffer || !buyerEmail.trim()) return;
    setCheckoutErr(null);

    let rzpInvoiceNumber: string | undefined;
    if (finalOfferMinor > 0 && !safeDirectPay) {
      if (finalOfferMinor < 100) {
        setCheckoutErr(
          `Minimum payable amount for Razorpay is ${formatStudioMoney(100, activeOffer.currency)}. Please remove or change the coupon.`
        );
        return;
      }
      setPayingRzp(true);
      const rzpRes = await openRazorpayCheckout({
        amountMinor: finalOfferMinor,
        currency: activeOffer.currency || "INR",
        purpose: activeOffer.type === "COURSE" ? "BIO_COURSE" : "BIO_PRODUCT",
        itemTitle: activeOffer.title,
        itemRefId: activeOffer.id,
        subtotalMinor: finalOfferMinor,
        payerName: buyerName.trim() || buyerEmail.split("@")[0],
        payerEmail: buyerEmail.trim(),
        description: `${snapshot.displayName} · ${activeOffer.type === "COURSE" ? "Online Course" : "Digital Product"}`,
        metadata: {
          storeId: store.id,
          sellerHandle: store.handle,
          offerSlug: activeOffer.slug,
          couponCode: appliedCoupon?.code,
        },
      });
      setPayingRzp(false);
      if (!rzpRes.ok) {
        setCheckoutErr(rzpRes.error || "Payment was not completed.");
        return;
      }
      rzpInvoiceNumber = rzpRes.invoiceNumber;
    }

    if (onQuickCheckout) {
      const res = onQuickCheckout({
        offer: activeOffer,
        buyerName: buyerName.trim() || buyerEmail.split("@")[0],
        buyerEmail: buyerEmail.trim(),
      });
      setReceipt({
        orderNumber: rzpInvoiceNumber || res.orderNumber,
        totalMinor: appliedCoupon ? finalOfferMinor : res.totalMinor,
        offer: activeOffer,
      });
    } else {
      setReceipt({
        orderNumber: rzpInvoiceNumber || `DGP-${Math.floor(100000 + Math.random() * 899999)}`,
        totalMinor: finalOfferMinor,
        offer: activeOffer,
      });
    }
    setAppliedCoupon(null);
    setCouponInput("");
  }

  return (
    <div className={cn("bio-scope min-h-screen w-full", snapshot.themeMode === "dark" && "dark")}>
      <CouponCelebrationOverlay
        active={celebrateCoupon}
        code={appliedCoupon?.code ?? ""}
        savedLabel={
          appliedCoupon && activeOffer
            ? formatStudioMoney(appliedCoupon.discountMinor, activeOffer.currency)
            : ""
        }
        onDone={() => setCelebrateCoupon(false)}
      />
      <div className="mx-auto w-full max-w-[1040px] min-h-screen bg-[var(--studio-bg)] flex flex-col sm:border-x sm:border-[var(--studio-border)]">
        {/* Clean Public Header — My Purchases removed, Share fully active */}
        <header className="flex h-[48px] sm:h-[52px] items-center justify-between bg-[var(--studio-surface)] px-3.5 sm:px-5 border-b border-[var(--studio-border)]">
          <StudioWordmark href="/" widthPx={104} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share this page"
              title="Share this page"
              className="inline-flex h-[32px] sm:h-[34px] items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs font-bold text-[var(--studio-fg)] cursor-pointer hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)] transition-colors"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Share"}</span>
            </button>
          </div>
        </header>

        {/* Cover */}
        <div className="relative h-[112px] sm:h-[136px] md:h-[152px] w-full overflow-hidden bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#0EA5E9]">
          {snapshot.coverUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={snapshot.coverUrl} alt={`${snapshot.displayName} cover`} className="h-full w-full object-cover object-center" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
          {isOwner && (
            <Link
              href="/dashboard?tab=bio"
              className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-white border border-white/20 hover:bg-black/75 transition-colors"
            >
              Edit page
            </Link>
          )}
        </div>

        {/* Creator Profile */}
        <section className="px-3.5 sm:px-5 text-center -mt-[48px] sm:-mt-[54px] relative z-10">
          <div className="mx-auto h-[92px] w-[92px] sm:h-[104px] sm:w-[104px] rounded-full border-[4px] border-[var(--studio-surface)] bg-[var(--studio-bg)] overflow-hidden shadow-sm">
            {snapshot.avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={snapshot.avatarUrl} alt={snapshot.displayName} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl font-bold" style={{ color: "var(--studio-accent)" }}>
                {snapshot.displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[24px] font-bold tracking-[-0.025em] text-[var(--studio-fg)] leading-tight">{snapshot.displayName}</h1>
            {store.isVerified && <VerifiedBlueBadge className="h-[18px] w-[18px] sm:h-[20px] sm:w-[20px]" />}
          </div>
          <p className="text-[12px] font-semibold" style={{ color: "var(--studio-accent)" }}>
            @{store.handle}
          </p>
          {snapshot.bio && <p className="mt-0.5 text-[12.5px] sm:text-[13.5px] text-[var(--studio-fg-secondary)] max-w-[460px] mx-auto leading-snug">{snapshot.bio}</p>}

          {(igHref || ytHref || xHref || webHref || mailHref) && (
            <nav aria-label="Social links" className="mt-2 flex items-center justify-center gap-4 text-[var(--studio-fg)]">
              {igHref && <a href={igHref} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="p-1 hover:text-[var(--studio-accent)]"><InstagramOutlineIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" /></a>}
              {ytHref && <a href={ytHref} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="p-1 hover:text-[var(--studio-accent)]"><YoutubeOutlineIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" /></a>}
              {xHref && <a href={xHref} target="_blank" rel="noopener noreferrer" aria-label="X" className="p-1 hover:text-[var(--studio-accent)]"><XOutlineIcon className="h-[16px] w-[16px] sm:h-[18px] sm:w-[18px]" /></a>}
              {webHref && <a href={webHref} target="_blank" rel="noopener noreferrer" aria-label="Website" className="p-1 hover:text-[var(--studio-accent)]"><Globe className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={1.75} /></a>}
              {mailHref && <a href={mailHref} aria-label="Email" className="p-1 hover:text-[var(--studio-accent)]"><Mail className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={1.75} /></a>}
            </nav>
          )}
        </section>

        {/* Unified Filter Bar: All (links + store together) | Bio & Links | Store */}
        <div className="mt-4 px-5 sm:px-8 lg:px-10">
          <div
            className={cn(
              "mx-auto grid gap-1.5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-1",
              hasBoth ? "max-w-[560px] grid-cols-3" : "max-w-[460px] grid-cols-2"
            )}
            role="tablist"
            aria-label="Creator page sections"
          >
            {hasBoth && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "all"}
                onClick={() => selectTab("all")}
                className={cn(
                  "inline-flex h-9 sm:h-10 items-center justify-center gap-1.5 rounded-xl text-[12px] sm:text-[13px] font-bold transition-all cursor-pointer",
                  activeTab === "all"
                    ? "text-white shadow-xs"
                    : "text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]"
                )}
                style={activeTab === "all" ? { backgroundColor: "var(--studio-accent)" } : undefined}
              >
                <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>All</span>
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "bio"}
              onClick={() => selectTab("bio")}
              className={cn(
                "inline-flex h-9 sm:h-10 items-center justify-center gap-1 sm:gap-1.5 rounded-xl text-[12px] sm:text-[13px] font-bold transition-all cursor-pointer whitespace-nowrap",
                activeTab === "bio"
                  ? "text-white shadow-xs"
                  : "text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]"
              )}
              style={activeTab === "bio" ? { backgroundColor: "var(--studio-accent)" } : undefined}
            >
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Bio &amp; Links</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                  activeTab === "bio" ? "bg-white/20 text-white" : "bg-[var(--studio-bg)] text-[var(--studio-fg-muted)]"
                )}
              >
                {bioLinks.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "store"}
              onClick={() => selectTab("store")}
              className={cn(
                "inline-flex h-9 sm:h-10 items-center justify-center gap-1 sm:gap-1.5 rounded-xl text-[12px] sm:text-[13px] font-bold transition-all cursor-pointer whitespace-nowrap",
                activeTab === "store"
                  ? "text-white shadow-xs"
                  : "text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]"
              )}
              style={activeTab === "store" ? { backgroundColor: "var(--studio-accent)" } : undefined}
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Store</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                  activeTab === "store" ? "bg-white/20 text-white" : "bg-[var(--studio-bg)] text-[var(--studio-fg-muted)]"
                )}
              >
                {allowedOffers.length}
              </span>
            </button>
          </div>
        </div>

        <main className="mt-4 flex-1 space-y-6 px-5 sm:px-8 lg:px-10" role="tabpanel" aria-label="Creator bio and store">
          {/* SECTION 1: SOCIAL CHANNELS & LINKS */}
          {showBioSection && (
            <section className="space-y-2.5" aria-label="Bio and social links">
              {activeTab === "all" && (
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[13px] sm:text-[14px] font-bold text-[var(--studio-fg)] flex items-center gap-1.5">
                    <Link2 className="h-4 w-4" style={{ color: "var(--studio-accent)" }} />
                    <span>Social Channels &amp; Links</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectTab("bio")}
                    className="text-[11px] font-semibold hover:underline cursor-pointer"
                    style={{ color: "var(--studio-accent)" }}
                  >
                    View all ({bioLinks.length})
                  </button>
                </div>
              )}

              {bioLinks.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5 lg:gap-3">
                  {bioLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (link.source === "legacy") onLegacyLinkClick?.(link.id);
                      }}
                      className="group flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-2 pr-2.5 sm:p-2.5 sm:pr-3 transition-all hover:border-[var(--studio-accent)] hover:shadow-xs"
                    >
                      <div className="shrink-0 overflow-visible">
                        <SocialLinkAvatar
                          platform={link.platform}
                          label={link.label}
                          src={link.avatarUrl}
                          sizePx={42}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)] leading-none mb-0.5">
                          {link.platform}
                        </span>
                        <h3 className="text-[13.5px] sm:text-[14px] font-bold text-[var(--studio-fg)] truncate leading-snug">
                          {link.label}
                        </h3>
                        <p className="text-[10.5px] sm:text-[11px] text-[var(--studio-fg-secondary)] flex items-center gap-1 truncate">
                          <span className="truncate">{link.url.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0]}</span>
                          {link.clicks > 0 && (
                            <>
                              <span className="shrink-0">·</span>
                              <span className="inline-flex shrink-0 items-center gap-0.5 tabular-nums">
                                <MousePointerClick className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> {link.clicks}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[var(--studio-accent)] text-[var(--studio-accent)] transition-colors group-hover:bg-[var(--studio-accent)] group-hover:text-white">
                        <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </span>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="mx-auto max-w-[460px] rounded-2xl border border-dashed border-[var(--studio-border)] bg-[var(--studio-surface)] py-8 px-4 text-center space-y-2">
                  <Link2 className="h-6 w-6 mx-auto text-[var(--studio-fg-muted)]" />
                  <p className="text-sm font-bold text-[var(--studio-fg)]">No social links added yet</p>
                  <p className="text-xs text-[var(--studio-fg-muted)]">
                    Switch to the Store tab to browse {snapshot.displayName}&apos;s digital products and courses.
                  </p>
                  {allowedOffers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectTab("store")}
                      className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: "var(--studio-accent)" }}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> Open Store ({allowedOffers.length})
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: DIGITAL PRODUCTS & COURSES */}
          {showStoreSection && (
            <section className="space-y-3" aria-label="Creator store">
              {activeTab === "all" && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--studio-border)]">
                  <h2 className="text-[13px] sm:text-[14px] font-bold text-[var(--studio-fg)] flex items-center gap-1.5 pt-3">
                    <ShoppingBag className="h-4 w-4" style={{ color: "var(--studio-accent)" }} />
                    <span>Digital Products &amp; Courses</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectTab("store")}
                    className="text-[11px] font-semibold hover:underline cursor-pointer pt-3"
                    style={{ color: "var(--studio-accent)" }}
                  >
                    Open store ({allowedOffers.length})
                  </button>
                </div>
              )}

              {allowedOffers.length > 0 && (
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {[
                    { id: "ALL" as const, label: `All (${allowedOffers.length})` },
                    { id: "DIGITAL_DOWNLOAD" as const, label: `Digital Products (${digitalCount})`, icon: ShoppingBag },
                    { id: "COURSE" as const, label: `Courses (${courseCount})`, icon: GraduationCap },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setStoreFilter(pill.id)}
                      className={cn(
                        "h-8 rounded-full px-3.5 text-xs font-bold border transition-colors cursor-pointer",
                        storeFilter === pill.id
                          ? "border-transparent text-white"
                          : "border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-fg-secondary)]"
                      )}
                      style={storeFilter === pill.id ? { backgroundColor: "var(--studio-accent)" } : undefined}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              )}

              {featuredOffer && (
                <article className="mx-auto max-w-[680px] overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
                  {featuredOffer.coverUrl && (
                    <button type="button" onClick={() => openCheckout(featuredOffer)} className="block aspect-[16/9] w-full overflow-hidden bg-[var(--studio-bg)] cursor-pointer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={featuredOffer.coverUrl} alt={featuredOffer.title} className="h-full w-full object-cover" />
                    </button>
                  )}
                  <div className="flex items-center justify-between gap-3 px-3.5 py-3 sm:px-4 sm:py-3.5">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--studio-accent)" }}>
                        {featuredOffer.type === "COURSE" ? "Course" : "Digital Product"}
                      </span>
                      <h2 className="text-[16px] sm:text-[18px] font-bold text-[var(--studio-fg)] truncate">{featuredOffer.title}</h2>
                      <p className="text-[12px] sm:text-[13px] text-[var(--studio-fg-secondary)] truncate">{featuredOffer.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCheckout(featuredOffer)}
                      className="inline-flex h-[38px] sm:h-[42px] shrink-0 items-center justify-center rounded-xl bg-[var(--studio-accent)] px-3.5 sm:px-4 text-[13px] sm:text-[14px] font-bold text-white whitespace-nowrap cursor-pointer hover:bg-[var(--studio-accent-hover)]"
                    >
                      {getOfferCtaLabel(featuredOffer)}
                    </button>
                  </div>
                </article>
              )}

              {remainingOffers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {remainingOffers.map((offer) => (
                    <div key={offer.id} className="flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-2 pr-2.5 sm:p-2.5 sm:pr-3">
                      <div className="h-[52px] w-[52px] sm:h-[58px] sm:w-[58px] shrink-0 overflow-hidden rounded-xl bg-[var(--studio-bg)]">
                        {offer.coverUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={offer.coverUrl} alt="" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)]">
                          {offer.type === "COURSE" ? "Course" : "Digital Product"}
                        </span>
                        <h3 className="text-[14px] sm:text-[15px] font-bold text-[var(--studio-fg)] truncate leading-snug">{offer.title}</h3>
                        <p className="text-[11px] sm:text-[12px] text-[var(--studio-fg-secondary)] truncate">{offer.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openCheckout(offer)}
                        className="inline-flex h-[36px] sm:h-[40px] min-w-[80px] sm:min-w-[92px] shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[var(--studio-accent)] bg-transparent px-2.5 sm:px-3 text-[12px] sm:text-[13px] font-bold text-[var(--studio-accent)] whitespace-nowrap cursor-pointer hover:bg-[var(--studio-accent-soft)]"
                      >
                        {getOfferCtaLabel(offer)}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {displayedOffers.length === 0 && (
                <div className="mx-auto max-w-[460px] rounded-2xl border border-dashed border-[var(--studio-border)] bg-[var(--studio-surface)] py-8 px-4 text-center space-y-2">
                  <ShoppingBag className="h-6 w-6 mx-auto text-[var(--studio-fg-muted)]" />
                  <p className="text-sm font-bold text-[var(--studio-fg)]">No store items published yet</p>
                  <p className="text-xs text-[var(--studio-fg-muted)]">
                    {storeFilter === "ALL"
                      ? "Digital products and courses will appear here once published."
                      : "No items in this category yet."}
                  </p>
                </div>
              )}
            </section>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-5 pb-6 px-5 sm:px-8 lg:px-10 text-center space-y-3">
          <Link
            href={`/collaborations?creator=${encodeURIComponent(store.handle)}`}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 px-4 text-[14px] font-semibold text-[var(--studio-fg)] hover:text-[var(--studio-accent)]"
          >
            <Briefcase className="h-4 w-4" strokeWidth={1.75} />
            <span>Work with me</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          {!snapshot.hideBranding && (
            <div className="flex items-center justify-center gap-1.5 text-[12px] text-[var(--studio-fg-secondary)]">
              <span>Powered by</span>
              <StudioWordmark href="/" widthPx={64} />
            </div>
          )}

          <div>
            <button type="button" onClick={() => setSupportOpen((v) => !v)} className="text-[11px] text-[var(--studio-fg-muted)] hover:underline cursor-pointer">
              Support &amp; Report
            </button>
            {supportOpen && (
              <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-[11px]">
                <Link href="/me/purchases" className="inline-flex items-center gap-1 font-medium text-[var(--studio-fg)] hover:underline"><HelpCircle className="h-3 w-3" /> My Purchases</Link>
                <Link href={`/report-abuse?target=${encodeURIComponent(`/bio/${store.handle}`)}`} className="inline-flex items-center gap-1 font-medium text-rose-600 hover:underline"><Flag className="h-3 w-3" /> Report page</Link>
              </div>
            )}
          </div>
        </footer>
      </div>

      {/* IN-PAGE MERGED PURCHASE / CHECKOUT SHEET */}
      {activeOffer && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 overflow-y-auto" role="dialog" aria-modal="true" onClick={() => setActiveOffer(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[460px] rounded-t-3xl sm:rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
            {activeOffer.coverUrl ? (
              <div className="relative aspect-[16/9] bg-[var(--studio-bg)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={activeOffer.coverUrl} alt={activeOffer.title} className="h-full w-full object-cover" />
                <button type="button" onClick={() => setActiveOffer(null)} aria-label="Close checkout" className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex justify-end px-4 pt-3">
                <button type="button" onClick={() => setActiveOffer(null)} aria-label="Close checkout" className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--studio-bg)] text-[var(--studio-fg-secondary)] cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="p-5 space-y-4">
              {receipt ? (
                <div className="text-center space-y-3 py-2">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/14 text-emerald-600">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--studio-fg)]">
                    {receipt.totalMinor === 0 ? "Access unlocked!" : "Order confirmed (Sandbox)"}
                  </h3>
                  <p className="text-xs text-[var(--studio-fg-secondary)]">Receipt {receipt.orderNumber} · {receipt.offer.title}</p>
                  {receipt.offer.uploadedFiles && receipt.offer.uploadedFiles.length > 0 && (
                    <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-left space-y-1.5">
                      <p className="text-[11px] font-bold text-[var(--studio-fg)]">Instant Downloads Ready:</p>
                      {receipt.offer.uploadedFiles.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => triggerFileDownload(f)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-2 text-xs font-bold hover:border-[var(--studio-accent)] cursor-pointer"
                        >
                          <span className="truncate">{getFileBadgeLabel(f.name, f.mimeType)} · {f.name}</span>
                          <span className="text-[10px] text-[var(--studio-fg-muted)] shrink-0">{formatBytesLabel(f.sizeBytes)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <Link href={`/me/purchases?email=${encodeURIComponent(buyerEmail)}`} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] text-sm font-bold text-white">
                    <Download className="h-4 w-4" /> Open in My Purchases
                  </Link>
                </div>
              ) : (
                <>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--studio-accent)" }}>
                      {activeOffer.type === "COURSE" ? "Course" : "Digital Product"}
                    </span>
                    <h2 className="text-xl font-bold text-[var(--studio-fg)]">{activeOffer.title}</h2>
                    <p className="text-sm font-semibold text-[var(--studio-fg-secondary)] mt-0.5">{activeOffer.subtitle}</p>
                    <p className="text-xs text-[var(--studio-fg-secondary)] mt-2 leading-relaxed">{activeOffer.description}</p>
                  </div>

                  {activeOffer.lessons && activeOffer.lessons.length > 0 && (
                    <div className="rounded-xl bg-[var(--studio-bg)] p-3 text-xs space-y-1">
                      <p className="font-bold text-[var(--studio-fg)]">What&apos;s inside ({activeOffer.lessons.length} lessons)</p>
                      {activeOffer.lessons.map((l) => (
                        <p key={l.id} className="text-[var(--studio-fg-secondary)]">• {l.title} {l.isSample ? "(Free preview)" : ""}</p>
                      ))}
                    </div>
                  )}

                  {safeDirectPay?.valid && safeDirectPay.url && (
                    <a
                      href={safeDirectPay.url}
                      target={safeDirectPay.kind === "UPI" ? undefined : "_blank"}
                      rel={safeDirectPay.kind === "UPI" ? undefined : "noopener noreferrer"}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                      {safeDirectPay.kind === "UPI" ? "Pay via UPI App" : "Pay via Direct Payment Link"} · {formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}
                    </a>
                  )}

                  {activeOffer.highlights && activeOffer.highlights.length > 0 && (
                    <div className="rounded-xl bg-[var(--studio-bg)] p-3 text-xs space-y-1">
                      <p className="font-bold text-[var(--studio-fg)]">Highlights</p>
                      {activeOffer.highlights.map((h, i) => (
                        <p key={i} className="text-[var(--studio-fg-secondary)]">✓ {h}</p>
                      ))}
                    </div>
                  )}

                  {activeOffer.uploadedFiles && activeOffer.uploadedFiles.length > 0 && (
                    <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs space-y-1">
                      <p className="font-bold text-[var(--studio-fg)]">Included Files ({activeOffer.uploadedFiles.length})</p>
                      {activeOffer.uploadedFiles.map((f) => (
                        <p key={f.id} className="text-[var(--studio-fg-secondary)] truncate">
                          📎 {getFileBadgeLabel(f.name, f.mimeType)} · {f.name} ({formatBytesLabel(f.sizeBytes)})
                        </p>
                      ))}
                    </div>
                  )}

                  {activeOffer.galleryUrls && activeOffer.galleryUrls.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-[var(--studio-fg)]">Image</p>
                      <div className="grid grid-cols-3 gap-2">
                        {activeOffer.galleryUrls.map((url, idx) => (
                          <div key={`${url.slice(0, 20)}-${idx}`} className="aspect-[4/3] overflow-hidden rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className="h-full w-full object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeOffer.testimonials && activeOffer.testimonials.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[var(--studio-fg)]">Words</p>
                      <div className="space-y-1.5">
                        {activeOffer.testimonials.map((t) => (
                          <div key={t.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs space-y-1">
                            <p className="italic text-[var(--studio-fg-secondary)]">&ldquo;{t.quote}&rdquo;</p>
                            <p className="text-[11px] font-bold text-[var(--studio-fg)]">
                              — {t.author}{t.role ? `, ${t.role}` : ""} {"★".repeat(t.rating ?? 5)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeOffer.faqs && activeOffer.faqs.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-[var(--studio-fg)]">FAQs</p>
                      <div className="space-y-1.5">
                        {activeOffer.faqs.map((faq) => (
                          <details key={faq.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs">
                            <summary className="font-bold text-[var(--studio-fg)] cursor-pointer">{faq.question}</summary>
                            <p className="mt-1 text-[11px] text-[var(--studio-fg-secondary)]">{faq.answer}</p>
                          </details>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeOffer.aboutMe?.enabled && (
                    <div className="flex items-start gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs">
                      {activeOffer.aboutMe.imageUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={activeOffer.aboutMe.imageUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover border border-[var(--studio-border)]" />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--studio-fg)]">{activeOffer.aboutMe.heading || `About ${snapshot.displayName}`}</p>
                        {activeOffer.aboutMe.bio && (
                          <p className="mt-0.5 text-[11px] text-[var(--studio-fg-secondary)] leading-relaxed">{activeOffer.aboutMe.bio}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {activeOffer.showcaseProductIds && activeOffer.showcaseProductIds.length > 0 && (() => {
                    const showcased = offers.filter((o) => activeOffer.showcaseProductIds!.includes(o.id) && o.id !== activeOffer.id);
                    if (showcased.length === 0) return null;
                    return (
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-[var(--studio-fg)]">Related Products</p>
                        <div className="grid grid-cols-2 gap-2">
                          {showcased.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setAppliedCoupon(null);
                                setCouponError(null);
                                setCheckoutErr(null);
                                setReceipt(null);
                                setActiveOffer(item);
                              }}
                              className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2 text-left text-xs hover:border-[var(--studio-accent)] cursor-pointer"
                            >
                              <p className="truncate font-bold text-[var(--studio-fg)]">{item.title}</p>
                              <p className="text-[10.5px] font-semibold" style={{ color: "var(--studio-accent)" }}>
                                {item.priceMinor === 0 ? "Free" : formatStudioMoney(item.priceMinor, item.currency, { compact: true })}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {activeOffer.priceMinor > 0 && activeOffer.allowCoupons !== false && (
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Coupon code (optional)"
                          className="h-9 flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 text-xs font-mono uppercase"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="h-9 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-xs font-bold hover:border-[var(--studio-accent)] cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                      {couponError && <p className="text-[11px] font-semibold text-rose-500">{couponError}</p>}
                      {appliedCoupon && (
                        <p className="text-[11px] font-bold text-emerald-600">
                          ✓ Coupon {appliedCoupon.code} applied (-{formatStudioMoney(appliedCoupon.discountMinor, activeOffer.currency)})
                        </p>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleCheckoutSubmit} className="space-y-3 border-t border-[var(--studio-border)] pt-3">
                    <p className="text-xs font-bold text-[var(--studio-fg)]">
                      {finalOfferMinor === 0 ? "Get instant free download" : "Complete checkout"}
                    </p>
                    <input id="bio-buyer-name" name="buyerName" required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Your name" className="h-10 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 text-sm" />
                    <input id="bio-buyer-email" name="buyerEmail" required type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} placeholder="Email for instant access" className="h-10 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 text-sm" />
                    {checkoutErr && (
                      <p className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-[11px] font-semibold text-rose-600">
                        {checkoutErr}
                      </p>
                    )}
                    <button type="submit" disabled={payingRzp} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] text-sm font-bold text-white cursor-pointer hover:bg-[var(--studio-accent-hover)] disabled:opacity-60">
                      {payingRzp
                        ? "Opening Razorpay..."
                        : finalOfferMinor === 0
                          ? "Get free download"
                          : <><Lock className="h-4 w-4" /> Pay securely · {formatStudioMoney(finalOfferMinor, activeOffer.currency, { compact: true })}</>}
                    </button>
                  </form>

                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--studio-fg-muted)]">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> {activeOffer.fulfillmentNote}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* FULLY ACTIVE SHARE MODAL with Live Orange Branded OG Preview */}
      {shareOpen && (() => {
        const shareUrl =
          typeof window !== "undefined"
            ? window.location.href
            : `https://www.degepe.com/bio/${store.handle}`;
        const encUrl = encodeURIComponent(shareUrl);
        const encText = encodeURIComponent(`Check out ${snapshot.displayName} (@${store.handle}) on Degepe!`);
        const previewParams = new URLSearchParams();
        previewParams.set("title", snapshot.displayName.slice(0, 72));
        previewParams.set("subtitle", (snapshot.bio || "All my official links, products & courses in one place.").slice(0, 140));
        previewParams.set("variant", "creator");
        previewParams.set("handle", `@${store.handle}`);
        previewParams.set("badge", offers.length > 0 ? "BIO STORE & LINKS" : "CREATOR BIO & LINKS");
        previewParams.set("path", `/bio/${store.handle}`);
        const previewImg = `/api/og?${previewParams.toString()}`;
        const shareTargets = [
          { name: "WhatsApp", href: `https://wa.me/?text=${encText}%20${encUrl}`, bg: "bg-[#25D366]" },
          { name: "Telegram", href: `https://t.me/share/url?url=${encUrl}&text=${encText}`, bg: "bg-[#229ED9]" },
          { name: "X / Twitter", href: `https://twitter.com/intent/tweet?text=${encText}&url=${encUrl}`, bg: "bg-[#111827]" },
          { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}`, bg: "bg-[#0A66C2]" },
          { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`, bg: "bg-[#1877F2]" },
          { name: "Reddit", href: `https://reddit.com/submit?url=${encUrl}&title=${encText}`, bg: "bg-[#FF4500]" },
        ];
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Share ${snapshot.displayName}`}
            onClick={() => setShareOpen(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--studio-fg)]">Share {snapshot.displayName}</h3>
                  <p className="text-[11px] text-[var(--studio-fg-muted)]">@{store.handle} · Branded preview card</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareOpen(false)}
                  aria-label="Close share dialog"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--studio-border)] text-[var(--studio-fg-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[#140A05] aspect-[1200/630]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewImg} alt={`Share preview for ${snapshot.displayName}`} className="h-full w-full object-cover" />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => void handleNativeDeviceShare()}
                    className="font-bold text-[var(--studio-accent)] hover:underline cursor-pointer"
                  >
                    Share via Device App
                  </button>
                  <a
                    href={previewImg}
                    download={`degepe-${store.handle}.png`}
                    className="inline-flex items-center gap-1 font-bold text-[var(--studio-fg-secondary)] hover:underline"
                  >
                    <Download className="h-3 w-3" /> Download PNG
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {shareTargets.map((t) => (
                  <a
                    key={t.name}
                    href={t.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${t.bg} rounded-xl px-3 py-2 text-center text-xs font-bold text-white hover:opacity-90`}
                  >
                    {t.name}
                  </a>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2">
                <input
                  readOnly
                  value={shareUrl}
                  aria-label="Share URL"
                  className="min-w-0 flex-1 bg-transparent text-xs text-[var(--studio-fg-secondary)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--studio-accent)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
