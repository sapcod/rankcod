import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;

  try {
    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    if (existing.ownerId !== user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (!["DRAFT", "REJECTED"].includes(existing.status)) {
      return NextResponse.json(
        { error: `Cannot submit listing in status ${existing.status}.` },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.listing.update({
        where: { id },
        data: { status: "PENDING_REVIEW", rejectionReason: null },
      });
      await tx.listingStatusHistory.create({
        data: {
          listingId: id,
          fromStatus: existing.status,
          toStatus: "PENDING_REVIEW",
          changedBy: user.id,
          reason: "Submitted for admin review",
        },
      });
      return next;
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error("POST /listings/:id/submit error:", err);
    return NextResponse.json({ error: "Failed to submit listing." }, { status: 500 });
  }
}
