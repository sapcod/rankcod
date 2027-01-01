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
  Sparkles,
  FileText,
  Clock,
  Tag,
  BookOpen,
  Star,
  ArrowRight,
  Layers,
  PlayCircle,
} from "lucide-react";
import { SocialLinkAvatar } from "@/components/creator-media";
import {
  formatStudioMoney,
} from "@/services/creator-studio/pricing";
import {
  formatBytesLabel,
  getFileBadgeLabel,
} from "@/services/creator-studio/file-upload";
import {
  sanitizePaymentLinkUrl,
  sanitizeSafeExternalUrl,
} from "@/services/creator-studio/security";
import { resolveCleanOfferDescription } from "@/services/creator-studio/store";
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
 * Displays 2 tabs:
 *   1. "Bio & Links" — Creator's bio links & connected social media channels
 *   2. "Store"       — Digital Products & Courses (with inline checkout)
 * Desktop grid shows 1 column stacked until >6 items, then 3 columns per row.
 * Mobile always renders a single column.
 */
export function StudioPublicBioView({
  store,
  snapshot,
  offers,
  legacyLinks = [],
  defaultTab,
  isOwner = false,
  initialBuySlug,
  showStoreTab = true,
  dedicatedStoreUrl,
  onOfferClick,
  onLegacyLinkClick,
  onQuickCheckout,
}: {
  store: StudioStore;
  snapshot: StudioPageRevision;
  offers: StudioOffer[];
  legacyLinks?: PublicBioSocialLink[];
  defaultTab?: "bio" | "store";
  isOwner?: boolean;
  initialBuySlug?: string | null;
  showStoreTab?: boolean;
  dedicatedStoreUrl?: string;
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

  const resolvedDefaultTab: "bio" | "store" =
    initialBuySlug && showStoreTab
      ? "store"
      : defaultTab === "store" && !showStoreTab
        ? "bio"
        : defaultTab ?? (bioLinks.length > 0 ? "bio" : showStoreTab && allowedOffers.length > 0 ? "store" : "bio");

  const [activeTab, setActiveTab] = useState<"bio" | "store">(resolvedDefaultTab);
  const [userPickedTab, setUserPickedTab] = useState(false);

  // If creator has no bio links and only store offers after hydration, open Store by default
  useEffect(() => {
    if (!userPickedTab && !initialBuySlug && !defaultTab) {
      if (bioLinks.length === 0 && allowedOffers.length > 0 && activeTab === "bio") {
        setActiveTab("store");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedOffers.length, bioLinks.length]);

  const [copied, setCopied] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [storeFilter, setStoreFilter] = useState<"ALL" | "DIGITAL_DOWNLOAD" | "COURSE">("ALL");
  const [activeOffer, setActiveOffer] = useState<StudioOffer | null>(null);
  const [selectedPreviewImg, setSelectedPreviewImg] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const digitalCount = allowedOffers.filter((o) => o.type === "DIGITAL_DOWNLOAD").length;
  const courseCount = allowedOffers.filter((o) => o.type === "COURSE").length;

  const displayedOffers =
    storeFilter === "ALL"
      ? allowedOffers
      : allowedOffers.filter((o) => o.type === storeFilter);

  const useBioThreeColGrid = bioLinks.length > 6;
  const useStoreThreeColGrid = displayedOffers.length > 6;

  function selectTab(next: "bio" | "store") {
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
    setSelectedPreviewImg(offer.coverUrl || offer.galleryUrls?.[0] || null);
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

  const safeDirectPay =
    activeOffer && activeOffer.priceMinor > 0 && activeOffer.paymentLinkUrl && activeOffer.paymentMode !== "DEGEPE_CHECKOUT"
      ? sanitizePaymentLinkUrl(activeOffer.paymentLinkUrl)
      : null;

  void onQuickCheckout;

  return (
    <div className={cn("bio-scope min-h-screen w-full", snapshot.themeMode === "dark" && "dark")}>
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
        <div className="relative h-[112px] sm:h-[136px] md:h-[152px] w-full overflow-hidden bg-[#0b1221]">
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

        {/* Unified 2-Tab Bar (or clean Bio + Dedicated Store link when Store tab is separated) */}
        <div className="mt-4 px-5 sm:px-8 lg:px-10">
          {showStoreTab ? (
            <div
              className="mx-auto max-w-[460px] grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-1"
              role="tablist"
              aria-label="Creator page sections"
            >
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
          ) : (
            dedicatedStoreUrl &&
            allowedOffers.length > 0 && (
              <div className="mx-auto max-w-[460px] flex justify-center">
                <Link
                  href={dedicatedStoreUrl}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] px-5 text-xs sm:text-[13px] font-bold text-[var(--studio-accent)] hover:bg-[var(--studio-accent)] hover:text-white transition-colors"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Visit Dedicated Store</span>
                  <span className="rounded-full bg-[var(--studio-accent)] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                    {allowedOffers.length}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )
          )}
        </div>

        <main className="mt-4 flex-1 space-y-6 px-5 sm:px-8 lg:px-10" role="tabpanel" aria-label="Creator bio and store">
          {/* SECTION 1: SOCIAL CHANNELS & LINKS */}
          {activeTab === "bio" && (
            <section className="space-y-2.5" aria-label="Bio and social links">
              {bioLinks.length > 0 ? (
                <div
                  className={cn(
                    useBioThreeColGrid
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5 lg:gap-3"
                      : "mx-auto max-w-[560px] grid grid-cols-1 gap-2 sm:gap-2.5"
                  )}
                >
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
          {activeTab === "store" && (
            <section className="space-y-3" aria-label="Creator store">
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
                  {dedicatedStoreUrl && (
                    <Link
                      href={dedicatedStoreUrl}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--studio-accent)]/40 bg-[var(--studio-accent-soft)] px-3 text-[11px] font-bold text-[var(--studio-accent)] hover:bg-[var(--studio-accent)] hover:text-white transition-colors"
                    >
                      Open Full Store <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              )}

              {displayedOffers.length > 0 && (
                <div
                  className={cn(
                    useStoreThreeColGrid
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5 lg:gap-3"
                      : "mx-auto max-w-[560px] grid grid-cols-1 gap-2 sm:gap-2.5"
                  )}
                >
                  {displayedOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="group flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-2 pr-2.5 sm:p-2.5 sm:pr-3 transition-all hover:border-[var(--studio-accent)] hover:shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => openCheckout(offer)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 text-left cursor-pointer"
                      >
                        <div className="h-[48px] w-[48px] sm:h-[54px] sm:w-[54px] shrink-0 overflow-hidden rounded-xl bg-[var(--studio-bg)]">
                          {offer.coverUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={offer.coverUrl} alt={offer.title} className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)] leading-none mb-0.5">
                            {offer.type === "COURSE" ? "Course" : "Digital Product"}
                          </span>
                          <h3 className="text-[13.5px] sm:text-[14px] font-bold text-[var(--studio-fg)] truncate leading-snug">{offer.title}</h3>
                          <p className="text-[10.5px] sm:text-[11px] text-[var(--studio-fg-secondary)] truncate">{offer.subtitle}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => openCheckout(offer)}
                        className="inline-flex h-[34px] sm:h-[36px] shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[var(--studio-accent)] bg-transparent px-2.5 sm:px-3 text-[12px] font-bold text-[var(--studio-accent)] whitespace-nowrap cursor-pointer transition-colors group-hover:bg-[var(--studio-accent)] group-hover:text-white"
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

      {/* PREMIUM INFORMATIONAL PRODUCT / COURSE MODAL — Wide 2-column desktop, dense mobile, compact banner */}
      {activeOffer && (() => {
        const isCourse = activeOffer.type === "COURSE";
        const checkoutHref = `/bio/${encodeURIComponent(store.handle)}/p/${encodeURIComponent(activeOffer.slug)}`;
        const allImages = [
          ...(activeOffer.coverUrl ? [activeOffer.coverUrl] : []),
          ...(activeOffer.galleryUrls ?? []),
        ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);
        const heroImg = selectedPreviewImg || allImages[0] || null;
        const hasCompare =
          typeof activeOffer.compareAtPriceMinor === "number" &&
          activeOffer.compareAtPriceMinor > activeOffer.priceMinor &&
          activeOffer.priceMinor >= 0;
        const discountPct = hasCompare
          ? Math.round(
              ((activeOffer.compareAtPriceMinor! - activeOffer.priceMinor) /
                activeOffer.compareAtPriceMinor!) *
                100
            )
          : 0;
        const showcased =
          activeOffer.showcaseProductIds && activeOffer.showcaseProductIds.length > 0
            ? offers.filter(
                (o) => activeOffer.showcaseProductIds!.includes(o.id) && o.id !== activeOffer.id
              )
            : [];
        const lessonsSorted = [...(activeOffer.lessons ?? [])].sort(
          (a, b) => a.displayOrder - b.displayOrder
        );

        return (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={activeOffer.title}
            onClick={() => setActiveOffer(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-[980px] max-h-[calc(var(--vvh,100dvh)-1rem)] sm:max-h-[calc(var(--vvh,100dvh)-2rem)] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] shadow-2xl"
            >
              {/* Top Modal Bar */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 py-2.5 sm:px-6 sm:py-3">
                <div className="flex min-w-0 items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: "var(--studio-accent)" }}
                  >
                    {isCourse ? <GraduationCap className="h-3 w-3" /> : <ShoppingBag className="h-3 w-3" />}
                    {isCourse ? "Online Course" : "Digital Product"}
                  </span>
                  {activeOffer.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <Sparkles className="h-2.5 w-2.5" /> Featured
                    </span>
                  )}
                  <span className="truncate text-[11px] font-semibold text-[var(--studio-fg-muted)]">
                    by {snapshot.displayName}
                    {store.isVerified ? " ✓" : ""}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    href={checkoutHref}
                    className="hidden sm:inline-flex h-8 items-center gap-1 rounded-full border border-[var(--studio-border)] px-3 text-[11px] font-bold text-[var(--studio-fg-secondary)] hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
                  >
                    Open Full Page <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveOffer(null)}
                    aria-label="Close product details"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-fg)] hover:border-[var(--studio-accent)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Body — 2 Columns on Desktop so EVERYTHING fits at once */}
              <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-5">
                <div className="grid gap-4 lg:grid-cols-12 lg:gap-6 items-start">
                  {/* LEFT COLUMN: Compact Banner + Gallery + Price + Key Specs + About Creator */}
                  <div className="lg:col-span-5 space-y-3">
                    {heroImg && (
                      <div className="space-y-2">
                        <div className="relative h-[132px] sm:h-[168px] lg:h-[188px] w-full overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={heroImg}
                            alt={activeOffer.title}
                            className="h-full w-full object-cover object-center"
                          />
                          {hasCompare && discountPct > 0 && (
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>
                        {allImages.length > 1 && (
                          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            {allImages.map((url, idx) => (
                              <button
                                key={`${url.slice(0, 24)}-${idx}`}
                                type="button"
                                onClick={() => setSelectedPreviewImg(url)}
                                className={cn(
                                  "h-11 w-14 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer transition-all",
                                  heroImg === url
                                    ? "border-[var(--studio-accent)] opacity-100"
                                    : "border-transparent opacity-70 hover:opacity-100"
                                )}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={url} alt="" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Price & Quick Value Strip */}
                    <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 sm:p-3.5 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-extrabold tracking-tight text-[var(--studio-fg)] tabular-nums">
                            {activeOffer.priceMinor === 0
                              ? "FREE"
                              : formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}
                          </span>
                          {hasCompare && (
                            <span className="text-sm font-semibold text-[var(--studio-fg-muted)] line-through tabular-nums">
                              {formatStudioMoney(activeOffer.compareAtPriceMinor!, activeOffer.currency, { compact: true })}
                            </span>
                          )}
                        </div>
                        {activeOffer.allowCoupons !== false && activeOffer.priceMinor > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <Tag className="h-2.5 w-2.5" /> Coupon accepted at checkout
                          </span>
                        )}
                      </div>

                      {/* Key Meta Grid — visible immediately on both mobile & desktop */}
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)] flex items-center gap-1">
                            <Clock className="h-2.5 w-2.5" /> Access
                          </p>
                          <p className="font-bold text-[var(--studio-fg)] truncate">{activeOffer.accessDuration || "Lifetime access"}</p>
                        </div>
                        <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                          <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)] flex items-center gap-1">
                            <ShieldCheck className="h-2.5 w-2.5 text-emerald-500" /> License
                          </p>
                          <p className="font-bold text-[var(--studio-fg)] truncate">{activeOffer.licenseType || (isCourse ? "Single Learner" : "Personal Use")}</p>
                        </div>
                        {activeOffer.sku && (
                          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)]">SKU / ID</p>
                            <p className="font-mono font-bold text-[var(--studio-fg)] truncate">{activeOffer.sku}</p>
                          </div>
                        )}
                        {activeOffer.salesCount > 0 && (
                          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)]">Sold</p>
                            <p className="font-bold text-[var(--studio-fg)] tabular-nums">{activeOffer.salesCount}+ learners</p>
                          </div>
                        )}
                        {activeOffer.maxSales && (
                          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)]">Slots</p>
                            <p className="font-bold text-amber-600 tabular-nums">Limited to {activeOffer.maxSales}</p>
                          </div>
                        )}
                        {(activeOffer.uploadedFiles?.length ?? 0) > 0 && (
                          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)] flex items-center gap-1">
                              <FileText className="h-2.5 w-2.5" /> Files
                            </p>
                            <p className="font-bold text-[var(--studio-fg)]">{activeOffer.uploadedFiles!.length} download{activeOffer.uploadedFiles!.length === 1 ? "" : "s"}</p>
                          </div>
                        )}
                        {lessonsSorted.length > 0 && (
                          <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--studio-fg-muted)] flex items-center gap-1">
                              <BookOpen className="h-2.5 w-2.5" /> Curriculum
                            </p>
                            <p className="font-bold text-[var(--studio-fg)]">{lessonsSorted.length} lesson{lessonsSorted.length === 1 ? "" : "s"}</p>
                          </div>
                        )}
                      </div>

                      {activeOffer.refundPolicy && (
                        <p className="text-[10.5px] leading-snug text-[var(--studio-fg-secondary)]">
                          <strong className="text-[var(--studio-fg)]">Refunds:</strong> {activeOffer.refundPolicy}
                        </p>
                      )}
                      {activeOffer.supportEmail && (
                        <p className="text-[10.5px] text-[var(--studio-fg-secondary)] truncate">
                          <strong className="text-[var(--studio-fg)]">Support:</strong>{" "}
                          <a href={`mailto:${activeOffer.supportEmail}`} className="underline hover:text-[var(--studio-accent)]">
                            {activeOffer.supportEmail}
                          </a>
                        </p>
                      )}
                    </div>

                    {/* Tags */}
                    {activeOffer.tags && activeOffer.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activeOffer.tags.map((tag, i) => (
                          <span
                            key={`${tag}-${i}`}
                            className="rounded-full border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--studio-fg-secondary)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* About Creator */}
                    {activeOffer.aboutMe?.enabled && (
                      <div className="hidden lg:flex items-start gap-2.5 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 text-xs">
                        {(activeOffer.aboutMe.imageUrl || snapshot.avatarUrl) && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={activeOffer.aboutMe.imageUrl || snapshot.avatarUrl}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-full object-cover border border-[var(--studio-border)]"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-[var(--studio-fg)]">
                            {activeOffer.aboutMe.heading || `About ${snapshot.displayName}`}
                          </p>
                          {activeOffer.aboutMe.bio && (
                            <p className="mt-0.5 text-[11px] text-[var(--studio-fg-secondary)] leading-snug">
                              {activeOffer.aboutMe.bio}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RIGHT COLUMN: Full Informational Breakdown */}
                  <div className="lg:col-span-7 space-y-3.5">
                    <div>
                      <h2 className="text-lg sm:text-xl lg:text-[22px] font-extrabold tracking-tight text-[var(--studio-fg)] leading-snug">
                        {activeOffer.title}
                      </h2>
                      {activeOffer.subtitle && (
                        <p className="mt-0.5 text-xs sm:text-sm font-semibold" style={{ color: "var(--studio-accent)" }}>
                          {activeOffer.subtitle}
                        </p>
                      )}
                      {activeOffer.description && (
                        <p className="mt-2 text-xs sm:text-[13px] text-[var(--studio-fg-secondary)] leading-relaxed whitespace-pre-line">
                          {resolveCleanOfferDescription(
                            activeOffer.description,
                            snapshot.displayName,
                            [store.handle, store.ownerEmail?.split("@")[0]]
                          )}
                        </p>
                      )}
                    </div>

                    {/* Highlights */}
                    {activeOffer.highlights && activeOffer.highlights.length > 0 && (
                      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3 sm:p-3.5 space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> What You&apos;ll Get
                        </p>
                        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                          {activeOffer.highlights.map((h, i) => (
                            <p key={i} className="flex items-start gap-1.5 text-[var(--studio-fg)] leading-snug">
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
                              <span>{h}</span>
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Included Files */}
                    {activeOffer.uploadedFiles && activeOffer.uploadedFiles.length > 0 && (
                      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--studio-fg)] flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" style={{ color: "var(--studio-accent)" }} />
                          Included Downloads ({activeOffer.uploadedFiles.length})
                        </p>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {activeOffer.uploadedFiles.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="truncate font-semibold text-[var(--studio-fg)]">
                                {getFileBadgeLabel(f.name, f.mimeType)} · {f.name}
                              </span>
                              <span className="shrink-0 text-[10px] text-[var(--studio-fg-muted)] tabular-nums">
                                {formatBytesLabel(f.sizeBytes)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Course Curriculum / Lessons */}
                    {lessonsSorted.length > 0 && (
                      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-2">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--studio-fg)] flex items-center gap-1.5">
                          <GraduationCap className="h-3.5 w-3.5" style={{ color: "var(--studio-accent)" }} />
                          Course Curriculum ({lessonsSorted.length} lessons)
                        </p>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {lessonsSorted.map((l, idx) => (
                            <div
                              key={l.id}
                              className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-2 text-[11px] space-y-0.5"
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <p className="font-bold text-[var(--studio-fg)] leading-snug">
                                  <span className="text-[var(--studio-fg-muted)] mr-1">{idx + 1}.</span>
                                  {l.title}
                                </p>
                                {l.isSample && (
                                  <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                    <PlayCircle className="h-2.5 w-2.5" /> Free
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-[var(--studio-fg-muted)]">
                                {l.sectionTitle && <span className="truncate">{l.sectionTitle}</span>}
                                {l.durationLabel && <span className="shrink-0 tabular-nums">· {l.durationLabel}</span>}
                                {l.attachments && l.attachments.length > 0 && (
                                  <span className="shrink-0">· {l.attachments.length} file{l.attachments.length === 1 ? "" : "s"}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Testimonials */}
                    {activeOffer.testimonials && activeOffer.testimonials.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--studio-fg)] flex items-center gap-1.5">
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" /> Reviews &amp; Testimonials
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {activeOffer.testimonials.map((t) => (
                            <div
                              key={t.id}
                              className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 text-[11px] space-y-1"
                            >
                              <p className="text-amber-500 text-[10px] tracking-tight">
                                {"★".repeat(Math.min(5, Math.max(1, t.rating ?? 5)))}
                              </p>
                              <p className="italic text-[var(--studio-fg-secondary)] leading-snug">&ldquo;{t.quote}&rdquo;</p>
                              <p className="text-[10.5px] font-bold text-[var(--studio-fg)]">
                                — {t.author}{t.role ? `, ${t.role}` : ""}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* FAQs */}
                    {activeOffer.faqs && activeOffer.faqs.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--studio-fg)]">
                          Frequently Asked Questions
                        </p>
                        <div className="space-y-1">
                          {activeOffer.faqs.map((faq) => (
                            <details
                              key={faq.id}
                              className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs"
                            >
                              <summary className="font-bold text-[var(--studio-fg)] cursor-pointer">{faq.question}</summary>
                              <p className="mt-1 text-[11px] text-[var(--studio-fg-secondary)] leading-relaxed">{faq.answer}</p>
                            </details>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* About Creator (Mobile only — shown in left column on desktop) */}
                    {activeOffer.aboutMe?.enabled && (
                      <div className="flex lg:hidden items-start gap-2.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 text-xs">
                        {(activeOffer.aboutMe.imageUrl || snapshot.avatarUrl) && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={activeOffer.aboutMe.imageUrl || snapshot.avatarUrl}
                            alt=""
                            className="h-9 w-9 shrink-0 rounded-full object-cover border border-[var(--studio-border)]"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-[var(--studio-fg)]">
                            {activeOffer.aboutMe.heading || `About ${snapshot.displayName}`}
                          </p>
                          {activeOffer.aboutMe.bio && (
                            <p className="mt-0.5 text-[11px] text-[var(--studio-fg-secondary)] leading-snug">
                              {activeOffer.aboutMe.bio}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Related Products */}
                    {showcased.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--studio-fg)]">
                          Related Products
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {showcased.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => openCheckout(item)}
                              className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2 text-left text-xs hover:border-[var(--studio-accent)] cursor-pointer"
                            >
                              <p className="truncate font-bold text-[var(--studio-fg)]">{item.title}</p>
                              <p className="text-[10.5px] font-semibold" style={{ color: "var(--studio-accent)" }}>
                                {item.priceMinor === 0
                                  ? "Free"
                                  : formatStudioMoney(item.priceMinor, item.currency, { compact: true })}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="flex items-center gap-1.5 text-[11px] text-[var(--studio-fg-muted)] pt-0.5">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{activeOffer.fulfillmentNote || "Instant protected access delivered immediately after checkout."}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Checkout Action Bar */}
              <div className="shrink-0 border-t border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 py-3 sm:px-6 sm:py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg sm:text-xl font-extrabold text-[var(--studio-fg)] tabular-nums">
                        {activeOffer.priceMinor === 0
                          ? "Free"
                          : formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}
                      </span>
                      {hasCompare && (
                        <span className="text-xs text-[var(--studio-fg-muted)] line-through tabular-nums">
                          {formatStudioMoney(activeOffer.compareAtPriceMinor!, activeOffer.currency, { compact: true })}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-[var(--studio-fg-muted)] truncate">
                      {activeOffer.priceMinor === 0
                        ? "Instant access · No payment required"
                        : "Have a coupon? Apply it on the next checkout step"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    {safeDirectPay?.valid && safeDirectPay.url && (
                      <a
                        href={safeDirectPay.url}
                        target={safeDirectPay.kind === "UPI" ? undefined : "_blank"}
                        rel={safeDirectPay.kind === "UPI" ? undefined : "noopener noreferrer"}
                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/10 px-3.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{safeDirectPay.kind === "UPI" ? "UPI Link" : "Direct Link"}</span>
                      </a>
                    )}
                    <Link
                      href={checkoutHref}
                      className="inline-flex h-11 flex-1 sm:flex-none sm:min-w-[230px] items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-bold text-white shadow-sm hover:bg-[var(--studio-accent-hover)] transition-colors"
                    >
                      {activeOffer.priceMinor === 0 ? (
                        <>
                          Get free access <ArrowRight className="h-4 w-4" />
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          Pay securely · {formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}
                        </>
                      )}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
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
              className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-4 shadow-2xl"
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
