import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUtcPeriodBounds } from "@/services/competitions";
import { COMPETITION_META } from "@/data/catalog";

export async function GET() {
  try {
    const competitions = await prisma.competition.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({
      competitions: competitions.map((c) => ({
        ...c,
        currentPeriod: getUtcPeriodBounds(c.type),
      })),
    });
  } catch {
    return NextResponse.json({
      competitions: COMPETITION_META.map((c) => ({
        type: c.type,
        name: c.title,
        description: c.description,
        minInitialBidCents: 100,
        minIncrementCents: 100,
        currentPeriod: getUtcPeriodBounds(c.type),
      })),
    });
  }
}
