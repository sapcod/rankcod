import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getActiveRazorpayCredentials,
  markRazorpayPaymentCaptured,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { keySecret } = await getActiveRazorpayCredentials();
    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay secret is not configured." },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    } | null;

    const orderId =
      typeof body?.razorpay_order_id === "string"
        ? body.razorpay_order_id.trim()
        : "";
    const paymentId =
      typeof body?.razorpay_payment_id === "string"
        ? body.razorpay_payment_id.trim()
        : "";
    const signature =
      typeof body?.razorpay_signature === "string"
        ? body.razorpay_signature.trim()
        : "";

    if (!orderId || !paymentId || !signature) {
      return NextResponse.json(
        { error: "Missing required payment verification fields." },
        { status: 400 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const isMatch =
      sigBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(sigBuf, expectedBuf);

    if (!isMatch) {
      return NextResponse.json(
        { verified: false, error: "Invalid payment signature." },
        { status: 400 }
      );
    }

    const { tx, invoice } = await markRazorpayPaymentCaptured({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
    });

    return NextResponse.json({
      verified: true,
      order_id: orderId,
      payment_id: paymentId,
      invoice_number: invoice?.invoiceNumber ?? tx?.invoiceNumber,
      invoice,
    });
  } catch (err) {
    console.error("[POST /api/verify-payment] error:", err);
    return NextResponse.json(
      { error: "Payment verification failed." },
      { status: 500 }
    );
  }
}
