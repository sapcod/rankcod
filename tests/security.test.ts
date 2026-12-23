import { describe, it, expect } from "vitest";
import { validateAndNormalizePublicUrl } from "@/lib/url-security";
import { checkRateLimit } from "@/lib/rate-limit";

describe("URL Security & Rate Limiting", () => {
  it("blocks localhost and private IPs (SSRF protection)", () => {
    expect(validateAndNormalizePublicUrl("http://localhost:3000/admin").valid).toBe(false);
    expect(validateAndNormalizePublicUrl("http://127.0.0.1/secret").valid).toBe(false);
    expect(validateAndNormalizePublicUrl("http://192.168.1.1/").valid).toBe(false);
  });

  it("blocks URL shorteners and enforces official platform domain", () => {
    expect(validateAndNormalizePublicUrl("https://bit.ly/abc").valid).toBe(false);
    expect(
      validateAndNormalizePublicUrl("https://evil.com/@creator", {
        expectedDomain: "youtube.com",
      }).valid
    ).toBe(false);
    const ok = validateAndNormalizePublicUrl("https://www.youtube.com/@creator/?utm_source=x", {
      expectedDomain: "youtube.com",
    });
    expect(ok.valid).toBe(true);
    expect(ok.normalizedUrl).toBe("https://youtube.com/@creator");
  });

  it("enforces sliding-window rate limits", () => {
    const key = `test-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });
});
