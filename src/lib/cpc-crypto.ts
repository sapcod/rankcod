import crypto from "node:crypto";

export interface SignedClickTokenPayload {
  cid: string; // campaignId
  lid: string; // listingId
  iat: number; // issued at ms
  exp: number; // expires at ms
  nonce: string;
}

const DEFAULT_TOKEN_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getSecret(override?: string): string {
  if (override) return override;
  const envSecret = process.env.CPC_SIGNING_SECRET?.trim();
  if (envSecret) return envSecret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CPC_SIGNING_SECRET must be set in production.");
  }
  return "dev-only-cpc-hmac-secret-change-in-prod";
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

/**
 * Creates a short-lived HMAC-SHA256 signed click token for server-authoritative CPC billing.
 */
export function signClickToken(
  params: { campaignId: string; listingId: string; ttlMs?: number; nowMs?: number },
  secretOverride?: string
): string {
  const now = params.nowMs ?? Date.now();
  const payload: SignedClickTokenPayload = {
    cid: params.campaignId,
    lid: params.listingId,
    iat: now,
    exp: now + (params.ttlMs ?? DEFAULT_TOKEN_TTL_MS),
    nonce: crypto.randomBytes(6).toString("hex"),
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", getSecret(secretOverride))
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

/**
 * Verifies signature using timing-safe comparison and checks expiry.
 */
export function verifyClickToken(
  token: string,
  options?: { nowMs?: number; secret?: string }
): { valid: boolean; expired: boolean; payload?: SignedClickTokenPayload } {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { valid: false, expired: false };
  }
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false, expired: false };
  const [body, sig] = parts;
  if (!body || !sig) return { valid: false, expired: false };

  const expectedSig = crypto
    .createHmac("sha256", getSecret(options?.secret))
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) {
    return { valid: false, expired: false };
  }
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, expired: false };
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as SignedClickTokenPayload;
    if (!parsed.cid || !parsed.lid || typeof parsed.exp !== "number") {
      return { valid: false, expired: false };
    }
    const now = options?.nowMs ?? Date.now();
    if (now > parsed.exp) {
      return { valid: true, expired: true, payload: parsed };
    }
    return { valid: true, expired: false, payload: parsed };
  } catch {
    return { valid: false, expired: false };
  }
}
