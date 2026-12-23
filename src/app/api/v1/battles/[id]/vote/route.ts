import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const voteSchema = z.object({
  listingId: z.string().uuid(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required to vote." }, { status: 401 });
  if (!user.emailVerified) {
    return NextResponse.json({ error: "Verified email required to cast a battle vote." }, { status: 403 });
  }

  const rl = checkRateLimit(`battle-vote:${user.id}`, 20, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });

  const { id: battleId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid listingId." }, { status: 422 });

  try {
    const battle = await prisma.battle.findUnique({
      where: { id: battleId },
      include: { participants: true },
    });
    if (!battle) return NextResponse.json({ error: "Battle not found." }, { status: 404 });
    if (battle.status !== "LIVE" || new Date() > battle.endsAt) {
      return NextResponse.json({ error: "Voting window is closed." }, { status: 409 });
    }

    const participant = battle.participants.find((p) => p.listingId === parsed.data.listingId);
    if (!participant) {
      return NextResponse.json({ error: "Creator is not a participant in this battle." }, { status: 400 });
    }
    if (participant.ownerUserId === user.id) {
      return NextResponse.json({ error: "Self-voting is not permitted." }, { status: 403 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.battleVote.create({
        data: {
          battleId,
          voterUserId: user.id,
          listingId: parsed.data.listingId,
          status: "VALID",
        },
      });
      await tx.battleParticipant.update({
        where: { id: participant.id },
        data: { validVotes: { increment: 1 } },
      });
    });

    return NextResponse.json({ voted: true, battleId, listingId: parsed.data.listingId }, { status: 201 });
  } catch (err: unknown) {
    if (typeof err === "object" && err && "code" in err && (err as { code: string }).code === "P2002") {
      return NextResponse.json({ error: "You have already voted in this battle." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to record vote." }, { status: 500 });
  }
}
