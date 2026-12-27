export interface ReferralTierDef {
  name: "Bronze" | "Silver" | "Gold" | "Platinum";
  minConversions: number;
  commissionPercent: number;
}

export interface ReferralProgramSettings {
  enabled: boolean;
  commissionPercent: number; // default e.g. 20%
  flatBonusMinor: number; // bonus per paid conversion (paise)
  attributionWindowDays: number; // default 30
  minPayoutMinor: number; // default ₹500 (50000 paise)
  fraudBlockSelfReferral: boolean;
  tiers: ReferralTierDef[];
}

export interface ReferralCampaign {
  id: string;
  code: string;
  referrerHandle: string;
  referrerEmail: string;
  referrerName: string;
  impressions: number;
  clicks: number;
  uniqueClicks: number;
  signups: number;
  conversions: number;
  revenueMinor: number;
  earnedMinor: number;
  pendingMinor: number;
  paidMinor: number;
  status: "ACTIVE" | "PAUSED" | "SUSPENDED";
  createdAt: string;
  updatedAt: string;
}

export interface ReferralEvent {
  id: string;
  code: string;
  type: "IMPRESSION" | "CLICK" | "SIGNUP" | "CONVERSION";
  source: string;
  actorHint?: string;
  amountMinor?: number;
  commissionMinor?: number;
  createdAt: string;
}

export interface ReferralPayoutRequest {
  id: string;
  campaignId: string;
  referrerHandle: string;
  referrerEmail: string;
  amountMinor: number;
  payoutDestination: string; // UPI ID or payment link
  status: "PENDING" | "APPROVED" | "PAID" | "REJECTED";
  adminNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export const DEFAULT_REFERRAL_SETTINGS: ReferralProgramSettings = {
  enabled: true,
  commissionPercent: 20,
  flatBonusMinor: 5000, // ₹50 bonus per conversion
  attributionWindowDays: 30,
  minPayoutMinor: 50000, // ₹500 minimum payout
  fraudBlockSelfReferral: true,
  tiers: [
    { name: "Bronze", minConversions: 0, commissionPercent: 20 },
    { name: "Silver", minConversions: 5, commissionPercent: 25 },
    { name: "Gold", minConversions: 15, commissionPercent: 30 },
    { name: "Platinum", minConversions: 50, commissionPercent: 35 },
  ],
};

export function resolveReferralTier(
  conversions: number,
  settings: ReferralProgramSettings = DEFAULT_REFERRAL_SETTINGS
): ReferralTierDef {
  const sorted = [...settings.tiers].sort((a, b) => b.minConversions - a.minConversions);
  return (
    sorted.find((t) => conversions >= t.minConversions) ??
    settings.tiers[0] ?? { name: "Bronze", minConversions: 0, commissionPercent: settings.commissionPercent }
  );
}

export function calculateReferralCommissionMinor(
  orderAmountMinor: number,
  conversionsSoFar: number,
  settings: ReferralProgramSettings = DEFAULT_REFERRAL_SETTINGS
): { commissionPercent: number; commissionMinor: number; tier: ReferralTierDef } {
  if (!settings.enabled || orderAmountMinor <= 0) {
    return {
      commissionPercent: 0,
      commissionMinor: 0,
      tier: resolveReferralTier(conversionsSoFar, settings),
    };
  }
  const tier = resolveReferralTier(conversionsSoFar, settings);
  const pct = Math.max(settings.commissionPercent, tier.commissionPercent);
  const percentPart = Math.round((orderAmountMinor * pct) / 100);
  return {
    commissionPercent: pct,
    commissionMinor: percentPart + Math.max(0, settings.flatBonusMinor),
    tier,
  };
}

export function computeReferralFunnelMetrics(campaign: {
  impressions: number;
  clicks: number;
  signups: number;
  conversions: number;
  earnedMinor: number;
  paidMinor: number;
  pendingMinor: number;
}) {
  const ctrPct =
    campaign.impressions > 0
      ? Math.round((campaign.clicks / campaign.impressions) * 1000) / 10
      : 0;
  const signupRatePct =
    campaign.clicks > 0
      ? Math.round((campaign.signups / campaign.clicks) * 1000) / 10
      : 0;
  const conversionRatePct =
    campaign.clicks > 0
      ? Math.round((campaign.conversions / campaign.clicks) * 1000) / 10
      : 0;
  const availableToWithdrawMinor = Math.max(
    0,
    campaign.earnedMinor - campaign.paidMinor - campaign.pendingMinor
  );
  return {
    ctrPct,
    signupRatePct,
    conversionRatePct,
    availableToWithdrawMinor,
  };
}

export function canRequestReferralPayout(input: {
  availableMinor: number;
  requestedMinor: number;
  settings: ReferralProgramSettings;
}): { allowed: boolean; reason?: string } {
  if (!input.settings.enabled) {
    return { allowed: false, reason: "Referral program is currently paused by Admin." };
  }
  if (input.requestedMinor < input.settings.minPayoutMinor) {
    return {
      allowed: false,
      reason: `Minimum payout is ₹${(input.settings.minPayoutMinor / 100).toFixed(0)}.`,
    };
  }
  if (input.requestedMinor > input.availableMinor) {
    return { allowed: false, reason: "Requested amount exceeds available balance." };
  }
  return { allowed: true };
}

export function isSelfReferral(referrerEmail: string, actorEmail?: string): boolean {
  if (!actorEmail) return false;
  return referrerEmail.trim().toLowerCase() === actorEmail.trim().toLowerCase();
}
