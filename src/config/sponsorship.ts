import type { ArenaKey, DemoListing } from "@/data/demo-data";

export type SponsorshipTier = "HALF_YEARLY" | "YEARLY";

export interface SponsorshipPlan {
  tier: SponsorshipTier;
  arena: "HALF_YEARLY" | "YEARLY";
  label: string;
  shortLabel: string;
  durationMonths: number;
  durationDays: number;
  minPriceUsdCents: number;
  minPriceUsd: number;
  badge: string;
  description: string;
  highlights: string[];
}

export const MAX_NUMBER_ONE_HOLD_HOURS = 24;
export const DEFAULT_MIN_SPONSORSHIP_MONTHS = 6;
export const SUPPORT_EMAIL = "support@degepe.com";

export const SPONSORSHIP_PLANS: Record<SponsorshipTier, SponsorshipPlan> = {
  HALF_YEARLY: {
    tier: "HALF_YEARLY",
    arena: "HALF_YEARLY",
    label: "6 Months Sponsored (Half-Yearly)",
    shortLabel: "6 Months · $1+",
    durationMonths: 6,
    durationDays: 180,
    minPriceUsdCents: 100,
    minPriceUsd: 1,
    badge: "Minimum Plan",
    description:
      "Every sponsored channel stays listed on the sponsored leaderboard for a minimum of 6 months (180 days). After 6 months, it automatically shifts to People's Choice — Free.",
    highlights: [
      "Listed for 6 full months (180 days)",
      "Starting at $1.00 USD (minimum $1 increment to climb)",
      "Excluded from People's Choice — Free while active",
      "Auto-shifts to Free leaderboard after 6 months",
      "Max #1 spotlight hold is 1 day (24h) — outbiddable anytime",
    ],
  },
  YEARLY: {
    tier: "YEARLY",
    arena: "YEARLY",
    label: "1 Year Sponsored (Yearly)",
    shortLabel: "1 Year · $2+",
    durationMonths: 12,
    durationDays: 365,
    minPriceUsdCents: 200,
    minPriceUsd: 2,
    badge: "Best Value",
    description:
      "Stay featured on the sponsored layout for a full 12 months (365 days) for $2.00 USD minimum. After 1 year, your listing automatically shifts to People's Choice — Free.",
    highlights: [
      "Listed for 1 full year (365 days) on sponsored layout",
      "Requires $2.00 USD minimum ($1 increment to climb)",
      "Excluded from People's Choice — Free while active",
      "Auto-shifts to Free leaderboard after 1 year",
      "Max #1 spotlight hold is 1 day (24h) — outbiddable anytime",
    ],
  },
};

export const SPONSORSHIP_PLAN_LIST: SponsorshipPlan[] = [
  SPONSORSHIP_PLANS.HALF_YEARLY,
  SPONSORSHIP_PLANS.YEARLY,
];

export const ARENA_META: Array<{
  key: ArenaKey;
  slug: string;
  label: string;
  shortLabel: string;
  resetLabel: string;
  minEntryUsd: number;
  description: string;
}> = [
  {
    key: "YEARLY",
    slug: "yearly",
    label: "Yearly",
    shortLabel: "Yearly",
    resetLabel: "365 Days · $2+ Sponsored",
    minEntryUsd: 2,
    description: "12-month sponsored leaderboard cycle. Requires $2+ USD for full 1-year sponsored layout. No permanent #1 spot.",
  },
  {
    key: "HALF_YEARLY",
    slug: "half-yearly",
    label: "Half-Yearly",
    shortLabel: "Half-Yearly",
    resetLabel: "6 Months · $1+ Sponsored",
    minEntryUsd: 1,
    description: "6-month (180-day) standard sponsored leaderboard cycle. Minimum duration for every sponsored channel.",
  },
  {
    key: "MONTHLY",
    slug: "monthly",
    label: "Monthly",
    shortLabel: "Monthly",
    resetLabel: "1st–Last Day UTC",
    minEntryUsd: 1,
    description: "Calendar month competitive leaderboard (UTC). Independent balance; minimum 6-month sponsored listing included.",
  },
  {
    key: "WEEKLY",
    slug: "weekly",
    label: "Weekly",
    shortLabel: "Weekly",
    resetLabel: "Mon–Sun UTC",
    minEntryUsd: 1,
    description: "Weekly competitive leaderboard (Mon–Sun UTC). Independent balance; minimum 6-month sponsored listing included.",
  },
  {
    key: "DAILY",
    slug: "daily",
    label: "Daily",
    shortLabel: "Daily",
    resetLabel: "Max 1 Day (00:00 UTC)",
    minEntryUsd: 1,
    description: "24-hour spotlight arena resetting daily at 00:00 UTC. Maximum #1 hold per cycle is 1 day.",
  },
];

export function getArenaMeta(key: ArenaKey) {
  return ARENA_META.find((a) => a.key === key) ?? ARENA_META[0];
}

export function getMinEntryDollarsForArena(arena: ArenaKey, tier?: SponsorshipTier): number {
  if (tier === "YEARLY" || arena === "YEARLY") return 2;
  return 1;
}

export function computeSponsoredExpiryIso(tier: SponsorshipTier, startIso?: string): string {
  const startMs = startIso ? Date.parse(startIso) : Date.now();
  const baseMs = Number.isFinite(startMs) ? startMs : Date.now();
  const days = SPONSORSHIP_PLANS[tier].durationDays;
  return new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
}

export function hasAnySponsoredBid(listing: Pick<DemoListing, "bids">): boolean {
  const b = listing.bids;
  return (
    (b.YEARLY ?? 0) > 0 ||
    (b.HALF_YEARLY ?? 0) > 0 ||
    (b.MONTHLY ?? 0) > 0 ||
    (b.WEEKLY ?? 0) > 0 ||
    (b.DAILY ?? 0) > 0
  );
}

/**
 * Resolves the authoritative sponsorship expiry timestamp for a listing.
 * - Uses explicit `sponsoredExpiresAt` when present.
 * - Otherwise derives 365 days if Yearly tier / >=$2 yearly bid, else 180 days (6 months).
 */
export function getEffectiveSponsoredExpiryMs(listing: DemoListing): number | null {
  if (listing.sponsoredExpiresAt) {
    const parsed = Date.parse(listing.sponsoredExpiresAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (!hasAnySponsoredBid(listing)) return null;
  const startMs = Date.parse(listing.sponsoredStartedAt || listing.firstPaidAt || listing.createdAt);
  if (!Number.isFinite(startMs)) return null;
  const isYearly =
    listing.sponsoredTier === "YEARLY" || (listing.bids.YEARLY ?? 0) >= 200;
  const days = isYearly ? 365 : 180;
  return startMs + days * 24 * 60 * 60 * 1000;
}

/**
 * Returns true if and only if the listing currently holds an ACTIVE sponsorship.
 * Active sponsored listings are strictly EXCLUDED from "People's Choice — Free".
 */
export function isListingActivelySponsored(listing: DemoListing, nowMs = Date.now()): boolean {
  if (listing.listingMode === "FREE_ONLY") return false;
  if (!hasAnySponsoredBid(listing) && !listing.sponsoredExpiresAt) return false;
  const expiryMs = getEffectiveSponsoredExpiryMs(listing);
  if (expiryMs === null) return false;
  return expiryMs > nowMs;
}

/**
 * Returns true if the listing previously had a sponsorship that has now expired
 * and therefore auto-shifted into "People's Choice — Free".
 */
export function isListingSponsorshipExpired(listing: DemoListing, nowMs = Date.now()): boolean {
  if (listing.listingMode === "FREE_ONLY") return Boolean(listing.autoShiftedToFreeAt || listing.sponsoredExpiresAt);
  if (!hasAnySponsoredBid(listing) && !listing.sponsoredExpiresAt) return false;
  const expiryMs = getEffectiveSponsoredExpiryMs(listing);
  if (expiryMs === null) return false;
  return expiryMs <= nowMs;
}

/**
 * Strict rule: People's Choice — Free ONLY includes listings that are NOT actively sponsored.
 * When a channel's sponsorship expires, it automatically appears here!
 */
export function isListingInPeoplesChoice(listing: DemoListing, nowMs = Date.now()): boolean {
  return !isListingActivelySponsored(listing, nowMs);
}

export function getRemainingSponsorshipDays(listing: DemoListing, nowMs = Date.now()): number {
  const expiryMs = getEffectiveSponsoredExpiryMs(listing);
  if (expiryMs === null) return 0;
  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function normalizeArenaSlug(slug?: string | null): ArenaKey {
  const s = (slug ?? "").toLowerCase().trim();
  if (s === "daily") return "DAILY";
  if (s === "weekly") return "WEEKLY";
  if (s === "monthly") return "MONTHLY";
  if (s === "half-yearly" || s === "half_yearly" || s === "halfyearly" || s === "6-months" || s === "6months") {
    return "HALF_YEARLY";
  }
  return "YEARLY";
}

export function arenaKeyToSlug(arena: ArenaKey): string {
  switch (arena) {
    case "DAILY":
      return "daily";
    case "WEEKLY":
      return "weekly";
    case "MONTHLY":
      return "monthly";
    case "HALF_YEARLY":
      return "half-yearly";
    case "YEARLY":
    default:
      return "yearly";
  }
}

export function arenaKeyToLabel(arena: ArenaKey): string {
  switch (arena) {
    case "DAILY":
      return "Daily";
    case "WEEKLY":
      return "Weekly";
    case "MONTHLY":
      return "Monthly";
    case "HALF_YEARLY":
      return "Half-Yearly";
    case "YEARLY":
    default:
      return "Yearly";
  }
}
