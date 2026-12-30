import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getActiveRazorpayCredentials,
  markRazorpayPaymentCaptured,
  markRazorpayPaymentFailed,
  recordRazorpayRefund,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get("x-razorpay-signature") || "";
    const eventId = req.headers.get("x-razorpay-event-id") || undefined;

    const { webhookSecret } = await getActiveRazorpayCredentials();
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "Razorpay webhook secret is not configured." },
        { status: 503 }
      );
    }

    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || "{}") as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string; amount?: number; error_description?: string } };
        refund?: { entity?: { id?: string; payment_id?: string; amount?: number; notes?: Record<string, string> } };
      };
    };

    const event = payload.event || "";
    const payment = payload.payload?.payment?.entity;
    const refund = payload.payload?.refund?.entity;

    if (event === "payment.captured" || event === "order.paid") {
      if (payment?.order_id && payment?.id) {
        await markRazorpayPaymentCaptured({
          razorpayOrderId: payment.order_id,
          razorpayPaymentId: payment.id,
          webhookEventId: eventId,
        });
      }
    } else if (event === "payment.failed") {
      if (payment?.order_id) {
        await markRazorpayPaymentFailed({
          razorpayOrderId: payment.order_id,
          razorpayPaymentId: payment.id,
          webhookEventId: eventId,
          reason: payment.error_description,
        });
      }
    } else if (event === "refund.processed" || event === "refund.created") {
      if (refund?.id && refund?.payment_id && typeof refund.amount === "number") {
        await recordRazorpayRefund({
          razorpayPaymentId: refund.payment_id,
          refundId: refund.id,
          refundAmountMinor: refund.amount,
          reason: refund.notes?.reason || "Razorpay Webhook Refund",
        });
      }
    }

    return NextResponse.json({ received: true, event });
  } catch (err) {
    console.error("[Razorpay Webhook] Error:", err);
    return NextResponse.json({ error: "Webhook processing error." }, { status: 500 });
  }
}
