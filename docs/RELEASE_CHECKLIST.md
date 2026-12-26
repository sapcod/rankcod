# Degepe Production Release Checklist

## Status Definitions
- **Verified locally:** Automated unit/integration tests + TypeScript + production build + localhost smoke tests passed without external credentials.
- **Verified in sandbox:** Verified against an official provider sandbox.
- **Verified live:** Verified on production with live credentials (NONE executed in this task).
- **Blocked (external dependency):** Requires external account, API key, legal review, or merchant approval.

## Feature Verification Matrix

| Capability | Status | Evidence / Remaining Dependency |
|---|---|---|
| Shared Destination Registry (incl. Website, federated, TG/WA public rules) | **Verified locally** | `src/services/destination-registry.ts`, `tests/master-upgrade-a-policy.test.ts` |
| Homepage Website selector, auto-detect, removed public `/admin?tab=ads` link | **Verified locally** | `src/components/crest-leaderboard-home.tsx` |
| Dynamic enabled platform counts (removed hardcoded `31`) | **Verified locally** | `src/app/promote/page.tsx`, `src/app/brands/page.tsx` |
| Versioned Policy Engine (4 surfaces, advisory Google/Meta, SSRF/DNS/hop guard) | **Verified locally** | `src/services/policy-engine.ts`, `src/lib/url-security.ts`, `src/app/api/v1/policy/precheck/route.ts` |
| Official Google & Meta policy citations (`2026-12-26`) | **Verified locally** | `docs/POLICY_SOURCES.md` — **legal counsel review required before launch** |
| Bidding math, Already #1, half-open UTC periods, 100 concurrent quotes & ledger conservation | **Verified locally** | `src/services/bidding.ts`, `src/services/competitions.ts`, `tests/master-upgrade-b-c-ledger.test.ts` |
| MySQL webhook `FOR UPDATE` fix & refund/chargeback compensating ledger entries | **Verified locally (code)** | `src/app/api/v1/payments/webhook/route.ts` — **Blocked for sandbox/live: needs live MySQL + `PAYMENT_WEBHOOK_SECRET` / Stripe / PayPal / Razorpay credentials** |
| One pending checkout per listing + period | **Verified locally** | `src/app/api/v1/payments/create-checkout/route.ts`, `tests/master-upgrade-b-c-ledger.test.ts` |
| Reconciled Collaborations / Marketplace copy (no escrow claims) | **Verified locally** | `src/app/collaborations/page.tsx`, `src/app/marketplace/page.tsx` |
| Deal lifecycle state machine, inquiry-only gating, gifting != cash | **Verified locally** | `src/services/marketplace-engine.ts`, `tests/master-upgrade-d-e-f.test.ts` |
| Agency $1,000 / 15% split ($150/$850), consent scopes & instant revocation | **Verified locally** | `src/services/marketplace-engine.ts`, `src/app/agency/page.tsx`, `tests/master-upgrade-d-e-f.test.ts` |
| Explainable 30/25/20/15/10 matching (0% bid spend influence) | **Verified locally** | `src/services/marketplace-engine.ts`, `src/app/api/v1/marketplace/match/route.ts` |
| Country capability matrix (unsupported disables payments, keeps browse) | **Verified locally** | `src/services/country-matrix.ts`, `tests/master-upgrade-d-e-f.test.ts` |
| EN / HI translations & AR RTL helper | **Verified locally** | `src/lib/i18n.ts`, `tests/master-upgrade-d-e-f.test.ts` |
| State sync API auth lock (`PUT /api/v1/state`) & role-escalation fix | **Verified locally** | `src/app/api/v1/state/route.ts`, `src/lib/client-auth.ts` |
| Reversible MySQL migration & `example.com` fixture quarantine | **Verified locally (SQL/schema validated)** | `prisma/migrations/20261226_degepe_master_upgrade/`, `docs/MIGRATION_AND_ROLLBACK.md` — **Blocked for prod execution: requires target MySQL backup & credentials** |
| Live Stripe / PayPal / Razorpay charges & webhooks | **Blocked (external dependency)** | Configure `STRIPE_*`, `PAYPAL_*`, `RAZORPAY_*`, `PAYMENT_WEBHOOK_SECRET` |
| Marketplace escrow / automated payouts | **Blocked (external dependency)** | Requires Stripe Connect / Razorpay Route onboarding & approval |
| Official OAuth social verification & API metrics | **Blocked (external dependency)** | Requires `GOOGLE_CLIENT_*`, `META_APP_*`, `X_CLIENT_*`, `YOUTUBE_API_KEY` |
| Live email / SMS notifications & S3/R2 storage | **Blocked (external dependency)** | Requires `RESEND_API_KEY`, `S3_*` / R2 bucket |
| Qualified legal review of terms/privacy/refunds/ad policy | **Blocked (external dependency)** | Required before global commercial launch |

## Required Env Variable Names (Never commit values)
`DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `REDIS_URL`, `PAYMENT_WEBHOOK_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `META_APP_ID`, `META_APP_SECRET`, `X_CLIENT_ID`, `X_CLIENT_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `SENTRY_DSN`, `ALLOW_UNAUTHENTICATED_STATE_SYNC`.

## Local-Only Role Access Procedure
For localhost testing, visit `/login` and use the built-in local demo accounts listed in `ECOSYSTEM_COMPLETION_MATRIX.md` (never deploy demo passwords to production). Normal registered users can switch between `USER`, `CREATOR`, `BRAND`, and `AGENCY` workspaces only; admin/staff escalation is blocked.
