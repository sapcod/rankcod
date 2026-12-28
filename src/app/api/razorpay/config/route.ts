import { NextResponse } from "next/server";
import { getRazorpayConfig, toPublicRazorpayConfig } from "@/lib/razorpay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = await getRazorpayConfig();
  return NextResponse.json({
    ok: true,
    config: toPublicRazorpayConfig(cfg),
  });
}
