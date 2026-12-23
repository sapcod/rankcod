import { describe, it, expect } from "vitest";
import {
  buildCheckoutQuote,
  signWebhookPayload,
  verifyWebhookSignature,
  isPaymentReconciled,
} from "@/services/payments";

describe("Payments, FX Quotes & Webhook Security", () => {
  it("rounds local currency checkout upward so $1 minimum USD is never reduced", () => {
    const quote = buildCheckoutQuote({
      usdAmountCents: 100,
      checkoutCurrency: "INR",
      exchangeRate: 84.501,
      rateSource: "test-fx",
    });
    expect(quote.usdAmountCents).toBe(100);
    expect(quote.checkoutAmountMinor).toBe(8451); // Math.ceil(8450.1)
    expect(quote.checkoutCurrency).toBe("INR");
  });

  it("computes tax in integer cents using basis points", () => {
    const quote = buildCheckoutQuote({
      usdAmountCents: 10000,
      checkoutCurrency: "USD",
      exchangeRate: 1,
      rateSource: "base-usd",
      taxRateBps: 1800, // 18%
    });
    expect(quote.taxAmountCents).toBe(1800);
    expect(quote.totalPayableUsdCents).toBe(11800);
  });

  it("verifies valid HMAC-SHA256 webhook signature and rejects stale replays", () => {
    const secret = "test-webhook-secret-123";
    const body = JSON.stringify({ eventId: "evt_1", settledUsdCents: 1000 });
    const nowSec = Math.floor(Date.now() / 1000);
    const sig = signWebhookPayload(body, nowSec, secret);

    const valid = verifyWebhookSignature({
      rawBody: body,
      signatureHeader: sig,
      timestampHeader: String(nowSec),
      secret,
      nowMs: nowSec * 1000,
    });
    expect(valid.valid).toBe(true);

    const replayed = verifyWebhookSignature({
      rawBody: body,
      signatureHeader: sig,
      timestampHeader: String(nowSec - 600),
      secret,
      nowMs: nowSec * 1000,
    });
    expect(replayed.valid).toBe(false);

    const tampered = verifyWebhookSignature({
      rawBody: body + " ",
      signatureHeader: sig,
      timestampHeader: String(nowSec),
      secret,
      nowMs: nowSec * 1000,
    });
    expect(tampered.valid).toBe(false);
  });

  it("rejects underpaid settled amounts during reconciliation", () => {
    expect(isPaymentReconciled(2600, 2600)).toBe(true);
    expect(isPaymentReconciled(2600, 2700)).toBe(true);
    expect(isPaymentReconciled(2600, 2599)).toBe(false);
  });
});
