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
    bids: { QUARTERLY: 0, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
    firstPaidAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Sponsorship duration, pricing & People's Choice auto-shift rules", () => {
  it("enforces 3 months (90 days · $1+) plan", () => {
    expect(SPONSORSHIP_PLANS.QUARTERLY.durationDays).toBe(90);
    expect(SPONSORSHIP_PLANS.QUARTERLY.minPriceUsd).toBe(1);
    expect(getMinEntryDollarsForArena("QUARTERLY")).toBe(1);
    expect(getMinEntryDollarsForArena("MONTHLY")).toBe(1);
  });

  it("strictly excludes active sponsored channels from People's Choice — Free", () => {
    const nowMs = Date.parse("2026-06-01T00:00:00.000Z");
    const active = makeListing({
      bids: { QUARTERLY: 100, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
      sponsoredTier: "QUARTERLY",
      sponsoredStartedAt: "2026-05-01T00:00:00.000Z",
      sponsoredExpiresAt: "2026-07-30T00:00:00.000Z",
      listingMode: "SPONSORED",
    });

    expect(isListingActivelySponsored(active, nowMs)).toBe(true);
    expect(isListingInPeoplesChoice(active, nowMs)).toBe(false);
    expect(isListingSponsorshipExpired(active, nowMs)).toBe(false);
    expect(getRemainingSponsorshipDays(active, nowMs)).toBeGreaterThan(30);
  });

  it("automatically shifts expired sponsorships into People's Choice — Free", () => {
    const nowMs = Date.parse("2027-01-01T00:00:00.000Z");
    const expired = makeListing({
      bids: { QUARTERLY: 100, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
      sponsoredTier: "QUARTERLY",
      sponsoredStartedAt: "2026-01-01T00:00:00.000Z",
      sponsoredExpiresAt: "2026-04-01T00:00:00.000Z",
      listingMode: "SPONSORED",
    });

    expect(isListingActivelySponsored(expired, nowMs)).toBe(false);
    expect(isListingSponsorshipExpired(expired, nowMs)).toBe(true);
    expect(isListingInPeoplesChoice(expired, nowMs)).toBe(true);
    expect(getRemainingSponsorshipDays(expired, nowMs)).toBe(0);
  });
});
