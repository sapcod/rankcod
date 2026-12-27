import crypto from "node:crypto";

/**
 * Server-only HMAC helpers for signed download tokens & payment webhooks.
 * Never import this module from client components.
 */
export function createSignedDownloadToken(
  payload: { entitlementId: string; offerId: string; buyerEmail: string; expMs: number },
  secret: string
): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySignedDownloadToken(
  token: string,
  secret: string,
  nowMs = Date.now()
): { valid: boolean; payload?: { entitlementId: string; offerId: string; buyerEmail: string; expMs: number }; reason?: string } {
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false, reason: "Malformed token." };
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "Invalid download signature." };
  }
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as {
      entitlementId: string;
      offerId: string;
      buyerEmail: string;
      expMs: number;
    };
    if (!payload.expMs || nowMs > payload.expMs) {
      return { valid: false, reason: "Download link expired. Reissue from My Purchases." };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: "Invalid token payload." };
  }
}

export function verifyRawWebhookHmac(rawBody: string, signatureHex: string | null, secret: string): boolean {
  if (!signatureHex || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected, "hex");
  let b: Buffer;
  try {
    b = Buffer.from(signatureHex.trim(), "hex");
  } catch {
    return false;
  }
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
