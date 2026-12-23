# Gap Analysis: Existing Platform vs SocialBid Master Prompt

This report compares the existing implemented platform against the new **SocialBid (SapCod Innovation Lab — "Bid Higher. Get Discovered.")** master prompt.

## Already Implemented (No Duplication Needed)
- Next.js App Router + TypeScript + Tailwind CSS (light/dark/system theme)
- Normalized PostgreSQL schema (`prisma/schema.prisma`, 45+ models, UUID PKs, integer USD cents, immutable `financial_ledger`, audit logs)
- Initial SQL migration (`prisma/migrations/20261223000000_init/migration.sql`) & `prisma/seed.ts`
- Auth & RBAC (`bcryptjs`, HTTP-only sessions, roles/permissions, email verification tokens)
- Bidding Engine (`$1` min entry, `$1` min increment, overtake delta math, deterministic tie-breaker, independent UTC periods)
- Payment Provider Abstraction (Stripe & PayPal interactive sandbox checkout, multi-currency FX quotes with ceiling rounding, HMAC-SHA256 webhook verification with replay protection & PostgreSQL `FOR UPDATE` locking)
- Two-tier `outbid.lol`-inspired homepage with Top 5 showcase, interactive bid stepper, hover-reveal claim pills, 3 bottom responsive display banners, 3 right sidebar responsive ads
- Powerful Multi-Account Client Panel (`/dashboard`) + CSV export
- Powerful Admin Control Panel (`/admin`) managing all 6 responsive ads, listings moderation, refunds, Stripe/PayPal toggles, and audit logs
- Global Bottom Cookie Consent Popup with granular categories & footer re-open trigger
- 10 core compliance pages (`/rules`, `/faq`, `/terms`, `/privacy`, `/cookies`, `/refund-policy`, `/winners`, `/report-abuse`, `/about`, `/contact`)
- 18/18 passing Vitest unit tests covering bidding, UTC boundaries, FX rounding, webhook signatures, SSRF URL security, and rate limiting

## Newly Added From This Prompt
1. **Expanded Platform Directory** (`/platforms` and `/platform/[slug]`): Includes mainstream, messaging/community, video/streaming, professional/creative, music/audio, regional (ShareChat, Moj, Josh, Weibo, VK, etc.), and website/storefront destinations.
2. **Dedicated Hall of Fame** (`/hall-of-fame`): Historical leaders across Daily, Weekly, Monthly, and All-Time with clear sponsored disclosure.
3. **12 Additional Mandatory Legal, Trust & Operational Pages**:
   - `/acceptable-use`
   - `/advertising-policy`
   - `/community-guidelines`
   - `/ip-policy`
   - `/grievance`
   - `/methodology`
   - `/disclosure`
   - `/accessibility`
   - `/security`
   - `/imprint`
   - `/supported-countries`
   - `/status`
4. **Updated Sitemap & Footer Compliance Links**: All new public routes indexed in `src/app/sitemap.ts` and cross-linked from the compliance shell.

## Explicit External Prerequisites (Cannot Be Activated Without Live Setup)
- Managed PostgreSQL & Redis instance (`DATABASE_URL`, `REDIS_URL`)
- Live merchant approval & credentials for Razorpay / Cashfree / PayPal Business / Stripe (India-domiciled business eligibility)
- Official OAuth API apps (Google, Apple, social profile verification)
- Transactional email provider (SPF/DKIM/DMARC verified) & S3/R2 object storage
- Qualified legal & tax counsel sign-off (GSTIN, LUT, export-of-services treatment, official registered address & Grievance Officer details — never fabricated in code)
