import type { MetadataRoute } from "next";
import { INITIAL_CATEGORIES } from "@/data/catalog";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.degepe.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const highPriority = [
    "",
    "/leaderboard",
    "/leaderboard/daily",
    "/leaderboard/weekly",
    "/leaderboard/monthly",
    "/leaderboard/half-yearly",
    "/leaderboard/yearly",
    "/creators",
    "/sell",
    "/studio",
    "/battles",
    "/promote",
    "/categories",
    "/platforms",
  ];

  const coreEcosystem = [
    "/battles/calendar",
    "/battles/tournaments",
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
    "/community",
    "/awards",
    "/compare",
    "/ai-assistant",
    "/trending",
    "/hall-of-fame",
    "/winners",
    "/pricing",
    "/how-it-works",
    "/methodology",
    "/activity",
  ];

  const legalAndTrust = [
    "/about",
    "/contact",
    "/faq",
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

  const entries: MetadataRoute.Sitemap = [
    ...highPriority.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: path === "" ? 1.0 : 0.9,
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
    ...INITIAL_CATEGORIES.map((cat) => ({
      url: `${BASE}/platform/${cat.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
    ...legalAndTrust.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];

  return entries;
}
