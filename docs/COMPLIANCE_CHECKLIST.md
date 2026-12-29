# Degepe Social Marketplace — Compliance Checklist (India + International)

> **Disclaimer**: This platform includes compliance-aware software workflows, **not legal advice**. All legal policies, tax configurations, and payment flows must be reviewed by qualified legal and tax counsel before production launch.

## India (Operator Jurisdiction)
- [x] Consent logging (`user_consents`, `cookie_consents`) aligned with DPDP Act 2023 & phased DPDP Rules 2025.
- [x] Privacy & data deletion request workflow (`privacy_requests`).
- [x] Clear paid-promotion / sponsored advertising disclosure on every public listing card and leaderboard row.
- [x] GST/tax line item support on `checkout_quotes`, `payment_orders`, and `invoices`.
- [x] Provider-agnostic payment architecture ready for RBI/FEMA-compliant cross-border settlement.
- [x] Audit trail for financial ledger, moderation, and ranking changes.
- [ ] Pre-launch: Legal review of Terms, Privacy, Refund, Cookie Policy, and GST/LUT registration.

## International
- [x] GDPR / UK GDPR data export & deletion request intake.
- [x] EU DSA-inspired sponsored placement transparency & abuse reporting (`/report-abuse`).
- [x] Restricted countries configuration (`restricted_countries`).
- [x] Blocked/malicious domains screening (`blocked_domains`).
- [x] No gambling, betting, lottery, or fake engagement mechanics.
- [x] Clear statement that paid ranking is not an independent quality endorsement and does not guarantee followers/conversions.
- [ ] Pre-launch: Live sanctions screening integration & regional payment gateway approval.
