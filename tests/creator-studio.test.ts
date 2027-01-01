import crypto from "node:crypto";
import { describe, it, expect } from "vitest";
import {
  applyCouponDiscount,
  calculateStudioOrderBreakdown,
  comparePlanSavingsMinor,
  computeProportionalFeeReversal,
  findMatchingCoupon,
  validateCouponForCheckout,
} from "../src/services/creator-studio/pricing";
import { mergeCoupons } from "../src/services/creator-studio/merge-state";
import {
  buildSafeContactsCsv,
  detectStudioFileSignature,
  sanitizePaymentLinkUrl,
  sanitizeSafeExternalUrl,
  validateStudioHandle,
} from "../src/services/creator-studio/security";
import {
  createSignedDownloadToken,
  verifyRawWebhookHmac,
  verifySignedDownloadToken,
} from "../src/services/creator-studio/server-crypto";
import {
  canHoldBookingSlot,
  computeStudioFunnel,
  hasStorePermission,
  matchAutomationRule,
  reserveEventSeat,
  resolveOrderTransition,
  shouldRevokeTelegramAccess,
} from "../src/services/creator-studio/workflow";
import { buildAnanyaFixtureState } from "../src/services/creator-studio/fixture";
import {
  DEFAULT_REFERRAL_SETTINGS,
  calculateReferralCommissionMinor,
  canRequestReferralPayout,
  computeReferralFunnelMetrics,
  isSelfReferral,
} from "../src/services/creator-studio/referrals";
import { resolveCleanOfferDescription } from "../src/services/creator-studio/store";

describe("Creator Studio — Pricing & Fee Accounting", () => {
  it("computes exact Free 5% fee on ₹499 (₹24.95 fee, ₹474.05 seller net)", () => {
    const res = calculateStudioOrderBreakdown({
      itemsSubtotalMinor: 49900,
      platformFeeBps: 500,
      purpose: "STORE_ORDER",
    });
    expect(res.platformFeeMinor).toBe(2495);
    expect(res.sellerNetMinor).toBe(47405);
    expect(res.totalPayableMinor).toBe(49900);
  });

  it("matches ₹1,000 Free vs Pro example and ₹10,000 monthly savings", () => {
    const free = calculateStudioOrderBreakdown({ itemsSubtotalMinor: 100000, platformFeeBps: 500 });
    const pro = calculateStudioOrderBreakdown({ itemsSubtotalMinor: 100000, platformFeeBps: 200 });
    expect(free.platformFeeMinor).toBe(5000);
    expect(free.sellerNetMinor).toBe(95000);
    expect(pro.platformFeeMinor).toBe(2000);
    expect(pro.sellerNetMinor).toBe(98000);

    const savings = comparePlanSavingsMinor(1000000); // ₹10,000
    expect(savings.feeSavingsMinor).toBe(30000); // ₹300
    expect(savings.netMonthlyDeltaMinor).toBe(100); // ₹300 - ₹299 = ₹1
  });

  it("excludes separately charged tax from fee basis and charges zero fee on free/subscription", () => {
    const taxed = calculateStudioOrderBreakdown({
      itemsSubtotalMinor: 100000,
      taxRateBps: 1800,
      platformFeeBps: 500,
    });
    expect(taxed.feeBasisMinor).toBe(100000);
    expect(taxed.taxMinor).toBe(18000);
    expect(taxed.platformFeeMinor).toBe(5000);
    expect(taxed.totalPayableMinor).toBe(118000);

    const freeOrder = calculateStudioOrderBreakdown({ itemsSubtotalMinor: 0, platformFeeBps: 500 });
    expect(freeOrder.platformFeeMinor).toBe(0);

    const sub = calculateStudioOrderBreakdown({
      itemsSubtotalMinor: 29900,
      platformFeeBps: 500,
      purpose: "STUDIO_SUBSCRIPTION",
    });
    expect(sub.platformFeeMinor).toBe(0);
  });

  it("handles coupon validation and cumulative proportional refund fee reversal", () => {
    const coupon = {
      id: "c1",
      storeId: "s1",
      code: "SAVE10",
      discountType: "PERCENT" as const,
      discountValue: 10,
      maxRedemptions: 5,
      perCustomerLimit: 1,
      redeemedCount: 0,
      isActive: true,
    };
    expect(applyCouponDiscount(50000, coupon).discountMinor).toBe(5000);
    expect(applyCouponDiscount(50000, coupon, { customerPreviousUses: 1 }).valid).toBe(false);

    // Partial refunds sum exactly to original ₹24.95 (2495 paise) fee
    const r1 = computeProportionalFeeReversal({
      originalFeeBasisMinor: 49900,
      originalPlatformFeeMinor: 2495,
      previouslyRefundedMinor: 0,
      previouslyReversedFeeMinor: 0,
      refundAmountMinor: 16633,
    });
    const r2 = computeProportionalFeeReversal({
      originalFeeBasisMinor: 49900,
      originalPlatformFeeMinor: 2495,
      previouslyRefundedMinor: r1.cumulativeRefundMinor,
      previouslyReversedFeeMinor: r1.cumulativeFeeReversedMinor,
      refundAmountMinor: 33267,
    });
    expect(r1.feeReversalMinor + r2.feeReversalMinor).toBe(2495);
  });
});

describe("Creator Studio — Security, Handles, Files & Tokens", () => {
  it("reserves system routes and blocks taken handles", () => {
    const taken = new Set(["ananya"]);
    expect(validateStudioHandle("studio", taken).valid).toBe(false);
    expect(validateStudioHandle("admin", taken).valid).toBe(false);
    expect(validateStudioHandle("ananya", taken).valid).toBe(false);
    expect(validateStudioHandle("ananya", taken, "ananya").valid).toBe(true);
    expect(validateStudioHandle("priya-art", taken).valid).toBe(true);
  });

  it("blocks dangerous URLs and internal hosts", () => {
    expect(sanitizeSafeExternalUrl("javascript:alert(1)").valid).toBe(false);
    expect(sanitizeSafeExternalUrl("http://127.0.0.1:8080/admin").valid).toBe(false);
    expect(sanitizeSafeExternalUrl("http://localhost:3000").valid).toBe(false);
    expect(sanitizeSafeExternalUrl("https://instagram.com/ananyarao").valid).toBe(true);
    expect(sanitizeSafeExternalUrl("mailto:hello@ananyarao.in").valid).toBe(true);
  });

  it("validates direct payment links (HTTPS & UPI) safely", () => {
    expect(sanitizePaymentLinkUrl("https://rzp.io/l/demo-pack")).toEqual({
      valid: true,
      url: "https://rzp.io/l/demo-pack",
      kind: "HTTPS",
    });
    expect(sanitizePaymentLinkUrl("upi://pay?pa=ananya@okicici&pn=Ananya&am=499")).toEqual({
      valid: true,
      url: "upi://pay?pa=ananya@okicici&pn=Ananya&am=499",
      kind: "UPI",
    });
    expect(sanitizePaymentLinkUrl("upi://pay?pn=MissingAddress").valid).toBe(false);
    expect(sanitizePaymentLinkUrl("javascript:alert(1)").valid).toBe(false);
    expect(sanitizePaymentLinkUrl("http://rzp.io/l/insecure").valid).toBe(false);
  });

  it("validates digital file magic bytes and rejects SVG/unknown", () => {
    expect(detectStudioFileSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toEqual({
      type: "pdf",
      safe: true,
    });
    expect(detectStudioFileSignature(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toEqual({
      type: "zip",
      safe: true,
    });
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    expect(detectStudioFileSignature(svg).safe).toBe(false);
  });

  it("neutralizes spreadsheet formula injection in CSV export", () => {
    const csv = buildSafeContactsCsv([
      {
        name: "=CMD|' /C calc'!A0",
        email: "x@example.com",
        source: "BUYER",
        tags: [],
        totalSpent: "₹499.00",
        ordersCount: 1,
        marketingConsent: false,
        unsubscribed: false,
        createdAt: "2026-12-28",
      },
    ]);
    expect(csv).toContain('"\'=CMD|');
  });

  it("verifies signed download tokens with expiry and raw webhook HMAC", () => {
    const secret = "test-secret";
    const validTok = createSignedDownloadToken(
      { entitlementId: "e1", offerId: "o1", buyerEmail: "b@example.com", expMs: 2000 },
      secret
    );
    expect(verifySignedDownloadToken(validTok, secret, 1000).valid).toBe(true);
    expect(verifySignedDownloadToken(validTok, secret, 3000).valid).toBe(false);

    const body = JSON.stringify({ eventId: "evt_1" });
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyRawWebhookHmac(body, sig, secret)).toBe(true);
    expect(verifyRawWebhookHmac(body, "deadbeef", secret)).toBe(false);
  });
});

describe("Creator Studio — Workflow, Concurrency, Automation & RBAC", () => {
  it("prevents double-booking slots and respects expired holds", () => {
    const start = "2026-12-30T10:00:00.000Z";
    const end = "2026-12-30T10:30:00.000Z";
    expect(
      canHoldBookingSlot({
        offerId: "o1",
        slotStartIso: start,
        slotEndIso: end,
        buyerEmail: "b2@example.com",
        existingHolds: [
          {
            id: "h1",
            offerId: "o1",
            slotStart: start,
            slotEnd: end,
            buyerEmail: "b1@example.com",
            status: "HELD",
            expiresAt: "2026-12-29T10:00:00.000Z",
          },
        ],
        confirmedOrderSlots: [],
        nowMs: new Date("2026-12-29T09:50:00.000Z").getTime(),
      }).allowed
    ).toBe(false);

    expect(
      canHoldBookingSlot({
        offerId: "o1",
        slotStartIso: start,
        slotEndIso: end,
        buyerEmail: "b2@example.com",
        existingHolds: [
          {
            id: "h1",
            offerId: "o1",
            slotStart: start,
            slotEnd: end,
            buyerEmail: "b1@example.com",
            status: "HELD",
            expiresAt: "2026-12-29T09:00:00.000Z",
          },
        ],
        confirmedOrderSlots: [],
        nowMs: new Date("2026-12-29T09:50:00.000Z").getTime(),
      }).allowed
    ).toBe(true);
  });

  it("enforces event capacity and idempotent order transitions", () => {
    expect(
      reserveEventSeat({
        startsAt: "",
        endsAt: "",
        timezone: "Asia/Kolkata",
        capacity: 10,
        bookedCount: 10,
      }).allowed
    ).toBe(false);

    expect(resolveOrderTransition("PENDING", "payment.captured")).toEqual({
      changed: true,
      nextStatus: "SUCCEEDED",
      shouldGrant: true,
      shouldRevoke: false,
    });
    expect(resolveOrderTransition("SUCCEEDED", "payment.captured").shouldGrant).toBe(false);
    expect(resolveOrderTransition("SUCCEEDED", "payment.failed").changed).toBe(false);
    expect(resolveOrderTransition("SUCCEEDED", "payment.refunded").shouldRevoke).toBe(true);
  });

  it("matches English/Hinglish AutoDM keywords and suppresses self-comments/opt-outs", () => {
    const fixture = buildAnanyaFixtureState();
    const rules = fixture.automations;

    expect(
      matchAutomationRule({
        commentText: "Please link bhejo!",
        commenterHandle: "@rohan",
        creatorHandle: "ananya",
        rules,
        triggerType: "COMMENT",
      }).matched
    ).toBe(true);

    expect(
      matchAutomationRule({
        commentText: "GUIDE",
        commenterHandle: "@ananya",
        creatorHandle: "ananya",
        rules,
        triggerType: "COMMENT",
      }).suppressed
    ).toBe(true);

    expect(
      matchAutomationRule({
        commentText: "GUIDE",
        commenterHandle: "@rohan",
        creatorHandle: "ananya",
        optedOutHandles: new Set(["rohan"]),
        rules,
        triggerType: "COMMENT",
      }).suppressed
    ).toBe(true);
  });

  it("enforces agency RBAC default-deny and immediate revocation + Telegram overlap check", () => {
    const grant = {
      id: "g1",
      storeId: "s1",
      granteeEmail: "agency@degepe.com",
      granteeName: "Apex Agency",
      permissions: ["EDIT_DRAFT" as const],
      consented: true,
      createdAt: "2026-12-28T00:00:00.000Z",
    };

    expect(
      hasStorePermission({
        actorEmail: "agency@degepe.com",
        storeOwnerEmail: "creator@degepe.com",
        permission: "EDIT_DRAFT",
        teamGrants: [grant],
      })
    ).toBe(true);

    expect(
      hasStorePermission({
        actorEmail: "agency@degepe.com",
        storeOwnerEmail: "creator@degepe.com",
        permission: "OWNER_ONLY",
        teamGrants: [grant],
      })
    ).toBe(false);

    expect(
      hasStorePermission({
        actorEmail: "agency@degepe.com",
        storeOwnerEmail: "creator@degepe.com",
        permission: "EDIT_DRAFT",
        teamGrants: [{ ...grant, revokedAt: "2026-12-28T01:00:00.000Z" }],
      })
    ).toBe(false);

    expect(shouldRevokeTelegramAccess(["o1", "o2"], "o1")).toBe(false);
    expect(shouldRevokeTelegramAccess(["o1"], "o1")).toBe(true);
  });

  it("computes Ananya dev fixture metrics and conversion funnel cleanly", () => {
    const fixture = buildAnanyaFixtureState();
    const store = Object.values(fixture.stores)[0];
    expect(store.lifetimeVisits).toBe(2480);
    expect(fixture.orders.length).toBe(24);
    expect(fixture.orders.reduce((s, o) => s + o.sellerNetMinor, 0)).toBe(1197600); // ₹11,976

    const funnel = computeStudioFunnel({
      events: [],
      orders: fixture.orders,
      storeId: store.id,
      baselineVisits: store.lifetimeVisits,
    });
    expect(funnel.pageVisits).toBe(2480);
    expect(funnel.capturedOrders).toBe(24);
    expect(funnel.conversionRatePct).toBeNull();
  });

  it("restricts Studio fixture strictly to Digital Products & Courses only", () => {
    const fixture = buildAnanyaFixtureState();
    for (const offer of fixture.offers) {
      expect(["DIGITAL_DOWNLOAD", "COURSE"]).toContain(offer.type);
    }
  });

  it("computes Refer & Earn impressions, CTR, conversions, tiers, payouts & self-referral guard", () => {
    const m = computeReferralFunnelMetrics({
      impressions: 1000,
      clicks: 150,
      signups: 30,
      conversions: 10,
      earnedMinor: 200000,
      paidMinor: 50000,
      pendingMinor: 20000,
    });
    expect(m.ctrPct).toBe(15);
    expect(m.signupRatePct).toBe(20);
    expect(m.conversionRatePct).toBe(6.7);
    expect(m.availableToWithdrawMinor).toBe(130000);

    const silver = calculateReferralCommissionMinor(100000, 5, DEFAULT_REFERRAL_SETTINGS);
    expect(silver.tier.name).toBe("Silver");
    expect(silver.commissionPercent).toBe(25);
    expect(silver.commissionMinor).toBe(30000); // 25% of ₹1000 = ₹250 + ₹50 bonus

    expect(
      canRequestReferralPayout({ availableMinor: 40000, requestedMinor: 40000, settings: DEFAULT_REFERRAL_SETTINGS }).allowed
    ).toBe(false);
    expect(
      canRequestReferralPayout({ availableMinor: 80000, requestedMinor: 60000, settings: DEFAULT_REFERRAL_SETTINGS }).allowed
    ).toBe(true);
    expect(isSelfReferral("a@degepe.com", "A@degepe.com")).toBe(true);
    expect(isSelfReferral("a@degepe.com", "b@degepe.com")).toBe(false);
  });

  it("validates admin GLOBAL coupons across categories/plans and merges coupon edits safely", () => {
    const brandOnly = {
      id: "cpn-brand",
      storeId: "GLOBAL",
      code: "BRAND25",
      discountType: "PERCENT" as const,
      discountValue: 25,
      maxRedemptions: 10,
      perCustomerLimit: 1,
      redeemedCount: 0,
      isActive: true,
      applicableCategories: ["BRAND"],
      applicablePlanIds: ["brand-growth"],
      updatedAt: "2026-12-30T10:00:00.000Z",
    };
    const storeOnly = {
      id: "cpn-store",
      storeId: "GLOBAL",
      code: "STORE10",
      discountType: "PERCENT" as const,
      discountValue: 10,
      maxRedemptions: null,
      perCustomerLimit: 1,
      redeemedCount: 0,
      isActive: true,
      applicableCategories: ["STORE"],
      updatedAt: "2026-12-30T10:00:00.000Z",
    };
    const promoOnly = {
      id: "cpn-promo",
      storeId: "GLOBAL",
      code: "PROMO50",
      discountType: "PERCENT" as const,
      discountValue: 50,
      maxRedemptions: null,
      perCustomerLimit: 1,
      redeemedCount: 0,
      isActive: true,
      applicableCategories: ["PROMOTION"],
      applicablePlanIds: ["promo-quarterly"],
      updatedAt: "2026-12-30T10:00:00.000Z",
    };
    const list = [brandOnly, storeOnly, promoOnly];

    // BRAND coupon works for brand-growth, rejected for BIO or brand-enterprise
    expect(
      validateCouponForCheckout(10000, list, "brand25", {
        planCategory: "BRAND",
        planId: "brand-growth",
      }).discountMinor
    ).toBe(2500);
    expect(
      validateCouponForCheckout(10000, list, "BRAND25", {
        planCategory: "BIO",
        planId: "bio-pro",
      }).valid
    ).toBe(false);
    expect(
      validateCouponForCheckout(10000, list, "BRAND25", {
        planCategory: "BRAND",
        planId: "brand-enterprise",
      }).valid
    ).toBe(false);

    // STORE-only coupon works in store checkout, rejected on PROMOTION leaderboard checkout
    expect(
      validateCouponForCheckout(50000, list, "STORE10", {
        storeId: "store-1",
        planCategory: "STORE",
      }).discountMinor
    ).toBe(5000);
    expect(
      validateCouponForCheckout(50000, list, "STORE10", {
        planCategory: "PROMOTION",
        planId: "promo-quarterly",
      }).valid
    ).toBe(false);

    // PROMOTION coupon works for promo-quarterly, rejected for promo-daily
    expect(
      validateCouponForCheckout(2000, list, "PROMO50", {
        planCategory: "PROMOTION",
        planId: "promo-quarterly",
      }).discountMinor
    ).toBe(1000);
    expect(
      validateCouponForCheckout(2000, list, "PROMO50", {
        planCategory: "PROMOTION",
        planId: "promo-daily",
      }).valid
    ).toBe(false);

    // Prefers active matching coupon when duplicate codes exist
    const inactiveDup = { ...brandOnly, id: "cpn-old", isActive: false, updatedAt: "2026-12-29T00:00:00.000Z" };
    expect(
      findMatchingCoupon([inactiveDup, brandOnly], "BRAND25", {
        planCategory: "BRAND",
        planId: "brand-growth",
      })?.id
    ).toBe("cpn-brand");

    // mergeCoupons preserves edited coupons with same array length, keeps max redeemedCount, respects deletions
    const editedLocal = {
      ...brandOnly,
      discountValue: 30,
      redeemedCount: 2,
      updatedAt: "2026-12-31T00:00:00.000Z",
    };
    const { mergedCoupons, changedFromRemote } = mergeCoupons(
      [editedLocal],
      [brandOnly, storeOnly],
      new Set(["cpn-store"])
    );
    expect(changedFromRemote).toBe(true);
    expect(mergedCoupons.length).toBe(1);
    expect(mergedCoupons[0].discountValue).toBe(30);
    expect(mergedCoupons[0].redeemedCount).toBe(2);
  });
});

describe("Creator Studio — Offer Description Attribution Hygiene", () => {
  it("replaces stale sapcod / email-prefix placeholders with the store owner's display name", () => {
    expect(
      resolveCleanOfferDescription("By sapcodcom.", "Sanjeev Kumar", ["sanjeev", "sapcod.com"])
    ).toBe("By Sanjeev Kumar.");
    expect(
      resolveCleanOfferDescription("By sapcod.com.", "Sanjeev Kumar", ["sanjeev"])
    ).toBe("By Sanjeev Kumar.");
    expect(
      resolveCleanOfferDescription("Self-paced course by sapcodcom.", "Sanjeev Kumar", ["sanjeev"])
    ).toBe("Self-paced course by Sanjeev Kumar.");
    expect(
      resolveCleanOfferDescription("By johndoe99.", "John Doe", ["john", "johndoe.99"])
    ).toBe("By John Doe.");
  });

  it("preserves genuine custom creator descriptions unchanged", () => {
    expect(
      resolveCleanOfferDescription("Trade with TradingView step-by-step.", "Sanjeev Kumar", ["sapcod.com"])
    ).toBe("Trade with TradingView step-by-step.");
    expect(
      resolveCleanOfferDescription("By Sanjeev Kumar.", "Sanjeev Kumar", ["sanjeev"])
    ).toBe("By Sanjeev Kumar.");
    expect(resolveCleanOfferDescription("", "Sanjeev Kumar", ["sanjeev"])).toBe("");
  });
});
