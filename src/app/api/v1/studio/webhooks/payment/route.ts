import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  isDuplicateWebhookEvent,
  loadStudioServerState,
  saveStudioServerState,
} from "@/services/creator-studio/server-state";
import { verifyRawWebhookHmac } from "@/services/creator-studio/server-crypto";
import { resolveOrderTransition } from "@/services/creator-studio/workflow";

const webhookSchema = z.object({
  eventId: z.string().min(3),
  provider: z.string().default("razorpay"),
  accountId: z.string().default("default"),
  eventType: z.enum([
    "payment.captured",
    "payment.failed",
    "payment.refunded",
    "payment.partial_refund",
    "payment.disputed",
  ]),
  orderId: z.string().min(2),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().length(3).toUpperCase(),
});

export async function POST(req: NextRequest) {
  const secret = process.env.STUDIO_WEBHOOK_SECRET || "";
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "STUDIO_WEBHOOK_SECRET is not configured." },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const sig = req.headers.get("x-studio-signature") ?? req.headers.get("x-razorpay-signature");
  if (!verifyRawWebhookHmac(rawBody, sig, secret)) {
    return NextResponse.json({ ok: false, error: "Invalid webhook signature." }, { status: 401 });
  }

  const body = JSON.parse(rawBody || "{}");
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Malformed webhook payload." }, { status: 422 });
  }

  if (isDuplicateWebhookEvent(parsed.data.provider, parsed.data.accountId, parsed.data.eventId)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const state = await loadStudioServerState();
  const order = state.orders.find((o) => o.id === parsed.data.orderId);
  if (!order) {
    return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
  }

  if (
    parsed.data.eventType === "payment.captured" &&
    (parsed.data.amountMinor !== order.totalPayableMinor ||
      parsed.data.currency !== order.currency)
  ) {
    return NextResponse.json(
      { ok: false, error: "Amount or currency mismatch — order not fulfilled." },
      { status: 409 }
    );
  }

  const transition = resolveOrderTransition(order.status, parsed.data.eventType);
  if (!transition.changed) {
    return NextResponse.json({ ok: true, noOp: true, status: order.status });
  }

  const now = new Date().toISOString();
  const nextOrders = state.orders.map((o) =>
    o.id === order.id
      ? {
          ...o,
          status: transition.nextStatus,
          paidAt: transition.nextStatus === "SUCCEEDED" ? now : o.paidAt,
        }
      : o
  );

  const nextEntitlements = [...state.entitlements];
  if (transition.shouldGrant) {
    for (const item of order.items) {
      const exists = nextEntitlements.some(
        (e) => e.orderId === order.id && e.offerId === item.offerId
      );
      if (!exists) {
        nextEntitlements.unshift({
          id: `ent-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
          orderId: order.id,
          storeId: order.storeId,
          offerId: item.offerId,
          offerTitle: item.title,
          offerType: item.type,
          sellerHandle: order.sellerHandle,
          sellerName: state.stores[order.storeId]?.displayName ?? order.sellerHandle,
          buyerEmail: order.buyerEmail,
          status: "ACTIVE",
          downloadCount: 0,
          completedLessonIds: [],
          grantedAt: now,
        });
      }
    }
  } else if (transition.shouldRevoke) {
    for (let i = 0; i < nextEntitlements.length; i += 1) {
      if (nextEntitlements[i].orderId === order.id) {
        nextEntitlements[i] = { ...nextEntitlements[i], status: "REVOKED", revokedAt: now };
      }
    }
  }

  await saveStudioServerState({
    ...state,
    orders: nextOrders,
    entitlements: nextEntitlements,
  });

  return NextResponse.json({ ok: true, status: transition.nextStatus });
}
