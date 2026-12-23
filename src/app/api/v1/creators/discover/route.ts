import { NextRequest, NextResponse } from "next/server";
import { INITIAL_DEMO_STATE } from "@/data/demo-data";
import {
  generateDailyDiscoverySeed,
  paginateDiscovery,
  type DiscoverySort,
} from "@/services/discovery";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const seed = sp.get("seed") || generateDailyDiscoverySeed();
  const page = Number(sp.get("page") ?? "1") || 1;
  const pageSize = Number(sp.get("pageSize") ?? "30") || 30;
  const sort = (sp.get("sort") as DiscoverySort) || "FAIR_RANDOM";

  const creators = INITIAL_DEMO_STATE.listings
    .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
    .map((l) => ({
      id: l.id,
      slug: l.slug,
      displayName: l.displayName,
      title: l.title,
      platform: l.platform,
      platformSlug: l.platformSlug,
      category: l.category,
      categorySlug: l.categorySlug,
      countryCode: l.countryCode,
      language: "en",
      isVerified: l.isVerified,
      createdAt: l.createdAt,
    }));

  const result = paginateDiscovery(creators, {
    seed,
    page,
    pageSize,
    filters: {
      query: sp.get("q") ?? undefined,
      categorySlug: sp.get("category") ?? undefined,
      platformSlug: sp.get("platform") ?? undefined,
      countryCode: sp.get("country") ?? undefined,
      verifiedOnly: sp.get("verified") === "true",
      sort,
    },
  });

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
