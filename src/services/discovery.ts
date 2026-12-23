/**
 * Fair Organic Creator Discovery Engine
 * Guarantees:
 * - Zero payment / subscription influence on organic order.
 * - Deterministic seeded shuffle so pagination has ZERO duplicates across pages.
 * - Featured CPC ads are interleaved without ever replacing or dropping organic slots.
 */

export type DiscoverySort = "FAIR_RANDOM" | "MOST_VOTED" | "NEWEST" | "ALPHABETICAL";

export interface DiscoveryFilters {
  query?: string;
  categorySlug?: string;
  platformSlug?: string;
  countryCode?: string;
  language?: string;
  verifiedOnly?: boolean;
  battleOnly?: boolean;
  sort?: DiscoverySort;
}

export interface DiscoverableCreator {
  id: string;
  slug: string;
  displayName: string;
  title: string;
  platform: string;
  platformSlug: string;
  category: string;
  categorySlug: string;
  countryCode: string;
  language?: string;
  isVerified: boolean;
  inBattle?: boolean;
  votes?: number;
  createdAt: string;
}

/** FNV-1a 32-bit string hash */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Deterministic PRNG (Mulberry32) */
export function createSeededRng(seed: string | number): () => number {
  let a = typeof seed === "number" ? seed >>> 0 : hashSeed(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure Fisher-Yates shuffle driven by a deterministic seed.
 * Completely ignores payment, bid, CPC, or subscription fields.
 */
export function shuffleCreatorsWithSeed<T extends { id: string }>(
  items: T[],
  seed: string
): T[] {
  // Sort by stable ID first so input order never biases the permutation
  const arr = [...items].sort((a, b) => a.id.localeCompare(b.id));
  const rng = createSeededRng(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateDailyDiscoverySeed(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `crestrank-daily-${y}-${m}-${d}`;
}

export function paginateDiscovery<T extends DiscoverableCreator>(
  creators: T[],
  options: {
    seed: string;
    page?: number;
    pageSize?: number;
    filters?: DiscoveryFilters;
  }
): {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  seed: string;
} {
  const pageSize = Math.max(1, Math.min(60, options.pageSize ?? 30));
  const f = options.filters ?? {};
  const q = (f.query ?? "").trim().toLowerCase();

  let filtered = creators.filter((c) => {
    if (f.categorySlug && c.categorySlug !== f.categorySlug) return false;
    if (f.platformSlug && c.platformSlug !== f.platformSlug) return false;
    if (f.countryCode && c.countryCode.toUpperCase() !== f.countryCode.toUpperCase()) return false;
    if (f.language && (c.language ?? "en").toLowerCase() !== f.language.toLowerCase()) return false;
    if (f.verifiedOnly && !c.isVerified) return false;
    if (f.battleOnly && !c.inBattle) return false;
    if (q) {
      const hay = `${c.displayName} ${c.title} ${c.category} ${c.platform} ${c.slug}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sort = f.sort ?? "FAIR_RANDOM";
  if (sort === "FAIR_RANDOM") {
    filtered = shuffleCreatorsWithSeed(filtered, options.seed);
  } else if (sort === "MOST_VOTED") {
    filtered = [...filtered].sort((a, b) => {
      const diff = (b.votes ?? 0) - (a.votes ?? 0);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    });
  } else if (sort === "NEWEST") {
    filtered = [...filtered].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    });
  } else if (sort === "ALPHABETICAL") {
    filtered = [...filtered].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, options.page ?? 1));
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    seed: options.seed,
  };
}

export type DiscoveryGridSlot<TOrganic, TAd> =
  | { kind: "ORGANIC"; item: TOrganic; organicIndex: number }
  | { kind: "FEATURED_CPC"; ad: TAd; slotLabel: string };

/**
 * Interleaves clearly labeled Featured CPC placements into the organic feed.
 * Guarantees ALL organic items remain present (never dropped or replaced).
 * Defaults: max 2 near top, then 1 every 12 organic creators, max 4 sponsored cards per page.
 */
export function interleaveFeaturedAds<TOrganic, TAd extends { id: string }>(
  organicItems: TOrganic[],
  featuredCampaigns: TAd[],
  options?: {
    maxTop?: number;
    interval?: number;
    maxPerPage?: number;
  }
): {
  slots: DiscoveryGridSlot<TOrganic, TAd>[];
  topAds: TAd[];
  inlineAds: TAd[];
  organicCount: number;
  adCount: number;
} {
  const maxTop = options?.maxTop ?? 2;
  const interval = options?.interval ?? 12;
  const maxPerPage = options?.maxPerPage ?? 4;

  const eligibleAds = featuredCampaigns.slice(0, maxPerPage);
  const topAds = eligibleAds.slice(0, maxTop);
  const remainingAds = eligibleAds.slice(maxTop);
  const usedInlineAds: TAd[] = [];

  const slots: DiscoveryGridSlot<TOrganic, TAd>[] = [];
  let inlineIdx = 0;

  organicItems.forEach((item, idx) => {
    slots.push({ kind: "ORGANIC", item, organicIndex: idx });
    const countSoFar = idx + 1;
    if (countSoFar % interval === 0 && inlineIdx < remainingAds.length && countSoFar < organicItems.length) {
      const ad = remainingAds[inlineIdx];
      slots.push({ kind: "FEATURED_CPC", ad, slotLabel: "Featured · Paid Promotion" });
      usedInlineAds.push(ad);
      inlineIdx += 1;
    }
  });

  return {
    slots,
    topAds,
    inlineAds: usedInlineAds,
    organicCount: organicItems.length,
    adCount: topAds.length + usedInlineAds.length,
  };
}
