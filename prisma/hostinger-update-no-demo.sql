-- ============================================================================
-- Degepe Hostinger MySQL / MariaDB Schema Update (SCHEMA ONLY — NO DEMO DATA!)
-- Generated: 2026-12-28
-- Safe to run repeatedly on an existing Hostinger database (phpMyAdmin or CLI).
--
-- Includes:
--   1. Master Upgrade columns on `listings` (guarded via INFORMATION_SCHEMA)
--   2. 9 Master Upgrade tables (CREATE TABLE IF NOT EXISTS)
--   3. 10 Creator Studio tables (CREATE TABLE IF NOT EXISTS)
--   4. 3 default system plan definitions in `studio_plan_versions` (FREE/PRO/AGENCY)
--      -> ZERO demo users, ZERO demo listings, ZERO demo stores, ZERO demo products,
--         ZERO demo orders, ZERO test referrals.
--
-- Recommended before running: take a backup export in Hostinger phpMyAdmin.
-- ============================================================================

-- 1. Safe conditional columns on `listings` (compatible with MySQL 8+ and MariaDB)
SET @db := DATABASE();

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND COLUMN_NAME = 'destination_type'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD COLUMN `destination_type` VARCHAR(32) NOT NULL DEFAULT 'SOCIAL_PROFILE'"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND COLUMN_NAME = 'canonical_lock_key'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD COLUMN `canonical_lock_key` VARCHAR(255) NULL"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND COLUMN_NAME = 'content_version'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD COLUMN `content_version` VARCHAR(64) NOT NULL DEFAULT 'v1'"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND COLUMN_NAME = 'is_fixture'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD COLUMN `is_fixture` TINYINT(1) NOT NULL DEFAULT 0"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND COLUMN_NAME = 'quarantine_status'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD COLUMN `quarantine_status` VARCHAR(32) NULL"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND INDEX_NAME = 'uq_listings_canonical_lock_key'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD UNIQUE INDEX `uq_listings_canonical_lock_key` (`canonical_lock_key`)"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'listings' AND INDEX_NAME = 'idx_listings_fixture_status'),
    'SELECT 1',
    "ALTER TABLE `listings` ADD INDEX `idx_listings_fixture_status` (`is_fixture`, `quarantine_status`)"
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Ensure `app_state_snapshots` exists for persistent state sync
CREATE TABLE IF NOT EXISTS `app_state_snapshots` (
  `key` VARCHAR(128) NOT NULL,
  `value_json` LONGTEXT NOT NULL,
  `version` INTEGER NOT NULL DEFAULT 1,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. Master Upgrade tables (Workspaces, Verification, Policy, Marketplace, Outbox)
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

-- 3. Creator Studio tables (Digital Products, Courses, Storefronts, Orders, Ledger)
CREATE TABLE IF NOT EXISTS `studio_stores` (
  `id` VARCHAR(191) NOT NULL,
  `owner_user_id` VARCHAR(191) NOT NULL,
  `owner_email` VARCHAR(191) NOT NULL,
  `handle` VARCHAR(191) NOT NULL,
  `display_name` VARCHAR(191) NOT NULL,
  `bio` TEXT NULL,
  `avatar_url` VARCHAR(191) NULL,
  `cover_url` VARCHAR(191) NULL,
  `template` VARCHAR(191) NOT NULL DEFAULT 'STOREFRONT',
  `theme_palette` VARCHAR(191) NOT NULL DEFAULT 'ivory-orange',
  `theme_mode` VARCHAR(191) NOT NULL DEFAULT 'light',
  `button_shape` VARCHAR(191) NOT NULL DEFAULT 'rounded',
  `hide_branding` BOOLEAN NOT NULL DEFAULT false,
  `is_verified` BOOLEAN NOT NULL DEFAULT false,
  `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `payout_connected` BOOLEAN NOT NULL DEFAULT false,
  `draft_revision_number` INTEGER NOT NULL DEFAULT 1,
  `published_revision_id` VARCHAR(191) NULL,
  `legacy_bio_username` VARCHAR(191) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_stores_handle_key`(`handle`),
  INDEX `studio_stores_owner_user_id_idx`(`owner_user_id`),
  INDEX `studio_stores_owner_email_idx`(`owner_email`),
  INDEX `studio_stores_status_idx`(`status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_handle_aliases` (
  `id` VARCHAR(191) NOT NULL,
  `store_id` VARCHAR(191) NOT NULL,
  `alias` VARCHAR(191) NOT NULL,
  `is_primary` BOOLEAN NOT NULL DEFAULT false,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_handle_aliases_alias_key`(`alias`),
  INDEX `studio_handle_aliases_store_id_idx`(`store_id`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`store_id`) REFERENCES `studio_stores`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_page_revisions` (
  `id` VARCHAR(191) NOT NULL,
  `store_id` VARCHAR(191) NOT NULL,
  `revision_number` INTEGER NOT NULL,
  `snapshot_json` LONGTEXT NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
  `published_by` VARCHAR(191) NULL,
  `published_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_page_revisions_store_id_revision_number_key`(`store_id`, `revision_number`),
  INDEX `studio_page_revisions_store_id_status_idx`(`store_id`, `status`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`store_id`) REFERENCES `studio_stores`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_blocks` (
  `id` VARCHAR(191) NOT NULL,
  `store_id` VARCHAR(191) NOT NULL,
  `type` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `subtitle` VARCHAR(191) NULL,
  `offer_id` VARCHAR(191) NULL,
  `target_url` VARCHAR(191) NULL,
  `thumbnail_url` VARCHAR(191) NULL,
  `config_json` JSON NULL,
  `display_order` INTEGER NOT NULL DEFAULT 0,
  `is_visible` BOOLEAN NOT NULL DEFAULT true,
  `is_featured` BOOLEAN NOT NULL DEFAULT false,
  `scheduled_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX `studio_blocks_store_id_display_order_idx`(`store_id`, `display_order`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`store_id`) REFERENCES `studio_stores`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_offers` (
  `id` VARCHAR(191) NOT NULL,
  `store_id` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `type` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `subtitle` VARCHAR(191) NULL,
  `description` TEXT NULL,
  `cover_url` VARCHAR(191) NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `price_minor` INTEGER NOT NULL DEFAULT 0,
  `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
  `fulfillment_note` VARCHAR(191) NULL,
  `access_duration` VARCHAR(191) NULL,
  `refund_policy` VARCHAR(191) NULL,
  `cta_label` VARCHAR(191) NULL,
  `add_on_offer_id` VARCHAR(191) NULL,
  `private_asset_key` VARCHAR(191) NULL,
  `metadata_json` JSON NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_offers_store_id_slug_key`(`store_id`, `slug`),
  INDEX `studio_offers_store_id_status_idx`(`store_id`, `status`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`store_id`) REFERENCES `studio_stores`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_orders` (
  `id` VARCHAR(191) NOT NULL,
  `store_id` VARCHAR(191) NOT NULL,
  `purpose` VARCHAR(191) NOT NULL DEFAULT 'STORE_ORDER',
  `idempotency_key` VARCHAR(191) NOT NULL,
  `buyer_email` VARCHAR(191) NOT NULL,
  `buyer_name` VARCHAR(191) NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `subtotal_minor` INTEGER NOT NULL,
  `discount_minor` INTEGER NOT NULL DEFAULT 0,
  `tax_minor` INTEGER NOT NULL DEFAULT 0,
  `fee_basis_minor` INTEGER NOT NULL,
  `platform_fee_bps` INTEGER NOT NULL,
  `platform_fee_minor` INTEGER NOT NULL,
  `provider_fee_minor` INTEGER NOT NULL DEFAULT 0,
  `seller_net_minor` INTEGER NOT NULL,
  `total_payable_minor` INTEGER NOT NULL,
  `plan_code_snapshot` VARCHAR(191) NOT NULL,
  `plan_version_snapshot` INTEGER NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'CREATED',
  `attribution_source` VARCHAR(191) NULL,
  `quote_expires_at` DATETIME(3) NOT NULL,
  `paid_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_orders_idempotency_key_key`(`idempotency_key`),
  INDEX `studio_orders_store_id_status_created_at_idx`(`store_id`, `status`, `created_at`),
  INDEX `studio_orders_buyer_email_idx`(`buyer_email`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`store_id`) REFERENCES `studio_stores`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_ledger_entries` (
  `id` VARCHAR(191) NOT NULL,
  `order_id` VARCHAR(191) NOT NULL,
  `entry_type` VARCHAR(191) NOT NULL,
  `amount_minor` INTEGER NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `description` VARCHAR(191) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `studio_ledger_entries_order_id_created_at_idx`(`order_id`, `created_at`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`order_id`) REFERENCES `studio_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_entitlements` (
  `id` VARCHAR(191) NOT NULL,
  `order_id` VARCHAR(191) NOT NULL,
  `offer_id` VARCHAR(191) NOT NULL,
  `buyer_email` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
  `granted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expires_at` DATETIME(3) NULL,
  `revoked_at` DATETIME(3) NULL,
  UNIQUE INDEX `studio_entitlements_order_id_offer_id_buyer_email_key`(`order_id`, `offer_id`, `buyer_email`),
  INDEX `studio_entitlements_buyer_email_status_idx`(`buyer_email`, `status`),
  PRIMARY KEY (`id`),
  FOREIGN KEY (`order_id`) REFERENCES `studio_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_plan_versions` (
  `id` VARCHAR(191) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `version` INTEGER NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `price_monthly_minor` INTEGER NOT NULL,
  `price_annual_minor` INTEGER NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
  `platform_fee_bps` INTEGER NOT NULL,
  `max_offers` INTEGER NULL,
  `max_creators` INTEGER NOT NULL DEFAULT 1,
  `is_active` BOOLEAN NOT NULL DEFAULT true,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_plan_versions_code_version_key`(`code`, `version`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_outbox_jobs` (
  `id` VARCHAR(191) NOT NULL,
  `job_type` VARCHAR(191) NOT NULL,
  `business_key` VARCHAR(191) NOT NULL,
  `payload_json` JSON NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
  `attempts` INTEGER NOT NULL DEFAULT 0,
  `next_retry_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `last_error` VARCHAR(191) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `studio_outbox_jobs_business_key_key`(`business_key`),
  INDEX `studio_outbox_jobs_status_next_retry_at_idx`(`status`, `next_retry_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 4. System-only Studio plan definitions (NOT demo data)
INSERT IGNORE INTO `studio_plan_versions`
  (`id`, `code`, `version`, `name`, `price_monthly_minor`, `price_annual_minor`, `currency`, `platform_fee_bps`, `max_offers`, `max_creators`, `is_active`)
VALUES
  ('plan-free-v1', 'FREE', 1, 'Free', 0, 0, 'INR', 500, 3, 1, true),
  ('plan-pro-v1', 'PRO', 1, 'Creator Pro', 29900, 299000, 'INR', 200, NULL, 1, true),
  ('plan-agency-v1', 'AGENCY', 1, 'Agency', 99900, 999000, 'INR', 100, NULL, 10, true);

-- ============================================================================
-- Razorpay Gateway Config, Real Transactions & Tax Invoices (Auto-added)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `razorpay_gateway_config` (
  `id` VARCHAR(64) NOT NULL DEFAULT 'default',
  `enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `mode` VARCHAR(16) NOT NULL DEFAULT 'TEST',
  `test_key_id` VARCHAR(191) NULL,
  `test_key_secret_enc` TEXT NULL,
  `live_key_id` VARCHAR(191) NULL,
  `live_key_secret_enc` TEXT NULL,
  `webhook_secret_enc` TEXT NULL,
  `enable_leaderboard` TINYINT(1) NOT NULL DEFAULT 1,
  `enable_bio_store` TINYINT(1) NOT NULL DEFAULT 1,
  `enable_plans` TINYINT(1) NOT NULL DEFAULT 1,
  `enable_cpc` TINYINT(1) NOT NULL DEFAULT 1,
  `default_currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
  `tax_percent` INT NOT NULL DEFAULT 0,
  `invoice_prefix` VARCHAR(16) NOT NULL DEFAULT 'DGP',
  `business_name` VARCHAR(191) NOT NULL DEFAULT 'Degepe',
  `business_email` VARCHAR(191) NOT NULL DEFAULT 'support@degepe.com',
  `business_gstin` VARCHAR(64) NULL,
  `business_address` TEXT NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT IGNORE INTO `razorpay_gateway_config` (
  `id`, `enabled`, `mode`, `default_currency`, `tax_percent`, `invoice_prefix`, `business_name`, `business_email`
) VALUES (
  'default', 1, 'TEST', 'INR', 0, 'DGP', 'Degepe', 'support@degepe.com'
);

CREATE TABLE IF NOT EXISTS `razorpay_transactions` (
  `id` VARCHAR(64) NOT NULL,
  `invoice_number` VARCHAR(64) NOT NULL,
  `purpose` VARCHAR(48) NOT NULL DEFAULT 'GENERAL',
  `mode` VARCHAR(16) NOT NULL DEFAULT 'TEST',
  `status` VARCHAR(32) NOT NULL DEFAULT 'CREATED',
  `razorpay_order_id` VARCHAR(128) NOT NULL,
  `razorpay_payment_id` VARCHAR(128) NULL,
  `razorpay_signature` VARCHAR(256) NULL,
  `amount_minor` INT NOT NULL,
  `subtotal_minor` INT NOT NULL,
  `tax_minor` INT NOT NULL DEFAULT 0,
  `fee_minor` INT NOT NULL DEFAULT 0,
  `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
  `usd_amount_cents` INT NOT NULL DEFAULT 0,
  `refunded_minor` INT NOT NULL DEFAULT 0,
  `refund_id` VARCHAR(128) NULL,
  `refund_reason` VARCHAR(255) NULL,
  `receipt` VARCHAR(64) NOT NULL,
  `item_title` VARCHAR(255) NOT NULL,
  `item_ref_id` VARCHAR(128) NULL,
  `payer_name` VARCHAR(191) NULL,
  `payer_email` VARCHAR(191) NOT NULL,
  `payer_contact` VARCHAR(64) NULL,
  `metadata_json` LONGTEXT NULL,
  `webhook_event_id` VARCHAR(128) NULL,
  `paid_at` DATETIME(3) NULL,
  `refunded_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_rzp_tx_invoice_number` (`invoice_number`),
  UNIQUE INDEX `uq_rzp_tx_order_id` (`razorpay_order_id`),
  UNIQUE INDEX `uq_rzp_tx_payment_id` (`razorpay_payment_id`),
  INDEX `idx_rzp_tx_status_mode_created` (`status`, `mode`, `created_at`),
  INDEX `idx_rzp_tx_payer_email` (`payer_email`),
  INDEX `idx_rzp_tx_purpose` (`purpose`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `razorpay_invoices` (
  `id` VARCHAR(64) NOT NULL,
  `transaction_id` VARCHAR(64) NOT NULL,
  `invoice_number` VARCHAR(64) NOT NULL,
  `issued_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `seller_name` VARCHAR(191) NOT NULL,
  `seller_email` VARCHAR(191) NOT NULL,
  `seller_gstin` VARCHAR(64) NULL,
  `seller_address` TEXT NULL,
  `buyer_name` VARCHAR(191) NOT NULL,
  `buyer_email` VARCHAR(191) NOT NULL,
  `line_item_title` VARCHAR(255) NOT NULL,
  `line_item_category` VARCHAR(64) NOT NULL,
  `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
  `subtotal_minor` INT NOT NULL,
  `tax_percent` INT NOT NULL DEFAULT 0,
  `tax_minor` INT NOT NULL DEFAULT 0,
  `fee_minor` INT NOT NULL DEFAULT 0,
  `total_minor` INT NOT NULL,
  `payment_ref` VARCHAR(128) NULL,
  `order_ref` VARCHAR(128) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'PAID',
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_rzp_inv_transaction_id` (`transaction_id`),
  UNIQUE INDEX `uq_rzp_inv_number` (`invoice_number`),
  INDEX `idx_rzp_inv_buyer_email` (`buyer_email`),
  INDEX `idx_rzp_inv_issued_at` (`issued_at`),
  CONSTRAINT `fk_rzp_inv_tx` FOREIGN KEY (`transaction_id`) REFERENCES `razorpay_transactions`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
