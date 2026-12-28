import { describe, expect, it } from "vitest";
import {
  SPONSORSHIP_PLANS,
  getMinEntryDollarsForArena,
  isListingActivelySponsored,
  isListingInPeoplesChoice,
  isListingSponsorshipExpired,
  getRemainingSponsorshipDays,
} from "@/config/sponsorship";
import type { DemoListing } from "@/data/demo-data";

function makeListing(overrides: Partial<DemoListing> = {}): DemoListing {
  return {
    id: "lst-test",
    slug: "test-creator",
    ownerEmail: "support@degepe.com",
    displayName: "Test Creator",
    title: "Test Channel",
    description: "Test description",
    platform: "YouTube",
    platformSlug: "youtube",
    handle: "@testcreator",
    category: "YouTube",
    categorySlug: "youtube",
    countryCode: "IN",
    publicUrl: "https://youtube.com/@testcreator",
    accentColor: "from-blue-600 to-indigo-600",
    initials: "TC",
    isVerified: true,
    status: "ACTIVE",
    outboundClicks: 0,
    bids: { YEARLY: 0, HALF_YEARLY: 0, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
    firstPaidAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Sponsorship duration, pricing & People's Choice auto-shift rules", () => {
  it("enforces 6 months ($1+) and 1 year ($2+) plans", () => {
    expect(SPONSORSHIP_PLANS.HALF_YEARLY.durationDays).toBe(180);
    expect(SPONSORSHIP_PLANS.HALF_YEARLY.minPriceUsd).toBe(1);
    expect(SPONSORSHIP_PLANS.YEARLY.durationDays).toBe(365);
    expect(SPONSORSHIP_PLANS.YEARLY.minPriceUsd).toBe(2);
    expect(getMinEntryDollarsForArena("HALF_YEARLY")).toBe(1);
    expect(getMinEntryDollarsForArena("YEARLY")).toBe(2);
  });

  it("strictly excludes active sponsored channels from People's Choice — Free", () => {
    const nowMs = Date.parse("2026-06-01T00:00:00.000Z");
    const active = makeListing({
      bids: { YEARLY: 0, HALF_YEARLY: 100, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
      sponsoredTier: "HALF_YEARLY",
      sponsoredStartedAt: "2026-05-01T00:00:00.000Z",
      sponsoredExpiresAt: "2026-10-28T00:00:00.000Z",
      listingMode: "SPONSORED",
    });

    expect(isListingActivelySponsored(active, nowMs)).toBe(true);
    expect(isListingInPeoplesChoice(active, nowMs)).toBe(false);
    expect(isListingSponsorshipExpired(active, nowMs)).toBe(false);
    expect(getRemainingSponsorshipDays(active, nowMs)).toBeGreaterThan(100);
  });

  it("automatically shifts expired sponsorships into People's Choice — Free", () => {
    const nowMs = Date.parse("2027-01-01T00:00:00.000Z");
    const expired = makeListing({
      bids: { YEARLY: 0, HALF_YEARLY: 100, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
      sponsoredTier: "HALF_YEARLY",
      sponsoredStartedAt: "2026-01-01T00:00:00.000Z",
      sponsoredExpiresAt: "2026-06-30T00:00:00.000Z",
      listingMode: "SPONSORED",
    });

    expect(isListingActivelySponsored(expired, nowMs)).toBe(false);
    expect(isListingSponsorshipExpired(expired, nowMs)).toBe(true);
    expect(isListingInPeoplesChoice(expired, nowMs)).toBe(true);
    expect(getRemainingSponsorshipDays(expired, nowMs)).toBe(0);
  });
});
