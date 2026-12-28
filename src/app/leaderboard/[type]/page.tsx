import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LeaderboardView, type LeaderboardEntryRow } from "@/components/leaderboard-view";
import { normalizeCompetitionTypeSlug, getUtcPeriodBounds } from "@/services/competitions";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { rankCompetitionEntries } from "@/services/bidding";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const label = type
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
  const isYearly = type.toLowerCase() === "yearly" || type.toLowerCase() === "all-time";
  const isHalfYearly = type.toLowerCase() === "half-yearly";
  return buildPageMetadata({
    title: `${label} Creator Leaderboard`,
    description: `Explore the live ${label} competitive leaderboard on Degepe. ${
      isYearly
        ? "1-year sponsored layout starting at $2+ USD. Auto-shifts to Free upon expiry."
        : isHalfYearly
          ? "6-month default sponsored leaderboard starting at $1+ USD. Auto-shifts to Free upon expiry."
          : "Transparent sponsored rankings separated from People's Choice — Free. Max #1 hold: 1 day."
    }`,
    path: `/leaderboard/${type}`,
    badge: `${label.toUpperCase()} ARENA`,
    variant: "leaderboard",
    price: isYearly ? "$2+ / 1 Yr" : isHalfYearly ? "$1+ / 6 Mo" : "$1+",
    meta: ["Sponsored Separate", "Max #1 Hold: 1 Day", "Auto-Shift to Free"],
    keywords: [`${label} leaderboard`, "creator rankings", "Degepe"],
  });
}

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
