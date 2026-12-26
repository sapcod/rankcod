import { describe, expect, it } from "vitest";
import {
  detectAndValidateDestination,
  getEnabledPlatformCount,
  createVerificationChallenge,
  verifyChallengeBinding,
  isDelegationAuthorized,
} from "@/services/destination-registry";
import {
  ACTIVE_POLICY_RULESET,
  evaluateContentPolicy,
  isApprovalBoundToVersion,
  diffPolicyRuleSets,
} from "@/services/policy-engine";
import { isBlockedIpAddress, safePublicHttpsFetch } from "@/lib/url-security";

describe("Scenario A — Destination Detection, Ownership & Versioned Policy Engine", () => {
  it("includes Website adapter and derives enabled platform count dynamically", () => {
    const count = getEnabledPlatformCount();
    expect(count).toBeGreaterThanOrEqual(20);
    const web = detectAndValidateDestination("https://acme-saas.example.org/product", "Website");
    expect(web.ok).toBe(true);
    expect(web.detectedPlatformName).toBe("Website");
    expect(web.requiresManualReview).toBe(true);
  });

  it("auto-detects known social hosts and strips tracking params while preventing duplicate aliases", () => {
    const a = detectAndValidateDestination("https://www.youtube.com/@SapCodLab?utm_source=x&si=12345", null);
    const b = detectAndValidateDestination("https://m.youtube.com/@sapcodlab/", "YouTube");
    expect(a.ok && b.ok).toBe(true);
    expect(a.detectedPlatformName).toBe("YouTube");
    expect(a.canonicalLockKey).toBe(b.canonicalLockKey);
  });

  it("requires explicit platform selection for bare @handle and rejects Website fallback", () => {
    const noPlatform = detectAndValidateDestination("@mycreator", null);
    expect(noPlatform.ok).toBe(false);
    expect(noPlatform.code).toBe("HANDLE_NEEDS_PLATFORM");

    const websitePlatform = detectAndValidateDestination("@mycreator", "Website");
    expect(websitePlatform.ok).toBe(false);
    expect(websitePlatform.code).toBe("HANDLE_NEEDS_PLATFORM");

    const withPlatform = detectAndValidateDestination("@mycreator", "YouTube");
    expect(withPlatform.ok).toBe(true);
    expect(withPlatform.canonicalUrl).toBe("https://www.youtube.com/@mycreator");
  });

  it("rejects mismatched platform, generic social homepage, and forbidden paths without falling back to Website", () => {
    const mismatch = detectAndValidateDestination("https://instagram.com/myhandle", "YouTube");
    expect(mismatch.ok).toBe(false);
    expect(mismatch.code).toBe("PLATFORM_MISMATCH");

    const genericHome = detectAndValidateDestination("https://youtube.com/", "YouTube");
    expect(genericHome.ok).toBe(false);
    expect(genericHome.code).toBe("GENERIC_PLATFORM_HOMEPAGE");

    const forbiddenPost = detectAndValidateDestination("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "Website");
    expect(forbiddenPost.ok).toBe(false);
    expect(forbiddenPost.code).toBe("FORBIDDEN_PLATFORM_PATH");

    const paymentLink = detectAndValidateDestination("https://buy.stripe.com/test_1234", "Website");
    expect(paymentLink.ok).toBe(false);
    expect(paymentLink.code).toBe("PAYMENT_LINK_FORBIDDEN");
  });

  it("allows public Telegram/WhatsApp channels but rejects private invites and personal chats", () => {
    const tgPublic = detectAndValidateDestination("https://t.me/sapcodupdates", "Telegram");
    expect(tgPublic.ok).toBe(true);
    expect(tgPublic.requiresManualReview).toBe(true);

    const tgPrivate = detectAndValidateDestination("https://t.me/+AbCdEf123456", "Telegram");
    expect(tgPrivate.ok).toBe(false);
    expect(tgPrivate.code).toBe("PRIVATE_INVITE_FORBIDDEN");

    const waPublic = detectAndValidateDestination("https://whatsapp.com/channel/0029VaAbCdEfGhIj", "WhatsApp Channels");
    expect(waPublic.ok).toBe(true);

    const waPersonal = detectAndValidateDestination("https://wa.me/919999999999", "WhatsApp Channels");
    expect(waPersonal.ok).toBe(false);
    expect(waPersonal.code).toBe("PRIVATE_INVITE_FORBIDDEN");

    const waGroup = detectAndValidateDestination("https://chat.whatsapp.com/InviteHash123", "WhatsApp Channels");
    expect(waGroup.ok).toBe(false);
    expect(waGroup.code).toBe("PRIVATE_INVITE_FORBIDDEN");
  });

  it("distinguishes independently controlled tenants on shared hosts and rejects bare root", () => {
    const bare = detectAndValidateDestination("https://github.io/", "Website");
    expect(bare.ok).toBe(false);
    const t1 = detectAndValidateDestination("https://alice.github.io/", "Website");
    const t2 = detectAndValidateDestination("https://bob.github.io/", "Website");
    expect(t1.ok && t2.ok).toBe(true);
    expect(t1.canonicalLockKey).not.toBe(t2.canonicalLockKey);
  });

  it("blocks private, loopback, link-local, metadata and IPv4-mapped IPv6 targets", async () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.1", "172.16.0.1", "169.254.169.254", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1"]) {
      expect(isBlockedIpAddress(ip)).toBe(true);
    }
    expect(isBlockedIpAddress("93.184.216.34")).toBe(false);

    const ssrf = await safePublicHttpsFetch("https://evil.test/redirect", {
      dnsLookup: async () => [{ address: "169.254.169.254" }],
    });
    expect(ssrf.ok).toBe(false);
    expect(ssrf.error).toMatch(/blocked private/i);
  });

  it("enforces verification challenge binding to owner, destination, token and expiry", () => {
    const ch = createVerificationChallenge({
      ownerId: "user-1",
      canonicalLockKey: "web:acme.org",
      method: "DNS_TXT",
      ttlHours: 1,
      now: new Date("2026-12-26T00:00:00Z"),
    });
    expect(ch.token.startsWith("degepe-verify=")).toBe(true);
    expect(verifyChallengeBinding(ch, { ownerId: "user-1", canonicalLockKey: "web:acme.org", token: ch.token, now: new Date("2026-12-26T00:30:00Z") }).ok).toBe(true);
    expect(verifyChallengeBinding(ch, { ownerId: "user-2", canonicalLockKey: "web:acme.org", token: ch.token, now: new Date("2026-12-26T00:30:00Z") }).ok).toBe(false);
    expect(verifyChallengeBinding(ch, { ownerId: "user-1", canonicalLockKey: "web:other.org", token: ch.token, now: new Date("2026-12-26T00:30:00Z") }).ok).toBe(false);
    expect(verifyChallengeBinding(ch, { ownerId: "user-1", canonicalLockKey: "web:acme.org", token: ch.token, now: new Date("2026-12-26T02:00:00Z") }).ok).toBe(false);
  });

  it("routes unverified, unreachable scanner, unexpected redirect, prohibited, and restricted cases properly", () => {
    // Missing ownership -> VERIFY_REQUIRED
    const unverified = evaluateContentPolicy({
      contentVersion: "v1",
      destinationUrl: "https://youtube.com/@cleancreator",
      ownerId: "u1",
      ownershipVerified: false,
      targetCountries: ["US"],
      title: "Clean Tech Channel",
      description: "Weekly educational software tutorials and open-source guides.",
    });
    expect(unverified.overallStatus).toBe("VERIFY_REQUIRED");
    expect(unverified.canPurchaseSponsored).toBe(false);

    // Inaccessible scanner -> PENDING_REVIEW (never inferred safe!)
    const scannerDown = evaluateContentPolicy({
      contentVersion: "v1",
      destinationUrl: "https://youtube.com/@cleancreator",
      ownerId: "u1",
      ownershipVerified: true,
      targetCountries: ["US"],
      title: "Clean Tech Channel",
      description: "Weekly educational software tutorials and open-source guides.",
      scannerResult: { reachable: false, threatIntelFlag: "UNKNOWN" },
    });
    expect(scannerDown.overallStatus).toBe("PENDING_REVIEW");
    expect(scannerDown.canPurchaseSponsored).toBe(false);

    // Unexpected redirect -> PENDING_REVIEW
    const redirect = evaluateContentPolicy({
      contentVersion: "v1",
      destinationUrl: "https://acme.org",
      ownerId: "u1",
      ownershipVerified: true,
      targetCountries: ["US"],
      title: "Acme Official Site",
      description: "Official website for Acme productivity tools.",
      scannerResult: { reachable: true, finalUrl: "https://shady-other.xyz/offer", threatIntelFlag: "CLEAN" },
    });
    expect(redirect.overallStatus).toBe("PENDING_REVIEW");
    expect(redirect.reasonCodes).toContain("UNEXPECTED_REDIRECT_DOMAIN");

    // Prohibited fake engagement -> REJECTED
    const banned = evaluateContentPolicy({
      contentVersion: "v1",
      destinationUrl: "https://youtube.com/@spammer",
      ownerId: "u1",
      ownershipVerified: true,
      targetCountries: ["US"],
      title: "Buy followers fast",
      description: "We sell bot views and guaranteed 10k followers overnight.",
      scannerResult: { reachable: true, threatIntelFlag: "CLEAN" },
    });
    expect(banned.overallStatus).toBe("REJECTED");

    // Regulated crypto -> RESTRICTED_REVIEW with market blocks
    const restricted = evaluateContentPolicy({
      contentVersion: "v1",
      destinationUrl: "https://youtube.com/@cryptolab",
      ownerId: "u1",
      ownershipVerified: true,
      targetCountries: ["US", "GB"],
      title: "Crypto Token Sale Review",
      description: "In-depth analysis of new crypto token sale and leverage trading platforms.",
      scannerResult: { reachable: true, threatIntelFlag: "CLEAN" },
    });
    expect(restricted.overallStatus).toBe("RESTRICTED_REVIEW");
    expect(restricted.blockedMarkets).toContain("GB");

    // Approved on Degepe -> external ad prechecks stay ADVISORY (never APPROVED)
    const ok = evaluateContentPolicy({
      contentVersion: "v1",
      destinationUrl: "https://youtube.com/@cleancreator",
      ownerId: "u1",
      ownershipVerified: true,
      targetCountries: ["US", "IN"],
      title: "Clean Tech Channel",
      description: "Weekly educational software tutorials and open-source guides.",
      scannerResult: { reachable: true, threatIntelFlag: "CLEAN" },
    });
    expect(ok.overallStatus).toBe("APPROVED");
    expect(ok.canPurchaseSponsored).toBe(true);
    expect(ok.surfaces.googleAdsPrecheck.advisoryOnly).toBe(true);
    expect(ok.surfaces.googleAdsPrecheck.status).not.toBe("APPROVED");
    expect(ok.surfaces.metaAdsPrecheck.advisoryOnly).toBe(true);
    expect(ok.surfaces.metaAdsPrecheck.status).not.toBe("APPROVED");

    // Post-approval content change invalidates approval
    expect(
      isApprovalBoundToVersion(
        { status: "APPROVED", contentVersion: "v1", policyVersion: ACTIVE_POLICY_RULESET.version, nextCheckAt: ok.nextCheckAt },
        "v2",
        ACTIVE_POLICY_RULESET.version
      ).valid
    ).toBe(false);

    // Policy diff helper
    const nextRules = {
      ...ACTIVE_POLICY_RULESET,
      version: "2027.01.01-v2",
      excludedTerms: [...ACTIVE_POLICY_RULESET.excludedTerms, { code: "NEW_RULE", pattern: /badterm/i, category: "Test" }],
    };
    const diff = diffPolicyRuleSets(ACTIVE_POLICY_RULESET, nextRules);
    expect(diff.addedExcludedCodes).toContain("NEW_RULE");
  });

  it("enforces delegation scope, spend limits, expiry and revocation immediately", () => {
    const del = {
      id: "del-1",
      listingId: "lst-1",
      ownerId: "creator-1",
      delegateOrgId: "agency-1",
      scopes: ["PROFILE_DISPLAY", "SPENDING"] as Array<"PROFILE_DISPLAY" | "SPENDING">,
      spendLimitUsdCents: 5000,
      expiresAt: "2027-01-01T00:00:00Z",
      revokedAt: null as string | null,
      grantedAt: "2026-12-01T00:00:00Z",
    };
    expect(isDelegationAuthorized(del, "SPENDING", { amountUsdCents: 4000, now: new Date("2026-12-26T00:00:00Z") }).authorized).toBe(true);
    expect(isDelegationAuthorized(del, "SPENDING", { amountUsdCents: 6000, now: new Date("2026-12-26T00:00:00Z") }).authorized).toBe(false);
    del.revokedAt = "2026-12-26T00:01:00Z";
    expect(isDelegationAuthorized(del, "PROFILE_DISPLAY", { now: new Date("2026-12-26T00:02:00Z") }).authorized).toBe(false);
  });
});
