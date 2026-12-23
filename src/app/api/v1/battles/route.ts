import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status")?.toUpperCase();
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));

  try {
    const battles = await prisma.battle.findMany({
      where: status ? { status: status as never } : undefined,
      include: { participants: { orderBy: { slotOrder: "asc" } } },
      orderBy: { startsAt: "desc" },
      take: limit,
    });
    return NextResponse.json({ battles });
  } catch {
    return NextResponse.json({ battles: [], note: "Connect PostgreSQL for live database battles." });
  }
}
