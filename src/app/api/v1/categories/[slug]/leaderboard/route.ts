import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeCompetitionTypeSlug, getUtcPeriodBounds } from "@/services/competitions";
import { rankCompetitionEntries } from "@/services/bidding";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const compType = normalizeCompetitionTypeSlug(searchParams.get("type") ?? "daily") ?? "DAILY";
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50)));
  const offset = Math.max(0, Number(searchParams.get("offset") || 0));

  try {
    const category = await prisma.category.findUnique({ where: { slug } });
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    const bounds = getUtcPeriodBounds(compType);
    const period = await prisma.competitionPeriod.findFirst({
      where: {
        periodKey: bounds.periodKey,
        competition: { type: compType },
      },
    });

    if (!period) {
      return NextResponse.json({
        category,
        competitionType: compType,
        period: bounds,
        entries: [],
        total: 0,
      });
    }

    const rawEntries = await prisma.competitionEntry.findMany({
      where: {
        competitionPeriodId: period.id,
        currentBidUsdCents: { gt: 0 },
        isActive: true,
        listing: {
          primaryCategoryId: category.id,
          status: { in: ["APPROVED", "ACTIVE"] },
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
          },
        },
      },
    });

    const ranked = rankCompetitionEntries(rawEntries);
    return NextResponse.json({
      category,
      competitionType: compType,
      period: bounds,
      entries: ranked.slice(offset, offset + limit),
      total: ranked.length,
      sponsoredDisclosure: "Rankings reflect paid promotional bids in this category and competition.",
    });
  } catch {
    return NextResponse.json({ error: "Database unavailable.", entries: [] }, { status: 503 });
  }
}
