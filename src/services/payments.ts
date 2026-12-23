import crypto from "crypto";

export interface FxQuoteInput {
  usdAmountCents: number;
  checkoutCurrency: string;
  exchangeRate: number; // e.g., 84.5 for 1 USD -> 84.5 INR
  rateSource: string;
  feeAmountCents?: number;
  taxRateBps?: number; // basis points, e.g. 1800 = 18% GST
  ttlSeconds?: number;
  now?: Date;
}

export interface FxQuoteOutput {
  usdAmountCents: number;
  checkoutCurrency: string;
  checkoutAmountMinor: number;
  exchangeRateSnapshot: string;
  rateSource: string;
  feeAmountCents: number;
  taxAmountCents: number;
  totalPayableUsdCents: number;
  totalPayableMinor: number;
  expiresAt: Date;
}

/**
 * Builds an authoritative checkout quote in integer minor units.
 * Uses Math.ceil so local currency rounding NEVER reduces the required
 * USD base amount or minimum $1.00 increment.
 */
export function buildCheckoutQuote(input: FxQuoteInput): FxQuoteOutput {
  if (!Number.isInteger(input.usdAmountCents) || input.usdAmountCents < 100) {
    throw new Error("Authoritative USD amount must be an integer >= 100 cents.");
  }
  if (!Number.isFinite(input.exchangeRate) || input.exchangeRate <= 0) {
    throw new Error("Exchange rate must be a positive finite number.");
  }

  const feeAmountCents = Math.max(0, Math.trunc(input.feeAmountCents ?? 0));
  const taxRateBps = Math.max(0, Math.trunc(input.taxRateBps ?? 0));
  const taxAmountCents = Math.ceil(((input.usdAmountCents + feeAmountCents) * taxRateBps) / 10000);
  const totalPayableUsdCents = input.usdAmountCents + feeAmountCents + taxAmountCents;

  // Ceiling ensures FX rounding never under-collects relative to USD cents
  const checkoutAmountMinor =
    input.checkoutCurrency.toUpperCase() === "USD"
      ? input.usdAmountCents
      : Math.ceil(input.usdAmountCents * input.exchangeRate);

  const totalPayableMinor =
    input.checkoutCurrency.toUpperCase() === "USD"
      ? totalPayableUsdCents
      : Math.ceil(totalPayableUsdCents * input.exchangeRate);

  const now = input.now ?? new Date();
  const ttlSeconds = input.ttlSeconds ?? Number(process.env.EXCHANGE_RATE_QUOTE_TTL_SECONDS || 900);

  return {
    usdAmountCents: input.usdAmountCents,
    checkoutCurrency: input.checkoutCurrency.toUpperCase(),
    checkoutAmountMinor,
    exchangeRateSnapshot: input.exchangeRate.toFixed(6),
    rateSource: input.rateSource,
    feeAmountCents,
    taxAmountCents,
    totalPayableUsdCents,
    totalPayableMinor,
    expiresAt: new Date(now.getTime() + ttlSeconds * 1000),
  };
}

/**
 * Generates an HMAC-SHA256 webhook signature bound to timestamp + raw body.
 */
export function signWebhookPayload(
  rawBody: string,
  timestampSeconds: number,
  secret: string
): string {
  const signedPayload = `${timestampSeconds}.${rawBody}`;
  return crypto.createHmac("sha256", secret).update(signedPayload).digest("hex");
}

/**
 * Timing-safe webhook signature verification with replay window protection.
 */
export function verifyWebhookSignature(options: {
  rawBody: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  secret: string;
  maxAgeSeconds?: number;
  nowMs?: number;
}): { valid: boolean; reason?: string } {
  const { rawBody, signatureHeader, timestampHeader, secret } = options;
  const maxAgeSeconds = options.maxAgeSeconds ?? 300; // 5 minutes
  const nowSeconds = Math.floor((options.nowMs ?? Date.now()) / 1000);

  if (!signatureHeader || !timestampHeader) {
    return { valid: false, reason: "Missing signature or timestamp header." };
  }

  const timestamp = Number(timestampHeader);
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > maxAgeSeconds) {
    return { valid: false, reason: "Webhook timestamp expired or invalid." };
  }

  const expected = signWebhookPayload(rawBody, timestamp, secret);
  const expectedBuf = Buffer.from(expected, "hex");
  let actualBuf: Buffer;
  try {
    actualBuf = Buffer.from(signatureHeader, "hex");
  } catch {
    return { valid: false, reason: "Malformed signature encoding." };
  }

  if (expectedBuf.length !== actualBuf.length) {
    return { valid: false, reason: "Signature mismatch." };
  }

  if (!crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return { valid: false, reason: "Signature mismatch." };
  }

  return { valid: true };
}

/**
 * Reconciles settled USD amount against accepted quote.
 * Returns false if underpaid (bid must NOT activate).
 */
export function isPaymentReconciled(
  acceptedQuoteUsdCents: number,
  settledUsdCents: number
): boolean {
  return (
    Number.isInteger(settledUsdCents) &&
    Number.isInteger(acceptedQuoteUsdCents) &&
    settledUsdCents >= acceptedQuoteUsdCents
  );
}
