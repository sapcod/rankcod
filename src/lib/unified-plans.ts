export type PlanCategory =
  | "BIO"
  | "CPC"
  | "PROMOTION"
  | "BRAND"
  | "AGENCY"
  | "ADVERTISER";

export type PlanBillingInterval =
  | "MONTHLY"
  | "QUARTERLY"
  | "ANNUAL"
  | "ONE_TIME";

export interface PlanLimits {
  // Bio & Creator Studio limits
  maxSocialAccounts?: number | null; // null = unlimited (fair usage)
  maxDigitalProducts?: number | null; // null = unlimited
  maxCourses?: number | null; // null = unlimited
  maxTotalOffers?: number | null; // null = unlimited
  maxFileSizeMb?: number | null; // upload size cap per product/course asset
  allowsPaidSelling?: boolean;
  allowsCustomDomain?: boolean;
  allowsRemoveBranding?: boolean;
  allowsAdvancedAnalytics?: boolean;
  allowsAutomation?: boolean;

  // CPC & Promotion limits
  clickCredits?: number | null;
  durationDays?: number | null;
  maxActiveCampaigns?: number | null;
  maxImpressions?: number | null;
  allowedAdFormats?: string[];

  // Brand / Agency / Advertiser limits
  platformFeePercent?: number | null; // e.g., 10, 5, 2, 1
  maxManagedCreators?: number | null;
  maxTeamSeats?: number | null;
  maxMonthlyOutreach?: number | null;
  verifiedBadgeIncluded?: boolean;
  prioritySupport?: boolean;
}

export interface UnifiedPlanDef {
  id: string;
  slug: string;
  category: PlanCategory;
  name: string;
  tagline: string;
  badge?: string;
  priceUsdCents: number; // integer cents (USD base)
  priceInrPaise: number; // integer paise (INR display / Razorpay)
  offerEnabled?: boolean;
  offerPriceUsdCents?: number | null; // optional discounted USD price in cents
  offerPriceInrPaise?: number | null; // optional discounted INR price in paise
  offerLabel?: string; // e.g. "Launch Offer", "50% OFF"
  offerEndsAt?: string | null; // optional ISO datetime string
  billingInterval: PlanBillingInterval;
  recommended: boolean;
  isActive: boolean;
  sortOrder: number;
  features: string[];
  limits: PlanLimits;
  ctaLabel?: string;
  updatedAt?: string;
}

export const PLAN_CATEGORY_META: Record<
  PlanCategory,
  {
    id: PlanCategory;
    label: string;
    shortLabel: string;
    description: string;
    panelHref: string;
    panelLabel: string;
    accent: string;
  }
> = {
  BIO: {
    id: "BIO",
    label: "Bio & Creator Studio Plans",
    shortLabel: "Bio Plans",
    description:
      "Link-in-bio subscriptions with strict limits on social accounts, digital products, courses, file uploads, and platform fees.",
    panelHref: "/dashboard/plans",
    panelLabel: "Creator / Studio Panel",
    accent: "#2563EB",
  },
  CPC: {
    id: "CPC",
    label: "CPC Campaign Plans",
    shortLabel: "CPC Campaigns",
    description:
      "Pay-per-click credit packs and campaign tiers for Featured Creator discovery with built-in fraud shield.",
    panelHref: "/dashboard?tab=cpc",
    panelLabel: "Dashboard CPC Tab",
    accent: "#7C3AED",
  },
  PROMOTION: {
    id: "PROMOTION",
    label: "Promotion Plans",
    shortLabel: "Promotions",
    description:
      "Sponsored leaderboard placements and spotlight boosts across Daily, Weekly, Monthly, and 3-Month arenas.",
    panelHref: "/promote",
    panelLabel: "Promote Page",
    accent: "#EA580C",
  },
  BRAND: {
    id: "BRAND",
    label: "Business Plans (Brand & Ads)",
    shortLabel: "Business Plans",
    description:
      "Unified plans combining creator campaign limits, escrow fee rates, CPC click credits, and display banner quotas inside the Business Panel.",
    panelHref: "/brand",
    panelLabel: "Business Panel",
    accent: "#0891B2",
  },
  AGENCY: {
    id: "AGENCY",
    label: "Agency Plans",
    shortLabel: "Agency Plans",
    description:
      "Roster size limits, team seats, commission splits, and multi-creator management inside the Agency Panel.",
    panelHref: "/agency",
    panelLabel: "Agency Panel",
    accent: "#059669",
  },
  ADVERTISER: {
    id: "ADVERTISER",
    label: "Paid Ads Add-on Plans (Business)",
    shortLabel: "Paid Ads Packs",
    description:
      "Display banner quotas, impression credits, campaign limits, and priority placements inside the Business Panel (Paid Ads tab).",
    panelHref: "/brand?tab=ads",
    panelLabel: "Business Panel — Paid Ads",
    accent: "#DB2777",
  },
};

export const ALL_PLAN_CATEGORIES: PlanCategory[] = [
  "BIO",
  "CPC",
  "PROMOTION",
  "BRAND",
  "AGENCY",
  "ADVERTISER",
];

export const BILLING_INTERVAL_LABELS: Record<PlanBillingInterval, string> = {
  MONTHLY: "/ month",
  QUARTERLY: "/ 3 months",
  ANNUAL: "/ year",
  ONE_TIME: "one-time",
};

export const DEFAULT_UNIFIED_PLANS: UnifiedPlanDef[] = [
  // ===================== BIO PLANS =====================
  {
    id: "bio-free",
    slug: "FREE",
    category: "BIO",
    name: "Bio Free",
    tagline: "Start your public Bio page & test your first digital product.",
    priceUsdCents: 0,
    priceInrPaise: 0,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 1,
    features: [
      "1 social account link",
      "Max 1 digital product (paid or free)",
      "0 courses (upgrade to sell courses)",
      "10 MB max file upload per asset",
      "10% platform fee on sales",
      "Degepe branding footer",
    ],
    limits: {
      maxSocialAccounts: 1,
      maxDigitalProducts: 1,
      maxCourses: 0,
      maxTotalOffers: 1,
      maxFileSizeMb: 10,
      platformFeePercent: 10,
      allowsPaidSelling: true,
      allowsCustomDomain: false,
      allowsRemoveBranding: false,
      allowsAdvancedAnalytics: false,
      allowsAutomation: false,
    },
    ctaLabel: "Current Free Plan",
  },
  {
    id: "bio-starter",
    slug: "STARTER",
    category: "BIO",
    name: "Bio Starter",
    tagline: "For growing creators selling templates, guides, and mini-courses.",
    badge: "Best Value",
    priceUsdCents: 100,
    priceInrPaise: 9900,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 2,
    features: [
      "Up to 5 social account links",
      "Max 5 digital products",
      "Max 2 courses",
      "50 MB max file upload per asset",
      "5% platform fee on sales",
      "QR code download & click counts",
    ],
    limits: {
      maxSocialAccounts: 5,
      maxDigitalProducts: 5,
      maxCourses: 2,
      maxTotalOffers: 7,
      maxFileSizeMb: 50,
      platformFeePercent: 5,
      allowsPaidSelling: true,
      allowsCustomDomain: false,
      allowsRemoveBranding: false,
      allowsAdvancedAnalytics: false,
      allowsAutomation: false,
    },
    ctaLabel: "Upgrade to Starter",
  },
  {
    id: "bio-pro",
    slug: "PRO",
    category: "BIO",
    name: "Bio Pro",
    tagline: "Full creator storefront with courses, custom domain, and low fees.",
    badge: "Most Popular",
    priceUsdCents: 300,
    priceInrPaise: 29900,
    billingInterval: "MONTHLY",
    recommended: true,
    isActive: true,
    sortOrder: 3,
    features: [
      "Up to 20 social accounts & custom links",
      "Max 25 digital products",
      "Max 10 courses",
      "250 MB max file upload per asset",
      "2% platform fee on sales",
      "Custom domain, branding removal & AutoDM",
    ],
    limits: {
      maxSocialAccounts: 20,
      maxDigitalProducts: 25,
      maxCourses: 10,
      maxTotalOffers: 35,
      maxFileSizeMb: 250,
      platformFeePercent: 2,
      allowsPaidSelling: true,
      allowsCustomDomain: true,
      allowsRemoveBranding: true,
      allowsAdvancedAnalytics: true,
      allowsAutomation: true,
    },
    ctaLabel: "Upgrade to Pro",
  },
  {
    id: "bio-unlimited",
    slug: "UNLIMITED",
    category: "BIO",
    name: "Bio Unlimited",
    tagline: "High-volume storefronts for power creators and studios.",
    badge: "Lowest Fee",
    priceUsdCents: 1000,
    priceInrPaise: 99900,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 4,
    features: [
      "Unlimited social accounts (fair usage 250)",
      "Unlimited digital products",
      "Unlimited courses",
      "1 GB max file upload per asset",
      "1% platform fee on sales",
      "Priority support, custom domain & API",
    ],
    limits: {
      maxSocialAccounts: 250,
      maxDigitalProducts: null,
      maxCourses: null,
      maxTotalOffers: null,
      maxFileSizeMb: 1024,
      platformFeePercent: 1,
      allowsPaidSelling: true,
      allowsCustomDomain: true,
      allowsRemoveBranding: true,
      allowsAdvancedAnalytics: true,
      allowsAutomation: true,
      prioritySupport: true,
    },
    ctaLabel: "Go Unlimited",
  },

  // ===================== CPC CAMPAIGN PLANS =====================
  {
    id: "cpc-starter",
    slug: "cpc-starter-100",
    category: "CPC",
    name: "CPC Starter Pack",
    tagline: "Quick burst of verified clicks to test your featured profile.",
    priceUsdCents: 500,
    priceInrPaise: 42000,
    billingInterval: "ONE_TIME",
    recommended: false,
    isActive: true,
    sortOrder: 1,
    features: [
      "100 valid click credits",
      "Fraud-shielded deduplicated clicks",
      "Up to 1 active CPC campaign",
      "Real-time CTR & impression tracking",
    ],
    limits: {
      clickCredits: 100,
      maxActiveCampaigns: 1,
    },
    ctaLabel: "Buy 100 Clicks",
  },
  {
    id: "cpc-growth",
    slug: "cpc-growth-500",
    category: "CPC",
    name: "CPC Growth Pack",
    tagline: "Best balance of volume and effective cost-per-click.",
    badge: "Popular",
    priceUsdCents: 2000,
    priceInrPaise: 169000,
    billingInterval: "ONE_TIME",
    recommended: true,
    isActive: true,
    sortOrder: 2,
    features: [
      "500 valid click credits",
      "Up to 3 active CPC campaigns",
      "Category & country targeting",
      "Automatic invalid-click credit refund",
    ],
    limits: {
      clickCredits: 500,
      maxActiveCampaigns: 3,
    },
    ctaLabel: "Buy 500 Clicks",
  },
  {
    id: "cpc-scale",
    slug: "cpc-scale-2000",
    category: "CPC",
    name: "CPC Scale Pack",
    tagline: "High-intent traffic at our lowest cost per valid click.",
    badge: "Best ROI",
    priceUsdCents: 6500,
    priceInrPaise: 549000,
    billingInterval: "ONE_TIME",
    recommended: false,
    isActive: true,
    sortOrder: 3,
    features: [
      "2,000 valid click credits",
      "Up to 10 active CPC campaigns",
      "Priority rotation in Featured rows",
      "Dedicated fraud-review & CSV export",
    ],
    limits: {
      clickCredits: 2000,
      maxActiveCampaigns: 10,
      prioritySupport: true,
    },
    ctaLabel: "Buy 2,000 Clicks",
  },

  // ===================== PROMOTION PLANS =====================
  {
    id: "promo-daily",
    slug: "promo-daily",
    category: "PROMOTION",
    name: "Daily Spotlight",
    tagline: "Fast 24-hour boost in the Daily Sponsored Leaderboard.",
    priceUsdCents: 100,
    priceInrPaise: 8500,
    billingInterval: "ONE_TIME",
    recommended: false,
    isActive: true,
    sortOrder: 1,
    features: [
      "1 day sponsored arena visibility",
      "Max 24h #1 hold rotation",
      "Transparent Sponsored badge",
      "Auto-shifts back to Free after expiry",
    ],
    limits: {
      durationDays: 1,
      maxActiveCampaigns: 1,
    },
    ctaLabel: "Launch Daily Boost",
  },
  {
    id: "promo-weekly",
    slug: "promo-weekly",
    category: "PROMOTION",
    name: "Weekly Push",
    tagline: "7-day sustained ranking visibility for launches & drops.",
    badge: "Trending",
    priceUsdCents: 500,
    priceInrPaise: 42000,
    billingInterval: "ONE_TIME",
    recommended: false,
    isActive: true,
    sortOrder: 2,
    features: [
      "7 days sponsored arena visibility",
      "Featured in category spotlight",
      "Click & visitor tracking",
      "Invoice included",
    ],
    limits: {
      durationDays: 7,
      maxActiveCampaigns: 2,
    },
    ctaLabel: "Launch Weekly Push",
  },
  {
    id: "promo-monthly",
    slug: "promo-monthly",
    category: "PROMOTION",
    name: "Monthly Featured",
    tagline: "30 days of steady top-tier creator discovery.",
    priceUsdCents: 1500,
    priceInrPaise: 129000,
    billingInterval: "MONTHLY",
    recommended: true,
    isActive: true,
    sortOrder: 3,
    features: [
      "30 days sponsored arena visibility",
      "Included in homepage discovery strip",
      "Priority listing review",
      "Transparent Sponsored labeling",
    ],
    limits: {
      durationDays: 30,
      maxActiveCampaigns: 5,
    },
    ctaLabel: "Promote for 30 Days",
  },
  {
    id: "promo-quarterly",
    slug: "promo-90-days",
    category: "PROMOTION",
    name: "3 Months Arena",
    tagline: "Full 90-day sponsored presence starting from $1+.",
    badge: "90 Days",
    priceUsdCents: 2900,
    priceInrPaise: 249000,
    billingInterval: "QUARTERLY",
    recommended: false,
    isActive: true,
    sortOrder: 4,
    features: [
      "90 days continuous sponsored eligibility",
      "Cross-category discovery exposure",
      "Dedicated campaign invoice & GST support",
      "Auto-shifts to People's Choice after expiry",
    ],
    limits: {
      durationDays: 90,
      maxActiveCampaigns: 10,
      prioritySupport: true,
    },
    ctaLabel: "Get 90-Day Spot",
  },

  // ===================== BRAND DEAL PLANS =====================
  {
    id: "brand-free",
    slug: "brand-free",
    category: "BRAND",
    name: "Business Free",
    tagline: "Post your first creator campaign and test paid ads with escrow safety.",
    priceUsdCents: 0,
    priceInrPaise: 0,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 1,
    features: [
      "1 active creator campaign + 1 paid ad slot",
      "Up to 10 creator applications/month",
      "10% escrow platform fee",
      "Standard escrow & click-fraud protection",
    ],
    limits: {
      maxActiveCampaigns: 1,
      maxMonthlyOutreach: 10,
      platformFeePercent: 10,
      verifiedBadgeIncluded: false,
      prioritySupport: false,
    },
    ctaLabel: "Start Free",
  },
  {
    id: "brand-growth",
    slug: "brand-growth",
    category: "BRAND",
    name: "Business Growth",
    tagline: "Run creator deals and high-converting CPC/banner ads from one wallet.",
    badge: "Recommended",
    priceUsdCents: 2900,
    priceInrPaise: 249900,
    billingInterval: "MONTHLY",
    recommended: true,
    isActive: true,
    sortOrder: 2,
    features: [
      "Up to 10 active creator & paid ad campaigns",
      "Up to 100 creator outreaches/month + 1,000 ad credits",
      "5% escrow platform fee",
      "Verified Business badge & 3 team seats",
    ],
    limits: {
      maxActiveCampaigns: 10,
      maxMonthlyOutreach: 100,
      maxTeamSeats: 3,
      platformFeePercent: 5,
      verifiedBadgeIncluded: true,
      prioritySupport: false,
    },
    ctaLabel: "Choose Growth",
  },
  {
    id: "brand-enterprise",
    slug: "brand-enterprise",
    category: "BRAND",
    name: "Business Enterprise",
    tagline: "Unlimited creator deals, full-network ads, lowest escrow fee & ops.",
    badge: "Lowest Fee",
    priceUsdCents: 9900,
    priceInrPaise: 849900,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 3,
    features: [
      "Unlimited creator & paid ad campaigns",
      "Unlimited outreach + priority ad placements",
      "2% escrow platform fee",
      "15 team seats & dedicated account manager",
    ],
    limits: {
      maxActiveCampaigns: null,
      maxMonthlyOutreach: null,
      maxTeamSeats: 15,
      platformFeePercent: 2,
      verifiedBadgeIncluded: true,
      prioritySupport: true,
    },
    ctaLabel: "Go Enterprise",
  },

  // ===================== AGENCY PLANS =====================
  {
    id: "agency-starter",
    slug: "agency-starter",
    category: "AGENCY",
    name: "Agency Starter",
    tagline: "Manage up to 5 creators with transparent commission tracking.",
    priceUsdCents: 0,
    priceInrPaise: 0,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 1,
    features: [
      "Up to 5 roster creators",
      "2 team seats",
      "8% platform fee on agency deals",
      "Basic inquiry & deal pipeline",
    ],
    limits: {
      maxManagedCreators: 5,
      maxTeamSeats: 2,
      maxActiveCampaigns: 5,
      platformFeePercent: 8,
      verifiedBadgeIncluded: false,
    },
    ctaLabel: "Start Free",
  },
  {
    id: "agency-pro",
    slug: "agency-pro",
    category: "AGENCY",
    name: "Agency Pro",
    tagline: "Built for talent agencies running multi-creator brand retainers.",
    badge: "Most Popular",
    priceUsdCents: 4900,
    priceInrPaise: 399900,
    billingInterval: "MONTHLY",
    recommended: true,
    isActive: true,
    sortOrder: 2,
    features: [
      "Up to 30 roster creators",
      "10 team seats with RBAC permissions",
      "3% platform fee on agency deals",
      "Verified Agency badge & CSV exports",
    ],
    limits: {
      maxManagedCreators: 30,
      maxTeamSeats: 10,
      maxActiveCampaigns: 30,
      platformFeePercent: 3,
      verifiedBadgeIncluded: true,
      allowsAdvancedAnalytics: true,
    },
    ctaLabel: "Upgrade to Pro",
  },
  {
    id: "agency-network",
    slug: "agency-network",
    category: "AGENCY",
    name: "Agency Network",
    tagline: "Unlimited talent roster with lowest fee and priority settlement.",
    badge: "Unlimited",
    priceUsdCents: 14900,
    priceInrPaise: 1249900,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 3,
    features: [
      "Unlimited managed creators",
      "Unlimited team seats (fair usage 50)",
      "1% platform fee on agency deals",
      "Priority payout settlement & support",
    ],
    limits: {
      maxManagedCreators: null,
      maxTeamSeats: 50,
      maxActiveCampaigns: null,
      platformFeePercent: 1,
      verifiedBadgeIncluded: true,
      allowsAdvancedAnalytics: true,
      prioritySupport: true,
    },
    ctaLabel: "Choose Network",
  },

  // ===================== ADVERTISER PLANS =====================
  {
    id: "adv-starter",
    slug: "adv-starter",
    category: "ADVERTISER",
    name: "Advertiser Starter",
    tagline: "Launch targeted banner or inline feed ads across Degepe.",
    priceUsdCents: 1900,
    priceInrPaise: 159900,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 1,
    features: [
      "Up to 2 active ad campaigns",
      "25,000 monthly impressions included",
      "Inline Feed & Sidebar placements",
      "Basic click & CTR reporting",
    ],
    limits: {
      maxActiveCampaigns: 2,
      maxImpressions: 25000,
      clickCredits: 250,
      allowedAdFormats: ["INLINE_FEED", "CPC_FEATURED"],
    },
    ctaLabel: "Start Advertising",
  },
  {
    id: "adv-growth",
    slug: "adv-growth",
    category: "ADVERTISER",
    name: "Advertiser Growth",
    tagline: "Scale brand awareness with top-row banners and CPC credits.",
    badge: "Best Value",
    priceUsdCents: 5900,
    priceInrPaise: 499900,
    billingInterval: "MONTHLY",
    recommended: true,
    isActive: true,
    sortOrder: 2,
    features: [
      "Up to 8 active ad campaigns",
      "150,000 monthly impressions included",
      "Display Banners + Inline Feed + CPC",
      "Fraud shield & CSV analytics export",
    ],
    limits: {
      maxActiveCampaigns: 8,
      maxImpressions: 150000,
      clickCredits: 1000,
      allowedAdFormats: ["DISPLAY_BANNER", "INLINE_FEED", "CPC_FEATURED"],
      allowsAdvancedAnalytics: true,
    },
    ctaLabel: "Choose Growth",
  },
  {
    id: "adv-enterprise",
    slug: "adv-enterprise",
    category: "ADVERTISER",
    name: "Advertiser Enterprise",
    tagline: "Full-network takeover across leaderboards, banners, and arenas.",
    badge: "Full Reach",
    priceUsdCents: 19900,
    priceInrPaise: 1699900,
    billingInterval: "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: 3,
    features: [
      "Unlimited active ad campaigns",
      "500,000+ monthly impressions",
      "All formats incl. Sponsored Leaderboard",
      "Dedicated ad-ops & priority placement",
    ],
    limits: {
      maxActiveCampaigns: null,
      maxImpressions: 500000,
      clickCredits: 4000,
      allowedAdFormats: [
        "DISPLAY_BANNER",
        "INLINE_FEED",
        "CPC_FEATURED",
        "SPONSORED_LEADERBOARD",
      ],
      allowsAdvancedAnalytics: true,
      prioritySupport: true,
    },
    ctaLabel: "Go Enterprise",
  },
];

export function isPlanOfferActive(
  plan: Pick<
    UnifiedPlanDef,
    "offerEnabled" | "offerPriceUsdCents" | "offerPriceInrPaise" | "offerEndsAt" | "priceUsdCents" | "priceInrPaise"
  >,
  nowMs = Date.now()
): boolean {
  if (!plan.offerEnabled) return false;
  if (plan.offerEndsAt) {
    const endMs = Date.parse(plan.offerEndsAt);
    if (!Number.isNaN(endMs) && endMs <= nowMs) return false;
  }
  const hasInrDiscount =
    typeof plan.offerPriceInrPaise === "number" &&
    plan.offerPriceInrPaise >= 0 &&
    plan.offerPriceInrPaise < plan.priceInrPaise;
  const hasUsdDiscount =
    typeof plan.offerPriceUsdCents === "number" &&
    plan.offerPriceUsdCents >= 0 &&
    plan.offerPriceUsdCents < plan.priceUsdCents;
  return hasInrDiscount || hasUsdDiscount;
}

export function getEffectivePlanPriceMinor(
  plan: Pick<
    UnifiedPlanDef,
    "priceUsdCents" | "priceInrPaise" | "offerEnabled" | "offerPriceUsdCents" | "offerPriceInrPaise" | "offerEndsAt"
  >,
  currency: "INR" | "USD" = "INR"
): number {
  const active = isPlanOfferActive(plan);
  if (currency === "INR") {
    if (active && typeof plan.offerPriceInrPaise === "number" && plan.offerPriceInrPaise >= 0) {
      return plan.offerPriceInrPaise;
    }
    return plan.priceInrPaise;
  }
  if (active && typeof plan.offerPriceUsdCents === "number" && plan.offerPriceUsdCents >= 0) {
    return plan.offerPriceUsdCents;
  }
  return plan.priceUsdCents;
}

export function getPlanDiscountPercent(
  plan: Pick<
    UnifiedPlanDef,
    "priceUsdCents" | "priceInrPaise" | "offerEnabled" | "offerPriceUsdCents" | "offerPriceInrPaise" | "offerEndsAt"
  >,
  currency: "INR" | "USD" = "INR"
): number {
  if (!isPlanOfferActive(plan)) return 0;
  const regular = currency === "INR" ? plan.priceInrPaise : plan.priceUsdCents;
  const effective = getEffectivePlanPriceMinor(plan, currency);
  if (regular <= 0 || effective >= regular) return 0;
  return Math.round(((regular - effective) / regular) * 100);
}

export function formatMinorMoney(
  minor: number,
  currency: "INR" | "USD" = "INR"
): string {
  if (minor <= 0) return "Free";
  const major = minor / 100;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: major % 1 === 0 ? 0 : 2,
  }).format(major);
}

export function formatPlanPrice(
  plan: Pick<
    UnifiedPlanDef,
    "priceUsdCents" | "priceInrPaise" | "offerEnabled" | "offerPriceUsdCents" | "offerPriceInrPaise" | "offerEndsAt"
  >,
  currency: "INR" | "USD" = "INR"
): string {
  return formatMinorMoney(getEffectivePlanPriceMinor(plan, currency), currency);
}

export function formatRegularPlanPrice(
  plan: Pick<UnifiedPlanDef, "priceUsdCents" | "priceInrPaise">,
  currency: "INR" | "USD" = "INR"
): string {
  return formatMinorMoney(
    currency === "INR" ? plan.priceInrPaise : plan.priceUsdCents,
    currency
  );
}

export function resolveBioPlanFromCatalog(
  tierOrSlug: string,
  plans: UnifiedPlanDef[] = DEFAULT_UNIFIED_PLANS
): UnifiedPlanDef {
  const normalized = (tierOrSlug || "FREE").toUpperCase();
  const bioPlans = plans.filter((p) => p.category === "BIO");
  return (
    bioPlans.find((p) => p.slug.toUpperCase() === normalized) ||
    bioPlans.find((p) => p.id.toUpperCase() === `BIO-${normalized}`) ||
    DEFAULT_UNIFIED_PLANS.find((p) => p.slug === "FREE")!
  );
}

export interface BioSellingLimitCheck {
  allowed: boolean;
  limit: number | null;
  current: number;
  remaining: number | null;
  planName: string;
  reason?: string;
}

/**
 * Checks whether a creator on the given Bio plan can add/publish another
 * Digital Product or Course.
 */
export function checkBioSellingLimit(params: {
  planTierOrSlug: string;
  offerType: "DIGITAL_DOWNLOAD" | "COURSE";
  currentProductCount: number;
  currentCourseCount: number;
  plans?: UnifiedPlanDef[];
}): BioSellingLimitCheck {
  const plan = resolveBioPlanFromCatalog(params.planTierOrSlug, params.plans);
  const totalCurrent = params.currentProductCount + params.currentCourseCount;
  const maxTotal = plan.limits.maxTotalOffers;

  if (params.offerType === "DIGITAL_DOWNLOAD") {
    const limit = plan.limits.maxDigitalProducts ?? null;
    if (limit !== null && params.currentProductCount >= limit) {
      return {
        allowed: false,
        limit,
        current: params.currentProductCount,
        remaining: 0,
        planName: plan.name,
        reason:
          limit === 0
            ? `${plan.name} does not allow selling digital products. Please upgrade your Bio Plan.`
            : `${plan.name} allows up to ${limit} digital product${limit === 1 ? "" : "s"}. Upgrade your Bio Plan to add more.`,
      };
    }
    if (maxTotal !== null && maxTotal !== undefined && totalCurrent >= maxTotal) {
      return {
        allowed: false,
        limit: maxTotal,
        current: totalCurrent,
        remaining: 0,
        planName: plan.name,
        reason: `${plan.name} total offer limit (${maxTotal}) reached. Upgrade your Bio Plan to add more.`,
      };
    }
    return {
      allowed: true,
      limit,
      current: params.currentProductCount,
      remaining: limit === null ? null : Math.max(0, limit - params.currentProductCount),
      planName: plan.name,
    };
  }

  // COURSE
  const limit = plan.limits.maxCourses ?? null;
  if (limit !== null && params.currentCourseCount >= limit) {
    return {
      allowed: false,
      limit,
      current: params.currentCourseCount,
      remaining: 0,
      planName: plan.name,
      reason:
        limit === 0
          ? `${plan.name} does not include course selling. Upgrade to Bio Starter or higher to sell courses.`
          : `${plan.name} allows up to ${limit} course${limit === 1 ? "" : "s"}. Upgrade your Bio Plan to create more courses.`,
    };
  }
  if (maxTotal !== null && maxTotal !== undefined && totalCurrent >= maxTotal) {
    return {
      allowed: false,
      limit: maxTotal,
      current: totalCurrent,
      remaining: 0,
      planName: plan.name,
      reason: `${plan.name} total offer limit (${maxTotal}) reached. Upgrade your Bio Plan to add more.`,
    };
  }
  return {
    allowed: true,
    limit,
    current: params.currentCourseCount,
    remaining: limit === null ? null : Math.max(0, limit - params.currentCourseCount),
    planName: plan.name,
  };
}
