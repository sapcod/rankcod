/**
 * Two-Way Marketplace, Collaboration State Machines, Agency Commission Splits
 * & Explainable Bidirectional Matching Engine.
 *
 * Strictly enforces:
 * - Separate state machines for Briefs, Applications, Deals, Milestones & Payments.
 * - Inquiry-only mode honesty: disables unsupported payment/escrow actions.
 * - Gifted products / barter NEVER count as cash earnings.
 * - Exact agency commission snapshot ($1,000 * 15% = $150 agency / $850 creator) — never double-applied.
 * - Reviews limited to COMPLETED deals only.
 * - Explainable 30 / 25 / 20 / 15 / 10 matching with ZERO paid-bid-spend influence.
 */

export type CompensationType =
  | "PAID_SPONSORSHIP"
  | "UGC"
  | "BARTER"
  | "PRODUCT_GIFTING"
  | "LOCAL_VISIT"
  | "AFFILIATE"
  | "RETAINER";

export type BriefStatus = "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED";
export type ApplicationStatus = "APPLIED" | "SHORTLISTED" | "COUNTERED" | "ACCEPTED" | "DECLINED" | "WITHDRAWN";
export type DealStatus =
  | "INQUIRY"
  | "PROPOSAL"
  | "COUNTEROFFER"
  | "ACCEPTED_BY_BRAND"
  | "ACCEPTED_BY_CREATOR"
  | "AGREEMENT"
  | "FUNDED"
  | "IN_WORK"
  | "SUBMITTED"
  | "REVISION_REQUESTED"
  | "APPROVED"
  | "SETTLED"
  | "COMPLETED"
  | "DECLINED"
  | "WITHDRAWN"
  | "EXPIRED"
  | "CANCELLED"
  | "OVERDUE"
  | "DISPUTED";

export type DealActorRole = "BRAND" | "CREATOR" | "AGENCY" | "ADMIN" | "SYSTEM";

const DEAL_TRANSITIONS: Record<
  DealStatus,
  Array<{ to: DealStatus; actors: DealActorRole[]; requiresFundingCapability?: boolean }>
> = {
  INQUIRY: [
    { to: "PROPOSAL", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "DECLINED", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "WITHDRAWN", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "EXPIRED", actors: ["SYSTEM", "ADMIN"] },
  ],
  PROPOSAL: [
    { to: "COUNTEROFFER", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "ACCEPTED_BY_BRAND", actors: ["BRAND"] },
    { to: "ACCEPTED_BY_CREATOR", actors: ["CREATOR", "AGENCY"] },
    { to: "DECLINED", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "WITHDRAWN", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "EXPIRED", actors: ["SYSTEM", "ADMIN"] },
  ],
  COUNTEROFFER: [
    { to: "COUNTEROFFER", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "ACCEPTED_BY_BRAND", actors: ["BRAND"] },
    { to: "ACCEPTED_BY_CREATOR", actors: ["CREATOR", "AGENCY"] },
    { to: "DECLINED", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "WITHDRAWN", actors: ["BRAND", "CREATOR", "AGENCY"] },
  ],
  ACCEPTED_BY_BRAND: [
    { to: "AGREEMENT", actors: ["CREATOR", "AGENCY"] },
    { to: "COUNTEROFFER", actors: ["CREATOR", "AGENCY"] },
    { to: "DECLINED", actors: ["CREATOR", "AGENCY"] },
    { to: "CANCELLED", actors: ["BRAND", "ADMIN"] },
  ],
  ACCEPTED_BY_CREATOR: [
    { to: "AGREEMENT", actors: ["BRAND"] },
    { to: "COUNTEROFFER", actors: ["BRAND"] },
    { to: "DECLINED", actors: ["BRAND"] },
    { to: "CANCELLED", actors: ["CREATOR", "AGENCY", "ADMIN"] },
  ],
  AGREEMENT: [
    { to: "FUNDED", actors: ["BRAND", "SYSTEM"], requiresFundingCapability: true },
    { to: "IN_WORK", actors: ["BRAND", "CREATOR", "AGENCY"] }, // allowed in inquiry-only mode
    { to: "CANCELLED", actors: ["BRAND", "CREATOR", "ADMIN"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
  ],
  FUNDED: [
    { to: "IN_WORK", actors: ["CREATOR", "AGENCY", "SYSTEM"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "CANCELLED", actors: ["ADMIN"] },
  ],
  IN_WORK: [
    { to: "SUBMITTED", actors: ["CREATOR", "AGENCY"] },
    { to: "OVERDUE", actors: ["SYSTEM", "ADMIN"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "CANCELLED", actors: ["ADMIN"] },
  ],
  OVERDUE: [
    { to: "SUBMITTED", actors: ["CREATOR", "AGENCY"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
    { to: "CANCELLED", actors: ["ADMIN"] },
  ],
  SUBMITTED: [
    { to: "REVISION_REQUESTED", actors: ["BRAND"] },
    { to: "APPROVED", actors: ["BRAND"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
  ],
  REVISION_REQUESTED: [
    { to: "SUBMITTED", actors: ["CREATOR", "AGENCY"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
  ],
  APPROVED: [
    { to: "SETTLED", actors: ["SYSTEM", "ADMIN", "BRAND"], requiresFundingCapability: true },
    { to: "COMPLETED", actors: ["BRAND", "CREATOR", "ADMIN"] },
    { to: "DISPUTED", actors: ["BRAND", "CREATOR", "AGENCY"] },
  ],
  SETTLED: [{ to: "COMPLETED", actors: ["SYSTEM", "BRAND", "ADMIN"] }],
  COMPLETED: [],
  DECLINED: [],
  WITHDRAWN: [],
  EXPIRED: [],
  CANCELLED: [],
  DISPUTED: [
    { to: "APPROVED", actors: ["ADMIN"] },
    { to: "CANCELLED", actors: ["ADMIN"] },
    { to: "SETTLED", actors: ["ADMIN"], requiresFundingCapability: true },
    { to: "COMPLETED", actors: ["ADMIN"] },
  ],
};

export function transitionDealStatus(input: {
  from: DealStatus;
  to: DealStatus;
  actor: DealActorRole;
  marketplacePayoutsEnabled?: boolean;
  materialTermsChanged?: boolean;
}): { ok: boolean; nextStatus?: DealStatus; error?: string; requiresRenewedAcceptance?: boolean } {
  const allowed = DEAL_TRANSITIONS[input.from] ?? [];
  const rule = allowed.find((r) => r.to === input.to);
  if (!rule) {
    return { ok: false, error: `Transition from ${input.from} to ${input.to} is not permitted.` };
  }
  if (!rule.actors.includes(input.actor)) {
    return { ok: false, error: `Actor ${input.actor} cannot transition deal from ${input.from} to ${input.to}.` };
  }
  if (rule.requiresFundingCapability && !input.marketplacePayoutsEnabled) {
    return {
      ok: false,
      error: "Inquiry-only mode active: marketplace payment/settlement actions are disabled until an approved payout provider is enabled.",
    };
  }
  if (input.materialTermsChanged && (input.to === "AGREEMENT" || input.to === "FUNDED")) {
    return {
      ok: false,
      requiresRenewedAcceptance: true,
      error: "Material terms changed. Both parties must re-accept the updated proposal snapshot.",
    };
  }
  return { ok: true, nextStatus: input.to };
}

export function canSubmitDealReview(status: DealStatus): boolean {
  return status === "COMPLETED";
}

export function countCashEarningsCents(
  deals: Array<{ compensationType: CompensationType; amountCents: number; status: DealStatus }>
): number {
  const NON_CASH = new Set<CompensationType>(["BARTER", "PRODUCT_GIFTING"]);
  return deals.reduce((sum, d) => {
    if (NON_CASH.has(d.compensationType)) return sum;
    if (d.status !== "SETTLED" && d.status !== "COMPLETED") return sum;
    return sum + Math.max(0, Math.trunc(d.amountCents));
  }, 0);
}

/**
 * Snapshot commission split at acceptance. Never double-applies commission.
 * Example: $1,000 (100000 cents) with 15% agency share -> $150 agency, $850 creator.
 */
export function snapshotAgencyCommissionSplit(input: {
  grossCommissionBaseCents: number;
  agencySharePct: number;
  platformFeeCents?: number;
  existingSnapshotId?: string | null;
}): {
  snapshotId: string;
  grossCommissionBaseCents: number;
  agencySharePct: number;
  agencyShareCents: number;
  creatorShareCents: number;
  disclosedPlatformFeeCents: number;
  doubleAppliedPrevented: boolean;
} {
  if (input.existingSnapshotId) {
    throw new Error("Commission split already snapshotted; refusing to apply commission twice.");
  }
  const base = Math.max(0, Math.trunc(input.grossCommissionBaseCents));
  const pct = Math.max(0, Math.min(50, input.agencySharePct));
  const agencyShareCents = Math.round((base * pct) / 100);
  const creatorShareCents = base - agencyShareCents;
  return {
    snapshotId: `csnap_${Date.now().toString(36)}`,
    grossCommissionBaseCents: base,
    agencySharePct: pct,
    agencyShareCents,
    creatorShareCents,
    disclosedPlatformFeeCents: Math.max(0, Math.trunc(input.platformFeeCents ?? 0)),
    doubleAppliedPrevented: true,
  };
}

// ============================================================
// EXPLAINABLE BIDIRECTIONAL MATCHING ENGINE
// Weights: 30% niche, 25% audience market & language,
//          20% platform & format, 15% budget, 10% delivery reliability.
// ZERO bid spend or inferred sensitive traits allowed.
// ============================================================

export interface MatchBrief {
  id: string;
  niches: string[];
  targetCountries: string[];
  languages: string[];
  platforms: string[];
  formats: string[];
  budgetMinCents: number;
  budgetMaxCents: number;
  requiredRights?: string[];
  blockedCreatorIds?: string[];
}

export interface MatchCreator {
  id: string;
  niches: string[];
  audienceCountries: string[];
  languages: string[];
  platforms: string[];
  formats: string[];
  rateCents: number;
  available: boolean;
  deliveryReliabilityPct?: number | null; // optional — normalized if missing
  blockedBrandIds?: string[];
  brandId?: string;
  /** Explicitly IGNORED in matching! */
  paidBidSpendCents?: number;
}

export interface MatchResult {
  eligible: boolean;
  score: number; // 0..100
  evidenceCoveragePct: number;
  reasons: string[];
  exclusionReason?: string;
  breakdown: {
    niche: number;
    marketLanguage: number;
    platformFormat: number;
    budget: number;
    reliability: number;
  };
}

function overlapRatio(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setB = new Set(b.map((x) => x.toLowerCase()));
  const hits = a.filter((x) => setB.has(x.toLowerCase())).length;
  return Math.min(1, hits / Math.min(a.length, b.length));
}

export function scoreTwoWayMatch(brief: MatchBrief, creator: MatchCreator): MatchResult {
  // Hard eligibility filters first
  if (!creator.available) {
    return {
      eligible: false,
      score: 0,
      evidenceCoveragePct: 0,
      reasons: [],
      exclusionReason: "Creator is currently unavailable.",
      breakdown: { niche: 0, marketLanguage: 0, platformFormat: 0, budget: 0, reliability: 0 },
    };
  }
  if (
    brief.blockedCreatorIds?.includes(creator.id) ||
    (brief.id && creator.blockedBrandIds?.includes(brief.id))
  ) {
    return {
      eligible: false,
      score: 0,
      evidenceCoveragePct: 0,
      reasons: [],
      exclusionReason: "Blocked relationship.",
      breakdown: { niche: 0, marketLanguage: 0, platformFormat: 0, budget: 0, reliability: 0 },
    };
  }
  if (
    brief.targetCountries.length > 0 &&
    creator.audienceCountries.length > 0 &&
    !brief.targetCountries.includes("GLOBAL") &&
    overlapRatio(brief.targetCountries, creator.audienceCountries) === 0
  ) {
    return {
      eligible: false,
      score: 0,
      evidenceCoveragePct: 0,
      reasons: [],
      exclusionReason: "Audience geography does not match campaign target markets.",
      breakdown: { niche: 0, marketLanguage: 0, platformFormat: 0, budget: 0, reliability: 0 },
    };
  }
  if (brief.budgetMaxCents > 0 && creator.rateCents > brief.budgetMaxCents * 1.25) {
    return {
      eligible: false,
      score: 0,
      evidenceCoveragePct: 0,
      reasons: [],
      exclusionReason: "Creator rate exceeds compatible budget range.",
      breakdown: { niche: 0, marketLanguage: 0, platformFormat: 0, budget: 0, reliability: 0 },
    };
  }

  const reasons: string[] = [];
  const nicheRatio = overlapRatio(brief.niches, creator.niches);
  if (nicheRatio > 0) reasons.push(`Niche alignment (${Math.round(nicheRatio * 100)}%)`);

  const countryRatio = brief.targetCountries.includes("GLOBAL")
    ? 1
    : overlapRatio(brief.targetCountries, creator.audienceCountries);
  const langRatio = overlapRatio(brief.languages, creator.languages);
  const marketLangRatio = (countryRatio + langRatio) / 2;
  if (marketLangRatio > 0.4) reasons.push(`Audience market & language match (${Math.round(marketLangRatio * 100)}%)`);

  const platRatio = overlapRatio(brief.platforms, creator.platforms);
  const fmtRatio = brief.formats.length > 0 ? overlapRatio(brief.formats, creator.formats) : 1;
  const platFmtRatio = (platRatio + fmtRatio) / 2;
  if (platRatio > 0) reasons.push("Matching platform & content format");

  const budgetRatio =
    creator.rateCents >= brief.budgetMinCents && creator.rateCents <= brief.budgetMaxCents
      ? 1
      : creator.rateCents < brief.budgetMinCents
        ? 0.85
        : 0.5;
  if (budgetRatio >= 0.85) reasons.push("Fits campaign budget range");

  // Normalize missing reliability cleanly so new creators aren't penalized unfairly
  const hasReliability = typeof creator.deliveryReliabilityPct === "number" && Number.isFinite(creator.deliveryReliabilityPct);
  const reliabilityRatio = hasReliability ? Math.max(0, Math.min(1, creator.deliveryReliabilityPct! / 100)) : null;

  let totalWeight = 30 + 25 + 20 + 15;
  let weighted =
    nicheRatio * 30 +
    marketLangRatio * 25 +
    platFmtRatio * 20 +
    budgetRatio * 15;

  if (reliabilityRatio !== null) {
    totalWeight += 10;
    weighted += reliabilityRatio * 10;
    if (reliabilityRatio >= 0.9) reasons.push("Strong on-time delivery record");
  }

  const score = Math.round((weighted / totalWeight) * 100);
  const evidenceCoveragePct = hasReliability ? 100 : 85;

  return {
    eligible: true,
    score,
    evidenceCoveragePct,
    reasons: reasons.slice(0, 4),
    breakdown: {
      niche: Math.round(nicheRatio * 30),
      marketLanguage: Math.round(marketLangRatio * 25),
      platformFormat: Math.round(platFmtRatio * 20),
      budget: Math.round(budgetRatio * 15),
      reliability: reliabilityRatio !== null ? Math.round(reliabilityRatio * 10) : 0,
    },
  };
}
