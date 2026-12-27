import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getOrCreateVerificationCode,
  markManualReviewRequested,
} from "@/lib/verification-store";

const CreateCodeSchema = z.object({
  listingId: z.string().min(1).max(128),
  url: z.string().min(4).max(512),
  platform: z.string().min(1).max(64),
  regenerate: z.boolean().optional().default(false),
});

const ManualReviewSchema = z.object({
  action: z.literal("MANUAL_REVIEW"),
  listingId: z.string().min(1).max(128).optional(),
  code: z.string().min(4).max(32),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid verification code request." },
        { status: 400 }
      );
    }

    const record = await getOrCreateVerificationCode(parsed.data);
    return NextResponse.json({
      ok: true,
      code: record.code,
      status: record.status,
      manualReviewRequested: record.manualReviewRequested,
      createdAt: record.createdAt,
      rule: "3 letters + 3 digits + 3 special chars (single-use, destroyed after verification)",
    });
  } catch (err) {
    console.error("[POST /api/v1/social/verification-code] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not generate unique verification code." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ManualReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid manual review request." },
        { status: 400 }
      );
    }

    await markManualReviewRequested({
      code: parsed.data.code,
      listingId: parsed.data.listingId,
    });

    return NextResponse.json({
      ok: true,
      message: "Manual review requested! Our admin team will verify your code shortly.",
    });
  } catch (err) {
    console.error("[PUT /api/v1/social/verification-code] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not submit manual review request." },
      { status: 500 }
    );
  }
}
