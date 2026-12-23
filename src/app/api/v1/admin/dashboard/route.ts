import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hasRole } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!hasRole(user, ["SUPER_ADMIN", "MODERATOR", "FINANCE"])) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const [
      totalUsers,
      pendingApprovals,
      activeListings,
      grossRevenue,
      refunds,
      chargebacks,
      failedPayments,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.listing.count({ where: { status: "PENDING_REVIEW" } }),
      prisma.listing.count({ where: { status: "ACTIVE" } }),
      prisma.paymentOrder.aggregate({
        where: { status: "SUCCEEDED" },
        _sum: { usdAmountCents: true },
      }),
      prisma.refund.aggregate({
        _sum: { amountUsdCents: true },
      }),
      prisma.paymentOrder.count({ where: { status: "CHARGEBACK" } }),
      prisma.paymentOrder.count({ where: { status: "FAILED" } }),
    ]);

    const grossCents = grossRevenue._sum.usdAmountCents ?? 0;
    const refundCents = refunds._sum.amountUsdCents ?? 0;

    return NextResponse.json({
      kpis: {
        totalUsers,
        pendingApprovals,
        activeListings,
        grossRevenueUsdCents: grossCents,
        refundsUsdCents: refundCents,
        netRevenueUsdCents: grossCents - refundCents,
        chargebacks,
        failedPayments,
      },
    });
  } catch {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }
}
