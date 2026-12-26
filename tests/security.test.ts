import { describe, it, expect } from "vitest";
import { validateAndNormalizePublicUrl } from "@/lib/url-security";
import { checkRateLimit } from "@/lib/rate-limit";
import { createSignedSessionToken, verifySignedSessionToken } from "@/lib/signed-session";
import { isEmptyObjectValue } from "@/lib/mysql-state";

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

  it("issues, verifies, rejects tampered and expired HMAC-signed session tokens", () => {
    const token = createSignedSessionToken({ email: "admin@degepe.com", displayName: "Admin", role: "ADMIN" }, 60);
    const verified = verifySignedSessionToken(token);
    expect(verified?.email).toBe("admin@degepe.com");
    expect(verified?.role).toBe("ADMIN");

    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifySignedSessionToken(tampered)).toBeNull();

    const expired = createSignedSessionToken({ email: "admin@degepe.com", displayName: "Admin", role: "ADMIN" }, -5);
    expect(verifySignedSessionToken(expired)).toBeNull();
  });

  it("refuses empty object state snapshots from corrupting persistent MySQL state", () => {
    expect(isEmptyObjectValue({})).toBe(true);
    expect(isEmptyObjectValue({ listings: [] })).toBe(false);
    expect(isEmptyObjectValue(null)).toBe(false);
    expect(isEmptyObjectValue([])).toBe(false);
  });
});
