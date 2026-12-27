import { describe, it, expect } from "vitest";
import {
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_REVENUE_STREAMS,
  calculateGrowthScore,
  calculateMarketplaceSplit,
  canUseReferral,
  hasRoleAccess,
} from "../src/services/ecosystem";

describe("Degepe Ecosystem Domain Logic", () => {
  it("excludes paid promotional spending from Creator Growth Score", () => {
    const unpaid = calculateGrowthScore({
      audienceGrowthPct: 70,
      genuineEngagementPct: 80,
      contentConsistencyPct: 75,
      communityParticipationPct: 65,
      profileCompletenessPct: 90,
      organicPerformancePct: 70,
      achievementsPct: 60,
      paidSpendCents: 0,
    });
    const highPaid = calculateGrowthScore({
      audienceGrowthPct: 70,
      genuineEngagementPct: 80,
      contentConsistencyPct: 75,
      communityParticipationPct: 65,
      profileCompletenessPct: 90,
      organicPerformancePct: 70,
      achievementsPct: 60,
      paidSpendCents: 500_000_00, // $500,000 paid spend
    });

    expect(highPaid.score).toBe(unpaid.score);
    expect(unpaid.confidence).toBe("Community & Profile");
  });

  it("returns Verified API confidence when official OAuth API data is present", () => {
    const res = calculateGrowthScore({
      audienceGrowthPct: 90,
      genuineEngagementPct: 90,
      contentConsistencyPct: 90,
      communityParticipationPct: 90,
      profileCompletenessPct: 90,
      organicPerformancePct: 90,
      achievementsPct: 90,
      hasOfficialApiData: true,
    });
    expect(res.score).toBe(90);
    expect(res.confidence).toBe("Verified API");
  });

  it("calculates marketplace commission splits in integer cents", () => {
    const split = calculateMarketplaceSplit(25000, 10);
    expect(split.commissionCents).toBe(2500);
    expect(split.creatorSettlementCents).toBe(22500);
    expect(split.commissionCents + split.creatorSettlementCents).toBe(25000);
  });

  it("blocks self-referrals", () => {
    expect(canUseReferral("alex@degepe.com", "ALEX@degepe.com").ok).toBe(false);
    expect(canUseReferral("alex@degepe.com", "maya@degepe.com").ok).toBe(true);
  });

  it("enforces role access across all 8 roles with Super Admin override", () => {
    expect(hasRoleAccess("SUPER_ADMIN", ["BRAND"])).toBe(true);
    expect(hasRoleAccess("STAFF", ["BRAND"])).toBe(false);
    expect(hasRoleAccess("BRAND", ["BRAND", "ADMIN"])).toBe(true);
    expect(hasRoleAccess("AGENCY", ["AGENCY"])).toBe(true);
    expect(hasRoleAccess("ADVERTISER", ["ADVERTISER"])).toBe(true);
  });

  it("ships 24 feature flags (incl. Creator Studio & Referral updates) and 15 revenue streams", () => {
    expect(DEFAULT_FEATURE_FLAGS.length).toBe(24);
    expect(DEFAULT_FEATURE_FLAGS.some((f) => f.key === "creator_store")).toBe(true);
    expect(DEFAULT_FEATURE_FLAGS.some((f) => f.key === "unified_bio_store")).toBe(true);
    expect(DEFAULT_FEATURE_FLAGS.some((f) => f.key === "refer_and_earn")).toBe(true);
    expect(DEFAULT_FEATURE_FLAGS.some((f) => f.key === "affiliate_program")).toBe(true);
    expect(DEFAULT_REVENUE_STREAMS.length).toBe(15);
  });
});
