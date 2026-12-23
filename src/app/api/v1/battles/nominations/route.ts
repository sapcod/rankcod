import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const nominationSchema = z.object({
  creatorAListingId: z.string().uuid(),
  creatorBListingId: z.string().uuid().optional(),
  suggestedName: z.string().min(2).max(120).optional(),
});

export async function GET() {
  try {
    const nominations = await prisma.battleNomination.findMany({
      orderBy: { supportCount: "desc" },
      take: 50,
    });
    return NextResponse.json({ nominations });
  } catch {
    return NextResponse.json({ nominations: [] });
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

  const parsed = nominationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed." }, { status: 422 });

  try {
    const nomination = await prisma.battleNomination.create({
      data: {
        nominatorUserId: user.id,
        creatorAListing: parsed.data.creatorAListingId,
        creatorBListing: parsed.data.creatorBListingId ?? null,
        suggestedName: parsed.data.suggestedName ?? null,
      },
    });
    return NextResponse.json({ nomination }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit nomination." }, { status: 500 });
  }
}
