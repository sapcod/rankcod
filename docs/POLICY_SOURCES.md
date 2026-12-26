# Official Policy Sources & Rule Governance

**Last Reviewed:** 2026-12-26  
**Reviewer:** SapCod Engineering (automated policy-engine seed; **qualified legal/compliance counsel review required before global production launch**)  
**Policy Engine Version:** `2026.12.26-v1`

## Source Citations

| Source | Official URL | Relevant Section / Scope | Market | Surface | Retrieval Date | Governance Note |
|---|---|---|---|---|---|---|
| Google Ads Policies — Overview | https://support.google.com/adspolicy/answer/6008942?hl=en | Prohibited content, prohibited practices, restricted content & features, editorial/technical | Global (country overrides apply) | Advisory `googleAdsPrecheck` only | 2026-12-26 | Internal precheck never displays "Google Approved". |
| Google Ads — Destination Requirements | https://support.google.com/adspolicy/answer/6368661 | Working HTTPS destination, no cloaking/circumvention, matching domain, no malware/unwanted software | Global | Advisory `googleAdsPrecheck` + `degepePublic` | 2026-12-26 | Shorteners rejected as submitted destinations; landing URL rechecked. |
| Meta Advertising Standards | https://transparency.meta.com/policies/ad-standards/ | Prohibited/restricted content (scams, adult, weapons, illegal goods, health/finance claims, misleading claims) | Global (regional laws apply) | Advisory `metaAdsPrecheck` only | 2026-12-26 | Internal precheck never displays "Meta Approved". |
| Meta Community Standards | https://transparency.meta.com/policies/community-standards/ | Safety, violent hate, exploitation, authenticity, impersonation, spam | Global | Advisory `metaAdsPrecheck` + `degepePublic` baseline | 2026-12-26 | Suspected child exploitation routed to specialist reporting without copying material into review screens. |
| Meta Advertising Standards Best Practices | https://en-gb.facebook.com/business/learn/lessons/advertising-standards-best-practices | Creative clarity, honest claims, landing page consistency | Global / UK-EU reference | Advisory `metaAdsPrecheck` | 2026-12-26 | Used for copy remediation hints (`FIX_REQUIRED`). |
| Platform API Terms & Branded Content | YouTube / Meta / X / TikTok / LinkedIn official developer & branded content policies | API-verified metrics attribution, minimal OAuth scopes, #ad / #sponsored disclosure | Global | Adapter registry & campaign disclosure checklist | 2026-12-26 | **Gap recorded:** Direct automated fetch of some third-party policy subpages requires authenticated review or varies by jurisdiction; affected external eligibility routes to `PENDING_REVIEW`. |

## Activation & Rollback Governance
1. Every policy ruleset carries a semantic `policyVersion` (e.g. `2026.12.26-v1`).
2. Before activating a new ruleset, generate a diff via `diffPolicyRuleSets(prev, next)`, run automated fixture tests, record an `AuditEvent` with reviewer identity & reason, and verify rollback points to the prior active `policyVersion`.
3. Decisions are strictly **separate** across four surfaces:
   - `degepePublic` (organic listing / public directory visibility)
   - `degepeSponsored` (paid leaderboard / CPC / display banner eligibility)
   - `googleAdsPrecheck` (advisory only — never `"Google Approved"`)
   - `metaAdsPrecheck` (advisory only — never `"Meta Approved"`)
4. Uncertainty (unreachable scanner, ambiguous translation, blocked API, model uncertainty) **always** yields `PENDING_REVIEW` — never inferred safety.
5. Keywords or model scores alone **never** permanently ban an account or listing; confirmed severe violations include reason codes and appeal support.
