import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateBidIncrement, calculateOvertakeRequirement } from "@/services/bidding";
import { normalizeCompetitionTypeSlug, getUtcPeriodBounds } from "@/services/competitions";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const typeParam = searchParams.get("competition") ?? "daily";
  const targetRankBidParam = searchParams.get("targetRankBidCents");
  const compType = normalizeCompetitionTypeSlug(typeParam);

  if (!compType) {
    return NextResponse.json({ error: "Invalid competition type." }, { status: 400 });
  }

  try {
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    if (["REJECTED", "SUSPENDED", "ARCHIVED"].includes(listing.status)) {
      return NextResponse.json({ error: "This listing cannot receive new bids." }, { status: 409 });
    }

    const bounds = getUtcPeriodBounds(compType);
    const period = await prisma.competitionPeriod.findFirst({
      where: {
        periodKey: bounds.periodKey,
        competition: { type: compType },
      },
    });

    const entry = period
      ? await prisma.competitionEntry.findUnique({
          where: {
            competitionPeriodId_listingId: {
              competitionPeriodId: period.id,
              listingId: id,
            },
          },
        })
      : null;

    const currentBidUsdCents = entry?.currentBidUsdCents ?? 0;
    const minCalc = calculateBidIncrement({
      currentBidUsdCents,
      desiredTotalUsdCents: currentBidUsdCents === 0 ? 100 : currentBidUsdCents + 100,
    });

    const targetRankBidCents = targetRankBidParam ? Number(targetRankBidParam) : null;
    const overtake =
      targetRankBidCents && Number.isInteger(targetRankBidCents) && targetRankBidCents > 0
        ? calculateOvertakeRequirement(currentBidUsdCents, targetRankBidCents)
        : null;

    return NextResponse.json({
      listingId: id,
      competitionType: compType,
      periodKey: bounds.periodKey,
      currentBidUsdCents,
      minimumRequiredTotalUsdCents: minCalc.minimumRequiredTotalUsdCents,
      minimumAdditionalPayableUsdCents: minCalc.additionalPayableUsdCents,
      overtake,
    });
  } catch (err) {
    console.error("GET /listings/:id/bid-requirement error:", err);
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }
}
