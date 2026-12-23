import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeCompetitionTypeSlug, getUtcPeriodBounds } from "@/services/competitions";
import { rankCompetitionEntries } from "@/services/bidding";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  const { type } = await context.params;
  const compType = normalizeCompetitionTypeSlug(type);
  if (!compType) {
    return NextResponse.json({ error: "Invalid competition type." }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50)));
  const offset = Math.max(0, Number(searchParams.get("offset") || 0));
  const platform = searchParams.get("platform");
  const country = searchParams.get("country");
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const bounds = getUtcPeriodBounds(compType);

  try {
    const period = await prisma.competitionPeriod.findFirst({
      where: {
        periodKey: bounds.periodKey,
        competition: { type: compType },
      },
    });

    if (!period) {
      return NextResponse.json({
        competitionType: compType,
        period: bounds,
        entries: [],
        total: 0,
        lastUpdated: new Date().toISOString(),
        sponsoredDisclosure: "Active leaderboard positions reflect paid promotional bids.",
      });
    }

    const rawEntries = await prisma.competitionEntry.findMany({
      where: {
        competitionPeriodId: period.id,
        currentBidUsdCents: { gt: 0 },
        isActive: true,
        listing: {
          status: { in: ["APPROVED", "ACTIVE"] },
          ...(platform ? { platform: { slug: platform } } : {}),
          ...(country ? { countryCode: country.toUpperCase() } : {}),
          ...(category ? { primaryCategory: { slug: category } } : {}),
          ...(search
            ? {
                OR: [
                  { title: { contains: search, mode: "insensitive" } },
                  { displayName: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
      },
      include: {
        listing: {
          select: {
            id: true,
            slug: true,
            displayName: true,
            title: true,
            logoUrl: true,
            publicUrl: true,
            countryCode: true,
            isVerified: true,
            outboundClicks: true,
            platform: { select: { name: true, slug: true } },
            primaryCategory: { select: { name: true, slug: true } },
          },
        },
      },
    });

    const ranked = rankCompetitionEntries(rawEntries);
    return NextResponse.json({
      competitionType: compType,
      period: bounds,
      entries: ranked.slice(offset, offset + limit),
      total: ranked.length,
      lastUpdated: new Date().toISOString(),
      sponsoredDisclosure: "Active leaderboard positions reflect paid promotional bids.",
    });
  } catch {
    return NextResponse.json(
      {
        competitionType: compType,
        period: bounds,
        entries: [],
        total: 0,
        error: "Database unavailable.",
      },
      { status: 503 }
    );
  }
}
