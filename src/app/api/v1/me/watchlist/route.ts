import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { watchlistToggleSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = watchlistToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 422 });
  }

  try {
    const existing = await prisma.watchlist.findUnique({
      where: {
        userId_listingId: {
          userId: user.id,
          listingId: parsed.data.listingId,
        },
      },
    });

    if (existing) {
      await prisma.watchlist.delete({ where: { id: existing.id } });
      return NextResponse.json({ watching: false });
    }

    await prisma.watchlist.create({
      data: {
        userId: user.id,
        listingId: parsed.data.listingId,
        alertRank: parsed.data.alertRank,
      },
    });

    return NextResponse.json({ watching: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to update watchlist." }, { status: 500 });
  }
}
