"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  ShieldCheck,
  ArrowLeft,
  Link2,
  MousePointerClick,
  QrCode,
  ImagePlus,
} from "lucide-react";
import { usePlatformStore } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { useLocalAuth } from "@/lib/client-auth";
import { ShareButton } from "@/components/share-modal";
import { CreatorAvatar, SocialLinkAvatar } from "@/components/creator-media";
import {
  DEFAULT_BIO_BANNERS,
  resolveBioAvatar,
  resolveBioBanner,
} from "@/services/media";
import {
  resolveStoreByHandle,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import { StudioPublicBioView } from "@/components/creator-studio/public-bio-view";
import { cn } from "@/lib/utils";

export default function BioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const { user } = useLocalAuth();
  const { platform, recordBioLinkClick } = usePlatformStore();
  const { state } = useDemoStore();
  const { studio, hydrated: studioHydrated, trackEvent, recordSandboxOrder } = useCreatorStudioStore();
  const [buySlug, setBuySlug] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      setBuySlug(sp.get("buy"));
    }
  }, []);

  // Check if a published Creator Studio Storefront exists for this handle or alias
  const studioStore = useMemo(
    () => resolveStoreByHandle(studio, username),
    [studio, username]
  );

  useEffect(() => {
    if (studioHydrated && studioStore?.status === "LIVE") {
      trackEvent(studioStore.id, "PAGE_VIEW", undefined, "bio");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioHydrated, studioStore?.id]);

  const bio = platform.bioPages[username];
  const listing = state.listings.find((l) => l.slug === username);

  const visibleLinks = useMemo(
    () =>
      bio
        ? [...bio.links].filter((l) => l.isVisible).sort((a, b) => a.order - b.order)
        : [],
    [bio]
  );

  const rawBannerUrl = resolveBioBanner(bio, platform.bioPages);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [fetchedAvatars, setFetchedAvatars] = useState<Record<string, string>>({});

  useEffect(() => {
    setBannerFailed(false);
  }, [rawBannerUrl]);

  const bannerUrl =
    bannerFailed && rawBannerUrl?.startsWith("/api/v1/media/banner")
      ? (DEFAULT_BIO_BANNERS[bio?.username ?? username] ?? undefined)
      : rawBannerUrl;

  useEffect(() => {
    if (studioStore?.status === "LIVE") return;
    if (typeof window === "undefined" || visibleLinks.length === 0) return;

    for (const link of visibleLinks.slice(0, 12)) {
      if (link.avatarUrl || fetchedAvatars[link.id]) continue;
      const norm = (link.url || "").trim().toLowerCase().replace(/\/+$/, "");
      const matchedListing = state.listings.find(
        (l) => (l.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "") === norm
      );
      const cachedSrc = matchedListing ? platform.creatorMedia[matchedListing.slug]?.src : undefined;
      if (cachedSrc) {
        setFetchedAvatars((prev) => ({ ...prev, [link.id]: cachedSrc }));
        continue;
      }
      if (!/^https?:\/\//i.test(link.url)) continue;

      const guardKey = `cr_bio_pub_avatar_${link.id}`;
      if (window.sessionStorage.getItem(guardKey)) continue;
      window.sessionStorage.setItem(guardKey, "1");

      void fetch(`/api/v1/social/avatar?url=${encodeURIComponent(link.url)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.avatarUrl) {
            setFetchedAvatars((prev) => ({ ...prev, [link.id]: data.avatarUrl }));
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioStore?.status, visibleLinks.length, state.listings.length]);

  // Serve merged Bio + Store (Digital Products & Courses + inline Checkout)
  if (studioStore && studioStore.status === "LIVE" && studioStore.publishedSnapshot) {
    const storeOffers = studio.offers.filter(
      (o) =>
        o.storeId === studioStore.id &&
        o.status === "LIVE" &&
        (o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
    );
    return (
      <StudioPublicBioView
        store={studioStore}
        snapshot={studioStore.publishedSnapshot}
        offers={storeOffers}
        initialBuySlug={buySlug}
        onOfferClick={(offerId) => trackEvent(studioStore.id, "OFFER_CLICK", offerId, "bio")}
        onQuickCheckout={({ offer, buyerName, buyerEmail }) => {
          const { order } = recordSandboxOrder({
            storeId: studioStore.id,
            offer,
            buyerName,
            buyerEmail,
            marketingOptIn: false,
            attributionSource: "merged_bio_store",
          });
          return { orderNumber: order.orderNumber, totalMinor: order.totalPayableMinor };
        }}
      />
    );
  }

  // Seamless legacy fallback so existing published Bio Pages are never lost
  if (!bio || !bio.published) {
    return (
      <div className="bio-scope min-h-screen flex items-center justify-center px-4 py-20">
        <div className="mx-auto max-w-md text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1E8] text-[#EB5000]">
            <Link2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0B101C]">Bio Page Not Published Yet</h1>
          <p className="text-sm text-[#495467]">
            This creator hasn&apos;t published their storefront page yet.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {listing && (
              <Link
                href={`/creator/${listing.slug}`}
                className="inline-flex h-10 items-center rounded-xl border border-[#EADBD1] bg-white px-4 text-xs font-semibold text-[#0B101C]"
              >
                View Profile
              </Link>
            )}
            <Link
              href="/studio"
              className="inline-flex h-10 items-center rounded-xl bg-[#EB5000] px-4 text-xs font-semibold text-white hover:bg-[#CF4500]"
            >
              Create My Page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const resolvedAvatar = resolveBioAvatar(bio, platform.creatorMedia);
  const bannerFit = bio.bannerFit ?? "cover";
  const isOwner =
    Boolean(user?.email) &&
    (user!.email.toLowerCase() === bio.ownerEmail.toLowerCase() ||
      user?.role === "ADMIN" ||
      user?.role === "SUPER_ADMIN");

  const isGrid = bio.template === "GRID";
  const isAccent = bio.template === "ACCENT";
  const isEditorial = bio.template === "EDITORIAL";

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 space-y-5">
      <div className="flex items-center justify-between text-xs">
        <Link
          href={`/creator/${bio.username}`}
          className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Full Profile
        </Link>
        <ShareButton
          title={`${bio.displayName} Bio`}
          url={`/bio/${bio.username}`}
          label="Share Bio"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold text-[var(--fg)]"
        />
      </div>

      <section
        className={cn(
          "overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]",
          isAccent && "border-[var(--accent)]/40"
        )}
      >
        <div className={cn("relative aspect-[3/1] w-full overflow-hidden bg-gradient-to-r", bio.coverGradient)}>
          {bannerUrl && !bannerFailed && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={bannerUrl}
              alt={`${bio.displayName} banner`}
              onError={() => setBannerFailed(true)}
              className={cn(
                "absolute inset-0 h-full w-full",
                bannerFit === "contain" ? "object-contain p-2" : "object-cover"
              )}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
          {isOwner && (
            <Link
              href="/studio"
              className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/50 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-white border border-white/20 hover:bg-black/65 transition-colors"
            >
              <ImagePlus className="h-3 w-3" /> Open Studio
            </Link>
          )}
        </div>

        <div className="px-5 pb-7 sm:px-8 text-center">
          <div className="relative z-10 -mt-12 mx-auto w-fit rounded-2xl border-4 border-[var(--surface)] shadow-sm">
            <CreatorAvatar
              name={bio.displayName}
              initials={bio.initials}
              src={resolvedAvatar.src}
              imageType={resolvedAvatar.imageType}
              accentGradient={bio.accentColor}
              sizePx={88}
              roundedClass="rounded-xl"
              cropZoom={resolvedAvatar.cropZoom}
              cropX={resolvedAvatar.cropX}
              cropY={resolvedAvatar.cropY}
              rotation={resolvedAvatar.rotation}
            />
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5">
            <h1 className={cn("text-xl font-bold text-[var(--fg)]", isEditorial && "tracking-tight text-2xl")}>
              {bio.displayName}
            </h1>
            {listing?.isVerified && <ShieldCheck className="h-4 w-4 text-[#10B981]" />}
          </div>

          <p className="mt-1 text-xs font-medium" style={{ color: "var(--accent)" }}>
            @{bio.username} · {bio.countryCode}
          </p>
          <p className="mt-2 text-sm text-[var(--fg)] font-medium">{bio.headline}</p>
          <p className="mt-1.5 text-xs text-[var(--fg-muted)] leading-relaxed max-w-md mx-auto">
            {bio.bio}
          </p>

          <div className={cn("mt-6", isGrid ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5" : "space-y-2.5")}>
            {visibleLinks.map((link) => {
              const linkSrc = link.avatarUrl ?? fetchedAvatars[link.id];
              return (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordBioLinkClick(bio.username, link.id)}
                  className={cn(
                    "group flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all hover:scale-[1.01]",
                    isAccent
                      ? "border-transparent text-white"
                      : isEditorial
                        ? "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface-muted)]/55 hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                  )}
                  style={isAccent ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SocialLinkAvatar platform={link.platform} label={link.label} src={linkSrc} sizePx={40} />
                    <div className="min-w-0">
                      <p className={cn("text-sm font-bold truncate", isAccent ? "text-white" : "text-[var(--fg)]")}>
                        {link.label}
                      </p>
                      <p className={cn("text-[11px] flex items-center gap-2", isAccent ? "text-white/80" : "text-[var(--fg-muted)]")}>
                        <span>{link.platform}</span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums">
                          <MousePointerClick className="h-3 w-3" /> {link.clicks}
                        </span>
                      </p>
                    </div>
                  </div>
                  <ExternalLink className={cn("h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5", isAccent ? "text-white/90" : "text-[var(--fg-muted)]")} />
                </a>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[var(--fg-muted)]">
            <QrCode className="h-3.5 w-3.5" />
            <span>{visibleLinks.length} connected destination{visibleLinks.length === 1 ? "" : "s"}</span>
            {!bio.hideBranding && (
              <>
                <span>·</span>
                <Link href="/pricing" className="hover:underline" style={{ color: "var(--accent)" }}>
                  Powered by Degepe
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
