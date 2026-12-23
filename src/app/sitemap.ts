import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";
import { INITIAL_CATEGORIES } from "@/data/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/leaderboard",
    "/leaderboard/daily",
    "/leaderboard/weekly",
    "/leaderboard/monthly",
    "/leaderboard/all-time",
    "/categories",
    "/platforms",
    "/hall-of-fame",
    "/battles",
    "/voting-policy",
    "/battle-rules",
    "/trending",
    "/activity",
    "/winners",
    "/promote",
    "/how-it-works",
    "/rules",
    "/faq",
    "/about",
    "/contact",
    "/report-abuse",
    "/terms",
    "/privacy",
    "/cookies",
    "/refund-policy",
    "/acceptable-use",
    "/advertising-policy",
    "/community-guidelines",
    "/ip-policy",
    "/grievance",
    "/methodology",
    "/disclosure",
    "/accessibility",
    "/security",
    "/imprint",
    "/supported-countries",
    "/status",
  ];

  return [
    ...staticRoutes.map((path) => ({
      url: `${BRAND.url}${path}`,
      lastModified: new Date(),
      changeFrequency: path.includes("leaderboard") ? ("hourly" as const) : ("weekly" as const),
      priority: path === "" ? 1 : 0.7,
    })),
    ...INITIAL_CATEGORIES.map((c) => ({
      url: `${BRAND.url}/categories/${c.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}
