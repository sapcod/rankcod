import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { readStateSnapshot } from "@/lib/mysql-state";
import type { StudioState } from "@/services/creator-studio/types";
import type { DemoAppState } from "@/data/demo-data";

export const revalidate = 3600;

const BASE = BRAND.url.replace(/\/+$/, "");

const EXTRA_PLATFORM_SLUGS = [
  "youtube",
  "instagram",
  "facebook",
  "x",
  "linkedin",
  "tiktok",
  "threads",
  "snapchat",
  "pinterest",
  "reddit",
  "bluesky",
  "mastodon",
  "tumblr",
  "quora",
  "telegram",
  "whatsapp-channels",
  "discord",
  "twitch",
  "kick",
  "vimeo",
  "dailymotion",
  "rumble",
  "bilibili",
  "github",
  "gitlab",
  "behance",
  "dribbble",
  "medium",
  "substack",
  "dev-community",
  "hashnode",
  "product-hunt",
  "stack-overflow",
  "spotify",
  "soundcloud",
  "apple-podcasts",
  "youtube-music",
  "bandcamp",
  "mixcloud",
  "audiomack",
  "sharechat",
  "moj",
  "josh",
  "weibo",
  "vk",
  "website",
];

function dedupeEntries(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  const out: MetadataRoute.Sitemap = [];
  for (const item of entries) {
    if (!item.url || seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const highPriority = [
    "",
    "/leaderboard",
    "/leaderboard/daily",
    "/leaderboard/weekly",
    "/leaderboard/monthly",
    "/leaderboard/3-months",
    "/creators",
    "/sell",
    "/battles",
    "/promote",
    "/categories",
    "/platforms",
    "/pricing",
  ];

  const coreEcosystem = [
    "/battles/calendar",
    "/battles/tournaments",
    "/battles/champions",
    "/battles/nominate",
    "/battles/crown",
    "/battles/challenge",
    "/brands",
    "/agencies",
    "/advertise",
    "/ecosystem",
    "/challenges",
    "/launchpad",
    "/marketplace",
    "/collaborations",
    "/jobs",
    "/academy",
    "/events",
    "/gallery",
    "/community",
    "/awards",
    "/compare",
    "/ai-assistant",
    "/trending",
    "/hall-of-fame",
    "/winners",
    "/how-it-works",
    "/methodology",
    "/activity",
    "/status",
  ];

  const legalAndTrust = [
    "/about",
    "/contact",
    "/faq",
    "/report-abuse",
    "/rules",
    "/battle-rules",
    "/voting-policy",
    "/disclosure",
    "/advertising-policy",
    "/community-guidelines",
    "/supported-countries",
    "/security",
    "/accessibility",
    "/ip-policy",
    "/grievance",
    "/acceptable-use",
    "/imprint",
    "/terms",
    "/privacy",
    "/cookies",
    "/refund-policy",
  ];

  const now = new Date();
  const dynamicEntries: MetadataRoute.Sitemap = [];

  // Pull live approved listings from Prisma PostgreSQL when configured
  if (isDatabaseConfigured()) {
    try {
      const listings = await prisma.listing.findMany({
        where: { status: { in: ["APPROVED", "ACTIVE"] } },
        select: { slug: true, updatedAt: true },
        take: 2000,
      });
      for (const l of listings) {
        if (!l.slug) continue;
        dynamicEntries.push({
          url: `${BASE}/listings/${encodeURIComponent(l.slug)}`,
          lastModified: l.updatedAt || now,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    } catch {
      // gracefully skip if DB unreachable at build time
    }
  }

  // Pull live published stores, offers, bios & listings from MySQL state snapshots
  try {
    const [studioSnap, platformSnap, demoSnap] = await Promise.all([
      readStateSnapshot("degepe_creator_studio_v1").catch(() => null),
      readStateSnapshot("crestrank_platform_v1").catch(() => null),
      readStateSnapshot("crestrank_demo_state_v5").catch(() => null),
    ]);

    if (demoSnap?.found) {
      const demo = demoSnap.value as DemoAppState;
      for (const l of demo?.listings ?? []) {
        if ((l.status === "ACTIVE" || l.status === "APPROVED") && l.slug) {
          dynamicEntries.push({
            url: `${BASE}/creator/${encodeURIComponent(l.slug)}`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.75,
          });
          dynamicEntries.push({
            url: `${BASE}/media-kit/${encodeURIComponent(l.slug)}`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.55,
          });
        }
      }
    }

    if (platformSnap?.found) {
      const plat = platformSnap.value as { bioPages?: Record<string, { username?: string; published?: boolean }> };
      for (const b of Object.values(plat?.bioPages ?? {})) {
        if (b?.published && b.username) {
          dynamicEntries.push({
            url: `${BASE}/bio/${encodeURIComponent(b.username)}`,
            lastModified: now,
            changeFrequency: "weekly",
            priority: 0.7,
          });
        }
      }
    }

    if (studioSnap?.found) {
      const studio = studioSnap.value as StudioState;
      const storesById = studio?.stores ?? {};
      for (const s of Object.values(storesById)) {
        if (!s?.handle) continue;
        dynamicEntries.push({
          url: `${BASE}/store/${encodeURIComponent(s.handle)}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
      for (const o of studio?.offers ?? []) {
        if (o?.status !== "LIVE" || !o.slug) continue;
        const store = Object.values(storesById).find((s) => s.id === o.storeId);
        if (!store?.handle) continue;
        dynamicEntries.push({
          url: `${BASE}/bio/${encodeURIComponent(store.handle)}/p/${encodeURIComponent(o.slug)}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.7,
        });
        dynamicEntries.push({
          url: `${BASE}/store/${encodeURIComponent(store.handle)}/p/${encodeURIComponent(o.slug)}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }
  } catch {
    // gracefully skip if MySQL state unreachable
  }

  const allPlatformSlugs = Array.from(
    new Set([...INITIAL_CATEGORIES.map((c) => c.slug), ...EXTRA_PLATFORM_SLUGS])
  );

  return dedupeEntries([
    ...highPriority.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: path === "" ? 1.0 : 0.9,
      ...(path === "" || path === "/sell" || path === "/leaderboard"
        ? { images: [`${BASE}/opengraph-image`] }
        : {}),
    })),
    ...coreEcosystem.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
    ...INITIAL_CATEGORIES.map((cat) => ({
      url: `${BASE}/categories/${cat.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...allPlatformSlugs.map((slug) => ({
      url: `${BASE}/platform/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
    ...dynamicEntries,
    ...legalAndTrust.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ]);
}
