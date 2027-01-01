-- =====================================================================
-- Degepe Full Idempotent MySQL Sync Script (Hostinger phpMyAdmin Safe)
-- Date: 2027-01-01
-- SAFE TO RE-RUN: Uses CREATE TABLE IF NOT EXISTS & INFORMATION_SCHEMA
-- guards. Never drops or deletes existing user/production data.
-- =====================================================================

-- 1. Core App State Snapshots (synced settings, gallery, community, bg)
CREATE TABLE IF NOT EXISTS `app_state_snapshots` (
  `key` VARCHAR(128) NOT NULL,
  `value_json` LONGTEXT NOT NULL,
  `version` INT NOT NULL DEFAULT 1,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. Generic App Settings (SMTP, Push, Telegram, Unified Plans)
CREATE TABLE IF NOT EXISTS `degepe_app_settings` (
  `key` VARCHAR(128) NOT NULL,
  `value_json` LONGTEXT NOT NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 3. Registered Users (supports Email + Mobile Number login)
CREATE TABLE IF NOT EXISTS `degepe_users` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(32) NULL,
  `display_name` VARCHAR(191) NOT NULL,
  `role` VARCHAR(32) NOT NULL DEFAULT 'USER',
  `password_hash` VARCHAR(255) NOT NULL,
  `email_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_degepe_users_email` (`email`),
  KEY `idx_degepe_users_phone` (`phone`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Idempotently add `phone` column & index if upgrading an older `degepe_users` table
SET @has_phone := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'degepe_users' AND COLUMN_NAME = 'phone'
);
SET @sql_add_phone := IF(
  @has_phone = 0,
  'ALTER TABLE `degepe_users` ADD COLUMN `phone` VARCHAR(32) NULL AFTER `email`',
  'SELECT "degepe_users.phone already exists"'
);
PREPARE stmt FROM @sql_add_phone;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @has_phone_idx := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'degepe_users' AND INDEX_NAME = 'idx_degepe_users_phone'
);
SET @sql_add_phone_idx := IF(
  @has_phone_idx = 0,
  'CREATE INDEX `idx_degepe_users_phone` ON `degepe_users` (`phone`)',
  'SELECT "idx_degepe_users_phone already exists"'
);
PREPARE stmt FROM @sql_add_phone_idx;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 4. Email OTP Verification (Anti-Spam Step-by-Step Sign-Up) [NEW]
CREATE TABLE IF NOT EXISTS `degepe_email_otps` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `otp_hash` VARCHAR(128) NOT NULL,
  `purpose` VARCHAR(32) NOT NULL DEFAULT 'REGISTER',
  `expires_at` DATETIME(3) NOT NULL,
  `attempts` INT NOT NULL DEFAULT 0,
  `verified_at` DATETIME(3) NULL,
  `consumed_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_degepe_otps_email` (`email`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 5. Password Reset Tokens
CREATE TABLE IF NOT EXISTS `degepe_password_resets` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `token_hash` VARCHAR(128) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `used_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_degepe_resets_token` (`token_hash`),
  KEY `idx_degepe_resets_email` (`email`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 6. Email Audit Logs
CREATE TABLE IF NOT EXISTS `degepe_email_logs` (
  `id` VARCHAR(64) NOT NULL,
  `event` VARCHAR(40) NOT NULL,
  `to_email` VARCHAR(191) NOT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `status` VARCHAR(16) NOT NULL,
  `message_id` VARCHAR(191) NULL,
  `error` TEXT NULL,
  `meta_json` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `idx_email_logs_created` (`created_at`),
  INDEX `idx_email_logs_event` (`event`),
  INDEX `idx_email_logs_status` (`status`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 7. Social Ownership Verification Codes
CREATE TABLE IF NOT EXISTS `degepe_verification_codes` (
  `id` VARCHAR(64) NOT NULL,
  `listing_id` VARCHAR(128) NOT NULL,
  `normalized_url` VARCHAR(512) NOT NULL,
  `platform` VARCHAR(64) NOT NULL,
  `code` VARCHAR(32) NOT NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  `manual_review_requested` TINYINT(1) NOT NULL DEFAULT 0,
  `verified_via` VARCHAR(128) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `verified_at` DATETIME(3) NULL,
  `destroyed_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_degepe_verify_code` (`code`),
  KEY `idx_degepe_verify_listing` (`listing_id`, `status`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 8. Cached Social Avatars / Media Assets
CREATE TABLE IF NOT EXISTS `degepe_media_assets` (
  `name` VARCHAR(160) NOT NULL,
  `mime_type` VARCHAR(64) NOT NULL,
  `data_base64` LONGTEXT NOT NULL,
  `size_bytes` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 9. Push Subscriptions & Campaigns
CREATE TABLE IF NOT EXISTS `degepe_push_subscriptions` (
  `id` VARCHAR(64) NOT NULL,
  `channel` VARCHAR(24) NOT NULL DEFAULT 'WEB_PUSH',
  `endpoint_hash` CHAR(64) NOT NULL,
  `endpoint` TEXT NOT NULL,
  `p256dh` VARCHAR(255) NOT NULL DEFAULT '',
  `auth` VARCHAR(128) NOT NULL DEFAULT '',
  `user_email` VARCHAR(191) NULL,
  `user_role` VARCHAR(40) NULL,
  `platform` VARCHAR(24) NOT NULL DEFAULT 'web',
  `device_label` VARCHAR(128) NOT NULL DEFAULT '',
  `user_agent` VARCHAR(255) NOT NULL DEFAULT '',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `fail_count` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `last_seen_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_endpoint_hash` (`endpoint_hash`),
  KEY `idx_active_platform` (`is_active`, `platform`),
  KEY `idx_user_email` (`user_email`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `degepe_push_campaigns` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `body` TEXT NOT NULL,
  `category` VARCHAR(32) NOT NULL DEFAULT 'OFFER',
  `audience` VARCHAR(32) NOT NULL DEFAULT 'ALL',
  `target_email` VARCHAR(191) NULL,
  `action_url` VARCHAR(500) NOT NULL DEFAULT '/',
  `image_url` VARCHAR(500) NULL,
  `media_url` VARCHAR(500) NULL,
  `media_type` VARCHAR(16) NULL,
  `extra_url` VARCHAR(500) NULL,
  `extra_url_label` VARCHAR(64) NULL,
  `total_targeted` INT NOT NULL DEFAULT 0,
  `sent_count` INT NOT NULL DEFAULT 0,
  `failed_count` INT NOT NULL DEFAULT 0,
  `web_sent` INT NOT NULL DEFAULT 0,
  `fcm_sent` INT NOT NULL DEFAULT 0,
  `created_by` VARCHAR(191) NOT NULL DEFAULT 'admin',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_created_at` (`created_at`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 10. Razorpay Gateway, Transactions & Invoices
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
