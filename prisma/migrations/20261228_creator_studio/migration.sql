-- Degepe Creator Studio additive migration (MySQL 8+)
-- Safe to run repeatedly via CREATE TABLE IF NOT EXISTS.
-- Strictly isolated from existing leaderboard, voting, bio subscription, and CPC tables.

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

-- Seed default versioned INR Studio plans idempotently
INSERT IGNORE INTO `studio_plan_versions`
  (`id`, `code`, `version`, `name`, `price_monthly_minor`, `price_annual_minor`, `currency`, `platform_fee_bps`, `max_offers`, `max_creators`, `is_active`)
VALUES
  ('plan-free-v1', 'FREE', 1, 'Free', 0, 0, 'INR', 500, 3, 1, true),
  ('plan-pro-v1', 'PRO', 1, 'Creator Pro', 29900, 299000, 'INR', 200, NULL, 1, true),
  ('plan-agency-v1', 'AGENCY', 1, 'Agency', 99900, 999000, 'INR', 100, NULL, 10, true);
