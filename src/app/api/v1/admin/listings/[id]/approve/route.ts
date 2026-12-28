import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hasRole } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!hasRole(user, ["SUPER_ADMIN", "MODERATOR"])) {
    return NextResponse.json({ error: "Moderator access required." }, { status: 403 });
  }

  const { id } = await context.params;
  try {
    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.listing.update({
        where: { id },
        data: { status: "APPROVED", approvedAt: new Date(), rejectionReason: null },
      });
      await tx.listingReview.create({
        data: { listingId: id, reviewerId: user.id, decision: "APPROVED" },
      });
      await tx.listingStatusHistory.create({
        data: {
          listingId: id,
          fromStatus: existing.status,
          toStatus: "APPROVED",
          changedBy: user.id,
          reason: "Approved by moderator",
        },
      });
      await tx.moderationAction.create({
        data: { listingId: id, moderatorId: user.id, action: "APPROVE" },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: user.id,
          action: "LISTING_APPROVED",
          targetType: "Listing",
          targetId: id,
          ipAddress: req.headers.get("x-forwarded-for") ?? undefined,
        },
      });
      await tx.notification.create({
        data: {
          userId: existing.ownerId,
          type: "LISTING_APPROVED",
          title: "Your listing was approved",
          message: `"${existing.displayName}" is now eligible to enter Daily, Weekly, Monthly, Half-Yearly (6 mo · $1+), or Yearly (1 yr · $2+) competitions.`,
          linkUrl: "/dashboard",
        },
      });
      return next;
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error("Approve listing error:", err);
    return NextResponse.json({ error: "Failed to approve listing." }, { status: 500 });
  }
}
