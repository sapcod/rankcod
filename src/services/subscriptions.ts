export type SubscriptionTier = "FREE" | "STARTER" | "PRO" | "UNLIMITED";
export type SubscriptionStatus =
  | "ACTIVE"
  | "CANCELLED"
  | "PAST_DUE"
  | "DOWNGRADED"
  | "GRACE_PERIOD";

export interface SubscriptionPlanDef {
  id: SubscriptionTier;
  name: string;
  priceMonthlyUsdCents: number; // integer cents
  maxSocialAccounts: number | null; // null = unlimited (fair usage soft cap applies)
  fairUsageCap: number;
  recommended?: boolean;
  tagline: string;
  features: string[];
  allowsCustomTemplate: boolean;
  allowsCustomCover: boolean;
  allowsRemoveBranding: boolean;
  allowsAdvancedAnalytics: boolean;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanDef[] = [
  {
    id: "FREE",
    name: "Creator Free",
    priceMonthlyUsdCents: 0,
    maxSocialAccounts: 1,
    fairUsageCap: 1,
    tagline: "Essential public Degepe profile — free forever.",
    features: [
      "1 approved social account",
      "Free public /creator/[username] profile",
      "People's Choice voting & Battle eligibility",
      "Equal organic discovery probability",
      "Shareable profile link",
    ],
    allowsCustomTemplate: false,
    allowsCustomCover: false,
    allowsRemoveBranding: false,
    allowsAdvancedAnalytics: false,
  },
  {
    id: "STARTER",
    name: "Creator Starter",
    priceMonthlyUsdCents: 100,
    maxSocialAccounts: 5,
    fairUsageCap: 5,
    tagline: "Multi-link Bio Page for growing creators.",
    features: [
      "Up to 5 social accounts in /bio/[username]",
      "Custom cover image & clean link ordering",
      "Click & visitor counts per link",
      "QR code download for bios & print",
      "Cancel anytime — links never deleted",
    ],
    allowsCustomTemplate: false,
    allowsCustomCover: true,
    allowsRemoveBranding: false,
    allowsAdvancedAnalytics: false,
  },
  {
    id: "PRO",
    name: "Creator Pro",
    priceMonthlyUsdCents: 300,
    maxSocialAccounts: 20,
    fairUsageCap: 20,
    recommended: true,
    tagline: "Full branding & analytics for multi-channel creators.",
    features: [
      "Up to 20 social accounts & custom links",
      "Premium Bio templates (Minimal, Editorial, Grid, Accent)",
      "Custom cover image & optional branding removal",
      "Per-link CTR & referrer analytics",
      "Cancel or downgrade anytime with safe preservation",
    ],
    allowsCustomTemplate: true,
    allowsCustomCover: true,
    allowsRemoveBranding: true,
    allowsAdvancedAnalytics: true,
  },
  {
    id: "UNLIMITED",
    name: "Creator Unlimited",
    priceMonthlyUsdCents: 1000,
    maxSocialAccounts: null,
    fairUsageCap: 250,
    tagline: "Built for agencies, studios, and global brands.",
    features: [
      "Unlimited social accounts (fair usage up to 250)",
      "All Bio templates & custom cover options",
      "Remove Degepe branding footer",
      "Full click analytics & priority link sync",
      "Dedicated compliance & billing invoice support",
    ],
    allowsCustomTemplate: true,
    allowsCustomCover: true,
    allowsRemoveBranding: true,
    allowsAdvancedAnalytics: true,
  },
];

export function getPlanByTier(tier: SubscriptionTier): SubscriptionPlanDef {
  return SUBSCRIPTION_PLANS.find((p) => p.id === tier) ?? SUBSCRIPTION_PLANS[0];
}

export function getEffectiveAccountLimit(tier: SubscriptionTier): number {
  const plan = getPlanByTier(tier);
  return plan.maxSocialAccounts ?? plan.fairUsageCap;
}

export function canAddSocialAccount(
  tier: SubscriptionTier,
  currentVisibleOrTotalCount: number
): { allowed: boolean; limit: number; remaining: number; reason?: string } {
  const plan = getPlanByTier(tier);
  const limit = plan.maxSocialAccounts ?? plan.fairUsageCap;
  const remaining = Math.max(0, limit - currentVisibleOrTotalCount);
  if (currentVisibleOrTotalCount >= limit) {
    return {
      allowed: false,
      limit,
      remaining: 0,
      reason:
        plan.maxSocialAccounts === null
          ? `Fair-usage limit of ${limit} accounts reached.`
          : `${plan.name} supports up to ${limit} social account${limit === 1 ? "" : "s"}. Upgrade to add more.`,
    };
  }
  return { allowed: true, limit, remaining };
}

export interface BioLinkLike {
  id: string;
  order: number;
  isVisible: boolean;
}

/**
 * Downgrade preservation policy: excess accounts are NEVER deleted.
 * After a downgrade (once grace period ends), links beyond the new plan limit
 * are marked hidden while preserving their data and order.
 */
export function computeDowngradeVisibility<T extends BioLinkLike>(
  links: T[],
  newTier: SubscriptionTier,
  inGracePeriod = false
): {
  links: T[];
  visibleCount: number;
  hiddenByPlanLimitCount: number;
  limit: number;
} {
  const limit = getEffectiveAccountLimit(newTier);
  const sorted = [...links].sort((a, b) => a.order - b.order);

  if (inGracePeriod) {
    const visibleCount = sorted.filter((l) => l.isVisible).length;
    return {
      links: sorted,
      visibleCount,
      hiddenByPlanLimitCount: 0,
      limit,
    };
  }

  let keptVisible = 0;
  let hiddenByPlanLimitCount = 0;
  const updated = sorted.map((link) => {
    if (!link.isVisible) return link;
    if (keptVisible < limit) {
      keptVisible += 1;
      return link;
    }
    hiddenByPlanLimitCount += 1;
    return { ...link, isVisible: false };
  });

  return {
    links: updated,
    visibleCount: keptVisible,
    hiddenByPlanLimitCount,
    limit,
  };
}
