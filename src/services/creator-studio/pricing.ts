import type {
  StudioBillingInterval,
  StudioCoupon,
  StudioCurrency,
  StudioPlanCode,
  StudioPlanVersionDef,
} from "./types";

/**
 * Default versioned INR Studio plans (illustrative sandbox defaults).
 * Never mutates existing USD Creator Bio plans in src/services/subscriptions.ts.
 */
export const DEFAULT_STUDIO_PLANS: StudioPlanVersionDef[] = [
  {
    code: "FREE",
    version: 1,
    name: "Free",
    currency: "INR",
    priceMonthlyMinor: 0,
    priceAnnualMinor: 0,
    platformFeeBps: 500, // 5%
    maxPublishedOffers: 3,
    maxManagedCreators: 1,
    tagline: "Publish your page and sell your first 3 offers free.",
    features: [
      "One branded /bio/handle page",
      "Unlimited safe social links",
      "Up to 3 published offers",
      "Basic visit & order analytics",
      "5% Degepe fee on eligible sales",
    ],
    allowsBrandingRemoval: false,
    allowsPremiumThemes: false,
    allowsCustomDomain: false,
    allowsAutomation: false,
    isActive: true,
  },
  {
    code: "PRO",
    version: 1,
    name: "Creator Pro",
    currency: "INR",
    priceMonthlyMinor: 29900, // ₹299.00
    priceAnnualMinor: 299000, // ₹2,990.00 (2 months free)
    platformFeeBps: 200, // 2%
    maxPublishedOffers: null,
    maxManagedCreators: 1,
    tagline: "Unlimited offers, courses, bookings, automation and lower 2% fee.",
    features: [
      "Unlimited offers (subject to safety limits)",
      "Remove Degepe branding footer",
      "Premium themes (Minimal, Bold, Storefront)",
      "Coupons, courses, bookings & events",
      "Custom domain verification & AutoDM rules",
      "2% Degepe fee on eligible sales",
    ],
    allowsBrandingRemoval: true,
    allowsPremiumThemes: true,
    allowsCustomDomain: true,
    allowsAutomation: true,
    isActive: true,
  },
  {
    code: "AGENCY",
    version: 1,
    name: "Agency",
    currency: "INR",
    priceMonthlyMinor: 99900, // ₹999.00
    priceAnnualMinor: 999000, // ₹9,990.00
    platformFeeBps: 100, // 1%
    maxPublishedOffers: null,
    maxManagedCreators: 10,
    tagline: "Consent-based multi-creator studio with 1% fee on covered stores.",
    features: [
      "Up to 10 consenting managed creators",
      "Scoped team permissions (never overrides payouts)",
      "Consolidated multi-store reporting",
      "1% Degepe fee on explicitly covered stores",
    ],
    allowsBrandingRemoval: true,
    allowsPremiumThemes: true,
    allowsCustomDomain: true,
    allowsAutomation: true,
    isActive: true,
  },
];

export function resolveActiveStudioPlan(
  planCode: StudioPlanCode,
  versions: StudioPlanVersionDef[] = DEFAULT_STUDIO_PLANS
): StudioPlanVersionDef {
  const matching = versions
    .filter((p) => p.code === planCode && p.isActive)
    .sort((a, b) => b.version - a.version);
  return matching[0] ?? DEFAULT_STUDIO_PLANS[0];
}

export function formatStudioMoney(
  minorUnits: number,
  currency: StudioCurrency = "INR",
  opts?: { compact?: boolean }
): string {
  const safeMinor = Math.round(minorUnits);
  const major = safeMinor / 100;
  const isWhole = safeMinor % 100 === 0;
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: opts?.compact && isWhole ? 0 : 2,
    maximumFractionDigits: opts?.compact && isWhole ? 0 : 2,
  }).format(major);
}

export interface StudioOrderCalculationInput {
  itemsSubtotalMinor: number;
  discountMinor?: number;
  taxRateBps?: number; // separately charged tax excluded from platform fee basis
  providerFeeBps?: number; // optional gateway fee assumption for earnings preview
  platformFeeBps: number; // 500 = 5%, 200 = 2%, 100 = 1%
  purpose?: "STORE_ORDER" | "STUDIO_SUBSCRIPTION";
}

export interface StudioOrderCalculation {
  subtotalMinor: number;
  discountMinor: number;
  discountedSubtotalMinor: number;
  feeBasisMinor: number;
  taxMinor: number;
  platformFeeBps: number;
  platformFeeMinor: number;
  providerFeeMinor: number;
  totalPayableMinor: number;
  sellerNetMinor: number;
}

/**
 * Authoritative integer minor-unit pricing & fee calculation.
 * - Platform fee basis = discounted merchandise subtotal excluding separately charged tax.
 * - Zero platform fee on free orders, STUDIO_SUBSCRIPTION payments, or sponsorships.
 * - Example check: ₹499 (49900 paise) on FREE (500 bps) -> fee = 2495 paise (₹24.95), sellerNet = 47405 paise (₹474.05).
 */
export function calculateStudioOrderBreakdown(
  input: StudioOrderCalculationInput
): StudioOrderCalculation {
  const subtotalMinor = Math.max(0, Math.round(input.itemsSubtotalMinor));
  const discountMinor = Math.max(0, Math.min(subtotalMinor, Math.round(input.discountMinor ?? 0)));
  const discountedSubtotalMinor = subtotalMinor - discountMinor;
  const feeBasisMinor = discountedSubtotalMinor;

  const taxRateBps = Math.max(0, Math.round(input.taxRateBps ?? 0));
  const taxMinor = Math.round((discountedSubtotalMinor * taxRateBps) / 10000);

  const isFeeEligible =
    (input.purpose ?? "STORE_ORDER") === "STORE_ORDER" && feeBasisMinor > 0;
  const platformFeeBps = isFeeEligible ? Math.max(0, Math.round(input.platformFeeBps)) : 0;
  const platformFeeMinor = isFeeEligible
    ? Math.round((feeBasisMinor * platformFeeBps) / 10000)
    : 0;

  const totalPayableMinor = discountedSubtotalMinor + taxMinor;
  const providerFeeBps = Math.max(0, Math.round(input.providerFeeBps ?? 0));
  const providerFeeMinor =
    isFeeEligible && providerFeeBps > 0
      ? Math.round((totalPayableMinor * providerFeeBps) / 10000)
      : 0;

  const sellerNetMinor = Math.max(0, feeBasisMinor - platformFeeMinor - providerFeeMinor);

  return {
    subtotalMinor,
    discountMinor,
    discountedSubtotalMinor,
    feeBasisMinor,
    taxMinor,
    platformFeeBps,
    platformFeeMinor,
    providerFeeMinor,
    totalPayableMinor,
    sellerNetMinor,
  };
}

export function applyCouponDiscount(
  subtotalMinor: number,
  coupon: StudioCoupon | undefined | null,
  opts?: { now?: Date; customerPreviousUses?: number }
): { valid: boolean; discountMinor: number; reason?: string } {
  if (!coupon) return { valid: false, discountMinor: 0, reason: "Coupon code not found." };
  if (!coupon.isActive) return { valid: false, discountMinor: 0, reason: "This coupon is inactive." };
  const now = opts?.now ?? new Date();
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { valid: false, discountMinor: 0, reason: "This coupon has expired." };
  }
  if (coupon.maxRedemptions !== null && coupon.redeemedCount >= coupon.maxRedemptions) {
    return { valid: false, discountMinor: 0, reason: "Coupon redemption limit reached." };
  }
  if ((opts?.customerPreviousUses ?? 0) >= coupon.perCustomerLimit) {
    return { valid: false, discountMinor: 0, reason: "You have already used this coupon." };
  }

  const rawDiscount =
    coupon.discountType === "PERCENT"
      ? Math.round((subtotalMinor * Math.min(100, Math.max(0, coupon.discountValue))) / 100)
      : Math.max(0, Math.round(coupon.discountValue));

  return {
    valid: true,
    discountMinor: Math.min(subtotalMinor, rawDiscount),
  };
}

/**
 * Computes proportional platform fee reversal with final cumulative rounding correction
 * so repeated partial refunds sum to the exact original platform fee.
 */
export function computeProportionalFeeReversal(input: {
  originalFeeBasisMinor: number;
  originalPlatformFeeMinor: number;
  previouslyRefundedMinor: number;
  previouslyReversedFeeMinor: number;
  refundAmountMinor: number;
}): { feeReversalMinor: number; cumulativeRefundMinor: number; cumulativeFeeReversedMinor: number } {
  const safeBasis = Math.max(0, Math.round(input.originalFeeBasisMinor));
  const safeOrigFee = Math.max(0, Math.round(input.originalPlatformFeeMinor));
  const prevRefund = Math.max(0, Math.round(input.previouslyRefundedMinor));
  const prevFeeRev = Math.max(0, Math.round(input.previouslyReversedFeeMinor));
  const remainingRefundable = Math.max(0, safeBasis - prevRefund);
  const clampedRefund = Math.max(0, Math.min(remainingRefundable, Math.round(input.refundAmountMinor)));

  if (safeBasis === 0 || clampedRefund === 0) {
    return {
      feeReversalMinor: 0,
      cumulativeRefundMinor: prevRefund,
      cumulativeFeeReversedMinor: prevFeeRev,
    };
  }

  const cumulativeRefundMinor = prevRefund + clampedRefund;
  const targetCumulativeFeeReversed =
    cumulativeRefundMinor >= safeBasis
      ? safeOrigFee
      : Math.round((safeOrigFee * cumulativeRefundMinor) / safeBasis);

  const feeReversalMinor = Math.max(0, targetCumulativeFeeReversed - prevFeeRev);
  return {
    feeReversalMinor,
    cumulativeRefundMinor,
    cumulativeFeeReversedMinor: prevFeeRev + feeReversalMinor,
  };
}

export function getPlanPriceMinor(
  plan: StudioPlanVersionDef,
  interval: StudioBillingInterval
): number {
  return interval === "ANNUAL" ? plan.priceAnnualMinor : plan.priceMonthlyMinor;
}

/**
 * Compares Free vs Pro net proceeds for a given monthly sales volume (minor units).
 */
export function comparePlanSavingsMinor(monthlySalesMinor: number): {
  freeFeeMinor: number;
  proFeeMinor: number;
  feeSavingsMinor: number;
  proPriceMinor: number;
  netMonthlyDeltaMinor: number;
} {
  const free = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: monthlySalesMinor,
    platformFeeBps: 500,
  });
  const pro = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: monthlySalesMinor,
    platformFeeBps: 200,
  });
  const proPriceMinor = 29900;
  const feeSavingsMinor = free.platformFeeMinor - pro.platformFeeMinor;
  return {
    freeFeeMinor: free.platformFeeMinor,
    proFeeMinor: pro.platformFeeMinor,
    feeSavingsMinor,
    proPriceMinor,
    netMonthlyDeltaMinor: feeSavingsMinor - proPriceMinor,
  };
}
