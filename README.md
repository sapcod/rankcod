# Degepe Social Marketplace

**Degepe Social Marketplace** (`degepe.com`) is a global paid promotional discovery and competitive bidding leaderboard platform built with Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, and PostgreSQL.

Inspired by the transparent paid-ranking concept of `outbid.lol` with a completely original brand, architecture, and design system. Not a gambling, betting, lottery, or artificial-engagement platform.

## Key Features
- **Configurable Original Brand**: Deep Navy, Electric Blue, Violet, Emerald, light & dark modes (`src/config/brand.ts`).
- **Four Independent Competitions**: Daily, Weekly (Mon–Sun UTC), Monthly, and All-Time with strict per-competition bid accounting.
- **Transparent Incremental Bidding**: $1.00 USD minimum entry & increment, integer USD cents ledger, pay only the difference, deterministic tie-breaking.
- **Multi-Currency Checkout Quotes**: Local currency conversion snapshots with ceiling rounding so minimum USD increments are never reduced.
- **Signed Webhooks & Concurrency Safety**: HMAC-SHA256 verification, timestamp replay protection, idempotency keys, and PostgreSQL row-level locking (`FOR UPDATE`).
- **Listing Approval Workflow**: Every submission enters `PENDING_REVIEW` before appearing publicly; SSRF-safe URL normalization & blocked-domain checks.
- **Complete Normalized PostgreSQL Schema**: UUID PKs, 45+ models covering users, RBAC, platforms, 36 categories, listings, competitions, immutable `financial_ledger`, engagement, compliance, and audit logs.
- **Versioned REST API (`/api/v1/*`)**: Auth, listings, categories, leaderboards, quotes, payments, webhooks, user dashboard, and admin moderation.
- **Full Public Website + User Dashboard + Role-Gated Admin Panel**.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Start PostgreSQL & Redis (Docker)
docker compose up -d

# 4. Run Prisma migrations & seed platforms, 36 categories, roles & competitions
npx prisma migrate deploy
npm run prisma:seed

# 5. Start dev server
npm run dev
```

## Verification

```bash
npm test           # Run Vitest unit & security tests
npm run typecheck  # Strict TypeScript check
npm run build      # Generate Prisma client & build Next.js production bundle
```

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [Database ER Diagram](docs/DATABASE_ER.md)
- [API Specification](docs/API_SPEC.md)
- [Bidding Algorithm](docs/BIDDING_ALGORITHM.md)
- [Payment Lifecycle](docs/PAYMENT_LIFECYCLE.md)
- [User & Admin Journeys](docs/USER_AND_ADMIN_JOURNEYS.md)
- [Compliance Checklist](docs/COMPLIANCE_CHECKLIST.md)
- [Project Progress Tracker](docs/PROJECT_PROGRESS.md)
