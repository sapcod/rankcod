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
