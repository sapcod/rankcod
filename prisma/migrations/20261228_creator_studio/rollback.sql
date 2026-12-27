-- Safe rollback for Degepe Creator Studio.
-- Preserves paid orders, ledger entries, and buyer entitlements for audit & fulfillment compliance.
-- Drop only non-financial draft/automation/presentation tables if reverting UI rollout.

DROP TABLE IF EXISTS `studio_outbox_jobs`;
DROP TABLE IF EXISTS `studio_page_revisions`;
DROP TABLE IF EXISTS `studio_blocks`;
DROP TABLE IF EXISTS `studio_handle_aliases`;

-- Do NOT drop studio_orders, studio_ledger_entries, studio_entitlements, or studio_stores with active orders.
-- Disable new sales via feature flag `selling = false` instead.
