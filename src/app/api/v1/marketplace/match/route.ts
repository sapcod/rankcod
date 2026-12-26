import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { scoreTwoWayMatch } from "@/services/marketplace-engine";

const MatchSchema = z.object({
  brief: z.object({
    id: z.string(),
    niches: z.array(z.string()),
    targetCountries: z.array(z.string()),
    languages: z.array(z.string()),
    platforms: z.array(z.string()),
    formats: z.array(z.string()),
    budgetMinCents: z.number().int().nonnegative(),
    budgetMaxCents: z.number().int().nonnegative(),
    blockedCreatorIds: z.array(z.string()).optional(),
  }),
  creator: z.object({
    id: z.string(),
    niches: z.array(z.string()),
    audienceCountries: z.array(z.string()),
    languages: z.array(z.string()),
    platforms: z.array(z.string()),
    formats: z.array(z.string()),
    rateCents: z.number().int().nonnegative(),
    available: z.boolean(),
    deliveryReliabilityPct: z.number().nullable().optional(),
    blockedBrandIds: z.array(z.string()).optional(),
    // Explicitly ignored by matching engine
    paidBidSpendCents: z.number().optional(),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = MatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid match payload.", details: parsed.error.flatten() }, { status: 422 });
    }
    const result = scoreTwoWayMatch(parsed.data.brief, parsed.data.creator);
    return NextResponse.json({
      match: result,
      weights: { niche: 30, marketLanguage: 25, platformFormat: 20, budget: 15, reliability: 10 },
      bidSpendInfluence: 0,
    });
  } catch {
    return NextResponse.json({ error: "Match calculation failed." }, { status: 400 });
  }
}
