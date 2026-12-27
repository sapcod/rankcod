-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password_hash` VARCHAR(191) NULL,
    `email_verified_at` DATETIME(3) NULL,
    `two_factor_secret` VARCHAR(191) NULL,
    `two_factor_enabled` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_profiles` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `display_name` VARCHAR(191) NOT NULL,
    `avatar_url` VARCHAR(191) NULL,
    `country_code` VARCHAR(191) NOT NULL DEFAULT 'US',
    `preferred_currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `preferred_language` VARCHAR(191) NOT NULL DEFAULT 'en',
    `bio` VARCHAR(191) NULL,
    `notify_email_digest` BOOLEAN NOT NULL DEFAULT false,
    `notify_rank_alerts` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `user_profiles_user_id_key`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_sessions` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `token_hash` VARCHAR(191) NOT NULL,
    `ip_address` VARCHAR(191) NULL,
    `user_agent` VARCHAR(191) NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `user_sessions_token_hash_key`(`token_hash`),
    INDEX `user_sessions_user_id_expires_at_idx`(`user_id`, `expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `roles_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `permissions_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `id` VARCHAR(191) NOT NULL,
    `role_id` VARCHAR(191) NOT NULL,
    `permission_id` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `role_permissions_role_id_permission_id_key`(`role_id`, `permission_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_role_assignments` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `role_id` VARCHAR(191) NOT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `user_role_assignments_user_id_role_id_key`(`user_id`, `role_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `email_verifications` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `token_hash` VARCHAR(191) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `consumed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `email_verifications_token_hash_key`(`token_hash`),
    INDEX `email_verifications_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_consents` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `consent_type` VARCHAR(191) NOT NULL,
    `version` VARCHAR(191) NOT NULL,
    `granted` BOOLEAN NOT NULL,
    `ip_address` VARCHAR(191) NULL,
    `user_agent` VARCHAR(191) NULL,
    `recorded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `user_consents_user_id_consent_type_idx`(`user_id`, `consent_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `platforms` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `official_domain` VARCHAR(191) NOT NULL,
    `logo_url` VARCHAR(191) NULL,
    `url_validation_regex` VARCHAR(191) NULL,
    `supported_listing_type` VARCHAR(191) NOT NULL DEFAULT 'PROFILE',
    `platform_category` ENUM('SOCIAL', 'VIDEO', 'MUSIC_AUDIO', 'PROFESSIONAL', 'PUBLISHING', 'GAMING', 'BUSINESS', 'OTHER') NOT NULL,
    `status` ENUM('ACTIVE', 'DISABLED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
    `requires_manual_review` BOOLEAN NOT NULL DEFAULT true,
    `display_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `platforms_name_key`(`name`),
    UNIQUE INDEX `platforms_slug_key`(`slug`),
    INDEX `platforms_platform_category_status_display_order_idx`(`platform_category`, `status`, `display_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categories` (
    `id` VARCHAR(191) NOT NULL,
    `parent_id` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `icon` VARCHAR(191) NULL,
    `moderation_required` BOOLEAN NOT NULL DEFAULT true,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `display_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `categories_slug_key`(`slug`),
    INDEX `categories_parent_id_is_active_display_order_idx`(`parent_id`, `is_active`, `display_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `category_platforms` (
    `id` VARCHAR(191) NOT NULL,
    `category_id` VARCHAR(191) NOT NULL,
    `platform_id` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `category_platforms_category_id_platform_id_key`(`category_id`, `platform_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_tags` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `listing_tags_name_key`(`name`),
    UNIQUE INDEX `listing_tags_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_tag_assignments` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `tag_id` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `listing_tag_assignments_listing_id_tag_id_key`(`listing_id`, `tag_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listings` (
    `id` VARCHAR(191) NOT NULL,
    `owner_id` VARCHAR(191) NOT NULL,
    `platform_id` VARCHAR(191) NOT NULL,
    `primary_category_id` VARCHAR(191) NOT NULL,
    `subcategory_id` VARCHAR(191) NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `display_name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `public_url` VARCHAR(191) NOT NULL,
    `normalized_url` VARCHAR(191) NOT NULL,
    `country_code` VARCHAR(191) NOT NULL,
    `language_code` VARCHAR(191) NOT NULL DEFAULT 'en',
    `logo_url` VARCHAR(191) NULL,
    `banner_url` VARCHAR(191) NULL,
    `private_contact_email` VARCHAR(191) NOT NULL,
    `ownership_confirmed` BOOLEAN NOT NULL DEFAULT false,
    `is_verified` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'ARCHIVED') NOT NULL DEFAULT 'PENDING_REVIEW',
    `rejection_reason` VARCHAR(191) NULL,
    `outbound_clicks` INTEGER NOT NULL DEFAULT 0,
    `approved_at` DATETIME(3) NULL,
    `suspended_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `listings_slug_key`(`slug`),
    UNIQUE INDEX `listings_normalized_url_key`(`normalized_url`),
    INDEX `listings_status_primary_category_id_idx`(`status`, `primary_category_id`),
    INDEX `listings_status_platform_id_idx`(`status`, `platform_id`),
    INDEX `listings_owner_id_status_idx`(`owner_id`, `status`),
    INDEX `listings_country_code_idx`(`country_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_media` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `media_type` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `alt_text` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `listing_media_listing_id_idx`(`listing_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_reviews` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `reviewer_id` VARCHAR(191) NOT NULL,
    `decision` ENUM('APPROVED', 'REJECTED', 'SUSPENDED', 'REQUESTED_CHANGES') NOT NULL,
    `reason` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `listing_reviews_listing_id_created_at_idx`(`listing_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_reports` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `reporter_email` VARCHAR(191) NULL,
    `reason` VARCHAR(191) NOT NULL,
    `details` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resolved_at` DATETIME(3) NULL,

    INDEX `listing_reports_listing_id_status_idx`(`listing_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_status_history` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `from_status` ENUM('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'ARCHIVED') NULL,
    `to_status` ENUM('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'ARCHIVED') NOT NULL,
    `changed_by` VARCHAR(191) NULL,
    `reason` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `listing_status_history_listing_id_created_at_idx`(`listing_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `moderation_actions` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `moderator_id` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(191) NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `moderation_actions_listing_id_created_at_idx`(`listing_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `competitions` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('DAILY', 'WEEKLY', 'MONTHLY', 'ALL_TIME') NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `min_initial_bid_cents` INTEGER NOT NULL DEFAULT 100,
    `min_increment_cents` INTEGER NOT NULL DEFAULT 100,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `competitions_type_key`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `competition_periods` (
    `id` VARCHAR(191) NOT NULL,
    `competition_id` VARCHAR(191) NOT NULL,
    `period_key` VARCHAR(191) NOT NULL,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `status` ENUM('UPCOMING', 'ACTIVE', 'ENDED', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `competition_periods_status_starts_at_ends_at_idx`(`status`, `starts_at`, `ends_at`),
    UNIQUE INDEX `competition_periods_competition_id_period_key_key`(`competition_id`, `period_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `competition_entries` (
    `id` VARCHAR(191) NOT NULL,
    `competition_period_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `current_bid_usd_cents` INTEGER NOT NULL DEFAULT 0,
    `total_contributed_cents` INTEGER NOT NULL DEFAULT 0,
    `first_confirmed_payment_at` DATETIME(3) NULL,
    `last_confirmed_payment_at` DATETIME(3) NULL,
    `last_rank` INTEGER NULL,
    `previous_rank` INTEGER NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `competition_entries_competition_period_id_current_bid_usd_ce_idx`(`competition_period_id`, `current_bid_usd_cents` DESC, `first_confirmed_payment_at` ASC),
    UNIQUE INDEX `competition_entries_competition_period_id_listing_id_key`(`competition_period_id`, `listing_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bids` (
    `id` VARCHAR(191) NOT NULL,
    `competition_entry_id` VARCHAR(191) NOT NULL,
    `payment_order_id` VARCHAR(191) NULL,
    `previous_amount_cents` INTEGER NOT NULL,
    `new_amount_cents` INTEGER NOT NULL,
    `increment_cents` INTEGER NOT NULL,
    `confirmed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `bids_payment_order_id_key`(`payment_order_id`),
    INDEX `bids_competition_entry_id_confirmed_at_idx`(`competition_entry_id`, `confirmed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bid_transactions` (
    `id` VARCHAR(191) NOT NULL,
    `competition_entry_id` VARCHAR(191) NOT NULL,
    `payment_order_id` VARCHAR(191) NULL,
    `delta_usd_cents` INTEGER NOT NULL,
    `balance_after_cents` INTEGER NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `bid_transactions_competition_entry_id_created_at_idx`(`competition_entry_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `leaderboard_snapshots` (
    `id` VARCHAR(191) NOT NULL,
    `competition_period_id` VARCHAR(191) NOT NULL,
    `category_id` VARCHAR(191) NULL,
    `captured_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `leaderboard_snapshots_competition_period_id_category_id_capt_idx`(`competition_period_id`, `category_id`, `captured_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `leaderboard_positions` (
    `id` VARCHAR(191) NOT NULL,
    `snapshot_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `rank` INTEGER NOT NULL,
    `bid_usd_cents` INTEGER NOT NULL,

    INDEX `leaderboard_positions_snapshot_id_rank_idx`(`snapshot_id`, `rank`),
    UNIQUE INDEX `leaderboard_positions_snapshot_id_listing_id_key`(`snapshot_id`, `listing_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_provider_accounts` (
    `id` VARCHAR(191) NOT NULL,
    `provider_code` VARCHAR(191) NOT NULL,
    `display_name` VARCHAR(191) NOT NULL,
    `supported_currencies` JSON NOT NULL,
    `merchant_country` VARCHAR(191) NOT NULL DEFAULT 'IN',
    `is_enabled` BOOLEAN NOT NULL DEFAULT false,
    `is_sandbox` BOOLEAN NOT NULL DEFAULT true,
    `config_metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payment_provider_accounts_provider_code_key`(`provider_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `currency_rates` (
    `id` VARCHAR(191) NOT NULL,
    `base_currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `quote_currency` VARCHAR(191) NOT NULL,
    `rate_decimal` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL,
    `captured_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expires_at` DATETIME(3) NOT NULL,

    INDEX `currency_rates_base_currency_quote_currency_captured_at_idx`(`base_currency`, `quote_currency`, `captured_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `checkout_quotes` (
    `id` VARCHAR(191) NOT NULL,
    `currency_rate_id` VARCHAR(191) NULL,
    `usd_amount_cents` INTEGER NOT NULL,
    `checkout_currency` VARCHAR(191) NOT NULL,
    `checkout_amount_minor` INTEGER NOT NULL,
    `exchange_rate_snapshot` VARCHAR(191) NOT NULL,
    `rate_source` VARCHAR(191) NOT NULL,
    `fee_amount_cents` INTEGER NOT NULL DEFAULT 0,
    `tax_amount_cents` INTEGER NOT NULL DEFAULT 0,
    `total_payable_minor` INTEGER NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `checkout_quotes_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_orders` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `competition_entry_id` VARCHAR(191) NOT NULL,
    `checkout_quote_id` VARCHAR(191) NOT NULL,
    `provider_account_id` VARCHAR(191) NULL,
    `provider` VARCHAR(191) NOT NULL,
    `provider_order_id` VARCHAR(191) NULL,
    `idempotency_key` VARCHAR(191) NOT NULL,
    `status` ENUM('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'CHARGEBACK') NOT NULL DEFAULT 'CREATED',
    `usd_amount_cents` INTEGER NOT NULL,
    `checkout_currency` VARCHAR(191) NOT NULL,
    `checkout_amount_minor` INTEGER NOT NULL,
    `settlement_currency` VARCHAR(191) NULL,
    `settlement_amount_minor` INTEGER NULL,
    `exchange_rate_snapshot` VARCHAR(191) NOT NULL,
    `fee_amount_cents` INTEGER NOT NULL DEFAULT 0,
    `tax_amount_cents` INTEGER NOT NULL DEFAULT 0,
    `paid_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payment_orders_provider_order_id_key`(`provider_order_id`),
    UNIQUE INDEX `payment_orders_idempotency_key_key`(`idempotency_key`),
    INDEX `payment_orders_user_id_status_created_at_idx`(`user_id`, `status`, `created_at`),
    INDEX `payment_orders_competition_entry_id_status_idx`(`competition_entry_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_events` (
    `id` VARCHAR(191) NOT NULL,
    `payment_order_id` VARCHAR(191) NULL,
    `provider` VARCHAR(191) NOT NULL,
    `provider_event_id` VARCHAR(191) NOT NULL,
    `event_type` VARCHAR(191) NOT NULL,
    `payload` JSON NOT NULL,
    `signature_valid` BOOLEAN NOT NULL,
    `processed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `payment_events_payment_order_id_idx`(`payment_order_id`),
    UNIQUE INDEX `payment_events_provider_provider_event_id_key`(`provider`, `provider_event_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `financial_ledger` (
    `id` VARCHAR(191) NOT NULL,
    `payment_order_id` VARCHAR(191) NOT NULL,
    `entry_type` ENUM('BID_CREDIT', 'REFUND_DEBIT', 'PARTIAL_REFUND_DEBIT', 'CHARGEBACK_DEBIT', 'ADJUSTMENT_CREDIT', 'ADJUSTMENT_DEBIT') NOT NULL,
    `amount_usd_cents` INTEGER NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `description` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `financial_ledger_created_at_idx`(`created_at`),
    UNIQUE INDEX `financial_ledger_payment_order_id_entry_type_key`(`payment_order_id`, `entry_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refunds` (
    `id` VARCHAR(191) NOT NULL,
    `payment_order_id` VARCHAR(191) NOT NULL,
    `amount_usd_cents` INTEGER NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'REQUESTED',
    `provider_ref` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_at` DATETIME(3) NULL,

    INDEX `refunds_payment_order_id_idx`(`payment_order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoices` (
    `id` VARCHAR(191) NOT NULL,
    `payment_order_id` VARCHAR(191) NOT NULL,
    `invoice_number` VARCHAR(191) NOT NULL,
    `issued_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `subtotal_cents` INTEGER NOT NULL,
    `tax_cents` INTEGER NOT NULL DEFAULT 0,
    `total_cents` INTEGER NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `pdf_url` VARCHAR(191) NULL,

    UNIQUE INDEX `invoices_payment_order_id_key`(`payment_order_id`),
    UNIQUE INDEX `invoices_invoice_number_key`(`invoice_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `watchlists` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `alert_rank` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `watchlists_user_id_listing_id_key`(`user_id`, `listing_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `link_url` VARCHAR(191) NULL,
    `read_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifications_user_id_read_at_created_at_idx`(`user_id`, `read_at`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `activity_events` (
    `id` VARCHAR(191) NOT NULL,
    `event_type` VARCHAR(191) NOT NULL,
    `actor_label` VARCHAR(191) NOT NULL,
    `summary` VARCHAR(191) NOT NULL,
    `metadata` JSON NULL,
    `is_public` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `activity_events_is_public_created_at_idx`(`is_public`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `click_events` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `ip_hash` VARCHAR(191) NULL,
    `referrer` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `click_events_listing_id_created_at_idx`(`listing_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_winners` (
    `id` VARCHAR(191) NOT NULL,
    `competition_period_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `rank` INTEGER NOT NULL,
    `final_bid_usd_cents` INTEGER NOT NULL,
    `archived_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `daily_winners_competition_period_id_rank_key`(`competition_period_id`, `rank`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `weekly_winners` (
    `id` VARCHAR(191) NOT NULL,
    `competition_period_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `rank` INTEGER NOT NULL,
    `final_bid_usd_cents` INTEGER NOT NULL,
    `archived_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `weekly_winners_competition_period_id_rank_key`(`competition_period_id`, `rank`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `monthly_winners` (
    `id` VARCHAR(191) NOT NULL,
    `competition_period_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `rank` INTEGER NOT NULL,
    `final_bid_usd_cents` INTEGER NOT NULL,
    `archived_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `monthly_winners_competition_period_id_rank_key`(`competition_period_id`, `rank`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `email_subscriptions` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `topic` VARCHAR(191) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `email_subscriptions_email_topic_key`(`email`, `topic`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_settings` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `value` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `admin_settings_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `actor_id` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `target_type` VARCHAR(191) NOT NULL,
    `target_id` VARCHAR(191) NULL,
    `details` JSON NULL,
    `ip_address` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `admin_audit_logs_action_created_at_idx`(`action`, `created_at`),
    INDEX `admin_audit_logs_target_type_target_id_idx`(`target_type`, `target_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feature_flags` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `is_enabled` BOOLEAN NOT NULL DEFAULT false,
    `description` VARCHAR(191) NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `feature_flags_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `content_pages` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `body_md` VARCHAR(191) NOT NULL,
    `is_published` BOOLEAN NOT NULL DEFAULT true,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `content_pages_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `announcements` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `level` VARCHAR(191) NOT NULL DEFAULT 'INFO',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `starts_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ends_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `privacy_requests` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `request_type` VARCHAR(191) NOT NULL,
    `status` ENUM('OPEN', 'IN_PROGRESS', 'COMPLETED', 'REJECTED') NOT NULL DEFAULT 'OPEN',
    `notes` VARCHAR(191) NULL,
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resolved_at` DATETIME(3) NULL,

    INDEX `privacy_requests_user_id_status_idx`(`user_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cookie_consents` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NULL,
    `anonymous_id` VARCHAR(191) NULL,
    `preferences` JSON NOT NULL,
    `version` VARCHAR(191) NOT NULL,
    `recorded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `restricted_countries` (
    `id` VARCHAR(191) NOT NULL,
    `country_code` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `restricted_countries_country_code_key`(`country_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blocked_domains` (
    `id` VARCHAR(191) NOT NULL,
    `domain` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `blocked_domains_domain_key`(`domain`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `risk_events` (
    `id` VARCHAR(191) NOT NULL,
    `event_type` VARCHAR(191) NOT NULL,
    `severity` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM',
    `summary` VARCHAR(191) NOT NULL,
    `metadata` JSON NULL,
    `resolved` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `risk_events_resolved_severity_created_at_idx`(`resolved`, `severity`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `data_retention_logs` (
    `id` VARCHAR(191) NOT NULL,
    `entity_type` VARCHAR(191) NOT NULL,
    `records_purged` INTEGER NOT NULL,
    `policy_name` VARCHAR(191) NOT NULL,
    `executed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_preferences` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `opted_in` BOOLEAN NOT NULL DEFAULT false,
    `auto_matchmaking` BOOLEAN NOT NULL DEFAULT true,
    `allow_challenges` BOOLEAN NOT NULL DEFAULT true,
    `allow_nominations` BOOLEAN NOT NULL DEFAULT true,
    `allow_cross_platform` BOOLEAN NOT NULL DEFAULT true,
    `allow_international` BOOLEAN NOT NULL DEFAULT true,
    `allow_tournaments` BOOLEAN NOT NULL DEFAULT true,
    `paused` BOOLEAN NOT NULL DEFAULT false,
    `preferred_duration_hr` INTEGER NOT NULL DEFAULT 24,
    `max_simultaneous` INTEGER NOT NULL DEFAULT 2,
    `preferred_categories` JSON NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `battle_preferences_user_id_key`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battles` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `format` ENUM('ONE_VS_ONE', 'MULTI_CREATOR', 'KNOCKOUT_TOURNAMENT', 'ROUND_ROBIN', 'DEFEND_THE_CROWN', 'TEAM_BATTLE', 'RISING_STAR', 'WILDCARD') NOT NULL DEFAULT 'ONE_VS_ONE',
    `status` ENUM('DRAFT', 'PROPOSED', 'AWAITING_CONSENT', 'MATCHMAKING_PENDING', 'SCHEDULED', 'UPCOMING', 'LIVE', 'VOTING_CLOSED', 'UNDER_REVIEW', 'RESULT_VERIFIED', 'COMPLETED', 'DRAW', 'NO_RESULT', 'DISPUTED', 'RESCHEDULED', 'CANCELLED', 'FORFEITED', 'ARCHIVED') NOT NULL DEFAULT 'UPCOMING',
    `category_slug` VARCHAR(191) NULL,
    `platform_slug` VARCHAR(191) NULL,
    `country_code` VARCHAR(191) NULL,
    `duration_hours` INTEGER NOT NULL DEFAULT 24,
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NOT NULL,
    `winner_listing_id` VARCHAR(191) NULL,
    `sponsor_name` VARCHAR(191) NULL,
    `sponsor_url` VARCHAR(191) NULL,
    `created_by` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `battles_slug_key`(`slug`),
    INDEX `battles_status_starts_at_ends_at_idx`(`status`, `starts_at`, `ends_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_participants` (
    `id` VARCHAR(191) NOT NULL,
    `battle_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `owner_user_id` VARCHAR(191) NOT NULL,
    `slot_order` INTEGER NOT NULL DEFAULT 1,
    `consent_granted` BOOLEAN NOT NULL DEFAULT false,
    `valid_votes` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `battle_participants_owner_user_id_idx`(`owner_user_id`),
    UNIQUE INDEX `battle_participants_battle_id_listing_id_key`(`battle_id`, `listing_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_votes` (
    `id` VARCHAR(191) NOT NULL,
    `battle_id` VARCHAR(191) NOT NULL,
    `voter_user_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `status` ENUM('VALID', 'PENDING_REVIEW', 'INVALIDATED', 'RESTORED_AFTER_REVIEW') NOT NULL DEFAULT 'VALID',
    `ip_hash` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `battle_votes_battle_id_status_idx`(`battle_id`, `status`),
    UNIQUE INDEX `battle_votes_battle_id_voter_user_id_key`(`battle_id`, `voter_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_challenges` (
    `id` VARCHAR(191) NOT NULL,
    `challenger_user_id` VARCHAR(191) NOT NULL,
    `challenger_listing_id` VARCHAR(191) NOT NULL,
    `opponent_user_id` VARCHAR(191) NOT NULL,
    `opponent_listing_id` VARCHAR(191) NOT NULL,
    `format` ENUM('ONE_VS_ONE', 'MULTI_CREATOR', 'KNOCKOUT_TOURNAMENT', 'ROUND_ROBIN', 'DEFEND_THE_CROWN', 'TEAM_BATTLE', 'RISING_STAR', 'WILDCARD') NOT NULL DEFAULT 'ONE_VS_ONE',
    `duration_hours` INTEGER NOT NULL DEFAULT 24,
    `proposed_starts_at` DATETIME(3) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `rejection_reason` VARCHAR(191) NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `battle_challenges_opponent_user_id_status_idx`(`opponent_user_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_nominations` (
    `id` VARCHAR(191) NOT NULL,
    `nominator_user_id` VARCHAR(191) NOT NULL,
    `creator_a_listing_id` VARCHAR(191) NOT NULL,
    `creator_b_listing_id` VARCHAR(191) NULL,
    `suggested_name` VARCHAR(191) NULL,
    `support_count` INTEGER NOT NULL DEFAULT 1,
    `threshold` INTEGER NOT NULL DEFAULT 10,
    `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `battle_nominations_status_support_count_idx`(`status`, `support_count`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_tournaments` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `format` VARCHAR(191) NOT NULL DEFAULT 'KNOCKOUT',
    `participant_limit` INTEGER NOT NULL DEFAULT 8,
    `status` VARCHAR(191) NOT NULL DEFAULT 'UPCOMING',
    `starts_at` DATETIME(3) NOT NULL,
    `ends_at` DATETIME(3) NULL,
    `champion_listing_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `battle_tournaments_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `battle_crowns` (
    `id` VARCHAR(191) NOT NULL,
    `scope_key` VARCHAR(191) NOT NULL,
    `holder_listing_id` VARCHAR(191) NOT NULL,
    `defenses_count` INTEGER NOT NULL DEFAULT 0,
    `longest_streak` INTEGER NOT NULL DEFAULT 0,
    `held_since` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `battle_crowns_scope_key_key`(`scope_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `creator_bio_pages` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `owner_user_id` VARCHAR(191) NOT NULL,
    `display_name` VARCHAR(191) NOT NULL,
    `headline` VARCHAR(191) NULL,
    `bio` VARCHAR(191) NULL,
    `template` VARCHAR(191) NOT NULL DEFAULT 'MINIMAL',
    `cover_image_url` VARCHAR(191) NULL,
    `hide_branding` BOOLEAN NOT NULL DEFAULT false,
    `is_published` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `creator_bio_pages_username_key`(`username`),
    INDEX `creator_bio_pages_owner_user_id_idx`(`owner_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `creator_bio_links` (
    `id` VARCHAR(191) NOT NULL,
    `bio_page_id` VARCHAR(191) NOT NULL,
    `platform` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `display_order` INTEGER NOT NULL DEFAULT 0,
    `is_visible` BOOLEAN NOT NULL DEFAULT true,
    `hidden_by_plan` BOOLEAN NOT NULL DEFAULT false,
    `clicks_count` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `creator_bio_links_bio_page_id_display_order_idx`(`bio_page_id`, `display_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subscription_plans` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `price_monthly_usd_cents` INTEGER NOT NULL,
    `max_social_accounts` INTEGER NULL,
    `fair_usage_cap` INTEGER NOT NULL DEFAULT 250,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `subscription_plans_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `creator_subscriptions` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `plan_id` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `provider` VARCHAR(191) NULL,
    `provider_sub_id` VARCHAR(191) NULL,
    `current_period_start` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `current_period_end` DATETIME(3) NULL,
    `grace_ends_at` DATETIME(3) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `creator_subscriptions_user_id_status_idx`(`user_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cpc_packages` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `price_usd_cents` INTEGER NOT NULL,
    `click_credits` INTEGER NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cpc_packages_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cpc_campaigns` (
    `id` VARCHAR(191) NOT NULL,
    `owner_user_id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `package_id` VARCHAR(191) NOT NULL,
    `price_paid_cents` INTEGER NOT NULL,
    `total_credits` INTEGER NOT NULL,
    `remaining_credits` INTEGER NOT NULL,
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `valid_clicks` INTEGER NOT NULL DEFAULT 0,
    `rejected_clicks` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING_REVIEW',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cpc_campaigns_status_remaining_credits_idx`(`status`, `remaining_credits`),
    INDEX `cpc_campaigns_owner_user_id_idx`(`owner_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cpc_click_events` (
    `id` VARCHAR(191) NOT NULL,
    `campaign_id` VARCHAR(191) NOT NULL,
    `visitor_fingerprint` VARCHAR(191) NOT NULL,
    `billable` BOOLEAN NOT NULL DEFAULT false,
    `rejection_reason` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cpc_click_events_campaign_id_visitor_fingerprint_created_at_idx`(`campaign_id`, `visitor_fingerprint`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cpc_credit_ledger` (
    `id` VARCHAR(191) NOT NULL,
    `campaign_id` VARCHAR(191) NOT NULL,
    `delta_credits` INTEGER NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cpc_credit_ledger_campaign_id_created_at_idx`(`campaign_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cpc_fraud_reviews` (
    `id` VARCHAR(191) NOT NULL,
    `click_event_id` VARCHAR(191) NOT NULL,
    `reviewer_id` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
    `credit_restored` BOOLEAN NOT NULL DEFAULT false,
    `notes` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cpc_fraud_reviews_click_event_id_key`(`click_event_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `creator_organic_impressions` (
    `id` VARCHAR(191) NOT NULL,
    `listing_id` VARCHAR(191) NOT NULL,
    `seed_key` VARCHAR(191) NOT NULL,
    `page_number` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `creator_organic_impressions_listing_id_created_at_idx`(`listing_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `homepage_settings` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `hero_bg_enabled` BOOLEAN NOT NULL DEFAULT true,
    `show_top6_sidebar` BOOLEAN NOT NULL DEFAULT true,
    `show_battle_teaser_sidebar` BOOLEAN NOT NULL DEFAULT true,
    `show_sidebar_ads` BOOLEAN NOT NULL DEFAULT true,
    `max_top_cpc_ads` INTEGER NOT NULL DEFAULT 2,
    `cpc_inline_interval` INTEGER NOT NULL DEFAULT 12,
    `max_cpc_per_page` INTEGER NOT NULL DEFAULT 4,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `homepage_settings_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_profiles` ADD CONSTRAINT `user_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_sessions` ADD CONSTRAINT `user_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_role_assignments` ADD CONSTRAINT `user_role_assignments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_role_assignments` ADD CONSTRAINT `user_role_assignments_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `email_verifications` ADD CONSTRAINT `email_verifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_consents` ADD CONSTRAINT `user_consents_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `categories` ADD CONSTRAINT `categories_parent_id_fkey` FOREIGN KEY (`parent_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `category_platforms` ADD CONSTRAINT `category_platforms_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `category_platforms` ADD CONSTRAINT `category_platforms_platform_id_fkey` FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_tag_assignments` ADD CONSTRAINT `listing_tag_assignments_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_tag_assignments` ADD CONSTRAINT `listing_tag_assignments_tag_id_fkey` FOREIGN KEY (`tag_id`) REFERENCES `listing_tags`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_platform_id_fkey` FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_primary_category_id_fkey` FOREIGN KEY (`primary_category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_subcategory_id_fkey` FOREIGN KEY (`subcategory_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_media` ADD CONSTRAINT `listing_media_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_reviews` ADD CONSTRAINT `listing_reviews_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_reviews` ADD CONSTRAINT `listing_reviews_reviewer_id_fkey` FOREIGN KEY (`reviewer_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_reports` ADD CONSTRAINT `listing_reports_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_status_history` ADD CONSTRAINT `listing_status_history_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `moderation_actions` ADD CONSTRAINT `moderation_actions_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `moderation_actions` ADD CONSTRAINT `moderation_actions_moderator_id_fkey` FOREIGN KEY (`moderator_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `competition_periods` ADD CONSTRAINT `competition_periods_competition_id_fkey` FOREIGN KEY (`competition_id`) REFERENCES `competitions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `competition_entries` ADD CONSTRAINT `competition_entries_competition_period_id_fkey` FOREIGN KEY (`competition_period_id`) REFERENCES `competition_periods`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `competition_entries` ADD CONSTRAINT `competition_entries_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bids` ADD CONSTRAINT `bids_competition_entry_id_fkey` FOREIGN KEY (`competition_entry_id`) REFERENCES `competition_entries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bids` ADD CONSTRAINT `bids_payment_order_id_fkey` FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bid_transactions` ADD CONSTRAINT `bid_transactions_competition_entry_id_fkey` FOREIGN KEY (`competition_entry_id`) REFERENCES `competition_entries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `bid_transactions` ADD CONSTRAINT `bid_transactions_payment_order_id_fkey` FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `leaderboard_snapshots` ADD CONSTRAINT `leaderboard_snapshots_competition_period_id_fkey` FOREIGN KEY (`competition_period_id`) REFERENCES `competition_periods`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `leaderboard_snapshots` ADD CONSTRAINT `leaderboard_snapshots_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `leaderboard_positions` ADD CONSTRAINT `leaderboard_positions_snapshot_id_fkey` FOREIGN KEY (`snapshot_id`) REFERENCES `leaderboard_snapshots`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `leaderboard_positions` ADD CONSTRAINT `leaderboard_positions_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `checkout_quotes` ADD CONSTRAINT `checkout_quotes_currency_rate_id_fkey` FOREIGN KEY (`currency_rate_id`) REFERENCES `currency_rates`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_competition_entry_id_fkey` FOREIGN KEY (`competition_entry_id`) REFERENCES `competition_entries`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_checkout_quote_id_fkey` FOREIGN KEY (`checkout_quote_id`) REFERENCES `checkout_quotes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_orders` ADD CONSTRAINT `payment_orders_provider_account_id_fkey` FOREIGN KEY (`provider_account_id`) REFERENCES `payment_provider_accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_events` ADD CONSTRAINT `payment_events_payment_order_id_fkey` FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `financial_ledger` ADD CONSTRAINT `financial_ledger_payment_order_id_fkey` FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_payment_order_id_fkey` FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_payment_order_id_fkey` FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `watchlists` ADD CONSTRAINT `watchlists_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `watchlists` ADD CONSTRAINT `watchlists_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `click_events` ADD CONSTRAINT `click_events_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_winners` ADD CONSTRAINT `daily_winners_competition_period_id_fkey` FOREIGN KEY (`competition_period_id`) REFERENCES `competition_periods`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_winners` ADD CONSTRAINT `daily_winners_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `weekly_winners` ADD CONSTRAINT `weekly_winners_competition_period_id_fkey` FOREIGN KEY (`competition_period_id`) REFERENCES `competition_periods`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `weekly_winners` ADD CONSTRAINT `weekly_winners_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monthly_winners` ADD CONSTRAINT `monthly_winners_competition_period_id_fkey` FOREIGN KEY (`competition_period_id`) REFERENCES `competition_periods`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monthly_winners` ADD CONSTRAINT `monthly_winners_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `email_subscriptions` ADD CONSTRAINT `email_subscriptions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_audit_logs` ADD CONSTRAINT `admin_audit_logs_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `privacy_requests` ADD CONSTRAINT `privacy_requests_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cookie_consents` ADD CONSTRAINT `cookie_consents_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `battle_participants` ADD CONSTRAINT `battle_participants_battle_id_fkey` FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `battle_votes` ADD CONSTRAINT `battle_votes_battle_id_fkey` FOREIGN KEY (`battle_id`) REFERENCES `battles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `creator_bio_links` ADD CONSTRAINT `creator_bio_links_bio_page_id_fkey` FOREIGN KEY (`bio_page_id`) REFERENCES `creator_bio_pages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `creator_subscriptions` ADD CONSTRAINT `creator_subscriptions_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cpc_campaigns` ADD CONSTRAINT `cpc_campaigns_package_id_fkey` FOREIGN KEY (`package_id`) REFERENCES `cpc_packages`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cpc_click_events` ADD CONSTRAINT `cpc_click_events_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `cpc_campaigns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cpc_credit_ledger` ADD CONSTRAINT `cpc_credit_ledger_campaign_id_fkey` FOREIGN KEY (`campaign_id`) REFERENCES `cpc_campaigns`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cpc_fraud_reviews` ADD CONSTRAINT `cpc_fraud_reviews_click_event_id_fkey` FOREIGN KEY (`click_event_id`) REFERENCES `cpc_click_events`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE IF NOT EXISTS `app_state_snapshots` (
    `key` VARCHAR(128) NOT NULL,
    `value_json` LONGTEXT NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;




-- Added schema-only tables (Master Upgrade + Creator Studio; NO demo data)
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
