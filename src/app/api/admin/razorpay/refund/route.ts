import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import {
  getActiveRazorpayCredentials,
  recordRazorpayRefund,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const refundSchema = z.object({
  paymentId: z.string().min(4),
  orderId: z.string().optional(),
  amountMinor: z.number().int().positive(),
  reason: z.string().max(240).optional(),
});

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Invalid refund request." },
      { status: 400 }
    );
  }

  const { keyId, keySecret } = await getActiveRazorpayCredentials();
  if (!keyId || !keySecret) {
    return NextResponse.json(
      { ok: false, error: "Razorpay credentials not configured." },
      { status: 401 }
    );
  }

  try {
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const refund = await razorpay.payments.refund(parsed.data.paymentId, {
      amount: parsed.data.amountMinor,
      notes: { reason: parsed.data.reason || "Admin refund" },
    });

    const updated = await recordRazorpayRefund({
      razorpayOrderId: parsed.data.orderId,
      razorpayPaymentId: parsed.data.paymentId,
      refundId: refund.id,
      refundAmountMinor: Number(refund.amount ?? parsed.data.amountMinor),
      reason: parsed.data.reason || "Admin refund",
    });

    return NextResponse.json({
      ok: true,
      refundId: refund.id,
      transaction: updated,
    });
  } catch (err) {
    console.error("[POST /api/admin/razorpay/refund] error:", err);
    return NextResponse.json(
      { ok: false, error: "Razorpay refund API failed." },
      { status: 500 }
    );
  }
}
