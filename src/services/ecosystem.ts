export type PlatformRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "STAFF"
  | "CREATOR"
  | "USER"
  | "BRAND"
  | "AGENCY"
  | "ADVERTISER";

export const ROLE_META: Record<
  PlatformRole,
  {
    label: string;
    shortLabel: string;
    dashboardHref: string;
    description: string;
    badgeClass: string;
  }
> = {
  SUPER_ADMIN: {
    label: "Super Admin",
    shortLabel: "Super Admin",
    dashboardHref: "/admin",
    description: "Full platform control, branding, feature flags, revenue & security.",
    badgeClass: "bg-purple-500/15 text-purple-600 dark:text-purple-300",
  },
  ADMIN: {
    label: "Admin",
    shortLabel: "Admin",
    dashboardHref: "/admin",
    description: "Permission-based operations, approvals, campaigns & reporting.",
    badgeClass: "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  },
  STAFF: {
    label: "Staff / Moderator",
    shortLabel: "Staff",
    dashboardHref: "/staff",
    description: "Support tickets, verification queue, reports & escalations.",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  CREATOR: {
    label: "Creator",
    shortLabel: "Creator",
    dashboardHref: "/dashboard",
    description: "Social profiles, Bio Page, rankings, battles, marketplace & media kit.",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  USER: {
    label: "User / Fan",
    shortLabel: "Fan",
    dashboardHref: "/dashboard",
    description: "Free voting, following, fan clubs, challenges & discovery.",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  BRAND: {
    label: "Business",
    shortLabel: "Business",
    dashboardHref: "/brand",
    description: "Unified Brand & Ads panel: creator campaigns, escrow deals, CPC ads & display banners.",
    badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  AGENCY: {
    label: "Agency",
    shortLabel: "Agency",
    dashboardHref: "/agency",
    description: "Manage creator rosters with explicit consent & client campaigns.",
    badgeClass: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
  },
  ADVERTISER: {
    label: "Business (Ads)",
    shortLabel: "Business",
    dashboardHref: "/brand?tab=ads",
    description: "Merged into the unified Business Panel — CPC ads, display banners & creator campaigns.",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
};

export interface BrandingConfig {
  platformName: string;
  companyName: string;
  domain: string;
  tagline: string;
  vision: string;
  mission: string;
  supportEmail: string;
  operatorCountry: string;
  baseCurrency: string;
  copyrightText: string;
  socialLinks: {
    youtube: string;
    instagram: string;
    x: string;
    linkedin: string;
  };
  invoicePrefix: string;
}

export const DEFAULT_BRANDING: BrandingConfig = {
  platformName: "Degepe",
  companyName: "Degepe",
  domain: "www.degepe.com",
  tagline: "Your Talent. Your Journey. Your Rise.",
  vision: "The World's Creator Growth Ecosystem.",
  mission:
    "Empower every creator to get discovered, grow, connect and succeed, regardless of their financial capacity, location, audience size or social media platform.",
  supportEmail: "support@degepe.com",
  operatorCountry: "India",
  baseCurrency: "USD",
  copyrightText: "© 2026 Degepe. All rights reserved.",
  socialLinks: {
    youtube: "https://youtube.com/@degepe",
    instagram: "https://instagram.com/degepe",
    x: "https://x.com/degepe",
    linkedin: "https://linkedin.com/company/degepe",
  },
  invoicePrefix: "DG",
};

export type EcosystemModuleKey =
  | "discovery"
  | "sponsored_ranking"
  | "peoples_choice"
  | "battles"
  | "challenges"
  | "marketplace"
  | "brand_campaigns"
  | "agency_panel"
  | "collaborations"
  | "bio_pages"
  | "analytics"
  | "academy"
  | "jobs"
  | "community"
  | "advertising"
  | "events"
  | "ai_assistant"
  | "awards"
  | "creator_store"
  | "courses_builder"
  | "direct_payment_links"
  | "unified_bio_store"
  | "refer_and_earn"
  | "affiliate_program";

export interface FeatureFlag {
  key: EcosystemModuleKey;
  label: string;
  description: string;
  enabled: boolean;
  requiresExternalConfig?: boolean;
  externalNote?: string;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlag[] = [
  { key: "discovery", label: "Global Creator Discovery", description: "Fair randomized organic creator directory.", enabled: true },
  { key: "sponsored_ranking", label: "Sponsored Leaderboard", description: "Independent paid promotion rankings (USD $1 min).", enabled: true, requiresExternalConfig: true, externalNote: "Live payments require Stripe/PayPal/Razorpay keys." },
  { key: "peoples_choice", label: "People's Choice Ranking", description: "100% free community voting leaderboard.", enabled: true },
  { key: "battles", label: "Creator Battle Arena", description: "1v1, tournaments, Defend the Crown & nominations.", enabled: true },
  { key: "challenges", label: "Creator Challenges", description: "Daily, weekly & monthly creative challenges.", enabled: true },
  { key: "marketplace", label: "Creator Marketplace", description: "Fixed-price creator services & order workflow.", enabled: true, requiresExternalConfig: true, externalNote: "Live settlements require approved marketplace payouts." },
  { key: "brand_campaigns", label: "Business Panel (Brand & Ads)", description: "Unified creator campaigns, briefs, escrow, CPC ads & display banners.", enabled: true },
  { key: "agency_panel", label: "Agency Management", description: "Consent-based multi-creator roster & client hub.", enabled: true },
  { key: "collaborations", label: "Collaboration Hub", description: "Creator-to-creator collab posts & requests.", enabled: true },
  { key: "bio_pages", label: "Bio Link Platform", description: "Multi-social unified creator bio pages.", enabled: true },
  { key: "analytics", label: "Social API Analytics", description: "Official OAuth social analytics connectors.", enabled: true, requiresExternalConfig: true, externalNote: "Live sync requires official YouTube/Meta/X OAuth apps." },
  { key: "academy", label: "Creator Academy", description: "Free & paid learning courses with certificates.", enabled: true },
  { key: "jobs", label: "Creator Jobs Board", description: "Remote & freelance creator hiring board.", enabled: true },
  { key: "community", label: "Community & Fan Clubs", description: "Creator stories feed & fan club hubs.", enabled: true },
  { key: "advertising", label: "Advertising & CPC", description: "CPC creator ads & responsive display banners.", enabled: true },
  { key: "events", label: "Creator Events", description: "Webinars, workshops & award ceremonies.", enabled: true },
  { key: "ai_assistant", label: "AI Creator Assistant", description: "Bios, captions, hashtags, pitches & ideas.", enabled: true, requiresExternalConfig: true, externalNote: "Runs structured template engine until LLM API key is set." },
  { key: "awards", label: "Global Creator Awards", description: "Hall of Fame, milestones & organic awards.", enabled: true },
  { key: "creator_store", label: "Creator Store (Products & Courses)", description: "Digital Products & Courses storefront managed right inside Creator Panel.", enabled: true },
  { key: "courses_builder", label: "Course Curriculum Builder", description: "3-step module/lesson builder with live student preview modal.", enabled: true },
  { key: "direct_payment_links", label: "Direct Payment Links (UPI / Card)", description: "Receive direct payments via Razorpay, Stripe, PayPal, PhonePe, or UPI links.", enabled: true },
  { key: "unified_bio_store", label: "Unified 2-Tab Bio & Store", description: "Single /bio/[username] page with Bio & Social Links tab + Store tab.", enabled: true },
  { key: "refer_and_earn", label: "Refer & Earn Engine", description: "Admin-managed referral impressions, clicks, CTR%, conversions & payouts.", enabled: true },
  { key: "affiliate_program", label: "Auto-Join Affiliate Program", description: "Dedicated Affiliate tab auto-enabled for every creator connected to Admin.", enabled: true },
];

export interface GrowthScoreWeights {
  audienceGrowth: number;
  genuineEngagement: number;
  contentConsistency: number;
  communityParticipation: number;
  profileCompleteness: number;
  organicPerformance: number;
  achievements: number;
}

export const DEFAULT_GROWTH_WEIGHTS: GrowthScoreWeights = {
  audienceGrowth: 20,
  genuineEngagement: 20,
  contentConsistency: 15,
  communityParticipation: 15,
  profileCompleteness: 10,
  organicPerformance: 10,
  achievements: 10,
};

export interface GrowthScoreInput {
  audienceGrowthPct: number; // 0..100 normalized
  genuineEngagementPct: number; // 0..100
  contentConsistencyPct: number; // 0..100
  communityParticipationPct: number; // 0..100
  profileCompletenessPct: number; // 0..100
  organicPerformancePct: number; // 0..100
  achievementsPct: number; // 0..100
  /** Explicitly ignored — paid spend must NEVER increase Growth Score */
  paidSpendCents?: number;
  hasOfficialApiData?: boolean;
}

export interface GrowthScoreResult {
  score: number;
  confidence: "Verified API" | "Community & Profile";
  breakdown: Array<{ label: string; key: keyof GrowthScoreWeights; value: number; weight: number }>;
  recommendations: string[];
}

function clamp100(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

/**
 * Computes transparent 0–100 Creator Growth Score.
 * Paid promotional spending is strictly excluded by design.
 */
export function calculateGrowthScore(
  input: GrowthScoreInput,
  weights: GrowthScoreWeights = DEFAULT_GROWTH_WEIGHTS
): GrowthScoreResult {
  const totalWeight =
    weights.audienceGrowth +
    weights.genuineEngagement +
    weights.contentConsistency +
    weights.communityParticipation +
    weights.profileCompleteness +
    weights.organicPerformance +
    weights.achievements;

  const safeTotal = totalWeight > 0 ? totalWeight : 100;

  const raw =
    (clamp100(input.audienceGrowthPct) * weights.audienceGrowth +
      clamp100(input.genuineEngagementPct) * weights.genuineEngagement +
      clamp100(input.contentConsistencyPct) * weights.contentConsistency +
      clamp100(input.communityParticipationPct) * weights.communityParticipation +
      clamp100(input.profileCompletenessPct) * weights.profileCompleteness +
      clamp100(input.organicPerformancePct) * weights.organicPerformance +
      clamp100(input.achievementsPct) * weights.achievements) /
    safeTotal;

  const breakdown: GrowthScoreResult["breakdown"] = [
    { label: "Audience Growth", key: "audienceGrowth", value: Math.round(clamp100(input.audienceGrowthPct)), weight: weights.audienceGrowth },
    { label: "Genuine Engagement", key: "genuineEngagement", value: Math.round(clamp100(input.genuineEngagementPct)), weight: weights.genuineEngagement },
    { label: "Content Consistency", key: "contentConsistency", value: Math.round(clamp100(input.contentConsistencyPct)), weight: weights.contentConsistency },
    { label: "Community Participation", key: "communityParticipation", value: Math.round(clamp100(input.communityParticipationPct)), weight: weights.communityParticipation },
    { label: "Profile Completeness", key: "profileCompleteness", value: Math.round(clamp100(input.profileCompletenessPct)), weight: weights.profileCompleteness },
    { label: "Organic Performance", key: "organicPerformance", value: Math.round(clamp100(input.organicPerformancePct)), weight: weights.organicPerformance },
    { label: "Creator Achievements", key: "achievements", value: Math.round(clamp100(input.achievementsPct)), weight: weights.achievements },
  ];

  const recommendations: string[] = [];
  if (input.profileCompletenessPct < 90) recommendations.push("Upload a profile photo, complete your bio, and verify social account ownership.");
  if (input.communityParticipationPct < 70) recommendations.push("Join a creator challenge, share a story, or accept a 1v1 battle.");
  if (input.contentConsistencyPct < 75) recommendations.push("Publish regular creator updates to improve consistency score.");
  if (!input.hasOfficialApiData) recommendations.push("Connect official OAuth analytics when configured to unlock Verified API confidence.");

  return {
    score: Math.round(clamp100(raw)),
    confidence: input.hasOfficialApiData ? "Verified API" : "Community & Profile",
    breakdown,
    recommendations,
  };
}

export interface RevenueStreamConfig {
  id: string;
  name: string;
  model: string;
  defaultPriceLabel: string;
  commissionPct: number;
  enabled: boolean;
}

export const DEFAULT_REVENUE_STREAMS: RevenueStreamConfig[] = [
  { id: "rev-1", name: "Sponsored Ranking", model: "Promotional purchases", defaultPriceLabel: "$1 min + $1 inc", commissionPct: 100, enabled: true },
  { id: "rev-2", name: "Creator Bio Plans", model: "Subscription", defaultPriceLabel: "$0 / $1 / $3 / $10 mo", commissionPct: 100, enabled: true },
  { id: "rev-3", name: "Featured Creators", model: "CPC packages", defaultPriceLabel: "$5 / $10 / $20 / $50", commissionPct: 100, enabled: true },
  { id: "rev-4", name: "Display Banners", model: "Advertising", defaultPriceLabel: "Slot pricing", commissionPct: 100, enabled: true },
  { id: "rev-5", name: "Business Membership (Brand & Ads)", model: "Subscription", defaultPriceLabel: "$29/mo", commissionPct: 100, enabled: true },
  { id: "rev-6", name: "Agency Membership", model: "Subscription", defaultPriceLabel: "$79/mo", commissionPct: 100, enabled: true },
  { id: "rev-7", name: "Creator Marketplace", model: "Transaction commission", defaultPriceLabel: "10% platform fee", commissionPct: 10, enabled: true },
  { id: "rev-8", name: "Premium Analytics", model: "Subscription", defaultPriceLabel: "$9/mo", commissionPct: 100, enabled: true },
  { id: "rev-9", name: "AI Creator Tools", model: "Subscription / credits", defaultPriceLabel: "$5/mo credit pack", commissionPct: 100, enabled: true },
  { id: "rev-10", name: "Premium Media Kit", model: "Paid features", defaultPriceLabel: "$4/mo", commissionPct: 100, enabled: true },
  { id: "rev-11", name: "Sponsored Battles", model: "Sponsorship", defaultPriceLabel: "Custom quote", commissionPct: 100, enabled: true },
  { id: "rev-12", name: "Sponsored Challenges", model: "Sponsorship", defaultPriceLabel: "Custom quote", commissionPct: 100, enabled: true },
  { id: "rev-13", name: "Creator Academy", model: "Course purchases", defaultPriceLabel: "Free / $9–$49", commissionPct: 20, enabled: true },
  { id: "rev-14", name: "Jobs Board", model: "Paid listings", defaultPriceLabel: "$19 featured post", commissionPct: 100, enabled: true },
  { id: "rev-15", name: "Creator Events", model: "Tickets & sponsorship", defaultPriceLabel: "Free / $5–$25", commissionPct: 15, enabled: true },
];

export function calculateMarketplaceSplit(amountCents: number, commissionPct = 10) {
  const safeAmount = Math.max(0, Math.round(amountCents));
  const safePct = Math.max(0, Math.min(50, commissionPct));
  const commissionCents = Math.round((safeAmount * safePct) / 100);
  const creatorSettlementCents = safeAmount - commissionCents;
  return { amountCents: safeAmount, commissionCents, creatorSettlementCents, commissionPct: safePct };
}

export function canUseReferral(referrerEmail: string, referredEmail: string): { ok: boolean; reason?: string } {
  const a = referrerEmail.trim().toLowerCase();
  const b = referredEmail.trim().toLowerCase();
  if (!a || !b) return { ok: false, reason: "Missing email address." };
  if (a === b) return { ok: false, reason: "Self-referrals are not permitted." };
  return { ok: true };
}

export function hasRoleAccess(userRole: PlatformRole, allowed: PlatformRole[]): boolean {
  if (userRole === "SUPER_ADMIN") return true;
  return allowed.includes(userRole);
}
