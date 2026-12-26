-- Degepe Master Upgrade — Additive, Reversible MySQL Migration
-- Migration ID: 20261226_degepe_master_upgrade
-- Run only after taking a verified database backup.

-- 1. Fixture quarantine columns (preserves history, excludes confirmed example.com fixtures from prod)
ALTER TABLE `listings`
  ADD COLUMN `destination_type` VARCHAR(32) NOT NULL DEFAULT 'SOCIAL_PROFILE',
  ADD COLUMN `canonical_lock_key` VARCHAR(255) NULL,
  ADD COLUMN `content_version` VARCHAR(64) NOT NULL DEFAULT 'v1',
  ADD COLUMN `is_fixture` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `quarantine_status` VARCHAR(32) NULL,
  ADD UNIQUE INDEX `uq_listings_canonical_lock_key` (`canonical_lock_key`),
  ADD INDEX `idx_listings_fixture_status` (`is_fixture`, `quarantine_status`);

UPDATE `listings`
  SET `is_fixture` = 1, `quarantine_status` = 'EXCLUDED_FIXTURE'
  WHERE LOWER(`public_url`) LIKE 'https://example.com/%'
     OR LOWER(`public_url`) LIKE 'http://example.com/%'
     OR LOWER(`private_contact_email`) LIKE '%@example.com';

-- 2. Workspaces, multi-tenant memberships & delegations
CREATE TABLE IF NOT EXISTS `workspaces` (
  `id` VARCHAR(64) NOT NULL,
  `type` ENUM('PERSONAL','CREATOR','BRAND','AGENCY') NOT NULL DEFAULT 'PERSONAL',
  `name` VARCHAR(160) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_workspaces_slug` (`slug`),
  INDEX `idx_workspaces_owner` (`owner_user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `workspace_memberships` (
  `id` VARCHAR(64) NOT NULL,
  `workspace_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `role` ENUM('OWNER','MANAGER','CAMPAIGN_EDITOR','VIEWER','FINANCE','MODERATOR','SUPPORT','SUPER_ADMIN') NOT NULL,
  `invited_by` VARCHAR(64) NULL,
  `invite_expires_at` DATETIME(3) NULL,
  `revoked_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_workspace_member` (`workspace_id`, `user_id`),
  CONSTRAINT `fk_wm_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `delegation_consents` (
  `id` VARCHAR(64) NOT NULL,
  `listing_id` VARCHAR(64) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `delegate_workspace_id` VARCHAR(64) NOT NULL,
  `scopes_json` JSON NOT NULL,
  `spend_limit_usd_cents` INT NOT NULL DEFAULT 0,
  `expires_at` DATETIME(3) NOT NULL,
  `revoked_at` DATETIME(3) NULL,
  `granted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_delegation_listing` (`listing_id`, `revoked_at`),
  INDEX `idx_delegation_workspace` (`delegate_workspace_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 3. Ownership verification challenges (DNS TXT / HTTPS File / Meta Tag / Bio / OAuth)
CREATE TABLE IF NOT EXISTS `destination_verifications` (
  `id` VARCHAR(64) NOT NULL,
  `owner_user_id` VARCHAR(64) NOT NULL,
  `canonical_lock_key` VARCHAR(255) NOT NULL,
  `method` VARCHAR(32) NOT NULL,
  `token_hash` VARCHAR(128) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  `expires_at` DATETIME(3) NOT NULL,
  `consumed_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_dv_owner_lock` (`owner_user_id`, `canonical_lock_key`, `status`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 4. Versioned policy rules & pre-payment decisions
CREATE TABLE IF NOT EXISTS `policy_rule_versions` (
  `version` VARCHAR(64) NOT NULL,
  `previous_version` VARCHAR(64) NULL,
  `sources_json` JSON NOT NULL,
  `rules_json` JSON NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 0,
  `reviewed_by` VARCHAR(64) NULL,
  `activated_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`version`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `policy_decisions` (
  `id` VARCHAR(64) NOT NULL,
  `listing_id` VARCHAR(64) NOT NULL,
  `content_version` VARCHAR(64) NOT NULL,
  `policy_version` VARCHAR(64) NOT NULL,
  `degepe_public_status` VARCHAR(32) NOT NULL,
  `degepe_sponsored_status` VARCHAR(32) NOT NULL,
  `google_ads_precheck_status` VARCHAR(32) NOT NULL,
  `meta_ads_precheck_status` VARCHAR(32) NOT NULL,
  `reason_codes_json` JSON NOT NULL,
  `allowed_markets_json` JSON NOT NULL,
  `blocked_markets_json` JSON NOT NULL,
  `evidence_ref` VARCHAR(128) NOT NULL,
  `checked_at` DATETIME(3) NOT NULL,
  `next_check_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_pd_listing_version` (`listing_id`, `content_version`),
  INDEX `idx_pd_status_next_check` (`degepe_sponsored_status`, `next_check_at`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 5. Marketplace deals & immutable commission snapshots
CREATE TABLE IF NOT EXISTS `marketplace_deals` (
  `id` VARCHAR(64) NOT NULL,
  `brief_id` VARCHAR(64) NULL,
  `brand_workspace_id` VARCHAR(64) NOT NULL,
  `creator_user_id` VARCHAR(64) NOT NULL,
  `agency_workspace_id` VARCHAR(64) NULL,
  `compensation_type` VARCHAR(32) NOT NULL DEFAULT 'PAID_SPONSORSHIP',
  `amount_usd_cents` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(32) NOT NULL DEFAULT 'INQUIRY',
  `proposal_version` INT NOT NULL DEFAULT 1,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_md_brand` (`brand_workspace_id`, `status`),
  INDEX `idx_md_creator` (`creator_user_id`, `status`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marketplace_commission_snapshots` (
  `id` VARCHAR(64) NOT NULL,
  `deal_id` VARCHAR(64) NOT NULL,
  `gross_base_cents` INT NOT NULL,
  `agency_share_pct` DECIMAL(5,2) NOT NULL,
  `agency_share_cents` INT NOT NULL,
  `creator_share_cents` INT NOT NULL,
  `platform_fee_cents` INT NOT NULL DEFAULT 0,
  `snapshotted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_mcs_deal` (`deal_id`),
  CONSTRAINT `fk_mcs_deal` FOREIGN KEY (`deal_id`) REFERENCES `marketplace_deals`(`id`) ON DELETE RESTRICT
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 6. Notification outbox (idempotent delivery)
CREATE TABLE IF NOT EXISTS `notification_outbox` (
  `id` VARCHAR(64) NOT NULL,
  `dedup_key` VARCHAR(160) NOT NULL,
  `recipient_user_id` VARCHAR(64) NOT NULL,
  `channel` VARCHAR(32) NOT NULL,
  `template` VARCHAR(64) NOT NULL,
  `payload_json` JSON NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  `attempts` INT NOT NULL DEFAULT 0,
  `last_error` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `sent_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_outbox_dedup` (`dedup_key`),
  INDEX `idx_outbox_status` (`status`, `created_at`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
