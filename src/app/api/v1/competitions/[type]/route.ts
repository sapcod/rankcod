import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeCompetitionTypeSlug, getUtcPeriodBounds } from "@/services/competitions";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  const { type } = await context.params;
  const compType = normalizeCompetitionTypeSlug(type);
  if (!compType) {
    return NextResponse.json({ error: "Invalid competition type." }, { status: 400 });
  }

  const bounds = getUtcPeriodBounds(compType);
  try {
    const competition = await prisma.competition.findUnique({ where: { type: compType } });
    if (!competition) return NextResponse.json({ error: "Competition not found." }, { status: 404 });
    return NextResponse.json({ competition, currentPeriod: bounds });
  } catch {
    return NextResponse.json({ error: "Database unavailable.", currentPeriod: bounds }, { status: 503 });
  }
}
