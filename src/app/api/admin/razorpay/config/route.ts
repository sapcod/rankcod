import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import {
  getRazorpayConfig,
  saveRazorpayConfig,
  toPublicRazorpayConfig,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const configSchema = z.object({
  enabled: z.boolean().optional(),
  mode: z.enum(["TEST", "LIVE"]).optional(),
  testKeyId: z.string().max(191).optional(),
  testKeySecret: z.string().max(255).optional(),
  liveKeyId: z.string().max(191).optional(),
  liveKeySecret: z.string().max(255).optional(),
  webhookSecret: z.string().max(255).optional(),
  enableLeaderboard: z.boolean().optional(),
  enableBioStore: z.boolean().optional(),
  enablePlans: z.boolean().optional(),
  enableCpc: z.boolean().optional(),
  defaultCurrency: z.string().min(3).max(8).optional(),
  taxPercent: z.number().min(0).max(50).optional(),
  invoicePrefix: z.string().min(1).max(16).optional(),
  businessName: z.string().min(1).max(191).optional(),
  businessEmail: z.string().email().max(191).optional(),
  businessGstin: z.string().max(64).optional(),
  businessAddress: z.string().max(1000).optional(),
});

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const cfg = await getRazorpayConfig();
  return NextResponse.json({
    ok: true,
    config: {
      ...toPublicRazorpayConfig(cfg),
      testKeyId: cfg.testKeyId,
      liveKeyId: cfg.liveKeyId,
    },
  });
}

export async function PUT(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = configSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid config." },
      { status: 400 }
    );
  }
  const saved = await saveRazorpayConfig(parsed.data);
  const full = await getRazorpayConfig();
  return NextResponse.json({
    ok: true,
    config: {
      ...saved,
      testKeyId: full.testKeyId,
      liveKeyId: full.liveKeyId,
    },
  });
}
