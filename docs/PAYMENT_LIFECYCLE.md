# Degepe Social Marketplace — Payment Lifecycle & Multi-Currency Settlement

## 1. Payment Status State Machine

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING: Checkout session initiated
    CREATED --> CANCELLED: Quote expired / user cancelled
    PENDING --> SUCCEEDED: Signed webhook verified & reconciled
    PENDING --> FAILED: Provider decline
    PENDING --> CANCELLED: User abandoned checkout
    SUCCEEDED --> REFUNDED: Full refund processed
    SUCCEEDED --> PARTIALLY_REFUNDED: Partial refund processed
    SUCCEEDED --> CHARGEBACK: Dispute / chargeback received
    PARTIALLY_REFUNDED --> REFUNDED: Remaining amount refunded
```

## 2. Multi-Currency Quote Workflow

1. Authoritative bid increment is computed in **USD integer cents**.
2. Server looks up an active exchange rate snapshot (`currency_rates`) for the user's selected checkout currency (e.g., `INR`, `EUR`, `GBP`, `CAD`, `AUD`, `SGD`, `AED`).
3. Server computes the exact local currency minor-unit charge using `Math.ceil` (ceiling rounding) so rounding **never** reduces the underlying USD equivalent below the required minimum `$1` increment.
4. Server persists `checkout_quotes` with:
   - `usd_amount_cents`
   - `checkout_currency`
   - `checkout_amount_minor`
   - `exchange_rate` (snapshot string/decimal)
   - `rate_source`
   - `rate_captured_at`
   - `fee_amount_cents`
   - `tax_amount_cents`
   - `total_payable_minor`
   - `expires_at` (default 15 minutes)
5. Checkout UI transparently displays USD base amount, local currency total, conversion rate, fees, taxes, quote expiry countdown, and refund policy before payment.

## 3. Webhook Verification & Reconciliation

- Require HMAC-SHA256 signature header (`x-degepe-signature`) and timestamp header (`x-degepe-timestamp`).
- Reject webhooks older than 5 minutes (replay protection).
- Compare signatures with `crypto.timingSafeEqual`.
- Deduplicate by `(provider, provider_event_id)`.
- Compare reconciled USD cents against the accepted quote. If underpaid, do **not** activate the bid and emit a `risk_events` record for manual review.

## 4. India Merchant Cross-Border Note

Do not activate any international gateway in production without verifying:
- Merchant eligibility for India-domiciled entities.
- FEMA / RBI cross-border inward remittance compliance.
- GST export-of-services / LUT or domestic GST applicability.
- Provider KYC, settlement currency, and chargeback reserves.
