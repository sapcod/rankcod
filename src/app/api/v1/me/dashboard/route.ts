import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const [listings, payments, notifications] = await Promise.all([
      prisma.listing.findMany({
        where: { ownerId: user.id },
        include: {
          platform: { select: { name: true, slug: true } },
          primaryCategory: { select: { name: true, slug: true } },
          competitionEntries: {
            include: { period: { include: { competition: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.paymentOrder.aggregate({
        where: { userId: user.id, status: "SUCCEEDED" },
        _sum: { usdAmountCents: true },
        _count: true,
      }),
      prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    ]);

    return NextResponse.json({
      user,
      summary: {
        totalListings: listings.length,
        activeListings: listings.filter((l) => l.status === "ACTIVE").length,
        pendingListings: listings.filter((l) => l.status === "PENDING_REVIEW").length,
        rejectedListings: listings.filter((l) => l.status === "REJECTED").length,
        totalConfirmedSpendUsdCents: payments._sum.usdAmountCents ?? 0,
        confirmedPaymentsCount: payments._count,
        unreadNotifications: notifications,
      },
      listings,
    });
  } catch (err) {
    console.error("GET /me/dashboard error:", err);
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }
}
