import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  sendAdminOrderAlertEmail,
  sendOrderReceiptAndDeliveryEmail,
  sendPaymentFailedEmail,
} from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rate-limit";

const g = globalThis as unknown as { __degepeOrderEmailDedup?: Map<string, number> };
function getDedup(): Map<string, number> {
  if (!g.__degepeOrderEmailDedup) g.__degepeOrderEmailDedup = new Map();
  return g.__degepeOrderEmailDedup;
}

const PayloadSchema = z.object({
  event: z.enum(["SUCCESS", "FAILED"]),
  to: z.string().email(),
  buyerName: z.string().max(120).optional(),
  invoiceNumber: z.string().min(1).max(80),
  orderId: z.string().max(120).optional(),
  paymentId: z.string().max(120).optional(),
  purpose: z.string().max(60).default("BIO_PRODUCT"),
  itemTitle: z.string().min(1).max(240),
  itemTypeLabel: z.string().max(80).optional(),
  itemDescription: z.string().max(1000).optional(),
  sellerName: z.string().max(140).optional(),
  sellerHandle: z.string().max(100).optional(),
  amountLabel: z.string().min(1).max(80),
  subtotalLabel: z.string().max(80).optional(),
  discountLabel: z.string().max(80).optional(),
  couponCode: z.string().max(50).optional(),
  taxLabel: z.string().max(80).optional(),
  gateway: z.string().max(50).default("RAZORPAY"),
  mode: z.string().max(20).optional(),
  accessDuration: z.string().max(160).optional(),
  refundPolicy: z.string().max(260).optional(),
  fulfillmentNote: z.string().max(400).optional(),
  deliveryUrl: z.string().max(500).optional(),
  includedItems: z.array(z.string().max(200)).max(12).optional(),
  bookingSlotLabel: z.string().max(120).optional(),
  supportEmail: z.string().max(160).optional(),
  reason: z.string().max(300).optional(),
  retryUrl: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`order-email:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: "Too many email requests." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = PayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Invalid email payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const dedupKey = `${d.event}:${d.invoiceNumber}:${d.to.toLowerCase()}`;
    const dedup = getDedup();
    const prev = dedup.get(dedupKey);
    if (prev && Date.now() - prev < 5 * 60 * 1000) {
      return NextResponse.json({ ok: true, sent: true, deduplicated: true });
    }
    dedup.set(dedupKey, Date.now());
    if (dedup.size > 1000) {
      const oldest = dedup.keys().next().value;
      if (oldest) dedup.delete(oldest);
    }

    if (d.event === "SUCCESS") {
      const mailRes = await sendOrderReceiptAndDeliveryEmail({
        to: d.to,
        buyerName: d.buyerName,
        invoiceNumber: d.invoiceNumber,
        orderId: d.orderId,
        paymentId: d.paymentId,
        purpose: d.purpose,
        itemTitle: d.itemTitle,
        itemTypeLabel: d.itemTypeLabel,
        itemDescription: d.itemDescription,
        sellerName: d.sellerName,
        sellerHandle: d.sellerHandle,
        amountLabel: d.amountLabel,
        subtotalLabel: d.subtotalLabel,
        discountLabel: d.discountLabel,
        couponCode: d.couponCode,
        taxLabel: d.taxLabel,
        gateway: d.gateway,
        mode: d.mode,
        accessDuration: d.accessDuration,
        refundPolicy: d.refundPolicy,
        fulfillmentNote: d.fulfillmentNote,
        deliveryUrl: d.deliveryUrl,
        includedItems: d.includedItems,
        bookingSlotLabel: d.bookingSlotLabel,
        supportEmail: d.supportEmail,
      });

      // Notify admin non-blockingly for free/instant orders that bypass Razorpay capture hook
      if (d.gateway === "FREE" || d.gateway === "COUPON") {
        void sendAdminOrderAlertEmail({
          event: "CAPTURED",
          invoiceNumber: d.invoiceNumber,
          itemTitle: d.itemTitle,
          purpose: d.purpose,
          amountLabel: d.amountLabel,
          buyerName: d.buyerName,
          buyerEmail: d.to,
          gateway: d.gateway,
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, sent: mailRes.sent, error: mailRes.error });
    }

    const failRes = await sendPaymentFailedEmail({
      to: d.to,
      buyerName: d.buyerName,
      invoiceNumber: d.invoiceNumber,
      orderId: d.orderId,
      paymentId: d.paymentId,
      itemTitle: d.itemTitle,
      amountLabel: d.amountLabel,
      gateway: d.gateway,
      reason: d.reason,
      retryUrl: d.retryUrl,
    });
    void sendAdminOrderAlertEmail({
      event: "FAILED",
      invoiceNumber: d.invoiceNumber,
      itemTitle: d.itemTitle,
      purpose: d.purpose,
      amountLabel: d.amountLabel,
      buyerName: d.buyerName,
      buyerEmail: d.to,
      gateway: d.gateway,
      mode: d.mode,
      paymentId: d.paymentId,
      reason: d.reason,
    }).catch(() => {});

    return NextResponse.json({ ok: true, sent: failRes.sent, error: failRes.error });
  } catch (err) {
    console.error("[POST /api/v1/payments/order-email] error:", err);
    return NextResponse.json({ ok: false, error: "Could not send order email." }, { status: 500 });
  }
}
