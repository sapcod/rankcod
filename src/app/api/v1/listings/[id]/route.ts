import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hasRole } from "@/lib/auth";
import { updateListingSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();

  try {
    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        platform: { select: { name: true, slug: true, officialDomain: true } },
        primaryCategory: { select: { name: true, slug: true } },
        subcategory: { select: { name: true, slug: true } },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const isPublic = listing.status === "APPROVED" || listing.status === "ACTIVE";
    const isOwner = user?.id === listing.ownerId;
    const isPrivileged = hasRole(user, ["SUPER_ADMIN", "MODERATOR"]);

    if (!isPublic && !isOwner && !isPrivileged) {
      return NextResponse.json({ error: "Listing is pending review or unavailable." }, { status: 404 });
    }

    // Never expose privateContactEmail to public viewers
    const { privateContactEmail, ...publicListing } = listing;
    return NextResponse.json({
      listing: isOwner || isPrivileged ? listing : publicListing,
    });
  } catch (err) {
    console.error("GET /listings/:id error:", err);
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    const isPrivileged = hasRole(user, ["SUPER_ADMIN", "MODERATOR"]);
    if (existing.ownerId !== user.id && !isPrivileged) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ listing: updated });
  } catch (err) {
    console.error("PATCH /listings/:id error:", err);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
