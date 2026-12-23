import { describe, it, expect } from "vitest";
import {
  normalizeSocialUrlForLock,
  generateBioVerificationCode,
  findDuplicateListingByUrl,
} from "@/services/ownership";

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
});
