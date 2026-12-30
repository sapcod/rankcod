"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { resolveActiveBioPage, usePlatformStore } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { useLocalAuth } from "@/lib/client-auth";
import {
  DEFAULT_BIO_BANNERS,
  resolveBioAvatar,
  resolveBioBanner,
} from "@/services/media";
import {
  resolveCanonicalCreatorHandle,
  resolveCleanCreatorName,
  resolveStoreByHandle,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import type {
  StudioPageRevision,
  StudioSocialLinks,
  StudioStore,
} from "@/services/creator-studio/types";
import {
  StudioPublicBioView,
  type PublicBioSocialLink,
} from "@/components/creator-studio/public-bio-view";

function cleanCreatorName(
  candidates: Array<string | undefined | null>,
  handle: string
): string {
  for (const raw of candidates) {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) continue;
    if (trimmed.toLowerCase() === "my creator bio") continue;
    return trimmed;
  }
  return decodeURIComponent(handle)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ") || "Creator";
}

function extractSocialLinks(
  links: Array<{ platform: string; url: string }>,
  base: StudioSocialLinks = {}
): StudioSocialLinks {
  const next: StudioSocialLinks = { ...base };
  for (const link of links) {
    const p = (link.platform || "").toLowerCase();
    if (!next.instagram && p.includes("instagram")) next.instagram = link.url;
    else if (!next.youtube && p.includes("youtube")) next.youtube = link.url;
    else if (!next.x && (p === "x" || p.includes("twitter"))) next.x = link.url;
    else if (!next.website && p.includes("website")) next.website = link.url;
  }
  return next;
}

export default function BioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const router = useRouter();
  const { user } = useLocalAuth();
  const { platform, recordBioLinkClick } = usePlatformStore();
  const { state } = useDemoStore();
  const { studio, hydrated: studioHydrated, trackEvent, recordSandboxOrder } =
    useCreatorStudioStore();
  const [buySlug, setBuySlug] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      setBuySlug(sp.get("buy"));
    }
  }, []);

  const normalizedHandle = decodeURIComponent(username).trim().toLowerCase().replace(/^@+/, "");
  const directBio =
    platform.bioPages[username] ??
    platform.bioPages[normalizedHandle] ??
    Object.values(platform.bioPages).find(
      (b) => b.username.trim().toLowerCase() === normalizedHandle
    );
  const listing = state.listings.find(
    (l) =>
      l.slug.toLowerCase() === normalizedHandle ||
      l.handle.replace(/^@+/, "").toLowerCase() === normalizedHandle
  );

  // Check if a Creator Studio Storefront exists for this handle, alias, legacy bio username, or owner
  const studioStore = useMemo(
    () =>
      resolveStoreByHandle(
        studio,
        normalizedHandle,
        directBio?.ownerEmail ?? listing?.ownerEmail
      ),
    [studio, normalizedHandle, directBio?.ownerEmail, listing?.ownerEmail]
  );

  // Match legacy Bio Page (by username, alias, store's legacyBioUsername, or ownerEmail)
  const bio =
    directBio ??
    (studioStore?.legacyBioUsername
      ? platform.bioPages[studioStore.legacyBioUsername]
      : undefined) ??
    resolveActiveBioPage(
      platform.bioPages,
      studioStore?.ownerEmail ?? listing?.ownerEmail,
      normalizedHandle
    );

  // Enforce SINGLE canonical Bio handle per creator — redirect any duplicate/alias handle (e.g. /bio/sapcodcom -> /bio/sanjeev)
  const canonicalBioHandle = resolveCanonicalCreatorHandle({
    bioUsername: bio?.username,
    store: studioStore,
    fallback: normalizedHandle,
  });

  useEffect(() => {
    if (!studioHydrated) return;
    if (canonicalBioHandle && normalizedHandle && canonicalBioHandle !== normalizedHandle && (bio || studioStore)) {
      const qs = typeof window !== "undefined" ? window.location.search : "";
      router.replace(`/bio/${encodeURIComponent(canonicalBioHandle)}${qs}`);
    }
  }, [studioHydrated, canonicalBioHandle, normalizedHandle, bio, studioStore, router]);

  useEffect(() => {
    if (studioHydrated && studioStore?.status === "LIVE") {
      trackEvent(studioStore.id, "PAGE_VIEW", undefined, "bio");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioHydrated, studioStore?.id]);

  const visibleLinks = useMemo(
    () =>
      bio
        ? [...bio.links].filter((l) => l.isVisible).sort((a, b) => a.order - b.order)
        : [],
    [bio]
  );

  const rawBannerUrl = resolveBioBanner(bio, platform.bioPages);
  const [fetchedAvatars, setFetchedAvatars] = useState<Record<string, string>>({});
  const [fetchedHeroAvatar, setFetchedHeroAvatar] = useState<string | undefined>(undefined);

  // Match any verified listing owned by this creator for hero avatar fallback/backfill
  const creatorOwnerEmail = (studioStore?.ownerEmail ?? bio?.ownerEmail ?? listing?.ownerEmail ?? "").toLowerCase();
  const matchedVerifiedListing = useMemo(() => {
    if (listing?.isVerified && listing.publicUrl) return listing;
    if (!creatorOwnerEmail) return listing;
    return (
      state.listings.find(
        (l) =>
          l.ownerEmail.toLowerCase() === creatorOwnerEmail &&
          l.isVerified &&
          Boolean(l.publicUrl)
      ) ??
      state.listings.find(
        (l) => l.ownerEmail.toLowerCase() === creatorOwnerEmail && Boolean(l.publicUrl)
      ) ??
      listing
    );
  }, [listing, creatorOwnerEmail, state.listings]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    // 1. Fetch missing social link avatars (no sticky sessionStorage so retries work after fixes)
    for (const link of visibleLinks.slice(0, 12)) {
      if (link.avatarUrl || fetchedAvatars[link.id]) continue;
      const norm = (link.url || "").trim().toLowerCase().replace(/\/+$/, "");
      const matchedListing = state.listings.find(
        (l) => (l.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "") === norm
      );
      const cachedSrc = matchedListing
        ? platform.creatorMedia[matchedListing.slug]?.src
        : undefined;
      if (cachedSrc) {
        setFetchedAvatars((prev) => ({ ...prev, [link.id]: cachedSrc }));
        continue;
      }
      if (!/^https?:\/\//i.test(link.url)) continue;

      void fetch(`/api/v1/social/avatar?url=${encodeURIComponent(link.url)}`, {
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelled && data?.ok && data.avatarUrl) {
            setFetchedAvatars((prev) => ({ ...prev, [link.id]: data.avatarUrl }));
          }
        })
        .catch(() => {});
    }

    // 2. Backfill missing hero avatar for already-verified profiles right on page load
    const hasHeroAlready = Boolean(
      studioStore?.publishedSnapshot?.avatarUrl ||
        studioStore?.avatarUrl ||
        resolveBioAvatar(bio, platform.creatorMedia, matchedVerifiedListing?.slug).src ||
        fetchedHeroAvatar
    );
    if (!hasHeroAlready && matchedVerifiedListing?.publicUrl) {
      void fetch(
        `/api/v1/social/avatar?url=${encodeURIComponent(matchedVerifiedListing.publicUrl)}`,
        { cache: "no-store" }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelled && data?.ok && data.avatarUrl) {
            setFetchedHeroAvatar(data.avatarUrl);
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleLinks.length, state.listings.length, matchedVerifiedListing?.publicUrl]);

  const publicLegacyLinks: PublicBioSocialLink[] = useMemo(
    () =>
      visibleLinks.map((link) => ({
        id: link.id,
        platform: link.platform,
        label: link.label,
        url: link.url,
        avatarUrl: link.avatarUrl ?? fetchedAvatars[link.id],
        clicks: link.clicks,
      })),
    [visibleLinks, fetchedAvatars]
  );

  // Case 1: Studio Storefront exists and is either LIVE or has LIVE offers on a published Bio page
  // (merged with legacy Bio social links on ONE single page)
  const liveStoreOffers = studioStore
    ? studio.offers.filter(
        (o) =>
          o.storeId === studioStore.id &&
          o.status === "LIVE" &&
          (o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
      )
    : [];
  const shouldShowMergedStore = Boolean(
    studioStore &&
      ((studioStore.status === "LIVE" && studioStore.publishedSnapshot) ||
        (studioStore.status !== "UNPUBLISHED" &&
          liveStoreOffers.length > 0 &&
          (bio?.published || Boolean(buySlug))))
  );

  if (studioStore && shouldShowMergedStore) {
    const storeOffers = liveStoreOffers;
    const isOwner =
      Boolean(user?.email) &&
      (user!.email.toLowerCase() === studioStore.ownerEmail.toLowerCase() ||
        user?.role === "ADMIN" ||
        user?.role === "SUPER_ADMIN");
    const canonicalHandle = canonicalBioHandle;
    const baseSnapshot: StudioPageRevision =
      studioStore.publishedSnapshot ?? {
        id: `live_sync_${studioStore.id}`,
        revisionNumber: Math.max(1, studioStore.publishedVersion || 1),
        createdAt: studioStore.updatedAt || new Date().toISOString(),
        publishedAt: studioStore.updatedAt || new Date().toISOString(),
        status: "PUBLISHED",
        displayName: studioStore.displayName,
        bio: studioStore.bio || bio?.bio || bio?.headline || "",
        avatarUrl: studioStore.avatarUrl,
        coverUrl: studioStore.coverUrl,
        template: studioStore.template,
        themePalette: studioStore.themePalette,
        themeMode: studioStore.themeMode,
        buttonShape: studioStore.buttonShape,
        hideBranding: Boolean(studioStore.hideBranding || bio?.hideBranding),
        socialLinks: studioStore.socialLinks ?? {},
        blocks: studioStore.blocks ?? [],
      };
    const resolvedCreatorName = resolveCleanCreatorName(
      [
        bio?.displayName,
        listing?.displayName,
        isOwner ? user?.displayName : undefined,
        baseSnapshot.displayName,
        studioStore.displayName,
      ],
      canonicalHandle,
      [studioStore.handle, bio?.ownerEmail?.split("@")[0]]
    );
    const resolvedStudioAvatar =
      resolveBioAvatar(bio, platform.creatorMedia, matchedVerifiedListing?.slug).src ||
      baseSnapshot.avatarUrl ||
      studioStore.avatarUrl ||
      fetchedHeroAvatar ||
      publicLegacyLinks.find((l) => l.avatarUrl)?.avatarUrl ||
      undefined;
    const legacyBannerUrl =
      rawBannerUrl && rawBannerUrl.startsWith("/api/v1/media/banner")
        ? rawBannerUrl
        : (rawBannerUrl ?? (bio ? DEFAULT_BIO_BANNERS[bio.username] : undefined));
    const mergedSnapshot: StudioPageRevision = {
      ...baseSnapshot,
      displayName: resolvedCreatorName,
      bio: baseSnapshot.bio || bio?.bio || bio?.headline || "",
      avatarUrl: resolvedStudioAvatar,
      coverUrl: legacyBannerUrl || baseSnapshot.coverUrl || studioStore.coverUrl || undefined,
      socialLinks: extractSocialLinks(
        publicLegacyLinks,
        baseSnapshot.socialLinks
      ),
    };
    const displayStore: StudioStore = {
      ...studioStore,
      handle: canonicalHandle,
      isVerified: Boolean(studioStore.isVerified || listing?.isVerified),
    };

    const showStoreTab = studioStore.showStoreTabOnBio !== false || Boolean(buySlug);

    return (
      <StudioPublicBioView
        store={displayStore}
        snapshot={mergedSnapshot}
        offers={storeOffers}
        legacyLinks={publicLegacyLinks}
        isOwner={isOwner}
        initialBuySlug={buySlug}
        showStoreTab={showStoreTab}
        dedicatedStoreUrl={`/store/${encodeURIComponent(canonicalHandle)}`}
        onOfferClick={(offerId) =>
          trackEvent(studioStore.id, "OFFER_CLICK", offerId, "bio")
        }
        onLegacyLinkClick={
          bio ? (linkId) => recordBioLinkClick(bio.username, linkId) : undefined
        }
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

  // Case 2: Legacy-only Bio Page -> render in the EXACT SAME Store & Bio 2-tab style
  if (bio && bio.published) {
    const resolvedAvatar = resolveBioAvatar(
      bio,
      platform.creatorMedia,
      matchedVerifiedListing?.slug
    );
    const resolvedHeroAvatarSrc =
      resolvedAvatar.src ||
      fetchedHeroAvatar ||
      publicLegacyLinks.find((l) => l.avatarUrl)?.avatarUrl ||
      undefined;
    const bannerUrl =
      rawBannerUrl && rawBannerUrl.startsWith("/api/v1/media/banner")
        ? rawBannerUrl
        : (rawBannerUrl ?? DEFAULT_BIO_BANNERS[bio.username]);
    const now = bio.updatedAt || new Date().toISOString();
    const isOwner =
      Boolean(user?.email) &&
      (user!.email.toLowerCase() === bio.ownerEmail.toLowerCase() ||
        user?.role === "ADMIN" ||
        user?.role === "SUPER_ADMIN");
    const resolvedCreatorName = cleanCreatorName(
      [
        bio.displayName,
        listing?.displayName,
        isOwner ? user?.displayName : undefined,
      ],
      bio.username || username
    );

    const syntheticSnapshot: StudioPageRevision = {
      id: `legacy_rev_${bio.username}`,
      revisionNumber: 1,
      createdAt: now,
      publishedAt: now,
      status: "PUBLISHED",
      displayName: resolvedCreatorName,
      bio: bio.bio || bio.headline || "",
      avatarUrl: resolvedHeroAvatarSrc,
      coverUrl: bannerUrl || undefined,
      template: "STOREFRONT",
      themePalette: "ivory-orange",
      themeMode: "light",
      buttonShape: "rounded",
      hideBranding: Boolean(bio.hideBranding),
      socialLinks: extractSocialLinks(publicLegacyLinks),
      blocks: [],
    };

    const syntheticStore: StudioStore = {
      id: `legacy_store_${bio.username}`,
      ownerEmail: bio.ownerEmail,
      handle: bio.username,
      aliases: [],
      displayName: resolvedCreatorName,
      bio: bio.bio || bio.headline || "",
      avatarUrl: resolvedHeroAvatarSrc,
      coverUrl: bannerUrl || undefined,
      template: "STOREFRONT",
      themePalette: "ivory-orange",
      themeMode: "light",
      buttonShape: "rounded",
      hideBranding: Boolean(bio.hideBranding),
      isVerified: Boolean(listing?.isVerified),
      status: "LIVE",
      currency: "INR",
      payoutConnected: false,
      payoutStatusLabel: "Not connected",
      socialLinks: syntheticSnapshot.socialLinks,
      blocks: [],
      publishedSnapshot: syntheticSnapshot,
      revisions: [syntheticSnapshot],
      draftVersion: 1,
      publishedVersion: 1,
      hasUnpublishedChanges: false,
      lifetimeVisits: 0,
      customDomains: [],
      onboardingCompleted: true,
      legacyBioUsername: bio.username,
      updatedAt: now,
      createdAt: now,
    };

    return (
      <StudioPublicBioView
        store={syntheticStore}
        snapshot={syntheticSnapshot}
        offers={[]}
        legacyLinks={publicLegacyLinks}
        defaultTab="bio"
        isOwner={isOwner}
        onLegacyLinkClick={(linkId) => recordBioLinkClick(bio.username, linkId)}
      />
    );
  }

  // Case 3: Not published yet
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
            href="/dashboard?tab=bio"
            className="inline-flex h-10 items-center rounded-xl bg-[#EB5000] px-4 text-xs font-semibold text-white hover:bg-[#CF4500]"
          >
            Open Creator Panel
          </Link>
        </div>
      </div>
    </div>
  );
}
