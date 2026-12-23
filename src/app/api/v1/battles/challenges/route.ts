import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const challengeSchema = z.object({
  challengerListingId: z.string().uuid(),
  opponentUserId: z.string().uuid(),
  opponentListingId: z.string().uuid(),
  durationHours: z.number().int().min(1).max(168).default(24),
  proposedStartsAt: z.string().datetime(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const challenges = await prisma.battleChallenge.findMany({
      where: {
        OR: [{ challengerUserId: user.id }, { opponentUserId: user.id }],
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ challenges });
  } catch {
    return NextResponse.json({ challenges: [] });
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = challengeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed." }, { status: 422 });
  if (parsed.data.opponentUserId === user.id) {
    return NextResponse.json({ error: "You cannot challenge your own account." }, { status: 400 });
  }

  try {
    const challenge = await prisma.battleChallenge.create({
      data: {
        challengerUserId: user.id,
        challengerListing: parsed.data.challengerListingId,
        opponentUserId: parsed.data.opponentUserId,
        opponentListing: parsed.data.opponentListingId,
        durationHours: parsed.data.durationHours,
        proposedStartsAt: new Date(parsed.data.proposedStartsAt),
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      },
    });
    return NextResponse.json({ challenge }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create challenge." }, { status: 500 });
  }
}
