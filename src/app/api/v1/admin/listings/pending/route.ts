import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hasRole } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!hasRole(user, ["SUPER_ADMIN", "MODERATOR"])) {
    return NextResponse.json({ error: "Moderator access required." }, { status: 403 });
  }

  try {
    const pending = await prisma.listing.findMany({
      where: { status: "PENDING_REVIEW" },
      include: {
        owner: { select: { id: true, email: true } },
        platform: { select: { name: true, officialDomain: true } },
        primaryCategory: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ pending });
  } catch {
    return NextResponse.json({ error: "Database unavailable.", pending: [] }, { status: 503 });
  }
}
