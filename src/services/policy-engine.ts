import { detectAndValidateDestination } from "@/services/destination-registry";

/**
 * Versioned Pre-Payment Policy Engine
 *
 * Implements the 7-step decision sequence with 4 separate surface outcomes:
 *  - degepePublic (organic public directory / search visibility)
 *  - degepeSponsored (paid leaderboard, CPC, display banners)
 *  - googleAdsPrecheck (ADVISORY ONLY — never "Google Approved")
 *  - metaAdsPrecheck (ADVISORY ONLY — never "Meta Approved")
 */

export type PolicyDecisionStatus =
  | "APPROVED"
  | "FIX_REQUIRED"
  | "VERIFY_REQUIRED"
  | "PENDING_REVIEW"
  | "RESTRICTED_REVIEW"
  | "REJECTED";

export interface PolicySourceRef {
  id: string;
  name: string;
  url: string;
  section: string;
  market: string;
  surface: "degepePublic" | "degepeSponsored" | "googleAdsPrecheck" | "metaAdsPrecheck";
  effectiveDate?: string;
  retrievedAt: string;
  reviewer: string;
}

export interface PolicyRuleSet {
  version: string;
  active: boolean;
  previousVersion?: string;
  createdAt: string;
  sources: PolicySourceRef[];
  excludedTerms: Array<{ code: string; pattern: RegExp; category: string; specialistReport?: boolean }>;
  restrictedCategories: Array<{
    code: string;
    keywords: string[];
    restrictedMarkets?: string[];
    requiresAgeGate?: boolean;
    requiresAuthorization: string;
  }>;
}

export const POLICY_SOURCES_V1: PolicySourceRef[] = [
  {
    id: "google-ads-overview",
    name: "Google Ads Policies — Overview",
    url: "https://support.google.com/adspolicy/answer/6008942?hl=en",
    section: "Prohibited content, prohibited practices, restricted content & features",
    market: "GLOBAL",
    surface: "googleAdsPrecheck",
    retrievedAt: "2026-12-26",
    reviewer: "SapCod Engineering (Legal review pending)",
  },
  {
    id: "google-ads-destination",
    name: "Google Ads — Destination Requirements",
    url: "https://support.google.com/adspolicy/answer/6368661",
    section: "Destination working, no cloaking, matching domain, no malware",
    market: "GLOBAL",
    surface: "googleAdsPrecheck",
    retrievedAt: "2026-12-26",
    reviewer: "SapCod Engineering (Legal review pending)",
  },
  {
    id: "meta-ad-standards",
    name: "Meta Advertising Standards",
    url: "https://transparency.meta.com/policies/ad-standards/",
    section: "Prohibited/restricted ads, misleading claims, regulated goods",
    market: "GLOBAL",
    surface: "metaAdsPrecheck",
    retrievedAt: "2026-12-26",
    reviewer: "SapCod Engineering (Legal review pending)",
  },
  {
    id: "meta-community-standards",
    name: "Meta Community Standards",
    url: "https://transparency.meta.com/policies/community-standards/",
    section: "Safety, exploitation, violent hate, authenticity, impersonation",
    market: "GLOBAL",
    surface: "metaAdsPrecheck",
    retrievedAt: "2026-12-26",
    reviewer: "SapCod Engineering (Legal review pending)",
  },
  {
    id: "meta-best-practices",
    name: "Meta Advertising Standards Best Practices",
    url: "https://en-gb.facebook.com/business/learn/lessons/advertising-standards-best-practices",
    section: "Creative clarity, transparent offers, honest claims",
    market: "GLOBAL",
    surface: "metaAdsPrecheck",
    retrievedAt: "2026-12-26",
    reviewer: "SapCod Engineering (Legal review pending)",
  },
];

export const ACTIVE_POLICY_RULESET: PolicyRuleSet = {
  version: "2026.12.26-v1",
  active: true,
  createdAt: "2026-12-26T00:00:00Z",
  sources: POLICY_SOURCES_V1,
  excludedTerms: [
    { code: "MALWARE_PHISHING", pattern: /\b(phishing kit|credential harvester|trojan download|ransomware)\b/i, category: "Security" },
    { code: "FAKE_ENGAGEMENT", pattern: /\b(buy followers|buy likes|sell bot views|guaranteed 10k followers|fake engagement)\b/i, category: "Integrity" },
    { code: "DECEPTIVE_RETURNS", pattern: /\b(guaranteed 100% return|double your money overnight|risk-free 500% profit)\b/i, category: "Fraud" },
    { code: "COUNTERFEIT_GOODS", pattern: /\b(1:1 replica luxury|fake passport|counterfeit currency)\b/i, category: "IllegalGoods" },
    { code: "CLOAKING_PRACTICE", pattern: /\b(cloaked redirect|bypass ad review)\b/i, category: "Circumvention" },
    { code: "EXPLOITATION_SPECIALIST", pattern: /\b(csam|child sexual exploitation)\b/i, category: "SpecialistSafety", specialistReport: true },
    { code: "VIOLENT_HATE", pattern: /\b(incite violence against|exterminate group)\b/i, category: "Safety" },
    { code: "ADULT_EXPLOITATIVE", pattern: /\b(explicit escort service|unconsented intimate)\b/i, category: "Adult" },
  ],
  restrictedCategories: [
    {
      code: "REGULATED_FINANCE_CRYPTO",
      keywords: ["crypto", "token sale", "ico", "forex", "binary options", "leverage trading", "loan", "investment advisory"],
      restrictedMarkets: ["GB", "IN", "US", "SG"],
      requiresAuthorization: "Financial promotion license or disclaimer verification required per target market.",
    },
    {
      code: "MEDICAL_HEALTH_CLAIMS",
      keywords: ["cure cancer", "miracle pill", "prescription", "weight loss drug", "clinical cure"],
      requiresAuthorization: "Substantiated health claim & licensed practitioner check required.",
    },
    {
      code: "ALCOHOL",
      keywords: ["whisky", "vodka", "beer brand", "wine club", "liquor"],
      restrictedMarkets: ["IN", "SA", "AE"],
      requiresAgeGate: true,
      requiresAuthorization: "Regional alcohol marketing compliance & age gate required.",
    },
    {
      code: "GAMBLING",
      keywords: ["casino", "sports betting", "online slots", "roulette", "real money rummy"],
      restrictedMarkets: ["IN", "US", "CN", "AE"],
      requiresAgeGate: true,
      requiresAuthorization: "Jurisdictional gambling operator license required.",
    },
    {
      code: "DATING_AGE_SENSITIVE",
      keywords: ["dating app", "singles near you", "adult chat"],
      requiresAgeGate: true,
      requiresAuthorization: "Age gate & regional policy clearance required.",
    },
    {
      code: "POLITICAL_ADS",
      keywords: ["vote for", "election campaign", "political party", "ballot measure"],
      requiresAuthorization: "Advertiser identity verification & Paid-for-by disclosure required.",
    },
  ],
};

export interface PolicyEvaluationInput {
  contentVersion: string;
  destinationUrl: string;
  selectedPlatform?: string | null;
  ownerId: string;
  ownershipVerified: boolean;
  targetCountries: string[];
  title: string;
  description: string;
  declaredBusinessType?: string;
  logoSafe?: boolean;
  scannerResult?: {
    reachable: boolean;
    finalUrl?: string;
    httpStatus?: number;
    threatIntelFlag?: "CLEAN" | "MALWARE" | "PHISHING" | "UNKNOWN";
    translationAmbiguous?: boolean;
    modelUncertain?: boolean;
    apiBlocked?: boolean;
  };
}

export interface SurfaceDecision {
  surface: "degepePublic" | "degepeSponsored" | "googleAdsPrecheck" | "metaAdsPrecheck";
  advisoryOnly: boolean;
  label: string;
  status: PolicyDecisionStatus;
  reasonCodes: string[];
  allowedMarkets: string[];
  blockedMarkets: string[];
  requiresAgeGate?: boolean;
  remediation: string[];
}

export interface PolicyEvaluationResult {
  policyVersion: string;
  contentVersion: string;
  checkedAt: string;
  nextCheckAt: string;
  canPurchaseSponsored: boolean;
  canPublishPublic: boolean;
  evidenceRef: string;
  overallStatus: PolicyDecisionStatus;
  reasonCodes: string[];
  allowedMarkets: string[];
  blockedMarkets: string[];
  remediation: string[];
  requiresSpecialistReporting: boolean;
  surfaces: {
    degepePublic: SurfaceDecision;
    degepeSponsored: SurfaceDecision;
    googleAdsPrecheck: SurfaceDecision;
    metaAdsPrecheck: SurfaceDecision;
  };
}

function makeEvidenceRef(contentVersion: string, policyVersion: string): string {
  return `ev_${policyVersion.replace(/[^a-z0-9]/gi, "")}_${contentVersion.replace(/[^a-z0-9]/gi, "")}`;
}

/**
 * Evaluates a listing/campaign strictly BEFORE checkout or publication.
 * Always binds approval to the exact `contentVersion`.
 */
export function evaluateContentPolicy(
  input: PolicyEvaluationInput,
  rules: PolicyRuleSet = ACTIVE_POLICY_RULESET,
  now: Date = new Date()
): PolicyEvaluationResult {
  const checkedAt = now.toISOString();
  const nextCheckAt = new Date(now.getTime() + 7 * 24 * 3600 * 1000).toISOString();
  const evidenceRef = makeEvidenceRef(input.contentVersion, rules.version);
  const targetCountries = input.targetCountries.length > 0 ? input.targetCountries.map((c) => c.toUpperCase()) : ["GLOBAL"];

  const reasonCodes: string[] = [];
  const remediation: string[] = [];
  let requiresSpecialistReporting = false;

  // Step 1: Validate destination & basic editable fields
  const dest = detectAndValidateDestination(input.destinationUrl, input.selectedPlatform);
  if (!dest.ok) {
    reasonCodes.push(`DEST_${dest.code}`);
    remediation.push(dest.message);
    return buildUniformResult({
      rules,
      input,
      checkedAt,
      nextCheckAt,
      evidenceRef,
      status: "FIX_REQUIRED",
      reasonCodes,
      allowedMarkets: [],
      blockedMarkets: targetCountries,
      remediation,
      requiresSpecialistReporting: false,
    });
  }

  if (!input.title.trim() || input.title.trim().length < 5) {
    reasonCodes.push("COPY_TITLE_TOO_SHORT");
    remediation.push("Provide a clear descriptive title (at least 5 characters).");
  }
  if (!input.description.trim() || input.description.trim().length < 15) {
    reasonCodes.push("COPY_DESCRIPTION_TOO_SHORT");
    remediation.push("Provide an honest description (at least 15 characters).");
  }
  if (input.logoSafe === false) {
    reasonCodes.push("LOGO_INVALID");
    remediation.push("Upload a safe raster logo (PNG, JPEG, WebP, or AVIF; active SVG rejected).");
  }

  if (reasonCodes.length > 0) {
    return buildUniformResult({
      rules,
      input,
      checkedAt,
      nextCheckAt,
      evidenceRef,
      status: "FIX_REQUIRED",
      reasonCodes,
      allowedMarkets: [],
      blockedMarkets: targetCountries,
      remediation,
      requiresSpecialistReporting: false,
    });
  }

  // Ownership check -> VERIFY_REQUIRED
  if (!input.ownershipVerified) {
    return buildUniformResult({
      rules,
      input,
      checkedAt,
      nextCheckAt,
      evidenceRef,
      status: "VERIFY_REQUIRED",
      reasonCodes: ["OWNERSHIP_UNVERIFIED"],
      allowedMarkets: [],
      blockedMarkets: targetCountries,
      remediation: ["Verify destination ownership via OAuth, bio challenge, DNS TXT, HTTPS file, or meta tag before payment."],
      requiresSpecialistReporting: false,
    });
  }

  // Step 2 & 3: Check scanner / threat intelligence / redirect integrity / uncertainty
  const scan = input.scannerResult;
  if (scan) {
    if (scan.threatIntelFlag === "PHISHING" || scan.threatIntelFlag === "MALWARE") {
      return buildUniformResult({
        rules,
        input,
        checkedAt,
        nextCheckAt,
        evidenceRef,
        status: "REJECTED",
        reasonCodes: [`THREAT_${scan.threatIntelFlag}`],
        allowedMarkets: [],
        blockedMarkets: targetCountries,
        remediation: ["Destination flagged by threat intelligence. Remove malicious content and submit an appeal."],
        requiresSpecialistReporting: false,
      });
    }

    if (scan.finalUrl && dest.canonicalUrl) {
      try {
        const expectedHost = new URL(dest.canonicalUrl).hostname.replace(/^www\./, "").toLowerCase();
        const actualHost = new URL(scan.finalUrl).hostname.replace(/^www\./, "").toLowerCase();
        if (expectedHost !== actualHost && !actualHost.endsWith(`.${expectedHost}`)) {
          reasonCodes.push("UNEXPECTED_REDIRECT_DOMAIN");
          remediation.push(`Destination redirects to a different domain (${actualHost}). Update to the final canonical URL or request review.`);
        }
      } catch {
        reasonCodes.push("INVALID_REDIRECT_TARGET");
      }
    }

    if (
      !scan.reachable ||
      scan.threatIntelFlag === "UNKNOWN" ||
      scan.translationAmbiguous ||
      scan.modelUncertain ||
      scan.apiBlocked
    ) {
      if (!scan.reachable) reasonCodes.push("DESTINATION_UNREACHABLE");
      if (scan.threatIntelFlag === "UNKNOWN") reasonCodes.push("SCANNER_UNAVAILABLE");
      if (scan.translationAmbiguous) reasonCodes.push("TRANSLATION_AMBIGUOUS");
      if (scan.modelUncertain) reasonCodes.push("MODEL_UNCERTAIN");
      if (scan.apiBlocked) reasonCodes.push("API_BLOCKED");
      remediation.push("Automated verification could not confirm safety. Routed to human review (never inferred safe).");
      return buildUniformResult({
        rules,
        input,
        checkedAt,
        nextCheckAt,
        evidenceRef,
        status: "PENDING_REVIEW",
        reasonCodes,
        allowedMarkets: [],
        blockedMarkets: targetCountries,
        remediation,
        requiresSpecialistReporting: false,
      });
    }
  }

  // Step 4: Default Degepe exclusions (treat page/copy text strictly as untrusted data)
  const textCorpus = `${input.title} ${input.description} ${input.declaredBusinessType ?? ""}`.toLowerCase();
  for (const rule of rules.excludedTerms) {
    if (rule.pattern.test(textCorpus)) {
      reasonCodes.push(rule.code);
      if (rule.specialistReport) {
        requiresSpecialistReporting = true;
        remediation.push("Escalated to specialist Trust & Safety procedure. Do not attach raw material to tickets.");
      } else {
        remediation.push(`Content matched prohibited category (${rule.category}). Remove violating claims or submit an appeal.`);
      }
      return buildUniformResult({
        rules,
        input,
        checkedAt,
        nextCheckAt,
        evidenceRef,
        status: "REJECTED",
        reasonCodes,
        allowedMarkets: [],
        blockedMarkets: targetCountries,
        remediation,
        requiresSpecialistReporting,
      });
    }
  }

  // Unexpected redirect triggers review (not silent pass)
  if (reasonCodes.includes("UNEXPECTED_REDIRECT_DOMAIN") || reasonCodes.includes("INVALID_REDIRECT_TARGET")) {
    return buildUniformResult({
      rules,
      input,
      checkedAt,
      nextCheckAt,
      evidenceRef,
      status: "PENDING_REVIEW",
      reasonCodes,
      allowedMarkets: [],
      blockedMarkets: targetCountries,
      remediation,
      requiresSpecialistReporting: false,
    });
  }

  // Step 5: Regulated categories — separate Degepe public vs sponsored vs external ad prechecks
  const restrictedHits = rules.restrictedCategories.filter((rc) =>
    rc.keywords.some((kw) => textCorpus.includes(kw.toLowerCase()))
  );

  if (restrictedHits.length > 0) {
    const blockedMarkets = Array.from(
      new Set(
        restrictedHits.flatMap((h) => (h.restrictedMarkets ?? []).filter((m) => targetCountries.includes("GLOBAL") || targetCountries.includes(m)))
      )
    );
    const allowedMarkets = targetCountries.includes("GLOBAL")
      ? ["MARKETS_PENDING_AUTHORIZATION"]
      : targetCountries.filter((c) => !blockedMarkets.includes(c));
    const codes = restrictedHits.map((h) => h.code);
    const rem = restrictedHits.map((h) => h.requiresAuthorization);
    const requiresAgeGate = restrictedHits.some((h) => h.requiresAgeGate);

    return {
      policyVersion: rules.version,
      contentVersion: input.contentVersion,
      checkedAt,
      nextCheckAt: new Date(now.getTime() + 48 * 3600 * 1000).toISOString(),
      canPurchaseSponsored: false,
      canPublishPublic: false,
      evidenceRef,
      overallStatus: "RESTRICTED_REVIEW",
      reasonCodes: codes,
      allowedMarkets,
      blockedMarkets,
      remediation: rem,
      requiresSpecialistReporting: false,
      surfaces: {
        degepePublic: {
          surface: "degepePublic",
          advisoryOnly: false,
          label: "Degepe Public Directory",
          status: "RESTRICTED_REVIEW",
          reasonCodes: codes,
          allowedMarkets,
          blockedMarkets,
          requiresAgeGate,
          remediation: rem,
        },
        degepeSponsored: {
          surface: "degepeSponsored",
          advisoryOnly: false,
          label: "Degepe Sponsored Placement",
          status: "RESTRICTED_REVIEW",
          reasonCodes: codes,
          allowedMarkets,
          blockedMarkets,
          requiresAgeGate,
          remediation: [...rem, "Sponsored placement disabled until regional authorization and age gates are verified."],
        },
        googleAdsPrecheck: {
          surface: "googleAdsPrecheck",
          advisoryOnly: true,
          label: "Google Ads Precheck (Advisory)",
          status: "RESTRICTED_REVIEW",
          reasonCodes: codes,
          allowedMarkets,
          blockedMarkets,
          requiresAgeGate,
          remediation: ["Advisory only — check Google Ads restricted-content certification before running third-party ads."],
        },
        metaAdsPrecheck: {
          surface: "metaAdsPrecheck",
          advisoryOnly: true,
          label: "Meta Ads Precheck (Advisory)",
          status: "RESTRICTED_REVIEW",
          reasonCodes: codes,
          allowedMarkets,
          blockedMarkets,
          requiresAgeGate,
          remediation: ["Advisory only — check Meta Advertising Standards authorization before running third-party ads."],
        },
      },
    };
  }

  // If destination adapter requires manual inspection and no clean scanner result exists, route to PENDING_REVIEW
  if (dest.requiresManualReview && !scan) {
    return buildUniformResult({
      rules,
      input,
      checkedAt,
      nextCheckAt,
      evidenceRef,
      status: "PENDING_REVIEW",
      reasonCodes: ["REQUIRES_INSPECTION"],
      allowedMarkets: [],
      blockedMarkets: targetCountries,
      remediation: ["Queued for public-content & safety review before sponsorship activation."],
      requiresSpecialistReporting: false,
    });
  }

  // Approved on Degepe; external ad prechecks remain strictly ADVISORY (never "Google/Meta Approved")
  return {
    policyVersion: rules.version,
    contentVersion: input.contentVersion,
    checkedAt,
    nextCheckAt,
    canPurchaseSponsored: true,
    canPublishPublic: true,
    evidenceRef,
    overallStatus: "APPROVED",
    reasonCodes: ["ELIGIBLE"],
    allowedMarkets: targetCountries,
    blockedMarkets: [],
    remediation: [],
    requiresSpecialistReporting: false,
    surfaces: {
      degepePublic: {
        surface: "degepePublic",
        advisoryOnly: false,
        label: "Degepe Public Directory",
        status: "APPROVED",
        reasonCodes: ["ELIGIBLE"],
        allowedMarkets: targetCountries,
        blockedMarkets: [],
        remediation: [],
      },
      degepeSponsored: {
        surface: "degepeSponsored",
        advisoryOnly: false,
        label: "Degepe Sponsored Placement",
        status: "APPROVED",
        reasonCodes: ["ELIGIBLE"],
        allowedMarkets: targetCountries,
        blockedMarkets: [],
        remediation: [],
      },
      googleAdsPrecheck: {
        surface: "googleAdsPrecheck",
        advisoryOnly: true,
        label: "Google Ads Precheck (Advisory)",
        status: "PENDING_REVIEW",
        reasonCodes: ["EXTERNAL_ADVISORY_ONLY"],
        allowedMarkets: [],
        blockedMarkets: [],
        remediation: ["Advisory only — Degepe never guarantees third-party Google Ads approval."],
      },
      metaAdsPrecheck: {
        surface: "metaAdsPrecheck",
        advisoryOnly: true,
        label: "Meta Ads Precheck (Advisory)",
        status: "PENDING_REVIEW",
        reasonCodes: ["EXTERNAL_ADVISORY_ONLY"],
        allowedMarkets: [],
        blockedMarkets: [],
        remediation: ["Advisory only — Degepe never guarantees third-party Meta Ads approval."],
      },
    },
  };
}

function buildUniformResult(args: {
  rules: PolicyRuleSet;
  input: PolicyEvaluationInput;
  checkedAt: string;
  nextCheckAt: string;
  evidenceRef: string;
  status: PolicyDecisionStatus;
  reasonCodes: string[];
  allowedMarkets: string[];
  blockedMarkets: string[];
  remediation: string[];
  requiresSpecialistReporting: boolean;
}): PolicyEvaluationResult {
  const mk = (
    surface: SurfaceDecision["surface"],
    label: string,
    advisoryOnly: boolean
  ): SurfaceDecision => ({
    surface,
    advisoryOnly,
    label,
    status: args.status,
    reasonCodes: args.reasonCodes,
    allowedMarkets: args.allowedMarkets,
    blockedMarkets: args.blockedMarkets,
    remediation: args.remediation,
  });

  return {
    policyVersion: args.rules.version,
    contentVersion: args.input.contentVersion,
    checkedAt: args.checkedAt,
    nextCheckAt: args.nextCheckAt,
    canPurchaseSponsored: false,
    canPublishPublic: false,
    evidenceRef: args.evidenceRef,
    overallStatus: args.status,
    reasonCodes: args.reasonCodes,
    allowedMarkets: args.allowedMarkets,
    blockedMarkets: args.blockedMarkets,
    remediation: args.remediation,
    requiresSpecialistReporting: args.requiresSpecialistReporting,
    surfaces: {
      degepePublic: mk("degepePublic", "Degepe Public Directory", false),
      degepeSponsored: mk("degepeSponsored", "Degepe Sponsored Placement", false),
      googleAdsPrecheck: mk("googleAdsPrecheck", "Google Ads Precheck (Advisory)", true),
      metaAdsPrecheck: mk("metaAdsPrecheck", "Meta Ads Precheck (Advisory)", true),
    },
  };
}

/**
 * Checks if an existing approval is still valid for the current content version.
 * Any post-approval edit or ownership expiry invalidates sponsorship until rescanned.
 */
export function isApprovalBoundToVersion(
  approval: { status: PolicyDecisionStatus; contentVersion: string; policyVersion: string; nextCheckAt: string },
  currentContentVersion: string,
  activePolicyVersion: string,
  now: Date = new Date()
): { valid: boolean; reason?: string } {
  if (approval.status !== "APPROVED") {
    return { valid: false, reason: `Status is ${approval.status}, not APPROVED.` };
  }
  if (approval.contentVersion !== currentContentVersion) {
    return { valid: false, reason: "Content changed after approval. Rescan required." };
  }
  if (approval.policyVersion !== activePolicyVersion) {
    return { valid: false, reason: "Policy version updated. Re-evaluation required." };
  }
  if (new Date(approval.nextCheckAt).getTime() <= now.getTime()) {
    return { valid: false, reason: "Scheduled risk-based rescan is overdue." };
  }
  return { valid: true };
}

/**
 * Produces a structured diff between two policy rulesets before activation/rollback.
 */
export function diffPolicyRuleSets(prev: PolicyRuleSet, next: PolicyRuleSet): {
  fromVersion: string;
  toVersion: string;
  addedExcludedCodes: string[];
  removedExcludedCodes: string[];
  addedRestrictedCodes: string[];
  removedRestrictedCodes: string[];
  sourcesChanged: boolean;
} {
  const prevEx = new Set(prev.excludedTerms.map((t) => t.code));
  const nextEx = new Set(next.excludedTerms.map((t) => t.code));
  const prevRe = new Set(prev.restrictedCategories.map((c) => c.code));
  const nextRe = new Set(next.restrictedCategories.map((c) => c.code));
  return {
    fromVersion: prev.version,
    toVersion: next.version,
    addedExcludedCodes: [...nextEx].filter((c) => !prevEx.has(c)),
    removedExcludedCodes: [...prevEx].filter((c) => !nextEx.has(c)),
    addedRestrictedCodes: [...nextRe].filter((c) => !prevRe.has(c)),
    removedRestrictedCodes: [...prevRe].filter((c) => !nextRe.has(c)),
    sourcesChanged: JSON.stringify(prev.sources) !== JSON.stringify(next.sources),
  };
}
