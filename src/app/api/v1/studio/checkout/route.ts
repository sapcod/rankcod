import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState, saveStudioServerState } from "@/services/creator-studio/server-state";
import {
  calculateStudioOrderBreakdown,
  resolveActiveStudioPlan,
  validateCouponForCheckout,
} from "@/services/creator-studio/pricing";
import { canHoldBookingSlot } from "@/services/creator-studio/workflow";
import { sendOrderReceiptAndDeliveryEmail } from "@/lib/mailer";

const checkoutSchema = z.object({
  storeId: z.string().min(2),
  offerId: z.string().min(2),
  addOnOfferId: z.string().optional(),
  buyerEmail: z.string().email(),
  buyerName: z.string().min(1).max(120),
  couponCode: z.string().max(40).optional(),
  idempotencyKey: z.string().min(6).max(120),
  slotStart: z.string().optional(),
  slotEnd: z.string().optional(),
  buyerTimezone: z.string().optional(),
  marketingOptIn: z.boolean().default(false),
  attributionSource: z.string().max(60).default("bio"),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid checkout input." }, { status: 422 });
  }

  const state = await loadStudioServerState();
  if (!state.flags.selling) {
    return NextResponse.json(
      { ok: false, error: "New store sales are temporarily paused. Existing purchases remain accessible." },
      { status: 503 }
    );
  }

  const existingOrder = state.orders.find((o) => o.idempotencyKey === parsed.data.idempotencyKey);
  if (existingOrder) {
    return NextResponse.json({ ok: true, idempotentReplay: true, order: existingOrder });
  }

  const store = state.stores[parsed.data.storeId];
  const offer = state.offers.find(
    (o) => o.id === parsed.data.offerId && o.storeId === parsed.data.storeId && o.status === "LIVE"
  );
  if (!store || !offer) {
    return NextResponse.json({ ok: false, error: "Offer not available." }, { status: 404 });
  }

  if (offer.type === "BOOKING" && parsed.data.slotStart && parsed.data.slotEnd) {
    const slotCheck = canHoldBookingSlot({
      offerId: offer.id,
      slotStartIso: parsed.data.slotStart,
      slotEndIso: parsed.data.slotEnd,
      buyerEmail: parsed.data.buyerEmail,
      existingHolds: state.slotHolds,
      confirmedOrderSlots: state.orders
        .filter((o) => o.items.some((i) => i.offerId === offer.id))
        .map((o) => ({ offerId: offer.id, slotStart: o.slotStart, slotEnd: o.slotEnd, status: o.status })),
    });
    if (!slotCheck.allowed) {
      return NextResponse.json({ ok: false, error: slotCheck.reason }, { status: 409 });
    }
  }

  const addOn = parsed.data.addOnOfferId
    ? state.offers.find((o) => o.id === parsed.data.addOnOfferId && o.storeId === store.id && o.status === "LIVE")
    : undefined;

  const subtotalMinor = offer.priceMinor + (addOn?.priceMinor ?? 0);
  let discountMinor = 0;
  let appliedCouponId: string | undefined;
  let appliedCouponCode: string | undefined;
  if (parsed.data.couponCode) {
    const applied = validateCouponForCheckout(
      subtotalMinor,
      state.coupons,
      parsed.data.couponCode,
      { storeId: store.id, planCategory: "STORE" }
    );
    if (!applied.valid || !applied.coupon) {
      return NextResponse.json({ ok: false, error: applied.reason }, { status: 400 });
    }
    discountMinor = applied.discountMinor;
    appliedCouponId = applied.coupon.id;
    appliedCouponCode = applied.coupon.code;
  }

  const sub = state.subscriptions[store.ownerEmail.toLowerCase()];
  const plan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", state.planVersions);
  const breakdown = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: subtotalMinor,
    discountMinor,
    platformFeeBps: plan.platformFeeBps,
    purpose: "STORE_ORDER",
  });

  const now = new Date().toISOString();
  const orderId = `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const order = {
    id: orderId,
    orderNumber: `DGP-${Math.floor(100000 + Math.random() * 899999)}`,
    storeId: store.id,
    sellerHandle: store.handle,
    purpose: "STORE_ORDER" as const,
    idempotencyKey: parsed.data.idempotencyKey,
    buyerEmail: parsed.data.buyerEmail.toLowerCase(),
    buyerName: parsed.data.buyerName,
    currency: offer.currency,
    subtotalMinor: breakdown.subtotalMinor,
    discountMinor: breakdown.discountMinor,
    taxMinor: breakdown.taxMinor,
    feeBasisMinor: breakdown.feeBasisMinor,
    platformFeeBps: breakdown.platformFeeBps,
    platformFeeMinor: breakdown.platformFeeMinor,
    providerFeeMinor: breakdown.providerFeeMinor,
    sellerNetMinor: breakdown.sellerNetMinor,
    totalPayableMinor: breakdown.totalPayableMinor,
    couponCode: appliedCouponCode,
    planCodeSnapshot: plan.code,
    planVersionSnapshot: plan.version,
    status: breakdown.totalPayableMinor === 0 ? ("SUCCEEDED" as const) : ("PENDING" as const),
    attributionSource: parsed.data.attributionSource,
    items: [
      {
        offerId: offer.id,
        slug: offer.slug,
        title: offer.title,
        type: offer.type,
        priceMinor: offer.priceMinor,
        priceVersion: offer.priceVersion,
        isAddOn: false,
      },
      ...(addOn
        ? [
            {
              offerId: addOn.id,
              slug: addOn.slug,
              title: addOn.title,
              type: addOn.type,
              priceMinor: addOn.priceMinor,
              priceVersion: addOn.priceVersion,
              isAddOn: true,
            },
          ]
        : []),
    ],
    slotStart: parsed.data.slotStart,
    slotEnd: parsed.data.slotEnd,
    buyerTimezone: parsed.data.buyerTimezone,
    marketingOptIn: parsed.data.marketingOptIn,
    paidAt: breakdown.totalPayableMinor === 0 ? now : undefined,
    createdAt: now,
  };

  await saveStudioServerState({
    ...state,
    orders: [order, ...state.orders],
    coupons:
      order.status === "SUCCEEDED" && appliedCouponId
        ? state.coupons.map((c) =>
            c.id === appliedCouponId
              ? { ...c, redeemedCount: (c.redeemedCount || 0) + 1, updatedAt: now }
              : c
          )
        : state.coupons,
  });

  if (order.status === "SUCCEEDED") {
    void sendOrderReceiptAndDeliveryEmail({
      to: order.buyerEmail,
      buyerName: order.buyerName,
      invoiceNumber: order.orderNumber,
      orderId: order.id,
      purpose: offer.type === "COURSE" ? "BIO_COURSE" : offer.type === "BOOKING" ? "BOOKING" : "BIO_PRODUCT",
      itemTitle: offer.title,
      itemDescription: offer.description,
      sellerName: store.displayName,
      sellerHandle: store.handle,
      amountLabel: `${offer.currency} ${(order.totalPayableMinor / 100).toFixed(2)}`,
      couponCode: appliedCouponCode,
      discountLabel: discountMinor > 0 ? `${offer.currency} ${(discountMinor / 100).toFixed(2)}` : undefined,
      gateway: order.totalPayableMinor === 0 ? "FREE" : "CHECKOUT",
      accessDuration: offer.accessDuration,
      refundPolicy: offer.refundPolicy,
      fulfillmentNote: offer.fulfillmentNote,
      deliveryUrl: offer.deliveryUrl,
      supportEmail: offer.supportEmail,
    }).catch(() => {});
  }

  return NextResponse.json({
    ok: true,
    sandboxMode: !state.flags.liveCheckoutEnabled,
    order,
    breakdown,
  });
}
