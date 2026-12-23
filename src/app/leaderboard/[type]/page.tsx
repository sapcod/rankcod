import { notFound } from "next/navigation";
import { LeaderboardView, type LeaderboardEntryRow } from "@/components/leaderboard-view";
import { normalizeCompetitionTypeSlug, getUtcPeriodBounds } from "@/services/competitions";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { rankCompetitionEntries } from "@/services/bidding";

export const dynamic = "force-dynamic";

export default async function CompetitionLeaderboardPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const compType = normalizeCompetitionTypeSlug(type);
  if (!compType) notFound();

  const bounds = getUtcPeriodBounds(compType);
  let entries: LeaderboardEntryRow[] = [];

  if (isDatabaseConfigured()) {
    try {
      const period = await prisma.competitionPeriod.findFirst({
        where: { periodKey: bounds.periodKey, competition: { type: compType } },
      });
      if (period) {
        const raw = await prisma.competitionEntry.findMany({
          where: {
            competitionPeriodId: period.id,
            currentBidUsdCents: { gt: 0 },
            isActive: true,
            listing: { status: { in: ["APPROVED", "ACTIVE"] } },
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
        entries = rankCompetitionEntries(raw);
      }
    } catch {
      entries = [];
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      <LeaderboardView
        competitionType={compType}
        periodKey={bounds.periodKey}
        endsAt={bounds.endsAt}
        entries={entries}
      />
    </div>
  );
}
