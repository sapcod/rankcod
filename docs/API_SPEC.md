# Degepe Social Marketplace — API Specification (`/api/v1`)

All endpoints return JSON and use standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).

## Authentication

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | Register account with email & password | Public |
| POST | `/api/v1/auth/login` | Sign in and create HTTP-only session cookie | Public |
| POST | `/api/v1/auth/verify-email` | Verify email via OTP token | Public |
| POST | `/api/v1/auth/logout` | Revoke session and clear cookie | User |

## Listings

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| POST | `/api/v1/listings` | Create listing draft or pending submission | User |
| GET | `/api/v1/listings` | Public approved listings (with filters) or own listings | Public / User |
| GET | `/api/v1/listings/:id` | Get listing details (pending only visible to owner/admin) | Public / Owner |
| PATCH | `/api/v1/listings/:id` | Update owned listing | Owner / Admin |
| POST | `/api/v1/listings/:id/submit` | Submit listing for admin review (`PENDING_REVIEW`) | Owner |
| POST | `/api/v1/listings/:id/report` | Submit abuse/policy report | Public |

## Categories & Platforms

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/api/v1/categories` | List active categories & subcategories | Public |
| GET | `/api/v1/categories/:slug` | Category detail with mapped platforms | Public |
| GET | `/api/v1/categories/:slug/leaderboard` | Category-specific leaderboard (`type=daily|weekly|monthly|all_time`) | Public |

## Competitions & Leaderboards

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/api/v1/competitions` | List all 4 independent competitions and active periods | Public |
| GET | `/api/v1/competitions/:type` | Get competition detail (`daily`, `weekly`, `monthly`, `all_time`) | Public |
| GET | `/api/v1/competitions/:type/leaderboard` | Paginated leaderboard (`limit`, `offset`, `search`, `platform`, `country`) | Public |

## Bidding & Payments

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/api/v1/listings/:id/bid-requirement` | Compute minimum initial bid or increment for target rank | Public / User |
| POST | `/api/v1/competitions/:id/checkout-quote` | Create time-limited USD + local currency checkout quote | User |
| POST | `/api/v1/payments/create-checkout` | Create idempotent payment order from valid quote | User |
| POST | `/api/v1/payments/webhook` | Signed provider webhook (HMAC-SHA256 + replay protection) | Signed |

## User Dashboard

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/api/v1/me/dashboard` | User overview metrics & recent rank changes | User |
| GET | `/api/v1/me/bids` | User bid history across independent competitions | User |
| GET | `/api/v1/me/payments` | Payments, quotes, FX snapshots, invoices & refunds | User |
| GET | `/api/v1/me/notifications` | Notifications feed | User |
| POST | `/api/v1/me/watchlist` | Toggle listing in user watchlist | User |

## Admin Panel

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| GET | `/api/v1/admin/dashboard` | Platform KPIs, gross/net revenue, pending count | Admin |
| GET | `/api/v1/admin/listings/pending` | Moderation queue | Admin / Mod |
| POST | `/api/v1/admin/listings/:id/approve` | Approve listing + record audit log | Admin / Mod |
| POST | `/api/v1/admin/listings/:id/reject` | Reject listing with mandatory reason + audit log | Admin / Mod |
| POST | `/api/v1/admin/listings/:id/suspend` | Suspend listing (blocks new bids) + audit log | Admin / Mod |
