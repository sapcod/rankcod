import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hasRole } from "@/lib/auth";
import { adminSuspendSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!hasRole(user, ["SUPER_ADMIN", "MODERATOR"])) {
    return NextResponse.json({ error: "Moderator access required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = adminSuspendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Suspension reason is required (min 5 chars)." }, { status: 422 });
  }

  const { id } = await context.params;
  try {
    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.listing.update({
        where: { id },
        data: { status: "SUSPENDED", suspendedAt: new Date(), rejectionReason: parsed.data.reason },
      });
      await tx.competitionEntry.updateMany({
        where: { listingId: id },
        data: { isActive: false },
      });
      await tx.listingStatusHistory.create({
        data: {
          listingId: id,
          fromStatus: existing.status,
          toStatus: "SUSPENDED",
          changedBy: user.id,
          reason: parsed.data.reason,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: user.id,
          action: "LISTING_SUSPENDED",
          targetType: "Listing",
          targetId: id,
          details: { reason: parsed.data.reason },
          ipAddress: req.headers.get("x-forwarded-for") ?? undefined,
        },
      });
      return next;
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error("Suspend listing error:", err);
    return NextResponse.json({ error: "Failed to suspend listing." }, { status: 500 });
  }
}
