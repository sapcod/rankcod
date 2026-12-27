# Degepe Creator Studio — Architecture, Reuse Map & Operations

## 1. Reuse / Extend / New Map

| Area | Status | Actual Path(s) | Notes |
| --- | --- | --- | --- |
| Identity, Auth & Demo Roles | Reuse | `src/lib/auth.ts`, `src/lib/client-auth.ts`, `src/config/demo-accounts.ts`, `src/components/auth-guard.tsx` | One identity across Degepe & Creator Studio. Role escalation blocked. |
| Username / Handle Rules | Reuse + Extend | `src/services/username.ts`, `src/components/username-picker.tsx` | Reuses `RESERVED_USERNAMES` and `normalizeUsername`; adds atomic alias reservation and redirect history. |
| Brand Wordmark & Theme Tokens | Reuse | `public/degepe-logo-uploaded.png`, `src/components/brand-logo.tsx`, `src/app/globals.css` | Uses existing wordmark asset tinted `#EB5000` inside scoped `.studio-scope` / `.bio-scope`. Zero impact on global theme. |
| Existing Bio Pages | Extend (backwards-compatible) | `src/lib/platform-store.ts`, `src/app/bio/[username]/page.tsx` | Legacy `CreatorBioPageState` records continue to render untouched. New Studio pages default to approved `Storefront` template. |
| Existing Bio Plans | Preserve | `src/services/subscriptions.ts`, `src/app/dashboard/plans/page.tsx` | Existing USD Creator Bio subscriptions (`FREE`, `STARTER`, `PRO`, `UNLIMITED`) remain untouched. INR Studio plans (`FREE` ₹0/5%, `PRO` ₹299/2%, `AGENCY` ₹999/1%) live in versioned `studio_plan_versions` with independent fee ledger. |
| Sponsored Leaderboard & CPC | Untouched | `src/services/bidding.ts`, `src/services/cpc.ts`, `src/app/promote/page.tsx`, `src/app/api/v1/payments/webhook/route.ts` | Store GMV, subscribers, and Studio fees never affect free votes, Growth Score, or organic ranking. `STORE_ORDER` and `STUDIO_SUBSCRIPTION` use separate webhook/ledger routes. |
| Brand Collaborations | Reuse | `src/app/collaborations/page.tsx`, `src/lib/ecosystem-store.ts` | "Work with me ↗" links directly to the creator-specific collaboration flow (`/collaborations?creator=<handle>`). |
| Media & URL Security | Reuse + Extend | `src/services/media.ts`, `src/lib/url-security.ts`, `src/services/trust-safety.ts` | Adds document/archive/media magic-byte checks (PDF, ZIP, MP3, MP4, images) and CSV formula-injection guards. |
| Persistence & Sync | Extend | `prisma/schema.prisma`, `src/lib/mysql-state.ts`, `src/lib/db-sync.ts` | Additive `studio_*` Prisma models + `degepe_creator_studio_v1` sync key in `app_state_snapshots`. |
| Localization | Reuse + Extend | `src/lib/i18n.ts` | Adds English (`en`) and Hindi (`hi`) Studio string dictionaries in `src/services/creator-studio/i18n.ts`. |
| Creator Studio App | New | `src/services/creator-studio/*`, `src/components/creator-studio/*`, `src/app/studio/page.tsx`, `src/app/bio/[username]/p/[slug]/page.tsx`, `src/app/me/purchases/page.tsx`, `src/app/admin/studio/page.tsx`, `src/app/api/v1/studio/*` | Scoped mobile-first dashboard, Storefront bio, offer detail/checkout, buyer purchases portal, admin operations console, and REST APIs. |

## 2. Logical Model Mapping

All new database tables use the `studio_` prefix so there are zero naming clashes with existing Degepe tables:

- `studio_stores`, `studio_handle_aliases`, `studio_page_revisions`, `studio_blocks`, `studio_custom_domains`, `studio_media_assets`
- `studio_offers`, `studio_price_versions`, `studio_coupons`, `studio_coupon_redemptions`, `studio_course_lessons`, `studio_lesson_progress`, `studio_events`, `studio_slot_holds`, `studio_bookings`, `studio_memberships`
- `studio_orders`, `studio_order_items`, `studio_payment_attempts`, `studio_provider_events`, `studio_ledger_entries`, `studio_refunds`, `studio_disputes`, `studio_transfers`, `studio_entitlements`
- `studio_plan_versions`, `studio_subscriptions`, `studio_benefit_assignments`, `studio_team_grants`
- `studio_contacts`, `studio_consents`, `studio_social_connections`, `studio_automation_rules`, `studio_message_attempts`, `studio_campaigns`, `studio_analytics_events`, `studio_outbox_jobs`, `studio_audit_events`

## 3. Feature Flags

All flags default safe in `src/services/creator-studio/types.ts`:
- `pages` (enabled): Free link-in-bio page builder & Storefront public page.
- `selling` (enabled in sandbox): Offer creation, quotes, sandbox checkout.
- `providerSettlement` (disabled until Razorpay Route / linked accounts approved): Live settlement transfers.
- `memberships` (enabled for web content; Telegram bot requires `TELEGRAM_BOT_TOKEN`).
- `customDomains` (UI + DNS verification state ready; activation gated until TLS/edge infra configured).
- `socialAutomation` (local simulator enabled in dev; real Meta sends require approved `META_APP_ID` / `META_APP_SECRET` / webhooks).

Stopping `selling` prevents NEW orders while keeping fulfillment, downloads, and buyer entitlements operational.

## 4. API Contract Summary (`/api/v1/studio/*`)

| Route | Method | Actor | Purpose & Idempotency |
| --- | --- | --- | --- |
| `/api/v1/studio/state` | GET | Public/Owner | Loads public summary or owner snapshot |
| `/api/v1/studio/pages/[handle]` | GET | Public | Returns ONLY published revision + live blocks (never drafts) |
| `/api/v1/studio/drafts` | POST | Owner / Authorized Agency | Saves draft with optimistic revision check (`expectedVersion`) |
| `/api/v1/studio/publish` | POST | Owner / Authorized Agency | Atomic publish, unpublish, or restore prior revision |
| `/api/v1/studio/offers` | GET, POST, PATCH | Owner / Authorized Agency | Catalog CRUD with server-side price/fee snapshot |
| `/api/v1/studio/bookings/hold` | POST | Buyer | Atomic slot hold with expiry & double-booking guard |
| `/api/v1/studio/checkout` | POST | Buyer / Guest | Server-computed `STORE_ORDER` quote & order (`idempotencyKey`) |
| `/api/v1/studio/webhooks/payment` | POST | Payment Provider | Raw-body HMAC verification, event dedupe, ledger + outbox |
| `/api/v1/studio/downloads/[token]` | GET | Buyer | Short-lived signed download authorization check |
| `/api/v1/studio/purchases/recover` | POST | Buyer | Rate-limited generic recovery response |
| `/api/v1/studio/automations/simulate` | POST | Owner | Local-only comment rule matcher (never sends external DMs) |
| `/api/v1/studio/contacts/export` | GET | Owner | CSV export with formula-injection neutralization |
| `/api/v1/studio/reports` | GET | Owner / Admin | Separates GMV, platform fees, subscriptions & sponsorships |

## 5. Migration & Rollback Commands

```bash
# Forward migration (MySQL, requires DATABASE_URL)
mysql -h <HOST> -u <USER> -p <DB_NAME> < prisma/migrations/20261228_creator_studio/migration.sql
npx prisma generate

# Safe rollback (preserves studio_orders, studio_ledger_entries, studio_entitlements)
mysql -h <HOST> -u <USER> -p <DB_NAME> < prisma/migrations/20261228_creator_studio/rollback.sql
```

## 6. Three-Minute Creator Walkthrough

1. Open `/studio` and finish the 3-step setup: **Choose your link** (e.g. `degepe.com/bio/yourname`), **What do you want to share?** (link, file, booking, or profile), and **Preview and publish**.
2. Click **Copy link** and paste `https://www.degepe.com/bio/yourname` into your Instagram bio (`Edit profile → Links → Add external link`).
3. Click **+ Add block** or open **Sell** to add your first PDF, 1:1 call, or free lead magnet. Connect payout details when ready to accept live payments.

## 7. Admin Guide — Changing Plans Safely

1. Open `/admin/studio` (requires `ADMIN` / `SUPER_ADMIN` role).
2. Create a new versioned plan entry (e.g. `PRO v2`) rather than mutating an active subscriber's snapshot. Existing `studio_orders` and active billing periods retain the plan/fee version captured at checkout.
3. Review downgrade warnings: creators dropping from Pro to Free choose which 3 offers remain live; prior buyer entitlements are NEVER revoked.

## 8. Provider Readiness Matrix

| Provider | Required Scopes / Env Keys | Callback / Webhook URL | Sandbox Status | Approvals Remaining | Activation Step |
| --- | --- | --- | --- | --- | --- |
| Payments (Razorpay) | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | `/api/v1/studio/webhooks/payment` | Sandbox adapter + HMAC tests verified locally | Live merchant KYC + approval | Set live keys, enable `selling` live mode |
| Linked Accounts (Razorpay Route) | `RAZORPAY_ROUTE_ENABLED` | `/api/v1/studio/webhooks/payment` | Data model & reconciliation ready | Razorpay Route marketplace activation + MoR/tax review | Toggle `providerSettlement` flag |
| Email (Resend / SMTP) | `RESEND_API_KEY`, `EMAIL_FROM` | N/A | Transactional outbox + generic recovery verified locally | Verified sending domain (SPF/DKIM/DMARC) | Supply key & verify sender |
| Private Storage (S3 / R2) | `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Signed URL endpoint `/api/v1/studio/downloads/[token]` | Magic-byte check + token authorization verified locally | Private bucket + CORS + malware scan hook | Provision bucket & set creds |
| Meta (IG / Messenger) | `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` | `/api/v1/studio/webhooks/meta` | Local simulator verified; zero real sends | App Review (`instagram_manage_comments`, `instagram_manage_messages`, `pages_messaging`) | Complete Meta review & connect OAuth |
| Telegram Bot | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` | `/api/v1/studio/webhooks/telegram` | Entitlement & revocation resolver verified locally | BotFather bot + admin rights on creator channel | Set bot token & verify challenge |
| Calendar / Video | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `/api/v1/studio/integrations/calendar/callback` | Manual meeting URL + atomic slot holds verified locally | Google OAuth verification | Supply OAuth credentials |
| Custom Domains | `CUSTOM_DOMAIN_CNAME_TARGET` | DNS TXT verification | Verification state model ready; activation disabled | Edge TLS automation (Cloudflare for SaaS / Caddy) | Enable `customDomains` flag |

## 9. Payment & Tax Review Notes

Before enabling live INR settlement: confirm merchant-of-record designation, GST invoice issuer rules, gateway fee payer, refund liability split, and TCS/TDS obligations for digital products and services in India. Degepe does **not** operate a custodial wallet or escrow.
