import crypto from "node:crypto";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { notifyTelegramPayment } from "@/lib/telegram-notify";
import {
  sendAdminOrderAlertEmail,
  sendOrderReceiptAndDeliveryEmail,
  sendPaymentFailedEmail,
} from "@/lib/mailer";

export type RazorpayMode = "TEST" | "LIVE";
export type RazorpayPurpose =
  | "LEADERBOARD_SPONSORSHIP"
  | "BIO_PRODUCT"
  | "BIO_COURSE"
  | "BIO_PLAN"
  | "CPC_CAMPAIGN"
  | "GENERAL";

export interface RazorpayConfigRecord {
  enabled: boolean;
  mode: RazorpayMode;
  testKeyId: string;
  testKeySecret: string;
  liveKeyId: string;
  liveKeySecret: string;
  webhookSecret: string;
  enableLeaderboard: boolean;
  enableBioStore: boolean;
  enablePlans: boolean;
  enableCpc: boolean;
  defaultCurrency: string;
  taxPercent: number;
  invoicePrefix: string;
  businessName: string;
  businessEmail: string;
  businessGstin: string;
  businessAddress: string;
  source: "DATABASE" | "ENV" | "MEMORY";
}

export interface PublicRazorpayConfig {
  enabled: boolean;
  mode: RazorpayMode;
  keyId: string;
  configured: boolean;
  enableLeaderboard: boolean;
  enableBioStore: boolean;
  enablePlans: boolean;
  enableCpc: boolean;
  defaultCurrency: string;
  taxPercent: number;
  invoicePrefix: string;
  businessName: string;
  businessEmail: string;
  businessGstin: string;
  businessAddress: string;
  hasTestSecret: boolean;
  hasLiveSecret: boolean;
  hasWebhookSecret: boolean;
  source: "DATABASE" | "ENV" | "MEMORY";
}

export interface StoredRazorpayTx {
  id: string;
  invoiceNumber: string;
  purpose: string;
  mode: string;
  status: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  razorpaySignature: string | null;
  amountMinor: number;
  subtotalMinor: number;
  taxMinor: number;
  feeMinor: number;
  currency: string;
  usdAmountCents: number;
  refundedMinor: number;
  refundId: string | null;
  refundReason: string | null;
  receipt: string;
  itemTitle: string;
  itemRefId: string | null;
  payerName: string | null;
  payerEmail: string;
  payerContact: string | null;
  metadataJson: string | null;
  webhookEventId: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredRazorpayInvoice {
  id: string;
  transactionId: string;
  invoiceNumber: string;
  issuedAt: string;
  sellerName: string;
  sellerEmail: string;
  sellerGstin: string | null;
  sellerAddress: string | null;
  buyerName: string;
  buyerEmail: string;
  lineItemTitle: string;
  lineItemCategory: string;
  currency: string;
  subtotalMinor: number;
  taxPercent: number;
  taxMinor: number;
  feeMinor: number;
  totalMinor: number;
  paymentRef: string | null;
  orderRef: string;
  status: string;
  mode?: string;
}

// ============================================================
// Encryption helpers for secrets persisted in MySQL
// ============================================================
function getEncKey(): Buffer {
  const seed =
    process.env.RAZORPAY_CONFIG_ENC_KEY ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.RAZORPAY_KEY_SECRET;
  if (!seed || seed.trim().length === 0) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Missing encryption key in production. Set RAZORPAY_CONFIG_ENC_KEY or AUTH_SECRET."
      );
    }
    return crypto.createHash("sha256").update("degepe-razorpay-config-dev-key").digest();
  }
  return crypto.createHash("sha256").update(seed).digest();
}

export function encryptSecret(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(enc?: string | null): string {
  if (!enc) return "";
  const parts = enc.split(":");
  if (parts.length !== 3) return "";
  try {
    const iv = Buffer.from(parts[0], "base64");
    const tag = Buffer.from(parts[1], "base64");
    const data = Buffer.from(parts[2], "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getEncKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 6) return "••••••";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

// ============================================================
// Local in-memory fallback when DATABASE_URL is unset
// ============================================================
const g = globalThis as unknown as {
  __degepeRzpConfig?: Partial<RazorpayConfigRecord>;
  __degepeRzpTxs?: StoredRazorpayTx[];
  __degepeRzpInvoices?: StoredRazorpayInvoice[];
  __degepeRzpSeq?: number;
};

function getMemTxs(): StoredRazorpayTx[] {
  if (!g.__degepeRzpTxs) g.__degepeRzpTxs = [];
  return g.__degepeRzpTxs;
}

function getMemInvoices(): StoredRazorpayInvoice[] {
  if (!g.__degepeRzpInvoices) g.__degepeRzpInvoices = [];
  return g.__degepeRzpInvoices;
}

// ============================================================
// Auto-ensure MySQL tables exist (idempotent)
// ============================================================
let tablesEnsured = false;

export async function ensureRazorpayTables(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (tablesEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`razorpay_gateway_config\` (
        \`id\` VARCHAR(64) NOT NULL DEFAULT 'default',
        \`enabled\` TINYINT(1) NOT NULL DEFAULT 1,
        \`mode\` VARCHAR(16) NOT NULL DEFAULT 'TEST',
        \`test_key_id\` VARCHAR(191) NULL,
        \`test_key_secret_enc\` TEXT NULL,
        \`live_key_id\` VARCHAR(191) NULL,
        \`live_key_secret_enc\` TEXT NULL,
        \`webhook_secret_enc\` TEXT NULL,
        \`enable_leaderboard\` TINYINT(1) NOT NULL DEFAULT 1,
        \`enable_bio_store\` TINYINT(1) NOT NULL DEFAULT 1,
        \`enable_plans\` TINYINT(1) NOT NULL DEFAULT 1,
        \`enable_cpc\` TINYINT(1) NOT NULL DEFAULT 1,
        \`default_currency\` VARCHAR(8) NOT NULL DEFAULT 'INR',
        \`tax_percent\` INT NOT NULL DEFAULT 0,
        \`invoice_prefix\` VARCHAR(16) NOT NULL DEFAULT 'DGP',
        \`business_name\` VARCHAR(191) NOT NULL DEFAULT 'Degepe',
        \`business_email\` VARCHAR(191) NOT NULL DEFAULT 'support@degepe.com',
        \`business_gstin\` VARCHAR(64) NULL,
        \`business_address\` TEXT NULL,
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`razorpay_transactions\` (
        \`id\` VARCHAR(64) NOT NULL,
        \`invoice_number\` VARCHAR(64) NOT NULL,
        \`purpose\` VARCHAR(48) NOT NULL DEFAULT 'GENERAL',
        \`mode\` VARCHAR(16) NOT NULL DEFAULT 'TEST',
        \`status\` VARCHAR(32) NOT NULL DEFAULT 'CREATED',
        \`razorpay_order_id\` VARCHAR(128) NOT NULL,
        \`razorpay_payment_id\` VARCHAR(128) NULL,
        \`razorpay_signature\` VARCHAR(256) NULL,
        \`amount_minor\` INT NOT NULL,
        \`subtotal_minor\` INT NOT NULL,
        \`tax_minor\` INT NOT NULL DEFAULT 0,
        \`fee_minor\` INT NOT NULL DEFAULT 0,
        \`currency\` VARCHAR(8) NOT NULL DEFAULT 'INR',
        \`usd_amount_cents\` INT NOT NULL DEFAULT 0,
        \`refunded_minor\` INT NOT NULL DEFAULT 0,
        \`refund_id\` VARCHAR(128) NULL,
        \`refund_reason\` VARCHAR(255) NULL,
        \`receipt\` VARCHAR(64) NOT NULL,
        \`item_title\` VARCHAR(255) NOT NULL,
        \`item_ref_id\` VARCHAR(128) NULL,
        \`payer_name\` VARCHAR(191) NULL,
        \`payer_email\` VARCHAR(191) NOT NULL,
        \`payer_contact\` VARCHAR(64) NULL,
        \`metadata_json\` LONGTEXT NULL,
        \`webhook_event_id\` VARCHAR(128) NULL,
        \`paid_at\` DATETIME(3) NULL,
        \`refunded_at\` DATETIME(3) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_rzp_tx_invoice_number\` (\`invoice_number\`),
        UNIQUE INDEX \`uq_rzp_tx_order_id\` (\`razorpay_order_id\`),
        UNIQUE INDEX \`uq_rzp_tx_payment_id\` (\`razorpay_payment_id\`),
        INDEX \`idx_rzp_tx_status_mode_created\` (\`status\`, \`mode\`, \`created_at\`),
        INDEX \`idx_rzp_tx_payer_email\` (\`payer_email\`),
        INDEX \`idx_rzp_tx_purpose\` (\`purpose\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`razorpay_invoices\` (
        \`id\` VARCHAR(64) NOT NULL,
        \`transaction_id\` VARCHAR(64) NOT NULL,
        \`invoice_number\` VARCHAR(64) NOT NULL,
        \`issued_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`seller_name\` VARCHAR(191) NOT NULL,
        \`seller_email\` VARCHAR(191) NOT NULL,
        \`seller_gstin\` VARCHAR(64) NULL,
        \`seller_address\` TEXT NULL,
        \`buyer_name\` VARCHAR(191) NOT NULL,
        \`buyer_email\` VARCHAR(191) NOT NULL,
        \`line_item_title\` VARCHAR(255) NOT NULL,
        \`line_item_category\` VARCHAR(64) NOT NULL,
        \`currency\` VARCHAR(8) NOT NULL DEFAULT 'INR',
        \`subtotal_minor\` INT NOT NULL,
        \`tax_percent\` INT NOT NULL DEFAULT 0,
        \`tax_minor\` INT NOT NULL DEFAULT 0,
        \`fee_minor\` INT NOT NULL DEFAULT 0,
        \`total_minor\` INT NOT NULL,
        \`payment_ref\` VARCHAR(128) NULL,
        \`order_ref\` VARCHAR(128) NOT NULL,
        \`status\` VARCHAR(32) NOT NULL DEFAULT 'PAID',
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_rzp_inv_transaction_id\` (\`transaction_id\`),
        UNIQUE INDEX \`uq_rzp_inv_number\` (\`invoice_number\`),
        INDEX \`idx_rzp_inv_buyer_email\` (\`buyer_email\`),
        INDEX \`idx_rzp_inv_issued_at\` (\`issued_at\`),
        CONSTRAINT \`fk_rzp_inv_tx\` FOREIGN KEY (\`transaction_id\`) REFERENCES \`razorpay_transactions\`(\`id\`) ON DELETE CASCADE
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    tablesEnsured = true;
    return true;
  } catch (err) {
    console.error("[Razorpay] Failed to ensure MySQL tables:", err);
    return false;
  }
}

// ============================================================
// Config Management (MySQL + .env fallback)
// ============================================================
function getEnvDefaults(): RazorpayConfigRecord {
  const envKeyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
  const envSecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  const isLiveEnv = envKeyId.startsWith("rzp_live_");
  return {
    enabled: true,
    mode: isLiveEnv ? "LIVE" : "TEST",
    testKeyId: !isLiveEnv ? envKeyId : (process.env.RAZORPAY_TEST_KEY_ID || "").trim(),
    testKeySecret: !isLiveEnv ? envSecret : (process.env.RAZORPAY_TEST_KEY_SECRET || "").trim(),
    liveKeyId: isLiveEnv ? envKeyId : (process.env.RAZORPAY_LIVE_KEY_ID || "").trim(),
    liveKeySecret: isLiveEnv ? envSecret : (process.env.RAZORPAY_LIVE_KEY_SECRET || "").trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim(),
    enableLeaderboard: true,
    enableBioStore: true,
    enablePlans: true,
    enableCpc: true,
    defaultCurrency: "INR",
    taxPercent: 0,
    invoicePrefix: "DGP",
    businessName: "Degepe",
    businessEmail: "support@degepe.com",
    businessGstin: "",
    businessAddress: "",
    source: envKeyId && envSecret ? "ENV" : "MEMORY",
  };
}

export async function getRazorpayConfig(): Promise<RazorpayConfigRecord> {
  const env = getEnvDefaults();
  if (await ensureRazorpayTables()) {
    try {
      const row = await prisma.razorpayGatewayConfig.findUnique({
        where: { id: "default" },
      });
      if (row) {
        return {
          enabled: row.enabled,
          mode: row.mode === "LIVE" ? "LIVE" : "TEST",
          testKeyId: row.testKeyId?.trim() || env.testKeyId,
          testKeySecret: decryptSecret(row.testKeySecretEnc) || env.testKeySecret,
          liveKeyId: row.liveKeyId?.trim() || env.liveKeyId,
          liveKeySecret: decryptSecret(row.liveKeySecretEnc) || env.liveKeySecret,
          webhookSecret: decryptSecret(row.webhookSecretEnc) || env.webhookSecret,
          enableLeaderboard: row.enableLeaderboard,
          enableBioStore: row.enableBioStore,
          enablePlans: row.enablePlans,
          enableCpc: row.enableCpc,
          defaultCurrency: row.defaultCurrency || "INR",
          taxPercent: row.taxPercent ?? 0,
          invoicePrefix: row.invoicePrefix || "DGP",
          businessName: row.businessName || "Degepe",
          businessEmail: row.businessEmail || "support@degepe.com",
          businessGstin: row.businessGstin || "",
          businessAddress: row.businessAddress || "",
          source: "DATABASE",
        };
      }
    } catch (err) {
      console.error("[Razorpay] getRazorpayConfig DB read failed:", err);
    }
  }
  if (g.__degepeRzpConfig) {
    return {
      ...env,
      ...g.__degepeRzpConfig,
      source: "MEMORY",
    };
  }
  return env;
}

export function toPublicRazorpayConfig(cfg: RazorpayConfigRecord): PublicRazorpayConfig {
  const keyId = cfg.mode === "LIVE" ? cfg.liveKeyId : cfg.testKeyId;
  const activeSecret = cfg.mode === "LIVE" ? cfg.liveKeySecret : cfg.testKeySecret;
  return {
    enabled: cfg.enabled,
    mode: cfg.mode,
    keyId,
    configured: Boolean(keyId && activeSecret),
    enableLeaderboard: cfg.enableLeaderboard,
    enableBioStore: cfg.enableBioStore,
    enablePlans: cfg.enablePlans,
    enableCpc: cfg.enableCpc,
    defaultCurrency: cfg.defaultCurrency,
    taxPercent: cfg.taxPercent,
    invoicePrefix: cfg.invoicePrefix,
    businessName: cfg.businessName,
    businessEmail: cfg.businessEmail,
    businessGstin: cfg.businessGstin,
    businessAddress: cfg.businessAddress,
    hasTestSecret: Boolean(cfg.testKeySecret),
    hasLiveSecret: Boolean(cfg.liveKeySecret),
    hasWebhookSecret: Boolean(cfg.webhookSecret),
    source: cfg.source,
  };
}

export async function getActiveRazorpayCredentials() {
  const config = await getRazorpayConfig();
  const keyId = config.mode === "LIVE" ? config.liveKeyId : config.testKeyId;
  const keySecret = config.mode === "LIVE" ? config.liveKeySecret : config.testKeySecret;
  return {
    config,
    mode: config.mode,
    keyId: keyId.trim(),
    keySecret: keySecret.trim(),
    webhookSecret: config.webhookSecret.trim(),
  };
}

export interface SaveRazorpayConfigInput {
  enabled?: boolean;
  mode?: RazorpayMode;
  testKeyId?: string;
  testKeySecret?: string;
  liveKeyId?: string;
  liveKeySecret?: string;
  webhookSecret?: string;
  enableLeaderboard?: boolean;
  enableBioStore?: boolean;
  enablePlans?: boolean;
  enableCpc?: boolean;
  defaultCurrency?: string;
  taxPercent?: number;
  invoicePrefix?: string;
  businessName?: string;
  businessEmail?: string;
  businessGstin?: string;
  businessAddress?: string;
}

export async function saveRazorpayConfig(input: SaveRazorpayConfigInput): Promise<PublicRazorpayConfig> {
  const current = await getRazorpayConfig();
  const next: RazorpayConfigRecord = {
    ...current,
    enabled: input.enabled ?? current.enabled,
    mode: input.mode ?? current.mode,
    testKeyId: input.testKeyId !== undefined ? input.testKeyId.trim() : current.testKeyId,
    testKeySecret:
      input.testKeySecret && input.testKeySecret.trim() && !input.testKeySecret.includes("••••")
        ? input.testKeySecret.trim()
        : current.testKeySecret,
    liveKeyId: input.liveKeyId !== undefined ? input.liveKeyId.trim() : current.liveKeyId,
    liveKeySecret:
      input.liveKeySecret && input.liveKeySecret.trim() && !input.liveKeySecret.includes("••••")
        ? input.liveKeySecret.trim()
        : current.liveKeySecret,
    webhookSecret:
      input.webhookSecret && input.webhookSecret.trim() && !input.webhookSecret.includes("••••")
        ? input.webhookSecret.trim()
        : current.webhookSecret,
    enableLeaderboard: input.enableLeaderboard ?? current.enableLeaderboard,
    enableBioStore: input.enableBioStore ?? current.enableBioStore,
    enablePlans: input.enablePlans ?? current.enablePlans,
    enableCpc: input.enableCpc ?? current.enableCpc,
    defaultCurrency: (input.defaultCurrency ?? current.defaultCurrency).toUpperCase().slice(0, 8),
    taxPercent: Math.max(0, Math.min(50, Math.round(input.taxPercent ?? current.taxPercent))),
    invoicePrefix: (input.invoicePrefix ?? current.invoicePrefix).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "DGP",
    businessName: (input.businessName ?? current.businessName).trim() || "Degepe",
    businessEmail: (input.businessEmail ?? current.businessEmail).trim() || "support@degepe.com",
    businessGstin: (input.businessGstin ?? current.businessGstin).trim(),
    businessAddress: (input.businessAddress ?? current.businessAddress).trim(),
  };

  if (await ensureRazorpayTables()) {
    await prisma.razorpayGatewayConfig.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        enabled: next.enabled,
        mode: next.mode,
        testKeyId: next.testKeyId || null,
        testKeySecretEnc: next.testKeySecret ? encryptSecret(next.testKeySecret) : null,
        liveKeyId: next.liveKeyId || null,
        liveKeySecretEnc: next.liveKeySecret ? encryptSecret(next.liveKeySecret) : null,
        webhookSecretEnc: next.webhookSecret ? encryptSecret(next.webhookSecret) : null,
        enableLeaderboard: next.enableLeaderboard,
        enableBioStore: next.enableBioStore,
        enablePlans: next.enablePlans,
        enableCpc: next.enableCpc,
        defaultCurrency: next.defaultCurrency,
        taxPercent: next.taxPercent,
        invoicePrefix: next.invoicePrefix,
        businessName: next.businessName,
        businessEmail: next.businessEmail,
        businessGstin: next.businessGstin || null,
        businessAddress: next.businessAddress || null,
      },
      update: {
        enabled: next.enabled,
        mode: next.mode,
        testKeyId: next.testKeyId || null,
        testKeySecretEnc: next.testKeySecret ? encryptSecret(next.testKeySecret) : null,
        liveKeyId: next.liveKeyId || null,
        liveKeySecretEnc: next.liveKeySecret ? encryptSecret(next.liveKeySecret) : null,
        webhookSecretEnc: next.webhookSecret ? encryptSecret(next.webhookSecret) : null,
        enableLeaderboard: next.enableLeaderboard,
        enableBioStore: next.enableBioStore,
        enablePlans: next.enablePlans,
        enableCpc: next.enableCpc,
        defaultCurrency: next.defaultCurrency,
        taxPercent: next.taxPercent,
        invoicePrefix: next.invoicePrefix,
        businessName: next.businessName,
        businessEmail: next.businessEmail,
        businessGstin: next.businessGstin || null,
        businessAddress: next.businessAddress || null,
      },
    });
    next.source = "DATABASE";
  } else {
    g.__degepeRzpConfig = next;
    next.source = "MEMORY";
  }

  return toPublicRazorpayConfig(next);
}

// ============================================================
// Invoice Number Sequencing
// ============================================================
export async function generateInvoiceNumber(prefix = "DGP"): Promise<string> {
  const year = new Date().getFullYear();
  const safePrefix = prefix.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "DGP";
  if (await ensureRazorpayTables()) {
    try {
      const count = await prisma.razorpayTransaction.count();
      const seq = String(count + 1).padStart(4, "0");
      const rand = Math.random().toString(36).slice(2, 4).toUpperCase();
      return `${safePrefix}-${year}-${seq}${count > 0 ? "" : ""}`.length > 0 &&
        !(await prisma.razorpayTransaction.findUnique({ where: { invoiceNumber: `${safePrefix}-${year}-${seq}` } }))
        ? `${safePrefix}-${year}-${seq}`
        : `${safePrefix}-${year}-${seq}${rand}`;
    } catch {
      // fallback below
    }
  }
  g.__degepeRzpSeq = (g.__degepeRzpSeq ?? getMemTxs().length) + 1;
  return `${safePrefix}-${year}-${String(g.__degepeRzpSeq).padStart(4, "0")}`;
}

function serializeTx(row: {
  id: string;
  invoiceNumber: string;
  purpose: string;
  mode: string;
  status: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  razorpaySignature: string | null;
  amountMinor: number;
  subtotalMinor: number;
  taxMinor: number;
  feeMinor: number;
  currency: string;
  usdAmountCents: number;
  refundedMinor: number;
  refundId: string | null;
  refundReason: string | null;
  receipt: string;
  itemTitle: string;
  itemRefId: string | null;
  payerName: string | null;
  payerEmail: string;
  payerContact: string | null;
  metadataJson: string | null;
  webhookEventId: string | null;
  paidAt: Date | null;
  refundedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): StoredRazorpayTx {
  return {
    ...row,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    refundedAt: row.refundedAt ? row.refundedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// ============================================================
// Transaction & Invoice Persistence
// ============================================================
export async function recordRazorpayOrder(params: {
  razorpayOrderId: string;
  receipt: string;
  invoiceNumber: string;
  purpose: RazorpayPurpose;
  mode: RazorpayMode;
  amountMinor: number;
  subtotalMinor: number;
  taxMinor: number;
  feeMinor: number;
  currency: string;
  usdAmountCents: number;
  itemTitle: string;
  itemRefId?: string;
  payerName?: string;
  payerEmail: string;
  payerContact?: string;
  metadata?: Record<string, unknown>;
}): Promise<StoredRazorpayTx> {
  const now = new Date().toISOString();
  if (await ensureRazorpayTables()) {
    const row = await prisma.razorpayTransaction.create({
      data: {
        invoiceNumber: params.invoiceNumber,
        purpose: params.purpose,
        mode: params.mode,
        status: "CREATED",
        razorpayOrderId: params.razorpayOrderId,
        amountMinor: params.amountMinor,
        subtotalMinor: params.subtotalMinor,
        taxMinor: params.taxMinor,
        feeMinor: params.feeMinor,
        currency: params.currency,
        usdAmountCents: params.usdAmountCents,
        receipt: params.receipt,
        itemTitle: params.itemTitle.slice(0, 250),
        itemRefId: params.itemRefId?.slice(0, 120) || null,
        payerName: params.payerName?.slice(0, 180) || null,
        payerEmail: params.payerEmail.toLowerCase().slice(0, 180),
        payerContact: params.payerContact?.slice(0, 60) || null,
        metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
    return serializeTx(row);
  }

  const mem: StoredRazorpayTx = {
    id: crypto.randomUUID(),
    invoiceNumber: params.invoiceNumber,
    purpose: params.purpose,
    mode: params.mode,
    status: "CREATED",
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: null,
    razorpaySignature: null,
    amountMinor: params.amountMinor,
    subtotalMinor: params.subtotalMinor,
    taxMinor: params.taxMinor,
    feeMinor: params.feeMinor,
    currency: params.currency,
    usdAmountCents: params.usdAmountCents,
    refundedMinor: 0,
    refundId: null,
    refundReason: null,
    receipt: params.receipt,
    itemTitle: params.itemTitle,
    itemRefId: params.itemRefId ?? null,
    payerName: params.payerName ?? null,
    payerEmail: params.payerEmail.toLowerCase(),
    payerContact: params.payerContact ?? null,
    metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
    webhookEventId: null,
    paidAt: null,
    refundedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  getMemTxs().unshift(mem);
  return mem;
}

export async function markRazorpayPaymentCaptured(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string;
  webhookEventId?: string;
}): Promise<{ tx: StoredRazorpayTx | null; invoice: StoredRazorpayInvoice | null }> {
  const cfg = await getRazorpayConfig();
  const nowDate = new Date();
  const nowIso = nowDate.toISOString();

  if (await ensureRazorpayTables()) {
    const existing = await prisma.razorpayTransaction.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
      include: { invoice: true },
    });
    if (!existing) return { tx: null, invoice: null };

    const wasAlreadyCaptured =
      existing.status === "CAPTURED" || existing.status === "REFUNDED";

    const updatedTx = await prisma.razorpayTransaction.update({
      where: { id: existing.id },
      data: {
        status: existing.status === "REFUNDED" ? "REFUNDED" : "CAPTURED",
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature ?? existing.razorpaySignature,
        webhookEventId: params.webhookEventId ?? existing.webhookEventId,
        paidAt: existing.paidAt ?? nowDate,
      },
    });

    if (!wasAlreadyCaptured) {
      const amountMajor = (updatedTx.amountMinor / 100).toFixed(2);
      const amountLabel = `${updatedTx.currency} ${amountMajor}`;
      void notifyTelegramPayment({
        event: "CAPTURED",
        amountLabel,
        gateway: `Razorpay (${updatedTx.mode})`,
        payerName: updatedTx.payerName || undefined,
        payerEmail: updatedTx.payerEmail || undefined,
        itemTitle: updatedTx.itemTitle || undefined,
        invoiceNumber: updatedTx.invoiceNumber || undefined,
        orderId: params.razorpayOrderId,
        paymentId: params.razorpayPaymentId,
      }).catch(() => {});

      let meta: Record<string, unknown> = {};
      if (updatedTx.metadataJson) {
        try {
          meta = JSON.parse(updatedTx.metadataJson) as Record<string, unknown>;
        } catch {
          meta = {};
        }
      }
      if (updatedTx.payerEmail && updatedTx.payerEmail.includes("@")) {
        void sendOrderReceiptAndDeliveryEmail({
          to: updatedTx.payerEmail,
          buyerName: updatedTx.payerName || undefined,
          invoiceNumber: updatedTx.invoiceNumber,
          orderId: params.razorpayOrderId,
          paymentId: params.razorpayPaymentId,
          purpose: updatedTx.purpose,
          itemTitle: updatedTx.itemTitle,
          itemDescription: typeof meta.itemDescription === "string" ? meta.itemDescription : undefined,
          sellerName: typeof meta.sellerName === "string" ? meta.sellerName : undefined,
          sellerHandle: typeof meta.sellerHandle === "string" ? meta.sellerHandle : undefined,
          amountLabel,
          subtotalLabel: updatedTx.subtotalMinor > 0 ? `${updatedTx.currency} ${(updatedTx.subtotalMinor / 100).toFixed(2)}` : undefined,
          taxLabel: updatedTx.taxMinor > 0 ? `${updatedTx.currency} ${(updatedTx.taxMinor / 100).toFixed(2)}` : undefined,
          couponCode: typeof meta.couponCode === "string" ? meta.couponCode : undefined,
          discountLabel: typeof meta.discountLabel === "string" ? meta.discountLabel : undefined,
          gateway: "Razorpay",
          mode: updatedTx.mode,
          accessDuration: typeof meta.accessDuration === "string" ? meta.accessDuration : undefined,
          refundPolicy: typeof meta.refundPolicy === "string" ? meta.refundPolicy : undefined,
          fulfillmentNote: typeof meta.fulfillmentNote === "string" ? meta.fulfillmentNote : undefined,
          deliveryUrl: typeof meta.deliveryUrl === "string" ? meta.deliveryUrl : undefined,
          bookingSlotLabel: typeof meta.bookingSlotLabel === "string" ? meta.bookingSlotLabel : undefined,
          supportEmail: typeof meta.supportEmail === "string" ? meta.supportEmail : undefined,
        }).catch(() => {});
      }
      void sendAdminOrderAlertEmail({
        event: "CAPTURED",
        invoiceNumber: updatedTx.invoiceNumber,
        itemTitle: updatedTx.itemTitle,
        purpose: updatedTx.purpose,
        amountLabel,
        buyerName: updatedTx.payerName || undefined,
        buyerEmail: updatedTx.payerEmail,
        gateway: "Razorpay",
        mode: updatedTx.mode,
        paymentId: params.razorpayPaymentId,
      }).catch(() => {});
    }

    const inv =
      existing.invoice ??
      (await prisma.razorpayInvoice.create({
        data: {
          transactionId: existing.id,
          invoiceNumber: existing.invoiceNumber,
          issuedAt: nowDate,
          sellerName: cfg.businessName,
          sellerEmail: cfg.businessEmail,
          sellerGstin: cfg.businessGstin || null,
          sellerAddress: cfg.businessAddress || null,
          buyerName: existing.payerName || existing.payerEmail.split("@")[0] || "Customer",
          buyerEmail: existing.payerEmail,
          lineItemTitle: existing.itemTitle,
          lineItemCategory: existing.purpose,
          currency: existing.currency,
          subtotalMinor: existing.subtotalMinor,
          taxPercent: cfg.taxPercent,
          taxMinor: existing.taxMinor,
          feeMinor: existing.feeMinor,
          totalMinor: existing.amountMinor,
          paymentRef: params.razorpayPaymentId,
          orderRef: existing.razorpayOrderId,
          status: "PAID",
        },
      }));

    return {
      tx: serializeTx(updatedTx),
      invoice: {
        ...inv,
        issuedAt: inv.issuedAt.toISOString(),
        mode: updatedTx.mode,
      },
    };
  }

  const memTx = getMemTxs().find((t) => t.razorpayOrderId === params.razorpayOrderId);
  if (!memTx) return { tx: null, invoice: null };
  const wasMemAlreadyCaptured =
    memTx.status === "CAPTURED" || memTx.status === "REFUNDED";
  memTx.status = memTx.status === "REFUNDED" ? "REFUNDED" : "CAPTURED";
  memTx.razorpayPaymentId = params.razorpayPaymentId;
  memTx.razorpaySignature = params.razorpaySignature ?? memTx.razorpaySignature;
  memTx.webhookEventId = params.webhookEventId ?? memTx.webhookEventId;
  memTx.paidAt = memTx.paidAt ?? nowIso;
  memTx.updatedAt = nowIso;

  if (!wasMemAlreadyCaptured) {
    const amountMajor = (memTx.amountMinor / 100).toFixed(2);
    const amountLabel = `${memTx.currency} ${amountMajor}`;
    void notifyTelegramPayment({
      event: "CAPTURED",
      amountLabel,
      gateway: `Razorpay (${memTx.mode})`,
      payerName: memTx.payerName || undefined,
      payerEmail: memTx.payerEmail || undefined,
      itemTitle: memTx.itemTitle || undefined,
      invoiceNumber: memTx.invoiceNumber || undefined,
      orderId: params.razorpayOrderId,
      paymentId: params.razorpayPaymentId,
    }).catch(() => {});

    let meta: Record<string, unknown> = {};
    if (memTx.metadataJson) {
      try {
        meta = JSON.parse(memTx.metadataJson) as Record<string, unknown>;
      } catch {
        meta = {};
      }
    }
    if (memTx.payerEmail && memTx.payerEmail.includes("@")) {
      void sendOrderReceiptAndDeliveryEmail({
        to: memTx.payerEmail,
        buyerName: memTx.payerName || undefined,
        invoiceNumber: memTx.invoiceNumber,
        orderId: params.razorpayOrderId,
        paymentId: params.razorpayPaymentId,
        purpose: memTx.purpose,
        itemTitle: memTx.itemTitle,
        sellerHandle: typeof meta.sellerHandle === "string" ? meta.sellerHandle : undefined,
        amountLabel,
        couponCode: typeof meta.couponCode === "string" ? meta.couponCode : undefined,
        discountLabel: typeof meta.discountLabel === "string" ? meta.discountLabel : undefined,
        gateway: "Razorpay",
        mode: memTx.mode,
        deliveryUrl: typeof meta.deliveryUrl === "string" ? meta.deliveryUrl : undefined,
      }).catch(() => {});
    }
    void sendAdminOrderAlertEmail({
      event: "CAPTURED",
      invoiceNumber: memTx.invoiceNumber,
      itemTitle: memTx.itemTitle,
      purpose: memTx.purpose,
      amountLabel,
      buyerName: memTx.payerName || undefined,
      buyerEmail: memTx.payerEmail,
      gateway: "Razorpay",
      mode: memTx.mode,
      paymentId: params.razorpayPaymentId,
    }).catch(() => {});
  }

  let memInv = getMemInvoices().find((i) => i.transactionId === memTx.id);
  if (!memInv) {
    memInv = {
      id: crypto.randomUUID(),
      transactionId: memTx.id,
      invoiceNumber: memTx.invoiceNumber,
      issuedAt: nowIso,
      sellerName: cfg.businessName,
      sellerEmail: cfg.businessEmail,
      sellerGstin: cfg.businessGstin || null,
      sellerAddress: cfg.businessAddress || null,
      buyerName: memTx.payerName || memTx.payerEmail.split("@")[0] || "Customer",
      buyerEmail: memTx.payerEmail,
      lineItemTitle: memTx.itemTitle,
      lineItemCategory: memTx.purpose,
      currency: memTx.currency,
      subtotalMinor: memTx.subtotalMinor,
      taxPercent: cfg.taxPercent,
      taxMinor: memTx.taxMinor,
      feeMinor: memTx.feeMinor,
      totalMinor: memTx.amountMinor,
      paymentRef: params.razorpayPaymentId,
      orderRef: memTx.razorpayOrderId,
      status: "PAID",
      mode: memTx.mode,
    };
    getMemInvoices().unshift(memInv);
  }
  return { tx: memTx, invoice: memInv };
}

export async function markRazorpayPaymentFailed(params: {
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  webhookEventId?: string;
  reason?: string;
}) {
  if (await ensureRazorpayTables()) {
    const existing = await prisma.razorpayTransaction.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
    });
    if (!existing || existing.status === "CAPTURED" || existing.status === "REFUNDED") return;
    const wasAlreadyFailed = existing.status === "FAILED";
    await prisma.razorpayTransaction.update({
      where: { id: existing.id },
      data: {
        status: "FAILED",
        razorpayPaymentId: params.razorpayPaymentId ?? existing.razorpayPaymentId,
        webhookEventId: params.webhookEventId ?? existing.webhookEventId,
      },
    });
    if (!wasAlreadyFailed) {
      const amountLabel = `${existing.currency} ${(existing.amountMinor / 100).toFixed(2)}`;
      if (existing.payerEmail && existing.payerEmail.includes("@")) {
        void sendPaymentFailedEmail({
          to: existing.payerEmail,
          buyerName: existing.payerName || undefined,
          invoiceNumber: existing.invoiceNumber,
          orderId: params.razorpayOrderId,
          paymentId: params.razorpayPaymentId,
          itemTitle: existing.itemTitle,
          amountLabel,
          gateway: "Razorpay",
          reason: params.reason,
        }).catch(() => {});
      }
      void sendAdminOrderAlertEmail({
        event: "FAILED",
        invoiceNumber: existing.invoiceNumber,
        itemTitle: existing.itemTitle,
        purpose: existing.purpose,
        amountLabel,
        buyerName: existing.payerName || undefined,
        buyerEmail: existing.payerEmail,
        gateway: "Razorpay",
        mode: existing.mode,
        paymentId: params.razorpayPaymentId,
        reason: params.reason,
      }).catch(() => {});
    }
    return;
  }
  const memTx = getMemTxs().find((t) => t.razorpayOrderId === params.razorpayOrderId);
  if (memTx && memTx.status !== "CAPTURED" && memTx.status !== "REFUNDED") {
    const wasAlreadyFailed = memTx.status === "FAILED";
    memTx.status = "FAILED";
    memTx.razorpayPaymentId = params.razorpayPaymentId ?? memTx.razorpayPaymentId;
    memTx.updatedAt = new Date().toISOString();
    if (!wasAlreadyFailed && memTx.payerEmail.includes("@")) {
      void sendPaymentFailedEmail({
        to: memTx.payerEmail,
        buyerName: memTx.payerName || undefined,
        invoiceNumber: memTx.invoiceNumber,
        orderId: params.razorpayOrderId,
        paymentId: params.razorpayPaymentId,
        itemTitle: memTx.itemTitle,
        amountLabel: `${memTx.currency} ${(memTx.amountMinor / 100).toFixed(2)}`,
        gateway: "Razorpay",
        reason: params.reason,
      }).catch(() => {});
    }
  }
}

export async function recordRazorpayRefund(params: {
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  refundId: string;
  refundAmountMinor: number;
  reason?: string;
}): Promise<StoredRazorpayTx | null> {
  const nowDate = new Date();
  const nowIso = nowDate.toISOString();

  if (await ensureRazorpayTables()) {
    const existing = params.razorpayOrderId
      ? await prisma.razorpayTransaction.findUnique({
          where: { razorpayOrderId: params.razorpayOrderId },
        })
      : params.razorpayPaymentId
        ? await prisma.razorpayTransaction.findUnique({
            where: { razorpayPaymentId: params.razorpayPaymentId },
          })
        : null;
    if (!existing) return null;
    const totalRefunded = Math.min(existing.amountMinor, existing.refundedMinor + params.refundAmountMinor);
    const nextStatus = totalRefunded >= existing.amountMinor ? "REFUNDED" : "PARTIALLY_REFUNDED";

    const updated = await prisma.razorpayTransaction.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        refundedMinor: totalRefunded,
        refundId: params.refundId,
        refundReason: params.reason?.slice(0, 250) ?? existing.refundReason,
        refundedAt: nowDate,
      },
    });

    await prisma.razorpayInvoice
      .update({
        where: { transactionId: existing.id },
        data: { status: nextStatus },
      })
      .catch(() => {});

    return serializeTx(updated);
  }

  const memTx = getMemTxs().find(
    (t) =>
      (params.razorpayOrderId && t.razorpayOrderId === params.razorpayOrderId) ||
      (params.razorpayPaymentId && t.razorpayPaymentId === params.razorpayPaymentId)
  );
  if (!memTx) return null;
  const totalRefunded = Math.min(memTx.amountMinor, memTx.refundedMinor + params.refundAmountMinor);
  const nextStatus = totalRefunded >= memTx.amountMinor ? "REFUNDED" : "PARTIALLY_REFUNDED";
  memTx.status = nextStatus;
  memTx.refundedMinor = totalRefunded;
  memTx.refundId = params.refundId;
  memTx.refundReason = params.reason ?? memTx.refundReason;
  memTx.refundedAt = nowIso;
  memTx.updatedAt = nowIso;

  const memInv = getMemInvoices().find((i) => i.transactionId === memTx.id);
  if (memInv) memInv.status = nextStatus;
  return memTx;
}

export async function listRazorpayTransactions(filters?: {
  status?: string;
  mode?: string;
  purpose?: string;
  q?: string;
  limit?: number;
}) {
  const limit = Math.min(500, Math.max(1, filters?.limit ?? 200));
  let items: StoredRazorpayTx[] = [];
  let source: "DATABASE" | "MEMORY" = "MEMORY";

  if (await ensureRazorpayTables()) {
    source = "DATABASE";
    const where: Record<string, unknown> = {};
    if (filters?.status && filters.status !== "ALL") where.status = filters.status;
    if (filters?.mode && filters.mode !== "ALL") where.mode = filters.mode;
    if (filters?.purpose && filters.purpose !== "ALL") where.purpose = filters.purpose;
    const rows = await prisma.razorpayTransaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    items = rows.map(serializeTx);
  } else {
    items = getMemTxs().filter((t) => {
      if (filters?.status && filters.status !== "ALL" && t.status !== filters.status) return false;
      if (filters?.mode && filters.mode !== "ALL" && t.mode !== filters.mode) return false;
      if (filters?.purpose && filters.purpose !== "ALL" && t.purpose !== filters.purpose) return false;
      return true;
    });
  }

  if (filters?.q?.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (t) =>
        t.invoiceNumber.toLowerCase().includes(q) ||
        t.razorpayOrderId.toLowerCase().includes(q) ||
        (t.razorpayPaymentId || "").toLowerCase().includes(q) ||
        t.payerEmail.toLowerCase().includes(q) ||
        (t.payerName || "").toLowerCase().includes(q) ||
        t.itemTitle.toLowerCase().includes(q)
    );
  }

  const captured = items.filter((t) => t.status === "CAPTURED" || t.status === "PARTIALLY_REFUNDED");
  const liveRevenueMinor = captured
    .filter((t) => t.mode === "LIVE" && t.currency === "INR")
    .reduce((s, t) => s + (t.amountMinor - t.refundedMinor), 0);
  const testRevenueMinor = captured
    .filter((t) => t.mode === "TEST" && t.currency === "INR")
    .reduce((s, t) => s + (t.amountMinor - t.refundedMinor), 0);
  const refundedMinor = items.reduce((s, t) => s + t.refundedMinor, 0);

  return {
    source,
    transactions: items,
    stats: {
      totalCount: items.length,
      capturedCount: captured.length,
      failedCount: items.filter((t) => t.status === "FAILED").length,
      refundedCount: items.filter((t) => t.status === "REFUNDED" || t.status === "PARTIALLY_REFUNDED").length,
      liveRevenueMinor,
      testRevenueMinor,
      refundedMinor,
    },
  };
}

export async function getRazorpayInvoiceByNumber(
  invoiceNumber: string
): Promise<StoredRazorpayInvoice | null> {
  const num = invoiceNumber.trim();
  if (!num) return null;

  if (await ensureRazorpayTables()) {
    const inv = await prisma.razorpayInvoice.findUnique({
      where: { invoiceNumber: num },
      include: { transaction: { select: { mode: true } } },
    });
    if (!inv) return null;
    return {
      id: inv.id,
      transactionId: inv.transactionId,
      invoiceNumber: inv.invoiceNumber,
      issuedAt: inv.issuedAt.toISOString(),
      sellerName: inv.sellerName,
      sellerEmail: inv.sellerEmail,
      sellerGstin: inv.sellerGstin,
      sellerAddress: inv.sellerAddress,
      buyerName: inv.buyerName,
      buyerEmail: inv.buyerEmail,
      lineItemTitle: inv.lineItemTitle,
      lineItemCategory: inv.lineItemCategory,
      currency: inv.currency,
      subtotalMinor: inv.subtotalMinor,
      taxPercent: inv.taxPercent,
      taxMinor: inv.taxMinor,
      feeMinor: inv.feeMinor,
      totalMinor: inv.totalMinor,
      paymentRef: inv.paymentRef,
      orderRef: inv.orderRef,
      status: inv.status,
      mode: inv.transaction?.mode,
    };
  }

  return getMemInvoices().find((i) => i.invoiceNumber === num) ?? null;
}
