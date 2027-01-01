"use client";

import { use, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  PlayCircle,
  Search,
  Share,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  X,
} from "lucide-react";
import { resolveActiveBioPage, usePlatformStore } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { useLocalAuth } from "@/lib/client-auth";
import { resolveBioAvatar, resolveBioBanner, DEFAULT_BIO_BANNERS } from "@/services/media";
import {
  resolveCanonicalCreatorHandle,
  resolveCleanCreatorName,
  resolveCleanOfferDescription,
  resolveStoreByHandle,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import { formatBytesLabel, getFileBadgeLabel } from "@/services/creator-studio/file-upload";
import { sanitizePaymentLinkUrl } from "@/services/creator-studio/security";
import type { StudioOffer } from "@/services/creator-studio/types";
import {
  StudioWordmark,
  VerifiedBlueBadge,
} from "@/components/creator-studio/studio-brand";
import { cn } from "@/lib/utils";
import {
  FadeHandoff,
  NumberRoll,
  StorePageSkeleton,
  TabPillGlide,
  VelocityTilt,
  useStackRecede,
} from "@/components/ui/interaction-engine";
import "@/components/creator-studio/studio.css";

export default function DedicatedCreatorStorePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const router = useRouter();
  const { user } = useLocalAuth();
  const { platform } = usePlatformStore();
  const { state: demoState } = useDemoStore();
  const { studio, hydrated, trackEvent } = useCreatorStudioStore();

  const [filter, setFilter] = useState<"ALL" | "DIGITAL_DOWNLOAD" | "COURSE" | "FEATURED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeOffer, setActiveOffer] = useState<StudioOffer | null>(null);
  useStackRecede(Boolean(activeOffer));
  const [selectedImg, setSelectedImg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const normalizedHandle = decodeURIComponent(username).trim().toLowerCase().replace(/^@+/, "");
  const directBio =
    platform.bioPages[username] ??
    platform.bioPages[normalizedHandle] ??
    Object.values(platform.bioPages).find(
      (b) => b.username.trim().toLowerCase() === normalizedHandle
    );

  const studioStore = useMemo(
    () => resolveStoreByHandle(studio, normalizedHandle, directBio?.ownerEmail),
    [studio, normalizedHandle, directBio?.ownerEmail]
  );

  const canonicalBio = useMemo(
    () =>
      directBio ??
      (studioStore?.legacyBioUsername ? platform.bioPages[studioStore.legacyBioUsername] : undefined) ??
      resolveActiveBioPage(platform.bioPages, studioStore?.ownerEmail, normalizedHandle),
    [directBio, studioStore?.legacyBioUsername, studioStore?.ownerEmail, platform.bioPages, normalizedHandle]
  );

  const canonicalHandle = resolveCanonicalCreatorHandle({
    bioUsername: canonicalBio?.username,
    store: studioStore,
    fallback: normalizedHandle,
  });

  // Redirect duplicate/alias handles to single canonical /store/[canonicalHandle]
  useEffect(() => {
    if (!hydrated) return;
    if (canonicalHandle && normalizedHandle && canonicalHandle !== normalizedHandle && (canonicalBio || studioStore)) {
      router.replace(`/store/${encodeURIComponent(canonicalHandle)}`);
    }
  }, [hydrated, canonicalHandle, normalizedHandle, canonicalBio, studioStore, router]);

  useEffect(() => {
    if (hydrated && studioStore?.id) {
      trackEvent(studioStore.id, "PAGE_VIEW", undefined, "dedicated_store");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, studioStore?.id]);

  const matchedListing = useMemo(
    () =>
      demoState.listings.find(
        (l) =>
          l.slug.toLowerCase() === canonicalHandle ||
          l.handle.replace(/^@+/, "").toLowerCase() === canonicalHandle ||
          (studioStore?.ownerEmail && l.ownerEmail.toLowerCase() === studioStore.ownerEmail.toLowerCase())
      ),
    [demoState.listings, canonicalHandle, studioStore?.ownerEmail]
  );

  const isOwner = Boolean(
    user?.email &&
      ((studioStore?.ownerEmail && user.email.toLowerCase() === studioStore.ownerEmail.toLowerCase()) ||
        (canonicalBio?.ownerEmail && user.email.toLowerCase() === canonicalBio.ownerEmail.toLowerCase()) ||
        user.role === "ADMIN" ||
        user.role === "SUPER_ADMIN")
  );

  const creatorName = resolveCleanCreatorName(
    [
      canonicalBio?.displayName,
      matchedListing?.displayName,
      isOwner ? user?.displayName : undefined,
      studioStore?.publishedSnapshot?.displayName,
      studioStore?.displayName,
    ],
    canonicalHandle,
    [studioStore?.handle, studioStore?.ownerEmail?.split("@")[0]]
  );

  const avatarSrc =
    resolveBioAvatar(canonicalBio, platform.creatorMedia, matchedListing?.slug).src ||
    studioStore?.publishedSnapshot?.avatarUrl ||
    studioStore?.avatarUrl ||
    undefined;

  const rawBanner = resolveBioBanner(canonicalBio, platform.bioPages);
  const coverSrc =
    rawBanner ||
    studioStore?.publishedSnapshot?.coverUrl ||
    studioStore?.coverUrl ||
    (canonicalBio ? DEFAULT_BIO_BANNERS[canonicalBio.username] : undefined);

  const liveOffers = useMemo(
    () =>
      studioStore
        ? studio.offers.filter(
            (o) =>
              o.storeId === studioStore.id &&
              o.status === "LIVE" &&
              (o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
          )
        : [],
    [studio.offers, studioStore]
  );

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveOffers.filter((o) => {
      if (filter === "DIGITAL_DOWNLOAD" && o.type !== "DIGITAL_DOWNLOAD") return false;
      if (filter === "COURSE" && o.type !== "COURSE") return false;
      if (filter === "FEATURED" && !o.isFeatured) return false;
      if (!q) return true;
      return `${o.title} ${o.subtitle} ${o.description} ${(o.tags ?? []).join(" ")}`.toLowerCase().includes(q);
    });
  }, [liveOffers, filter, searchQuery]);

  const digitalCount = liveOffers.filter((o) => o.type === "DIGITAL_DOWNLOAD").length;
  const courseCount = liveOffers.filter((o) => o.type === "COURSE").length;
  const featuredCount = liveOffers.filter((o) => o.isFeatured).length;

  function openOfferModal(offer: StudioOffer) {
    if (studioStore) trackEvent(studioStore.id, "OFFER_CLICK", offer.id, "dedicated_store");
    setSelectedImg(offer.coverUrl || offer.galleryUrls?.[0] || null);
    setActiveOffer(offer);
  }

  async function handleShareStore() {
    const url =
      typeof window !== "undefined"
        ? window.location.href
        : `https://www.degepe.com/store/${canonicalHandle}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  if (!hydrated) {
    return <StorePageSkeleton />;
  }

  if (!studioStore && !canonicalBio) {
    return (
      <div className="bio-scope min-h-screen flex flex-col items-center justify-center px-4 text-center space-y-3">
        <ShoppingBag className="h-10 w-10 text-[var(--studio-fg-muted)]" />
        <h1 className="text-xl font-bold text-[var(--studio-fg)]">Store not found</h1>
        <p className="text-sm text-[var(--studio-fg-secondary)]">
          This creator hasn&apos;t set up a dedicated store yet.
        </p>
        <Link href="/" className="inline-flex h-10 items-center rounded-xl bg-[var(--studio-accent)] px-4 text-sm font-semibold text-white">
          Explore Degepe
        </Link>
      </div>
    );
  }

  return (
    <FadeHandoff className="bio-scope min-h-screen w-full">
      <div className="mx-auto max-w-[1160px] min-h-screen flex flex-col bg-[var(--studio-bg)] sm:border-x sm:border-[var(--studio-border)]">
        {/* Dedicated Store Header */}
        <header className="sticky top-0 z-30 flex h-[54px] items-center justify-between gap-3 bg-[var(--studio-surface)]/95 backdrop-blur-md px-4 sm:px-6 border-b border-[var(--studio-border)]">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={`/bio/${encodeURIComponent(canonicalHandle)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 text-xs font-bold text-[var(--studio-fg)] hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)] shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bio &amp; Links</span>
              <span className="sm:hidden">Bio</span>
            </Link>
            <StudioWordmark href="/" widthPx={92} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <Link
                href="/dashboard?tab=bio"
                className="hidden sm:inline-flex h-8 items-center rounded-full border border-[var(--studio-border)] px-3 text-xs font-bold text-[var(--studio-fg-secondary)] hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
              >
                Manage Store
              </Link>
            )}
            <button
              type="button"
              onClick={() => void handleShareStore()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs font-bold text-[var(--studio-fg)] cursor-pointer hover:border-[var(--studio-accent)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Share Store"}</span>
            </button>
          </div>
        </header>

        {/* Compact Store Hero Banner */}
        <section className="relative overflow-hidden border-b border-[var(--studio-border)] bg-[var(--studio-surface)]">
          <div className="relative h-[96px] sm:h-[120px] w-full overflow-hidden bg-[#0b1221]">
            {coverSrc && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={coverSrc} alt="" className="h-full w-full object-cover object-center opacity-80" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
          </div>

          <div className="px-4 sm:px-6 pb-5 pt-0 flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-9 relative z-10">
            <div className="flex items-end gap-3.5 min-w-0">
              <div className="h-[72px] w-[72px] sm:h-[84px] sm:w-[84px] shrink-0 rounded-2xl border-4 border-[var(--studio-surface)] bg-[var(--studio-bg)] overflow-hidden shadow-md">
                {avatarSrc ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={avatarSrc} alt={creatorName} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xl font-extrabold" style={{ color: "var(--studio-accent)" }}>
                    {creatorName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0 pb-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="rounded-full bg-[var(--studio-accent-soft)] px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--studio-accent)" }}>
                    Official Store
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                  <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-[var(--studio-fg)] truncate">
                    {creatorName}
                  </h1>
                  {(studioStore?.isVerified || matchedListing?.isVerified) && (
                    <VerifiedBlueBadge className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  )}
                </div>
                <p className="text-xs text-[var(--studio-fg-secondary)] truncate">
                  @{canonicalHandle} · {studioStore?.storeHeadline || canonicalBio?.headline || "Digital Products & Online Courses"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 font-bold text-[var(--studio-fg)] tabular-nums">
                {liveOffers.length} Item{liveOffers.length === 1 ? "" : "s"}
              </span>
              <Link
                href={`/me/purchases`}
                className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 font-bold text-[var(--studio-fg-secondary)] hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
              >
                My Purchases
              </Link>
            </div>
          </div>
        </section>

        {/* Search + Filter Bar — Spring Tab Pill Glide */}
        <section className="px-4 sm:px-6 pt-5 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabPillGlide
            ariaLabel="Filter store items"
            value={filter}
            onChange={(next) => setFilter(next)}
            className="flex-wrap rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)]"
            pillClassName="rounded-full"
            pillStyle={{ backgroundColor: "var(--studio-accent)" }}
            inactiveTextClassName="text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]"
            buttonClassName="h-8 px-3.5 text-xs rounded-full"
            items={[
              { value: "ALL", label: `All (${liveOffers.length})` },
              { value: "DIGITAL_DOWNLOAD", label: `Digital Products (${digitalCount})` },
              { value: "COURSE", label: `Courses (${courseCount})` },
              ...(featuredCount > 0 ? [{ value: "FEATURED" as const, label: `Featured (${featuredCount})` }] : []),
            ]}
          />

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-[var(--studio-fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products or courses…"
              className="h-9 w-full rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] pl-8 pr-3 text-xs outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
        </section>

        {/* Dedicated Store Grid */}
        <main className="flex-1 px-4 sm:px-6 pb-10">
          {filteredOffers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--studio-border)] bg-[var(--studio-surface)] py-14 px-4 text-center space-y-2">
              <ShoppingBag className="h-8 w-8 mx-auto text-[var(--studio-fg-muted)]" />
              <h2 className="text-base font-bold text-[var(--studio-fg)]">No items found</h2>
              <p className="text-xs text-[var(--studio-fg-muted)]">
                {searchQuery ? "Try clearing your search query." : "Products and courses published by this creator will appear here."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredOffers.map((offer) => {
                const isCourse = offer.type === "COURSE";
                const hasCompare =
                  typeof offer.compareAtPriceMinor === "number" && offer.compareAtPriceMinor > offer.priceMinor;
                const discountPct = hasCompare
                  ? Math.round(((offer.compareAtPriceMinor! - offer.priceMinor) / offer.compareAtPriceMinor!) * 100)
                  : 0;
                const checkoutHref = `/store/${encodeURIComponent(canonicalHandle)}/p/${encodeURIComponent(offer.slug)}`;

                return (
                  <VelocityTilt
                    key={offer.id}
                    maxTiltDeg={4}
                    className="h-full rounded-2xl"
                  >
                  <article
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] shadow-xs hover:border-[var(--studio-accent)] hover:shadow-md transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => openOfferModal(offer)}
                      className="text-left cursor-pointer"
                    >
                      <div className="relative h-[148px] w-full overflow-hidden bg-[var(--studio-bg)]">
                        {offer.coverUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={offer.coverUrl}
                            alt={offer.title}
                            className="h-full w-full object-cover object-center group-hover:scale-[1.02] transition-transform"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            {isCourse ? (
                              <GraduationCap className="h-10 w-10 text-[var(--studio-fg-muted)]" />
                            ) : (
                              <ShoppingBag className="h-10 w-10 text-[var(--studio-fg-muted)]" />
                            )}
                          </div>
                        )}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white shadow-xs"
                            style={{ backgroundColor: "var(--studio-accent)" }}
                          >
                            {isCourse ? "Course" : "Product"}
                          </span>
                          {hasCompare && discountPct > 0 && (
                            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9.5px] font-extrabold text-white shadow-xs">
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex flex-1 flex-col p-4 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => openOfferModal(offer)}
                        className="text-left space-y-1 cursor-pointer flex-1"
                      >
                        <h2 className="text-[15px] font-extrabold text-[var(--studio-fg)] leading-snug line-clamp-2 group-hover:text-[var(--studio-accent)] transition-colors">
                          {offer.title}
                        </h2>
                        {offer.subtitle && (
                          <p className="text-xs font-semibold text-[var(--studio-fg-secondary)] line-clamp-1">
                            {offer.subtitle}
                          </p>
                        )}
                        {offer.description && (
                          <p className="text-[11.5px] text-[var(--studio-fg-muted)] line-clamp-2 leading-relaxed">
                            {resolveCleanOfferDescription(offer.description, creatorName, [
                              studioStore?.handle,
                              studioStore?.ownerEmail?.split("@")[0],
                            ])}
                          </p>
                        )}
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[var(--studio-fg-muted)]">
                        {offer.accessDuration && (
                          <span className="rounded-full bg-[var(--studio-bg)] px-2 py-0.5">{offer.accessDuration}</span>
                        )}
                        {(offer.uploadedFiles?.length ?? 0) > 0 && (
                          <span className="rounded-full bg-[var(--studio-bg)] px-2 py-0.5">
                            {offer.uploadedFiles!.length} File{offer.uploadedFiles!.length === 1 ? "" : "s"}
                          </span>
                        )}
                        {(offer.lessons?.length ?? 0) > 0 && (
                          <span className="rounded-full bg-[var(--studio-bg)] px-2 py-0.5">
                            {offer.lessons!.length} Lesson{offer.lessons!.length === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--studio-border)]">
                        <div className="min-w-0">
                          <span className="text-lg font-extrabold text-[var(--studio-fg)] tabular-nums">
                            {offer.priceMinor === 0 ? (
                              "FREE"
                            ) : (
                              <NumberRoll
                                value={offer.priceMinor}
                                formatted={formatStudioMoney(offer.priceMinor, offer.currency, { compact: true })}
                              />
                            )}
                          </span>
                          {hasCompare && (
                            <span className="ml-1.5 text-xs text-[var(--studio-fg-muted)] line-through tabular-nums">
                              {formatStudioMoney(offer.compareAtPriceMinor!, offer.currency, { compact: true })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openOfferModal(offer)}
                            className="inline-flex h-9 items-center rounded-xl border border-[var(--studio-border)] px-2.5 text-[11px] font-bold text-[var(--studio-fg-secondary)] hover:border-[var(--studio-accent)] cursor-pointer"
                          >
                            Details
                          </button>
                          <Link
                            href={checkoutHref}
                            className="inline-flex h-9 items-center gap-1 rounded-xl bg-[var(--studio-accent)] px-3.5 text-xs font-bold text-white hover:bg-[var(--studio-accent-hover)]"
                          >
                            {offer.priceMinor === 0 ? "Get" : isCourse ? "Enroll" : "Buy"}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                  </VelocityTilt>
                );
              })}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-[var(--studio-border)] py-5 px-4 sm:px-6 text-center text-xs text-[var(--studio-fg-secondary)] flex flex-wrap items-center justify-between gap-3">
          <Link href={`/bio/${encodeURIComponent(canonicalHandle)}`} className="font-bold hover:text-[var(--studio-accent)]">
            ← Visit {creatorName}&apos;s Bio &amp; Links (@{canonicalHandle})
          </Link>
          <span className="inline-flex items-center gap-1.5">
            <span>Powered by</span>
            <StudioWordmark href="/" widthPx={62} />
          </span>
        </footer>
      </div>

      {/* PREMIUM COMPACT-BANNER 2-COLUMN INFORMATIONAL POPUP (portaled above Stack Recede shell) */}
      {activeOffer && typeof document !== "undefined" && (() => {
        const isCourse = activeOffer.type === "COURSE";
        const checkoutHref = `/store/${encodeURIComponent(canonicalHandle)}/p/${encodeURIComponent(activeOffer.slug)}`;
        const allImages = [
          ...(activeOffer.coverUrl ? [activeOffer.coverUrl] : []),
          ...(activeOffer.galleryUrls ?? []),
        ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);
        const heroImg = selectedImg || allImages[0] || null;
        const hasCompare =
          typeof activeOffer.compareAtPriceMinor === "number" &&
          activeOffer.compareAtPriceMinor > activeOffer.priceMinor;
        const discountPct = hasCompare
          ? Math.round(
              ((activeOffer.compareAtPriceMinor! - activeOffer.priceMinor) /
                activeOffer.compareAtPriceMinor!) *
                100
            )
          : 0;
        const lessonsSorted = [...(activeOffer.lessons ?? [])].sort(
          (a, b) => a.displayOrder - b.displayOrder
        );
        const safeDirectPay =
          activeOffer.priceMinor > 0 && activeOffer.paymentLinkUrl && activeOffer.paymentMode !== "DEGEPE_CHECKOUT"
            ? sanitizePaymentLinkUrl(activeOffer.paymentLinkUrl)
            : null;

        return createPortal(
          <div
            className="bio-scope fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setActiveOffer(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-[980px] max-h-[calc(var(--vvh,100dvh)-1rem)] sm:max-h-[calc(var(--vvh,100dvh)-2rem)] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--studio-border)] px-4 py-2.5 sm:px-6 sm:py-3">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white" style={{ backgroundColor: "var(--studio-accent)" }}>
                    {isCourse ? <GraduationCap className="h-3 w-3" /> : <ShoppingBag className="h-3 w-3" />}
                    {isCourse ? "Online Course" : "Digital Product"}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-[var(--studio-fg-muted)]">
                    by {creatorName} (@{canonicalHandle})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOffer(null)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-bg)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-5">
                <div className="grid gap-4 lg:grid-cols-12 lg:gap-6 items-start">
                  <div className="lg:col-span-5 space-y-3">
                    {heroImg && (
                      <div className="space-y-2">
                        <div className="relative h-[132px] sm:h-[168px] lg:h-[188px] w-full overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={heroImg} alt={activeOffer.title} className="h-full w-full object-cover" />
                          {hasCompare && discountPct > 0 && (
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>
                        {allImages.length > 1 && (
                          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                            {allImages.map((u, idx) => (
                              <button
                                key={`${u.slice(0, 20)}-${idx}`}
                                type="button"
                                onClick={() => setSelectedImg(u)}
                                className={cn("h-11 w-14 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer", heroImg === u ? "border-[var(--studio-accent)]" : "border-transparent opacity-70")}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={u} alt="" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-2">
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-extrabold text-[var(--studio-fg)] tabular-nums">
                            {activeOffer.priceMinor === 0 ? "FREE" : formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}
                          </span>
                          {hasCompare && (
                            <span className="text-sm text-[var(--studio-fg-muted)] line-through tabular-nums">
                              {formatStudioMoney(activeOffer.compareAtPriceMinor!, activeOffer.currency, { compact: true })}
                            </span>
                          )}
                        </div>
                        {activeOffer.allowCoupons !== false && activeOffer.priceMinor > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <Tag className="h-2.5 w-2.5" /> Coupon at checkout
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                          <p className="text-[9.5px] font-bold uppercase text-[var(--studio-fg-muted)] flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> Access</p>
                          <p className="font-bold text-[var(--studio-fg)] truncate">{activeOffer.accessDuration || "Lifetime"}</p>
                        </div>
                        <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                          <p className="text-[9.5px] font-bold uppercase text-[var(--studio-fg-muted)] flex items-center gap-1"><ShieldCheck className="h-2.5 w-2.5 text-emerald-500" /> License</p>
                          <p className="font-bold text-[var(--studio-fg)] truncate">{activeOffer.licenseType || "Personal Use"}</p>
                        </div>
                      </div>
                      {activeOffer.refundPolicy && (
                        <p className="text-[10.5px] text-[var(--studio-fg-secondary)]"><strong>Refunds:</strong> {activeOffer.refundPolicy}</p>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[var(--studio-fg)] leading-snug">{activeOffer.title}</h2>
                      {activeOffer.subtitle && <p className="mt-0.5 text-xs sm:text-sm font-semibold" style={{ color: "var(--studio-accent)" }}>{activeOffer.subtitle}</p>}
                      {activeOffer.description && (
                        <p className="mt-2 text-xs sm:text-[13px] text-[var(--studio-fg-secondary)] leading-relaxed whitespace-pre-line">
                          {resolveCleanOfferDescription(activeOffer.description, creatorName, [
                            studioStore?.handle,
                            studioStore?.ownerEmail?.split("@")[0],
                          ])}
                        </p>
                      )}
                    </div>

                    {activeOffer.highlights && activeOffer.highlights.length > 0 && (
                      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1.5 text-xs">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">What You&apos;ll Get</p>
                        <div className="grid sm:grid-cols-2 gap-1">
                          {activeOffer.highlights.map((h, i) => (
                            <p key={i} className="flex items-start gap-1.5 text-[var(--studio-fg)]"><Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" /><span>{h}</span></p>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeOffer.uploadedFiles && activeOffer.uploadedFiles.length > 0 && (
                      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-1.5 text-[11px]">
                        <p className="font-extrabold uppercase tracking-wider text-[var(--studio-fg)] flex items-center gap-1.5"><Layers className="h-3.5 w-3.5" style={{ color: "var(--studio-accent)" }} /> Included Files ({activeOffer.uploadedFiles.length})</p>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {activeOffer.uploadedFiles.map((f) => (
                            <div key={f.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                              <span className="truncate font-semibold">{getFileBadgeLabel(f.name, f.mimeType)} · {f.name}</span>
                              <span className="shrink-0 text-[10px] text-[var(--studio-fg-muted)]">{formatBytesLabel(f.sizeBytes)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {lessonsSorted.length > 0 && (
                      <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-3 space-y-1.5 text-[11px]">
                        <p className="font-extrabold uppercase tracking-wider text-[var(--studio-fg)] flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5" style={{ color: "var(--studio-accent)" }} /> Curriculum ({lessonsSorted.length} lessons)</p>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {lessonsSorted.map((l, idx) => (
                            <div key={l.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 py-1.5">
                              <p className="font-bold truncate">{idx + 1}. {l.title}</p>
                              <p className="text-[10px] text-[var(--studio-fg-muted)] flex items-center gap-1">{l.isSample && <PlayCircle className="h-2.5 w-2.5 text-emerald-600" />} {l.durationLabel || l.sectionTitle}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeOffer.testimonials && activeOffer.testimonials.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--studio-fg)] flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" /> Reviews</p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {activeOffer.testimonials.map((t) => (
                            <div key={t.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 text-[11px]">
                              <p className="italic text-[var(--studio-fg-secondary)]">&ldquo;{t.quote}&rdquo;</p>
                              <p className="font-bold text-[var(--studio-fg)] mt-1">— {t.author}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeOffer.faqs && activeOffer.faqs.length > 0 && (
                      <div className="space-y-1">
                        {activeOffer.faqs.map((faq) => (
                          <details key={faq.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs">
                            <summary className="font-bold cursor-pointer">{faq.question}</summary>
                            <p className="mt-1 text-[11px] text-[var(--studio-fg-secondary)]">{faq.answer}</p>
                          </details>
                        ))}
                      </div>
                    )}
                    <p className="flex items-center gap-1.5 text-[11px] text-[var(--studio-fg-muted)]">
                      <FileText className="h-3.5 w-3.5" /> {activeOffer.fulfillmentNote || "Instant protected access delivered immediately after checkout."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="shrink-0 border-t border-[var(--studio-border)] bg-[var(--studio-surface)] px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <span className="text-lg font-extrabold text-[var(--studio-fg)] tabular-nums">
                    {activeOffer.priceMinor === 0 ? "Free" : formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}
                  </span>
                  <p className="text-[10.5px] text-[var(--studio-fg-muted)]">Coupon accepted on the next checkout page</p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {safeDirectPay?.valid && safeDirectPay.url && (
                    <a href={safeDirectPay.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/10 px-3.5 text-xs font-bold text-emerald-700">
                      <ExternalLink className="h-3.5 w-3.5" /> Direct Link
                    </a>
                  )}
                  <Link
                    href={checkoutHref}
                    className="inline-flex h-11 flex-1 sm:flex-none sm:min-w-[230px] items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-bold text-white hover:bg-[var(--studio-accent-hover)]"
                  >
                    {activeOffer.priceMinor === 0 ? <>Get free access <ArrowRight className="h-4 w-4" /></> : <><Lock className="h-4 w-4" /> Pay securely · {formatStudioMoney(activeOffer.priceMinor, activeOffer.currency, { compact: true })}</>}
                  </Link>
                </div>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}
    </FadeHandoff>
  );
}
