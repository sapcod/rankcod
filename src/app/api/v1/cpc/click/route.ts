import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyClickToken } from "@/lib/cpc-crypto";
import { evaluateClickEligibility, type CpcCampaignStatus } from "@/services/cpc";

const ClickSchema = z.object({
  token: z.string().min(10),
  campaignId: z.string().min(1),
  ownerUserId: z.string().min(1).default("owner"),
  visitorUserId: z.string().nullable().optional(),
  remainingCredits: z.number().int().min(0).default(0),
  campaignStatus: z
    .enum(["DRAFT", "PENDING_REVIEW", "ACTIVE", "PAUSED", "EXHAUSTED", "REJECTED"])
    .default("ACTIVE"),
  recentClickTimestampsMs: z.array(z.number()).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ClickSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid CPC click payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const tokenCheck = verifyClickToken(parsed.data.token);
    const userAgent = req.headers.get("user-agent") ?? "";
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

    const result = evaluateClickEligibility({
      campaignId: parsed.data.campaignId,
      campaignStatus: parsed.data.campaignStatus as CpcCampaignStatus,
      remainingCredits: parsed.data.remainingCredits,
      ownerUserId: parsed.data.ownerUserId,
      visitorUserId: parsed.data.visitorUserId,
      userAgent,
      visitorFingerprint: `${ip}:${userAgent.slice(0, 32)}`,
      recentClickTimestampsMs: parsed.data.recentClickTimestampsMs,
      tokenValid: tokenCheck.valid && tokenCheck.payload?.cid === parsed.data.campaignId,
      tokenExpired: tokenCheck.expired,
    });

    return NextResponse.json(result, {
      status: result.billable ? 200 : 202,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Malformed JSON request" }, { status: 400 });
  }
}
