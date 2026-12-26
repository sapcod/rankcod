import { describe, expect, it } from "vitest";
import {
  transitionDealStatus,
  snapshotAgencyCommissionSplit,
  countCashEarningsCents,
  canSubmitDealReview,
  scoreTwoWayMatch,
} from "@/services/marketplace-engine";
import { canAcceptPaymentInCountry, getCountryCapability } from "@/services/country-matrix";
import { t, getLocaleDir, formatLocalizedNumber } from "@/lib/i18n";

describe("Scenarios D, E & F — Marketplace Workflow, Agency Splits, Country Matrix & i18n/RTL", () => {
  it("Scenario D — walks full deal lifecycle with inquiry-only gating, revision loop & review lock", () => {
    expect(transitionDealStatus({ from: "INQUIRY", to: "PROPOSAL", actor: "CREATOR" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "PROPOSAL", to: "COUNTEROFFER", actor: "BRAND" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "COUNTEROFFER", to: "ACCEPTED_BY_BRAND", actor: "BRAND" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "ACCEPTED_BY_BRAND", to: "AGREEMENT", actor: "CREATOR" }).ok).toBe(true);

    // Inquiry-only mode blocks FUNDED transition honestly
    const fundAttempt = transitionDealStatus({
      from: "AGREEMENT",
      to: "FUNDED",
      actor: "BRAND",
      marketplacePayoutsEnabled: false,
    });
    expect(fundAttempt.ok).toBe(false);
    expect(fundAttempt.error).toMatch(/inquiry-only/i);

    // Material change forces renewed acceptance
    const changed = transitionDealStatus({
      from: "ACCEPTED_BY_BRAND",
      to: "AGREEMENT",
      actor: "CREATOR",
      materialTermsChanged: true,
    });
    expect(changed.ok).toBe(false);
    expect(changed.requiresRenewedAcceptance).toBe(true);

    // Work -> Submitted -> Revision Requested -> Resubmitted -> Approved -> Completed
    expect(transitionDealStatus({ from: "AGREEMENT", to: "IN_WORK", actor: "CREATOR" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "IN_WORK", to: "SUBMITTED", actor: "CREATOR" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "SUBMITTED", to: "REVISION_REQUESTED", actor: "BRAND" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "REVISION_REQUESTED", to: "SUBMITTED", actor: "CREATOR" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "SUBMITTED", to: "APPROVED", actor: "BRAND" }).ok).toBe(true);
    expect(transitionDealStatus({ from: "APPROVED", to: "COMPLETED", actor: "BRAND" }).ok).toBe(true);

    // Reviews locked strictly to COMPLETED deals
    expect(canSubmitDealReview("SUBMITTED")).toBe(false);
    expect(canSubmitDealReview("COMPLETED")).toBe(true);

    // Gifted products & barter NEVER count as cash earnings
    const cash = countCashEarningsCents([
      { compensationType: "PAID_SPONSORSHIP", amountCents: 50000, status: "COMPLETED" },
      { compensationType: "PRODUCT_GIFTING", amountCents: 30000, status: "COMPLETED" },
      { compensationType: "BARTER", amountCents: 20000, status: "COMPLETED" },
    ]);
    expect(cash).toBe(50000);
  });

  it("Scenario E — computes exact $1,000 / 15% agency split ($150/$850) and prevents double commission", () => {
    const split = snapshotAgencyCommissionSplit({
      grossCommissionBaseCents: 100000,
      agencySharePct: 15,
    });
    expect(split.agencyShareCents).toBe(15000);
    expect(split.creatorShareCents).toBe(85000);

    expect(() =>
      snapshotAgencyCommissionSplit({
        grossCommissionBaseCents: 100000,
        agencySharePct: 15,
        existingSnapshotId: split.snapshotId,
      })
    ).toThrow(/twice/i);
  });

  it("Scenario E — supports new creators without penalizing missing delivery reliability", () => {
    const match = scoreTwoWayMatch(
      {
        id: "b-new",
        niches: ["Design"],
        targetCountries: ["IN"],
        languages: ["en", "hi"],
        platforms: ["Instagram"],
        formats: ["Reel"],
        budgetMinCents: 5000,
        budgetMaxCents: 20000,
      },
      {
        id: "c-new",
        niches: ["Design"],
        audienceCountries: ["IN"],
        languages: ["en"],
        platforms: ["Instagram"],
        formats: ["Reel"],
        rateCents: 10000,
        available: true,
        deliveryReliabilityPct: null,
      }
    );
    expect(match.eligible).toBe(true);
    expect(match.evidenceCoveragePct).toBe(85);
    expect(match.score).toBeGreaterThan(75);
  });

  it("Scenario F — disables payments for unsupported countries while allowing browsing, and ships EN/HI/AR RTL", () => {
    const unknown = getCountryCapability("ZZ");
    expect(unknown.listingVisibility).toBe(true);
    expect(unknown.paymentAcceptance).toBe(false);
    expect(canAcceptPaymentInCountry("ZZ").allowed).toBe(false);
    expect(canAcceptPaymentInCountry("IN").allowed).toBe(true);

    expect(t("en", "websiteLabel")).toBe("Website");
    expect(t("hi", "websiteLabel")).toBe("वेबसाइट");
    expect(getLocaleDir("en")).toBe("ltr");
    expect(getLocaleDir("hi")).toBe("ltr");
    expect(getLocaleDir("ar")).toBe("rtl");
    expect(formatLocalizedNumber(125000, "hi")).toContain("1,25,000");
  });
});
