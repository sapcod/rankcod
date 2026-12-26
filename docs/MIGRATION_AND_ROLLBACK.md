# Database Migration, Fixture Quarantine & Rollback Guide

**Migration ID:** `20261226_degepe_master_upgrade`  
**Dialect:** MySQL 8+ (Hostinger / standard InnoDB)  
**Files:**
- Forward: [migration.sql](file:///Users/sanjeev/Documents/Antigravity/topcod/prisma/migrations/20261226_degepe_master_upgrade/migration.sql)
- Rollback: [rollback.sql](file:///Users/sanjeev/Documents/Antigravity/topcod/prisma/migrations/20261226_degepe_master_upgrade/rollback.sql)

## Pre-Migration Checklist
1. Take a full MySQL snapshot backup and verify restoration on a staging database.
2. Confirm `DATABASE_URL` points to the target database (never print credentials).
3. Verify existing row counts for `listings`, `competition_entries`, `payment_orders`, and `financial_ledger`.

## Apply Migration
```bash
mysql "$DB_NAME" < prisma/migrations/20261226_degepe_master_upgrade/migration.sql
```
What this does (strictly additive & reversible):
- Adds `destination_type`, `canonical_lock_key` (unique), `content_version`, `is_fixture`, and `quarantine_status` to `listings`.
- Marks confirmed `example.com` fixture records with `is_fixture = 1, quarantine_status = 'EXCLUDED_FIXTURE'` — **never deletes legitimate history**.
- Creates `workspaces`, `workspace_memberships`, `delegation_consents`, `destination_verifications`, `policy_rule_versions`, `policy_decisions`, `marketplace_deals`, `marketplace_commission_snapshots`, and `notification_outbox`.

## Rollback
```bash
mysql "$DB_NAME" < prisma/migrations/20261226_degepe_master_upgrade/rollback.sql
```
Restores `is_fixture = 0` for quarantined fixture rows and drops only the newly added tables/columns, leaving original listings, bids, orders, and ledger records untouched.

## Post-Migration Verification
- Check `SELECT COUNT(*) FROM listings WHERE is_fixture = 1;`
- Confirm `npx prisma validate` succeeds against `DATABASE_URL`.
- Verify `/api/v1/health` returns `databaseReachable: true`.
- Verify webhook endpoint uses MySQL-compatible `FOR UPDATE` locking (no PostgreSQL `::uuid` casts).
