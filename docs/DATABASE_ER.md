# Degepe Social Marketplace — Database ER Diagram

All primary keys are UUIDs (`@db.Uuid`). All timestamps are UTC. All USD amounts are integer cents.

```mermaid
erDiagram
    users ||--o{ user_profiles : has
    users ||--o{ user_sessions : opens
    users ||--o{ user_role_assignments : assigned
    roles ||--o{ user_role_assignments : grants
    roles ||--o{ role_permissions : maps
    permissions ||--o{ role_permissions : defines
    users ||--o{ listings : owns
    users ||--o{ watchlists : saves
    users ||--o{ notifications : receives
    users ||--o{ privacy_requests : submits
    users ||--o{ user_consents : records

    platforms ||--o{ listings : hosts
    categories ||--o{ categories : parent_of
    categories ||--o{ listings : classifies
    categories ||--o{ category_platforms : allows
    platforms ||--o{ category_platforms : mapped_to
    listings ||--o{ listing_tag_assignments : tagged
    listing_tags ||--o{ listing_tag_assignments : applied_to

    listings ||--o{ listing_media : has
    listings ||--o{ listing_reviews : reviewed_by
    listings ||--o{ listing_reports : reported_via
    listings ||--o{ listing_status_history : tracks
    listings ||--o{ moderation_actions : moderated_by
    listings ||--o{ click_events : records

    competitions ||--o{ competition_periods : defines
    competition_periods ||--o{ competition_entries : contains
    listings ||--o{ competition_entries : enters
    competition_entries ||--o{ bids : records
    competition_entries ||--o{ bid_transactions : updates
    competition_periods ||--o{ leaderboard_snapshots : captures
    leaderboard_snapshots ||--o{ leaderboard_positions : ranks

    users ||--o{ payment_orders : creates
    competition_entries ||--o{ payment_orders : funds
    checkout_quotes ||--o{ payment_orders : prices
    currency_rates ||--o{ checkout_quotes : converts
    payment_provider_accounts ||--o{ payment_orders : processes
    payment_orders ||--o{ payment_events : emits
    payment_orders ||--o{ financial_ledger : posts
    payment_orders ||--o{ refunds : refunds
    payment_orders ||--o{ invoices : bills
```

## Key Data Integrity Rules

- `competition_entries`: `UNIQUE (competition_period_id, listing_id)` prevents duplicate entries for the same listing in the same period.
- `payment_orders`: `UNIQUE (idempotency_key)` prevents double checkout creation or replay.
- `payment_events`: `UNIQUE (provider, provider_event_id)` guarantees webhook idempotency.
- `financial_ledger`: Append-only table with `UNIQUE (payment_order_id, entry_type)` for credit entries to prevent double-crediting.
- `bids`: Stores `previous_amount_usd_cents`, `new_amount_usd_cents`, and `increment_usd_cents` for full auditability.
