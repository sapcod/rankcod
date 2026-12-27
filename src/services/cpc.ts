export type CpcCampaignStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "ACTIVE"
  | "PAUSED"
  | "EXHAUSTED"
  | "REJECTED";

export interface CpcPackageDef {
  id: string;
  name: string;
  priceUsdCents: number; // integer USD cents
  clickCredits: number;
  badge?: string;
  description: string;
  isActive: boolean;
}

export const DEFAULT_CPC_PACKAGES: CpcPackageDef[] = [
  {
    id: "cpc-starter",
    name: "Starter Boost",
    priceUsdCents: 500,
    clickCredits: 1000,
    description: "Test featured creator discovery with 1,000 verified clicks.",
    isActive: true,
  },
  {
    id: "cpc-growth",
    name: "Growth Boost",
    priceUsdCents: 1000,
    clickCredits: 2500,
    badge: "Popular",
    description: "2,500 verified clicks with better cost per click.",
    isActive: true,
  },
  {
    id: "cpc-creator",
    name: "Creator Boost",
    priceUsdCents: 2000,
    clickCredits: 6000,
    badge: "Best Value",
    description: "6,000 verified clicks for launches and major drops.",
    isActive: true,
  },
  {
    id: "cpc-mega",
    name: "Mega Boost",
    priceUsdCents: 5000,
    clickCredits: 20000,
    description: "20,000 verified clicks for studios, brands, and agencies.",
    isActive: true,
  },
];

export function computeEffectiveCpcCents(priceUsdCents: number, clickCredits: number): number {
  if (clickCredits <= 0) return 0;
  return Number((priceUsdCents / clickCredits).toFixed(4));
}

export interface ClickEligibilityInput {
  campaignId: string;
  campaignStatus: CpcCampaignStatus;
  remainingCredits: number;
  ownerUserId: string;
  visitorUserId?: string | null;
  userAgent?: string | null;
  visitorFingerprint: string;
  recentClickTimestampsMs: number[];
  nowMs?: number;
  dedupWindowMs?: number;
  tokenValid: boolean;
  tokenExpired: boolean;
}

export type ClickRejectionReason =
  | "INVALID_TOKEN"
  | "EXPIRED_TOKEN"
  | "CAMPAIGN_INACTIVE"
  | "EXHAUSTED_CREDITS"
  | "SELF_CLICK"
  | "BOT_DETECTED"
  | "DUPLICATE_CLICK";

export interface ClickEligibilityResult {
  billable: boolean;
  reason?: ClickRejectionReason;
  nextRemainingCredits: number;
  nextStatus: CpcCampaignStatus;
}

const BOT_UA_REGEX =
  /bot|crawler|spider|headless|puppeteer|playwright|selenium|curl|wget|python-requests|go-http-client|lighthouse/i;

export const DEFAULT_DEDUP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Pure server-authoritative click billing evaluator.
 * Rejects invalid/expired tokens, bots, self-clicks, duplicate clicks inside the
 * deduplication window, and exhausted/paused campaigns.
 * Automatically transitions a campaign to EXHAUSTED when credits reach 0.
 */
export function evaluateClickEligibility(
  input: ClickEligibilityInput
): ClickEligibilityResult {
  const nowMs = input.nowMs ?? Date.now();
  const dedupWindowMs = input.dedupWindowMs ?? DEFAULT_DEDUP_WINDOW_MS;

  if (!input.tokenValid) {
    return {
      billable: false,
      reason: "INVALID_TOKEN",
      nextRemainingCredits: input.remainingCredits,
      nextStatus: input.campaignStatus,
    };
  }
  if (input.tokenExpired) {
    return {
      billable: false,
      reason: "EXPIRED_TOKEN",
      nextRemainingCredits: input.remainingCredits,
      nextStatus: input.campaignStatus,
    };
  }
  if (input.campaignStatus !== "ACTIVE") {
    return {
      billable: false,
      reason: "CAMPAIGN_INACTIVE",
      nextRemainingCredits: input.remainingCredits,
      nextStatus: input.campaignStatus,
    };
  }
  if (input.remainingCredits <= 0) {
    return {
      billable: false,
      reason: "EXHAUSTED_CREDITS",
      nextRemainingCredits: 0,
      nextStatus: "EXHAUSTED",
    };
  }
  if (input.visitorUserId && input.visitorUserId === input.ownerUserId) {
    return {
      billable: false,
      reason: "SELF_CLICK",
      nextRemainingCredits: input.remainingCredits,
      nextStatus: input.campaignStatus,
    };
  }
  if (input.userAgent && BOT_UA_REGEX.test(input.userAgent)) {
    return {
      billable: false,
      reason: "BOT_DETECTED",
      nextRemainingCredits: input.remainingCredits,
      nextStatus: input.campaignStatus,
    };
  }
  const hasRecentDuplicate = input.recentClickTimestampsMs.some(
    (ts) => nowMs - ts >= 0 && nowMs - ts < dedupWindowMs
  );
  if (hasRecentDuplicate) {
    return {
      billable: false,
      reason: "DUPLICATE_CLICK",
      nextRemainingCredits: input.remainingCredits,
      nextStatus: input.campaignStatus,
    };
  }

  const nextRemainingCredits = Math.max(0, input.remainingCredits - 1);
  const nextStatus: CpcCampaignStatus =
    nextRemainingCredits === 0 ? "EXHAUSTED" : "ACTIVE";

  return {
    billable: true,
    nextRemainingCredits,
    nextStatus,
  };
}

/**
 * Restores a click credit when an admin invalidates a fraudulent/invalid billed click.
 * Reactivates an EXHAUSTED campaign automatically.
 */
export function restoreInvalidatedClickCredit(
  remainingCredits: number,
  currentStatus: CpcCampaignStatus,
  totalCredits: number
): { nextRemainingCredits: number; nextStatus: CpcCampaignStatus } {
  const nextRemainingCredits = Math.min(totalCredits, remainingCredits + 1);
  const nextStatus: CpcCampaignStatus =
    currentStatus === "EXHAUSTED" && nextRemainingCredits > 0 ? "ACTIVE" : currentStatus;
  return { nextRemainingCredits, nextStatus };
}

export interface CampaignMetricsInput {
  id: string;
  pricePaidUsdCents: number;
  totalCredits: number;
  remainingCredits: number;
  impressions: number;
  validClicks: number;
  rejectedClicks: number;
  status: CpcCampaignStatus;
  createdAt: string;
}

export interface ClickLogInput {
  campaignId: string;
  billable: boolean;
  reason?: string;
  invalidatedByAdmin?: boolean;
}

export interface CpcAdvancedMetrics {
  impressions: number;
  validClicks: number;
  rejectedClicks: number;
  totalCredits: number;
  remainingCredits: number;
  usedCredits: number;
  totalBudgetUsdCents: number;
  spentUsdCents: number;
  ctrPct: number;
  eCpcCents: number;
  cpmCents: number;
  ivtPct: number;
  fraudSavingsUsdCents: number;
  qualityScore: number;
  fraudBreakdown: Array<{ key: string; label: string; count: number; pct: number }>;
}

const FRAUD_LABELS: Record<string, string> = {
  BOT_DETECTED: "Bot / Crawler UA",
  DUPLICATE_CLICK: "Duplicate Window",
  SELF_CLICK: "Owner Self-Click",
  EXPIRED_TOKEN: "Expired Token",
  INVALID_TOKEN: "Invalid Signature",
  ADMIN_INVALIDATED: "Admin Refunded",
};

/**
 * Industry-standard CPC & IVT (Invalid Traffic) analytics calculator:
 * computes CTR, effective CPC, CPM, IVT %, fraud savings, and a 0–100 Quality Score.
 */
export function computeCpcAdvancedMetrics(
  campaigns: CampaignMetricsInput[],
  clicks: ClickLogInput[]
): CpcAdvancedMetrics {
  const impressions = campaigns.reduce((s, c) => s + (c.impressions || 0), 0);
  const validClicks = campaigns.reduce((s, c) => s + (c.validClicks || 0), 0);
  const rejectedClicks = campaigns.reduce((s, c) => s + (c.rejectedClicks || 0), 0);
  const totalCredits = campaigns.reduce((s, c) => s + (c.totalCredits || 0), 0);
  const remainingCredits = campaigns.reduce((s, c) => s + (c.remainingCredits || 0), 0);
  const usedCredits = Math.max(0, totalCredits - remainingCredits);
  const totalBudgetUsdCents = campaigns.reduce((s, c) => s + (c.pricePaidUsdCents || 0), 0);

  const unitCpcCents = totalCredits > 0 ? totalBudgetUsdCents / totalCredits : 0;
  const spentUsdCents = Math.round(usedCredits * unitCpcCents);

  const ctrPct = impressions > 0 ? Number(((validClicks / impressions) * 100).toFixed(2)) : 0;
  const eCpcCents =
    validClicks > 0
      ? Number((spentUsdCents / validClicks).toFixed(2))
      : Number(unitCpcCents.toFixed(2));
  const cpmCents =
    impressions > 0 ? Number(((spentUsdCents / impressions) * 1000).toFixed(1)) : 0;

  const totalAttempts = validClicks + rejectedClicks;
  const ivtPct =
    totalAttempts > 0 ? Number(((rejectedClicks / totalAttempts) * 100).toFixed(1)) : 0;
  const fraudSavingsUsdCents = Math.round(rejectedClicks * unitCpcCents);

  // Quality score (0–100): CTR health (40), clean traffic ratio (40), active utilization (20)
  const ctrScore = Math.min(40, (ctrPct / 3.5) * 40);
  const cleanRatio = totalAttempts > 0 ? validClicks / totalAttempts : 1;
  const trafficScore = cleanRatio * 40;
  const activeBonus = campaigns.some((c) => c.status === "ACTIVE") ? 20 : 10;
  const qualityScore = Math.round(Math.min(100, Math.max(0, ctrScore + trafficScore + activeBonus)));

  const counts = new Map<string, number>();
  for (const cl of clicks) {
    if (!cl.billable || cl.invalidatedByAdmin) {
      const k = cl.invalidatedByAdmin ? "ADMIN_INVALIDATED" : (cl.reason || "INVALID_TOKEN");
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  const totalFlagged = Array.from(counts.values()).reduce((s, n) => s + n, 0) || 1;
  const fraudBreakdown = Object.entries(FRAUD_LABELS)
    .map(([key, label]) => {
      const count = counts.get(key) ?? 0;
      return {
        key,
        label,
        count,
        pct: count > 0 ? Math.round((count / totalFlagged) * 100) : 0,
      };
    })
    .filter((item) => item.count > 0 || ["BOT_DETECTED", "DUPLICATE_CLICK", "SELF_CLICK"].includes(item.key))
    .sort((a, b) => b.count - a.count);

  return {
    impressions,
    validClicks,
    rejectedClicks,
    totalCredits,
    remainingCredits,
    usedCredits,
    totalBudgetUsdCents,
    spentUsdCents,
    ctrPct,
    eCpcCents,
    cpmCents,
    ivtPct,
    fraudSavingsUsdCents,
    qualityScore,
    fraudBreakdown,
  };
}

export function computeCampaignPacing(
  c: CampaignMetricsInput,
  nowMs = Date.now()
): {
  usedPct: number;
  dailyVelocity: number;
  estimatedDaysLeft: number | null;
  pacingHealth: "HEALTHY" | "FAST" | "SLOW" | "EXHAUSTED" | "PENDING";
} {
  const used = Math.max(0, c.totalCredits - c.remainingCredits);
  const usedPct = c.totalCredits > 0 ? Math.min(100, Math.round((used / c.totalCredits) * 100)) : 0;

  if (c.status === "PENDING_REVIEW") {
    return { usedPct, dailyVelocity: 0, estimatedDaysLeft: null, pacingHealth: "PENDING" };
  }
  if (c.status === "EXHAUSTED" || c.remainingCredits === 0) {
    return { usedPct: 100, dailyVelocity: 0, estimatedDaysLeft: 0, pacingHealth: "EXHAUSTED" };
  }

  const createdMs = Date.parse(c.createdAt);
  const ageDays = Number.isFinite(createdMs) ? Math.max(1, (nowMs - createdMs) / 86_400_000) : 1;
  const dailyVelocity = Math.round(used / ageDays);
  const estimatedDaysLeft =
    dailyVelocity > 0 ? Math.max(1, Math.round(c.remainingCredits / dailyVelocity)) : null;

  const pacingHealth =
    dailyVelocity === 0
      ? "SLOW"
      : estimatedDaysLeft !== null && estimatedDaysLeft <= 3
        ? "FAST"
        : "HEALTHY";

  return { usedPct, dailyVelocity, estimatedDaysLeft, pacingHealth };
}

const RISKY_CAMPAIGN_TERMS = [
  "free money",
  "guaranteed profit",
  "crypto giveaway",
  "double your",
  "100% return",
  "casino",
  "hack",
];

/**
 * Policy & risk check that determines whether a paid CPC campaign can
 * auto-activate immediately or must be routed to the Admin Approval Queue.
 */
export function evaluateCampaignAutoApproval(input: {
  priceUsdCents: number;
  isVerifiedListing: boolean;
  title: string;
  targetUrl?: string;
}): { autoApprove: boolean; reasons: string[]; riskLevel: "LOW" | "MEDIUM" | "HIGH" } {
  const reasons: string[] = [];
  const lowerTitle = (input.title || "").toLowerCase();

  if (RISKY_CAMPAIGN_TERMS.some((term) => lowerTitle.includes(term))) {
    reasons.push("Promotional copy flagged for policy review.");
  }
  if (!input.isVerifiedListing) {
    reasons.push("Unverified channel requires quick admin ownership check.");
  }
  if (input.priceUsdCents >= 5000) {
    reasons.push("High-value campaign ($50+) requires admin quality sign-off.");
  }
  if (input.targetUrl && !/^https?:\/\/|^\/[a-z0-9]/i.test(input.targetUrl.trim())) {
    reasons.push("Target URL needs manual safety confirmation.");
  }

  const autoApprove = reasons.length === 0;
  const riskLevel: "LOW" | "MEDIUM" | "HIGH" = autoApprove
    ? "LOW"
    : reasons.some((r) => r.includes("policy") || r.includes("safety"))
      ? "HIGH"
      : "MEDIUM";

  return { autoApprove, reasons, riskLevel };
}
