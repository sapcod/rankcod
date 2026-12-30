import { cache } from "react";
import { readStateSnapshot } from "@/lib/mysql-state";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import type { StudioOffer, StudioState, StudioStore } from "@/services/creator-studio/types";
import type { DemoAppState, DemoListing } from "@/data/demo-data";

export interface ResolvedCreatorOgData {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl?: string;
  coverUrl?: string;
  isVerified: boolean;
  linksCount: number;
  offersCount: number;
  platforms: string[];
  platformPrimary?: string;
  topBidUsd?: string;
}

export interface ResolvedProductOgData {
  handle: string;
  creatorName: string;
  title: string;
  subtitle: string;
  description: string;
  priceLabel: string;
  priceMinor?: number;
  currency?: string;
  compareAtLabel?: string;
  fileCount: number;
  isCourse: boolean;
  coverUrl?: string;
  avatarUrl?: string;
}

interface BioPageRecord {
  username: string;
  ownerEmail?: string;
  displayName?: string;
  headline?: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  published?: boolean;
  links?: Array<{ platform?: string; label?: string; url?: string; isVisible?: boolean }>;
}

interface PlatformStateRecord {
  bioPages?: Record<string, BioPageRecord>;
  creatorMedia?: Record<string, { src?: string }>;
}

function humanizeSlug(slug: string): string {
  return decodeURIComponent(slug)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Fetches REAL creator / bio store data from MySQL snapshots (falls back gracefully when DB is offline).
 */
export const resolveCreatorOgData = cache(async function resolveCreatorOgData(
  rawUsername: string
): Promise<ResolvedCreatorOgData> {
  const handle = decodeURIComponent(rawUsername).trim().toLowerCase();
  const fallback: ResolvedCreatorOgData = {
    handle,
    displayName: humanizeSlug(handle) || "Creator",
    bio: `Explore @${handle}'s official links, digital products, courses, and verified presence on Degepe.`,
    isVerified: false,
    linksCount: 0,
    offersCount: 0,
    platforms: [],
  };

  try {
    const [studioSnap, platformSnap, demoSnap] = await Promise.all([
      readStateSnapshot("degepe_creator_studio_v1").catch(() => null),
      readStateSnapshot("crestrank_platform_v1").catch(() => null),
      readStateSnapshot("crestrank_demo_state_v5").catch(() => null),
    ]);

    const studio = studioSnap?.found ? (studioSnap.value as StudioState) : null;
    const platform = platformSnap?.found ? (platformSnap.value as PlatformStateRecord) : null;
    const demo = demoSnap?.found ? (demoSnap.value as DemoAppState) : null;

    let store: StudioStore | undefined;
    if (studio?.stores) {
      store = Object.values(studio.stores).find(
        (s) =>
          s.handle?.toLowerCase() === handle ||
          (s.aliases ?? []).some((a) => a.toLowerCase() === handle)
      );
    }

    const bioPage: BioPageRecord | undefined =
      platform?.bioPages?.[handle] ??
      platform?.bioPages?.[rawUsername] ??
      (store?.legacyBioUsername ? platform?.bioPages?.[store.legacyBioUsername] : undefined) ??
      (platform?.bioPages
        ? Object.values(platform.bioPages).find((b) => b.username?.toLowerCase() === handle)
        : undefined);

    const listing: DemoListing | undefined = demo?.listings?.find(
      (l) => l.slug?.toLowerCase() === handle
    );

    const liveOffers: StudioOffer[] =
      store && studio?.offers
        ? studio.offers.filter(
            (o) =>
              o.storeId === store!.id &&
              o.status === "LIVE" &&
              (o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
          )
        : [];

    const visibleLinks = (bioPage?.links ?? []).filter((l) => l.isVisible !== false);
    const platformsSet = new Set<string>();
    for (const l of visibleLinks) {
      if (l.platform) platformsSet.add(l.platform);
    }
    if (store?.publishedSnapshot?.socialLinks) {
      const sl = store.publishedSnapshot.socialLinks;
      if (sl.instagram) platformsSet.add("Instagram");
      if (sl.youtube) platformsSet.add("YouTube");
      if (sl.x) platformsSet.add("X");
      if (sl.website) platformsSet.add("Website");
      if (sl.linkedin) platformsSet.add("LinkedIn");
    }
    if (listing?.platform) platformsSet.add(listing.platform);

    const nonGeneric = (val?: string | null) => {
      const trimmed = (val ?? "").trim();
      if (!trimmed || trimmed.toLowerCase() === "my creator bio") return undefined;
      return trimmed;
    };

    const displayName =
      nonGeneric(store?.publishedSnapshot?.displayName) ||
      nonGeneric(store?.displayName) ||
      nonGeneric(bioPage?.displayName) ||
      nonGeneric(listing?.displayName) ||
      fallback.displayName;

    const bio =
      store?.publishedSnapshot?.bio ||
      store?.bio ||
      bioPage?.bio ||
      bioPage?.headline ||
      listing?.title ||
      listing?.description ||
      fallback.bio;

    const mediaSrc =
      (listing?.slug ? platform?.creatorMedia?.[listing.slug]?.src : undefined) ||
      platform?.creatorMedia?.[handle]?.src;

    const avatarUrl =
      store?.publishedSnapshot?.avatarUrl ||
      store?.avatarUrl ||
      bioPage?.avatarUrl ||
      mediaSrc;

    let coverUrl =
      store?.publishedSnapshot?.coverUrl ||
      store?.coverUrl ||
      (bioPage?.bannerUrl === "" ? undefined : bioPage?.bannerUrl);

    if (!coverUrl && bioPage?.bannerUrl !== "" && bioPage?.ownerEmail && platform?.bioPages) {
      const ownerKey = bioPage.ownerEmail.toLowerCase();
      const sibling = Object.values(platform.bioPages).find(
        (other) =>
          other.ownerEmail?.toLowerCase() === ownerKey &&
          other.bannerUrl &&
          !other.bannerUrl.startsWith("/banners/")
      );
      if (sibling?.bannerUrl) coverUrl = sibling.bannerUrl;
    }

    const topBidCents = listing
      ? Math.max(
          listing.bids?.QUARTERLY ?? 0,
          listing.bids?.MONTHLY ?? 0,
          listing.bids?.WEEKLY ?? 0,
          listing.bids?.DAILY ?? 0
        )
      : 0;

    return {
      handle,
      displayName,
      bio,
      avatarUrl,
      coverUrl,
      isVerified: Boolean(store?.isVerified || listing?.isVerified),
      linksCount: visibleLinks.length || platformsSet.size,
      offersCount: liveOffers.length,
      platforms: Array.from(platformsSet).slice(0, 4),
      platformPrimary: listing?.platform,
      topBidUsd: topBidCents > 0 ? `$${Math.round(topBidCents / 100)}` : undefined,
    };
  } catch {
    return fallback;
  }
});

/**
 * Fetches REAL digital product or course details from MySQL snapshots.
 */
export const resolveProductOgData = cache(async function resolveProductOgData(
  rawUsername: string,
  rawSlug: string
): Promise<ResolvedProductOgData> {
  const handle = decodeURIComponent(rawUsername).trim().toLowerCase();
  const slug = decodeURIComponent(rawSlug).trim().toLowerCase();
  const fallback: ResolvedProductOgData = {
    handle,
    creatorName: humanizeSlug(handle) || "Creator",
    title: humanizeSlug(slug) || "Digital Product",
    subtitle: "Instant Digital Access",
    description: `Instant digital product / course from @${handle} on Degepe.`,
    priceLabel: "Buy Now",
    fileCount: 0,
    isCourse: false,
  };

  try {
    const studioSnap = await readStateSnapshot("degepe_creator_studio_v1").catch(() => null);
    const studio = studioSnap?.found ? (studioSnap.value as StudioState) : null;
    if (!studio?.stores || !studio?.offers) return fallback;

    const store = Object.values(studio.stores).find(
      (s) =>
        s.handle?.toLowerCase() === handle ||
        (s.aliases ?? []).some((a) => a.toLowerCase() === handle)
    );
    if (!store) return fallback;

    const offer = studio.offers.find(
      (o) => o.storeId === store.id && o.slug?.toLowerCase() === slug
    );
    if (!offer) return fallback;

    return {
      handle: store.handle,
      creatorName: store.displayName,
      title: offer.title,
      subtitle: offer.subtitle || (offer.type === "COURSE" ? "Online Course" : "Digital Download"),
      description: offer.description || fallback.description,
      priceLabel:
        offer.priceMinor === 0
          ? "FREE"
          : formatStudioMoney(offer.priceMinor, offer.currency, { compact: true }),
      priceMinor: offer.priceMinor,
      currency: offer.currency,
      compareAtLabel:
        offer.compareAtPriceMinor && offer.compareAtPriceMinor > offer.priceMinor
          ? formatStudioMoney(offer.compareAtPriceMinor, offer.currency, { compact: true })
          : undefined,
      fileCount: offer.uploadedFiles?.length ?? 0,
      isCourse: offer.type === "COURSE",
      coverUrl: offer.coverUrl,
      avatarUrl: store.avatarUrl,
    };
  } catch {
    return fallback;
  }
});
