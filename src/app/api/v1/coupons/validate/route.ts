import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState } from "@/services/creator-studio/server-state";
import { validateCouponForCheckout } from "@/services/creator-studio/pricing";

export const dynamic = "force-dynamic";

const validateSchema = z.object({
  code: z.string().trim().min(1).max(60),
  subtotalMinor: z.number().int().min(0).max(100_000_000),
  storeId: z.string().trim().max(120).optional(),
  planCategory: z.string().trim().max(40).optional(),
  planId: z.string().trim().max(120).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = validateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, valid: false, reason: "Enter a valid coupon code." },
      { status: 400 }
    );
  }

  try {
    const state = await loadStudioServerState();
    const res = validateCouponForCheckout(
      parsed.data.subtotalMinor,
      state.coupons,
      parsed.data.code,
      {
        storeId: parsed.data.storeId,
        planCategory: parsed.data.planCategory,
        planId: parsed.data.planId,
      }
    );

    if (!res.valid || !res.coupon) {
      return NextResponse.json(
        {
          ok: true,
          valid: false,
          discountMinor: 0,
          reason: res.reason || "Invalid or expired coupon code.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        valid: true,
        discountMinor: res.discountMinor,
        coupon: {
          id: res.coupon.id,
          storeId: res.coupon.storeId,
          code: res.coupon.code,
          discountType: res.coupon.discountType,
          discountValue: res.coupon.discountValue,
          maxRedemptions: res.coupon.maxRedemptions,
          perCustomerLimit: res.coupon.perCustomerLimit,
          redeemedCount: res.coupon.redeemedCount,
          expiresAt: res.coupon.expiresAt,
          isActive: res.coupon.isActive,
          applicableCategories: res.coupon.applicableCategories,
          applicablePlanIds: res.coupon.applicablePlanIds,
          updatedAt: res.coupon.updatedAt,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[POST /api/v1/coupons/validate] error:", err);
    return NextResponse.json(
      { ok: false, valid: false, reason: "Unable to validate coupon right now." },
      { status: 503 }
    );
  }
}
