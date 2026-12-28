import { LeaderboardView, type LeaderboardEntryRow } from "@/components/leaderboard-view";
import { getUtcPeriodBounds } from "@/services/competitions";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { rankCompetitionEntries } from "@/services/bidding";

export const dynamic = "force-dynamic";

export default async function GlobalLeaderboardPage() {
  const bounds = getUtcPeriodBounds("DAILY");
  let entries: LeaderboardEntryRow[] = [];

  if (isDatabaseConfigured()) {
    try {
      const period = await prisma.competitionPeriod.findFirst({
        where: { periodKey: bounds.periodKey, competition: { type: "DAILY" } },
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
        competitionType="DAILY"
        periodKey={bounds.periodKey}
        endsAt={bounds.endsAt}
        entries={entries}
        title="Global Top 50 Leaderboard"
        subtitle="Showing today's active paid promotional arena (UTC, max 1 day #1 hold). Switch tabs to view Weekly, Monthly, Half-Yearly (6 mo, $1+), or Yearly (1 yr, $2+) independently."
      />
    </div>
  );
}
