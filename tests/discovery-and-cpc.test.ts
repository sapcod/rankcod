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
  DEFAULT_DEDUP_WINDOW_MS,
} from "@/services/cpc";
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
});
