-- ============================================================================
-- Degepe Razorpay Gateway, Real Transactions & Tax Invoices (MySQL / MariaDB)
-- Safe to run repeatedly in Hostinger phpMyAdmin or MySQL CLI.
-- ZERO secrets hardcoded — configure Test/Live keys via .env or /admin?tab=gateways.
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
