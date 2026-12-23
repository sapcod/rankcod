import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const bids = await prisma.bid.findMany({
      where: { entry: { listing: { ownerId: user.id } } },
      include: {
        entry: {
          include: {
            listing: { select: { id: true, displayName: true, slug: true } },
            period: { include: { competition: { select: { type: true, name: true } } } },
          },
        },
        paymentOrder: { select: { id: true, status: true, checkoutCurrency: true, checkoutAmountMinor: true } },
      },
      orderBy: { confirmedAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ bids });
  } catch {
    return NextResponse.json({ error: "Database unavailable.", bids: [] }, { status: 503 });
  }
}
