-- Rollback for 20261226_degepe_master_upgrade
-- Preserves all original listings and financial records.

UPDATE `listings`
  SET `is_fixture` = 0, `quarantine_status` = NULL
  WHERE `quarantine_status` = 'EXCLUDED_FIXTURE';

DROP TABLE IF EXISTS `notification_outbox`;
DROP TABLE IF EXISTS `marketplace_commission_snapshots`;
DROP TABLE IF EXISTS `marketplace_deals`;
DROP TABLE IF EXISTS `policy_decisions`;
DROP TABLE IF EXISTS `policy_rule_versions`;
DROP TABLE IF EXISTS `destination_verifications`;
DROP TABLE IF EXISTS `delegation_consents`;
DROP TABLE IF EXISTS `workspace_memberships`;
DROP TABLE IF EXISTS `workspaces`;

ALTER TABLE `listings`
  DROP INDEX `uq_listings_canonical_lock_key`,
  DROP INDEX `idx_listings_fixture_status`,
  DROP COLUMN `destination_type`,
  DROP COLUMN `canonical_lock_key`,
  DROP COLUMN `content_version`,
  DROP COLUMN `is_fixture`,
  DROP COLUMN `quarantine_status`;
