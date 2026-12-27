import { describe, it, expect } from "vitest";
import {
  normalizeSocialUrlForLock,
  generateBioVerificationCode,
  findDuplicateListingByUrl,
  detectOwnershipTarget,
  getVerificationMethodLabel,
} from "@/services/ownership";
import { INITIAL_CATEGORIES } from "@/data/catalog";

describe("Ownership Verification & Duplicate URL Lock", () => {
  it("normalizes www, mobile subdomains, trailing slashes, and tracking params identically", () => {
    const a = normalizeSocialUrlForLock("https://www.instagram.com/talkifer2.0/?igsh=xyz123");
    const b = normalizeSocialUrlForLock("http://m.instagram.com/Talkifer2.0");
    const c = normalizeSocialUrlForLock("https://instagram.com/talkifer2.0/?utm_source=ig");
    expect(a).toBe("instagram.com/talkifer2.0");
    expect(b).toBe("instagram.com/talkifer2.0");
    expect(c).toBe("instagram.com/talkifer2.0");
  });

  it("generates deterministic readable CR-XXXXX bio codes", () => {
    const code1 = generateBioVerificationCode("instagram.com/talkifer2.0");
    const code2 = generateBioVerificationCode("instagram.com/talkifer2.0");
    expect(code1).toMatch(/^CR-\d{5}$/);
    expect(code1).toBe(code2);
  });

  it("detects already-claimed duplicate URLs while allowing self-exclusion", () => {
    const listings = [
      { id: "l-1", displayName: "Talkifer", publicUrl: "https://www.instagram.com/talkifer2.0/" },
      { id: "l-2", displayName: "NovaPulse", publicUrl: "https://youtube.com/@novapulse" },
    ];
    expect(findDuplicateListingByUrl(listings, "https://instagram.com/talkifer2.0?ref=abc")?.id).toBe("l-1");
    expect(findDuplicateListingByUrl(listings, "https://instagram.com/talkifer2.0", "l-1")).toBeNull();
    expect(findDuplicateListingByUrl(listings, "https://instagram.com/someoneelse")).toBeNull();
  });

  it("includes Website category in catalog", () => {
    const websiteCat = INITIAL_CATEGORIES.find((c) => c.slug === "website");
    expect(websiteCat).toBeDefined();
    expect(websiteCat?.name).toBe("Website");
  });

  it("auto-detects social platforms vs custom websites with tailored verification methods", () => {
    const yt = detectOwnershipTarget("https://www.youtube.com/@novapulseai");
    expect(yt.targetType).toBe("SOCIAL");
    expect(yt.platform).toBe("YouTube");
    expect(yt.categorySlug).toBe("youtube");
    expect(yt.handle).toBe("@novapulseai");
    expect(yt.methods[0]?.id).toBe("BIO_CODE");

    const gh = detectOwnershipTarget("https://github.com/octocat");
    expect(gh.targetType).toBe("SOCIAL");
    expect(gh.platform).toBe("GitHub");
    expect(gh.supportsDirectApi).toBe(true);
    expect(gh.methods[0]?.id).toBe("GITHUB_BIO");

    const site = detectOwnershipTarget("https://www.acme.dev/pricing?utm_source=x");
    expect(site.targetType).toBe("WEBSITE");
    expect(site.platform).toBe("Website");
    expect(site.categorySlug).toBe("website");
    expect(site.domain).toBe("acme.dev");
    expect(site.supportsAutoFavicon).toBe(true);
    expect(site.methods.map((m) => m.id)).toEqual(["DNS_TXT", "META_TAG", "WELL_KNOWN_FILE"]);
    expect(site.methods[0]?.copyValue).toContain("degepe-site-verification=");
    expect(getVerificationMethodLabel("DNS_TXT")).toBe("DNS TXT Verified");
    expect(getVerificationMethodLabel("META_TAG")).toBe("Meta Tag Verified");
    expect(getVerificationMethodLabel("WELL_KNOWN_FILE")).toBe("File Verified");
  });
});
