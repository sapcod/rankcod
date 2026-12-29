# Degepe Social Marketplace — System Architecture

> **Degepe Social Marketplace** (`degepe.com`) is a global paid promotional discovery and competitive leaderboard platform operated from India for international customers. It is **not** a gambling, betting, lottery, or artificial-engagement platform.

## 1. High-Level Architecture

```mermaid
flowchart TB
    Client["Web / Mobile Browser (Next.js App Router)"]
    CDN["Edge / CDN / Security Headers"]
    App["Next.js Server (RSC + Route Handlers /api/v1)"]
    Auth["Auth & RBAC Layer (Signed Sessions + bcrypt + 2FA ready)"]
    Services["Modular Domain Services"]
    DB["PostgreSQL (Prisma ORM — Authoritative Ledger)"]
    Redis["Redis / BullMQ (Caching, Rate Limits, Queues)"]
    Payments["Payment Provider Abstraction (Webhooks + Quotes)"]
    Realtime["Realtime Pub/Sub (Ably / Pusher / SSE)"]
    Storage["Object Storage (R2 / S3)"]
    Email["Transactional Email Service"]

    Client --> CDN --> App
    App --> Auth --> Services
    Services --> DB
    Services --> Redis
    Services --> Payments
    Payments -->|Signed Webhook| App
    Services --> Realtime --> Client
    Services --> Storage
    Services --> Email
```

## 2. Core Principles

1. **Authoritative Monetary Model**: All USD monetary values are stored and calculated in integer **USD cents** (`$1 = 100 cents`). Floating-point arithmetic is prohibited for money.
2. **Independent Competitions**: Daily, Weekly, Monthly, and All-Time competitions have separate `competition_entries`, `bids`, `bid_transactions`, `payment_orders`, and `leaderboard_snapshots`. A payment in one competition **never** credits another.
3. **Immutable Financial Ledger**: Every confirmed bid credit, refund, or chargeback appends an immutable row to `financial_ledger`.
4. **Concurrency Safety**: Bid finalization runs inside a PostgreSQL transaction using `SELECT ... FOR UPDATE` row-level locking on `competition_entries`, deterministic tie-breaking, and unique idempotency keys.
5. **Approval Before Publication**: New listings default to `PENDING_REVIEW` and never appear in public leaderboards or search until explicitly approved by an admin/moderator.
6. **Provider-Agnostic Payments**: No payment gateway is hardcoded. Cross-border eligibility, merchant KYC, and supported local checkout currencies are configured dynamically.

## 3. Directory Structure

```text
/
├── docs/                        # Architecture, ER, API, Bidding, Payments, Compliance
├── prisma/
│   ├── schema.prisma            # Full normalized PostgreSQL schema (UUID PKs)
│   ├── migrations/              # SQL migrations
│   └── seed.ts                  # Platforms, 36 categories, roles, competitions, flags
├── src/
│   ├── app/                     # Next.js App Router pages & /api/v1 route handlers
│   ├── components/              # Design system UI, layout, leaderboard, podium, forms
│   ├── config/                  # Brand identity, navigation, currency & compliance config
│   ├── lib/                     # Prisma client, validation, crypto, rate limit, utilities
│   ├── services/                # Bidding engine, competitions, payments, listings, auth
│   └── types/                   # Shared TypeScript interfaces & DTOs
└── tests/                       # Automated Vitest unit & integration test suites
```

## 4. Security Boundaries

- HttpOnly, SameSite=Lax, Secure session cookies backed by `user_sessions`.
- Strict Zod input validation on every API route.
- SSRF-safe URL validation & blocked-domain screening for submitted listings.
- Signed webhook verification (HMAC-SHA256 + timing-safe comparison + timestamp replay window).
- Rate limiting interface backed by Redis (with in-memory fallback for dev/test).
- RBAC permission enforcement and immutable `admin_audit_logs` on every privileged mutation.
