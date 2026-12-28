import { describe, it, expect } from "vitest";
import {
  shuffleCreatorsWithSeed,
  paginateDiscovery,
  interleaveFeaturedAds,
  type DiscoverableCreator,
} from "@/services/discovery";
import {
  canAddSocialAccount,
  computeDowngradeVisibility,
} from "@/services/subscriptions";
import {
  evaluateClickEligibility,
  restoreInvalidatedClickCredit,
  computeCpcAdvancedMetrics,
  computeCampaignPacing,
  evaluateCampaignAutoApproval,
  DEFAULT_DEDUP_WINDOW_MS,
} from "@/services/cpc";
import { buildInvoiceHtml } from "@/lib/invoice";
import { signClickToken, verifyClickToken } from "@/lib/cpc-crypto";

function makeCreators(count: number): DiscoverableCreator[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `c-${String(i + 1).padStart(3, "0")}`,
    slug: `creator-${i + 1}`,
    displayName: `Creator ${i + 1}`,
    title: `Creator title ${i + 1}`,
    platform: i % 2 === 0 ? "YouTube" : "Instagram",
    platformSlug: i % 2 === 0 ? "youtube" : "instagram",
    category: "Technology & Developers",
    categorySlug: "technology-developers",
    countryCode: i % 3 === 0 ? "IN" : "US",
    isVerified: i % 4 === 0,
    votes: i * 3,
    createdAt: new Date(Date.UTC(2026, 11, 1 + (i % 20))).toISOString(),
  }));
}

describe("Organic Discovery Fairness & Pagination", () => {
  it("produces deterministic shuffle order for the same seed", () => {
    const list = makeCreators(40);
    const a = shuffleCreatorsWithSeed(list, "seed-2026-12-23").map((c) => c.id);
    const b = shuffleCreatorsWithSeed(list, "seed-2026-12-23").map((c) => c.id);
    expect(a).toEqual(b);
  });

  it("changes order when seed changes (Shuffle Creators)", () => {
    const list = makeCreators(40);
    const a = shuffleCreatorsWithSeed(list, "seed-A").map((c) => c.id);
    const b = shuffleCreatorsWithSeed(list, "seed-B").map((c) => c.id);
    expect(a).not.toEqual(b);
  });

  it("returns 30 organic creators per page with zero duplicates across pages", () => {
    const list = makeCreators(50);
    const p1 = paginateDiscovery(list, { seed: "fair-1", page: 1, pageSize: 30 });
    const p2 = paginateDiscovery(list, { seed: "fair-1", page: 2, pageSize: 30 });

    expect(p1.items).toHaveLength(30);
    expect(p2.items).toHaveLength(20);

    const combinedIds = [...p1.items, ...p2.items].map((c) => c.id);
    expect(new Set(combinedIds).size).toBe(50);
  });

  it("is completely unaffected by payment or bid fields", () => {
    const unpaid = makeCreators(30).map((c) => ({ ...c, bid: 0, tier: "FREE" }));
    const paid = makeCreators(30).map((c, i) => ({
      ...c,
      bid: i === 29 ? 999999 : 0,
      tier: i === 29 ? "UNLIMITED" : "FREE",
    }));
    expect(shuffleCreatorsWithSeed(unpaid, "equal").map((c) => c.id)).toEqual(
      shuffleCreatorsWithSeed(paid, "equal").map((c) => c.id)
    );
  });

  it("interleaves Featured CPC ads without removing any organic slots", () => {
    const organic = makeCreators(30);
    const ads = [{ id: "a1" }, { id: "a2" }, { id: "a3" }, { id: "a4" }, { id: "a5" }];
    const result = interleaveFeaturedAds(organic, ads, {
      maxTop: 2,
      interval: 12,
      maxPerPage: 4,
    });

    expect(result.organicCount).toBe(30);
    expect(result.topAds).toHaveLength(2);
    expect(result.inlineAds).toHaveLength(2);
    expect(result.adCount).toBe(4);
    expect(result.slots.filter((s) => s.kind === "ORGANIC")).toHaveLength(30);
  });
});

describe("Creator Bio Subscription Limits & Downgrade Preservation", () => {
  it("enforces social account limits per plan tier", () => {
    expect(canAddSocialAccount("FREE", 0).allowed).toBe(true);
    expect(canAddSocialAccount("FREE", 1).allowed).toBe(false);
    expect(canAddSocialAccount("STARTER", 4).allowed).toBe(true);
    expect(canAddSocialAccount("STARTER", 5).allowed).toBe(false);
    expect(canAddSocialAccount("PRO", 19).allowed).toBe(true);
    expect(canAddSocialAccount("PRO", 20).allowed).toBe(false);
    expect(canAddSocialAccount("UNLIMITED", 50).allowed).toBe(true);
  });

  it("preserves excess links on downgrade (hides instead of deleting)", () => {
    const links = Array.from({ length: 8 }, (_, i) => ({
      id: `l-${i + 1}`,
      order: i,
      isVisible: true,
    }));
    const res = computeDowngradeVisibility(links, "STARTER", false);
    expect(res.links).toHaveLength(8);
    expect(res.visibleCount).toBe(5);
    expect(res.hiddenByPlanLimitCount).toBe(3);
  });
});

describe("CPC Signed Click Tokens & Billing Protection", () => {
  const secret = "test-hmac-secret-123";

  it("signs and verifies valid click tokens", () => {
    const token = signClickToken({ campaignId: "cmp-1", listingId: "l-1", nowMs: 1000 }, secret);
    const verified = verifyClickToken(token, { nowMs: 2000, secret });
    expect(verified.valid).toBe(true);
    expect(verified.expired).toBe(false);
    expect(verified.payload?.cid).toBe("cmp-1");
  });

  it("rejects tampered tokens and marks expired tokens", () => {
    const token = signClickToken(
      { campaignId: "cmp-1", listingId: "l-1", ttlMs: 5000, nowMs: 1000 },
      secret
    );
    expect(verifyClickToken(`${token}x`, { nowMs: 2000, secret }).valid).toBe(false);
    const expired = verifyClickToken(token, { nowMs: 10000, secret });
    expect(expired.valid).toBe(true);
    expect(expired.expired).toBe(true);
  });

  it("rejects bots, self-clicks, and duplicates inside dedup window", () => {
    const base = {
      campaignId: "cmp-1",
      campaignStatus: "ACTIVE" as const,
      remainingCredits: 10,
      ownerUserId: "owner-1",
      visitorUserId: "visitor-2",
      userAgent: "Mozilla/5.0 Chrome/130",
      visitorFingerprint: "fp-1",
      recentClickTimestampsMs: [],
      nowMs: 100_000,
      tokenValid: true,
      tokenExpired: false,
    };

    expect(evaluateClickEligibility({ ...base, visitorUserId: "owner-1" }).reason).toBe(
      "SELF_CLICK"
    );
    expect(evaluateClickEligibility({ ...base, userAgent: "curl/8.4.0" }).reason).toBe(
      "BOT_DETECTED"
    );
    expect(
      evaluateClickEligibility({
        ...base,
        recentClickTimestampsMs: [100_000 - DEFAULT_DEDUP_WINDOW_MS + 1000],
      }).reason
    ).toBe("DUPLICATE_CLICK");
  });

  it("deducts atomically, auto-pauses at 0, and restores credit on invalidation", () => {
    const hit = evaluateClickEligibility({
      campaignId: "cmp-1",
      campaignStatus: "ACTIVE",
      remainingCredits: 1,
      ownerUserId: "owner-1",
      visitorUserId: "visitor-2",
      userAgent: "Mozilla/5.0 Safari/605",
      visitorFingerprint: "fp-2",
      recentClickTimestampsMs: [],
      tokenValid: true,
      tokenExpired: false,
    });
    expect(hit.billable).toBe(true);
    expect(hit.nextRemainingCredits).toBe(0);
    expect(hit.nextStatus).toBe("EXHAUSTED");

    const restored = restoreInvalidatedClickCredit(0, "EXHAUSTED", 100);
    expect(restored.nextRemainingCredits).toBe(1);
    expect(restored.nextStatus).toBe("ACTIVE");
  });

  it("computes advanced CPC metrics (CTR, eCPC, CPM, IVT %, Quality Score, Pacing) and approval routing", () => {
    const metrics = computeCpcAdvancedMetrics(
      [
        {
          id: "cmp-a",
          pricePaidUsdCents: 1000,
          totalCredits: 2500,
          remainingCredits: 2000,
          impressions: 10000,
          validClicks: 450,
          rejectedClicks: 50,
          status: "ACTIVE",
          createdAt: "2026-12-20T00:00:00.000Z",
        },
      ],
      [
        { campaignId: "cmp-a", billable: false, reason: "BOT_DETECTED" },
        { campaignId: "cmp-a", billable: false, reason: "DUPLICATE_CLICK" },
      ]
    );
    expect(metrics.ctrPct).toBe(4.5);
    expect(metrics.ivtPct).toBe(10);
    expect(metrics.fraudSavingsUsdCents).toBeGreaterThan(0);
    expect(metrics.qualityScore).toBeGreaterThan(70);
    expect(metrics.fraudBreakdown.some((b) => b.key === "BOT_DETECTED" && b.count === 1)).toBe(true);

    const pacing = computeCampaignPacing(
      {
        id: "cmp-a",
        pricePaidUsdCents: 1000,
        totalCredits: 1000,
        remainingCredits: 500,
        impressions: 5000,
        validClicks: 500,
        rejectedClicks: 0,
        status: "ACTIVE",
        createdAt: "2026-12-22T00:00:00.000Z",
      },
      Date.parse("2026-12-27T00:00:00.000Z")
    );
    expect(pacing.usedPct).toBe(50);
    expect(pacing.dailyVelocity).toBe(100);
    expect(pacing.estimatedDaysLeft).toBe(5);

    expect(
      evaluateCampaignAutoApproval({
        priceUsdCents: 1000,
        isVerifiedListing: true,
        title: "Creator tutorials & reviews",
        targetUrl: "https://youtube.com/@creator",
      }).autoApprove
    ).toBe(true);

    const pending = evaluateCampaignAutoApproval({
      priceUsdCents: 5000,
      isVerifiedListing: false,
      title: "Guaranteed profit launch",
      targetUrl: "https://example.com",
    });
    expect(pending.autoApprove).toBe(false);
    expect(pending.riskLevel).toBe("HIGH");

    const html = buildInvoiceHtml({
      id: "tx-1",
      invoiceNumber: "DG-2026-1234",
      userEmail: "creator@degepe.com",
      listingId: "l-1",
      listingName: "NovaPulse AI — Growth Boost",
      platform: "YouTube",
      arena: "QUARTERLY",
      gateway: "STRIPE",
      status: "SUCCEEDED",
      previousBidCents: 0,
      newBidCents: 1000,
      amountUsdCents: 1000,
      checkoutCurrency: "USD",
      checkoutAmountMinor: 1059,
      exchangeRate: "1.0000",
      feeUsdCents: 59,
      taxUsdCents: 0,
      createdAt: "2026-12-27T10:00:00.000Z",
      note: "Auto-confirmed",
    });
    expect(html).toContain("DG-2026-1234");
    expect(html).toContain("NovaPulse AI");
    expect(html).toContain("$10.59");
  });
});
