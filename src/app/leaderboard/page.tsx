import { LeaderboardView, type LeaderboardEntryRow } from "@/components/leaderboard-view";
import { JsonLd } from "@/components/json-ld";
import { getUtcPeriodBounds } from "@/services/competitions";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { rankCompetitionEntries } from "@/services/bidding";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildItemListJsonLd } from "@/lib/aeo";

export const dynamic = "force-dynamic";

const title = "Global Top 50 Creator Leaderboard";
const description =
  "Explore live sponsored leaderboards across Daily, Weekly, Monthly, and 3 Months (90 days, $1+ USD min) arenas on Degepe — strictly separated from People's Choice — Free.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/leaderboard",
  badge: "GLOBAL LEADERBOARD",
  variant: "leaderboard",
  price: "$1+",
  meta: ["Daily · Weekly · Monthly", "3 Months ($1+)", "Auto-Shift to Free"],
  keywords: ["global creator leaderboard", "top creators", "sponsored ranking", "Degepe leaderboard"],
});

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
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6">
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/leaderboard" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Leaderboard", path: "/leaderboard" },
        ])}
      />
      {entries.length > 0 && (
        <JsonLd
          data={buildItemListJsonLd({
            name: title,
            description,
            path: "/leaderboard",
            items: entries.slice(0, 20).map((e) => ({
              name: e.listing.displayName,
              url: `/listings/${encodeURIComponent(e.listing.slug)}`,
              description: e.listing.title,
            })),
          })}
        />
      )}
      <LeaderboardView
        competitionType="DAILY"
        periodKey={bounds.periodKey}
        endsAt={bounds.endsAt}
        entries={entries}
        title="Global Top 50 Leaderboard"
        subtitle="Showing today's active paid promotional arena (UTC, max 1 day #1 hold). Switch tabs to view Weekly, Monthly, or 3 Months (90 days, $1+) independently."
      />
    </div>
  );
}
