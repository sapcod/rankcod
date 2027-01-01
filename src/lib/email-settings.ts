import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export type EmailProviderType = "GMAIL" | "SMTP";

export interface EmailEventToggles {
  welcome: boolean;
  passwordReset: boolean;
  passwordChanged: boolean;
  paymentSuccess: boolean;
  paymentFailed: boolean;
  productDelivery: boolean;
  paymentSubmitted: boolean;
  paymentDecision: boolean;
  adminOrderAlerts: boolean;
}

export interface EmailSettings {
  enabled: boolean;
  provider: EmailProviderType;
  host: string;
  port: number;
  secure: boolean; // true for port 465 (SSL/TLS), false for 587 (STARTTLS)
  user: string;
  pass: string; // Stored server-side ONLY; never returned raw to client
  fromName: string;
  fromEmail: string;
  replyTo: string;
  // Branding & Template Customization
  companyName: string;
  logoUrl: string;
  brandColor: string;
  supportEmail: string;
  footerTagline: string;
  adminAlertEmail: string;
  events: EmailEventToggles;
  updatedAt?: string;
}

export interface PublicEmailSettings extends Omit<EmailSettings, "pass"> {
  hasPassword: boolean;
  source: "database" | "env" | "unconfigured";
}

export type EmailLogEvent =
  | "WELCOME"
  | "PASSWORD_RESET"
  | "PASSWORD_CHANGED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "PRODUCT_DELIVERY"
  | "PAYMENT_SUBMITTED"
  | "PAYMENT_DECISION"
  | "ADMIN_ALERT"
  | "EMAIL_OTP"
  | "TEST"
  | "GENERAL";

export interface EmailLogEntry {
  id: string;
  event: EmailLogEvent;
  toEmail: string;
  subject: string;
  status: "SENT" | "FAILED" | "SKIPPED";
  messageId?: string | null;
  error?: string | null;
  metaJson?: string | null;
  createdAt: string;
}

const SETTING_KEY = "smtp_email_settings_v1";
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://degepe.com").replace(/\/+$/, "");

export const DEFAULT_EMAIL_EVENTS: EmailEventToggles = {
  welcome: true,
  passwordReset: true,
  passwordChanged: true,
  paymentSuccess: true,
  paymentFailed: true,
  productDelivery: true,
  paymentSubmitted: true,
  paymentDecision: true,
  adminOrderAlerts: true,
};

const DEFAULT_SETTINGS: EmailSettings = {
  enabled: false,
  provider: "GMAIL",
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  user: "support@degepe.com",
  pass: "",
  fromName: "Degepe",
  fromEmail: "support@degepe.com",
  replyTo: "support@degepe.com",
  companyName: "Degepe",
  logoUrl: `${SITE_URL}/degepe-logo-uploaded.png`,
  brandColor: "#EB5000",
  supportEmail: "support@degepe.com",
  footerTagline: "Global Creator Storefront, Discovery & Paid Promotion",
  adminAlertEmail: "support@degepe.com",
  events: { ...DEFAULT_EMAIL_EVENTS },
};

const g = globalThis as unknown as {
  __degepeEmailSettings?: EmailSettings;
  __degepeEmailLogs?: EmailLogEntry[];
};

let settingsTableEnsured = false;
let logsTableEnsured = false;

async function ensureSettingsTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (settingsTableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_app_settings\` (
        \`key\` VARCHAR(128) NOT NULL,
        \`value_json\` LONGTEXT NOT NULL,
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`key\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    settingsTableEnsured = true;
    return true;
  } catch (err) {
    console.error("[EmailSettings] Failed to ensure degepe_app_settings table:", err);
    return false;
  }
}

async function ensureLogsTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (logsTableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_email_logs\` (
        \`id\` VARCHAR(64) NOT NULL,
        \`event\` VARCHAR(40) NOT NULL,
        \`to_email\` VARCHAR(191) NOT NULL,
        \`subject\` VARCHAR(255) NOT NULL,
        \`status\` VARCHAR(16) NOT NULL,
        \`message_id\` VARCHAR(191) NULL,
        \`error\` TEXT NULL,
        \`meta_json\` TEXT NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_email_logs_created\` (\`created_at\`),
        INDEX \`idx_email_logs_event\` (\`event\`),
        INDEX \`idx_email_logs_status\` (\`status\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    logsTableEnsured = true;
    return true;
  } catch (err) {
    console.error("[EmailLogs] Failed to ensure degepe_email_logs table:", err);
    return false;
  }
}

function mergeSettings(parsed: Partial<EmailSettings>): EmailSettings {
  const port = Number(parsed.port) || 465;
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    port,
    secure: typeof parsed.secure === "boolean" ? parsed.secure : port === 465,
    companyName: (parsed.companyName || DEFAULT_SETTINGS.companyName).trim() || "Degepe",
    logoUrl: (parsed.logoUrl || DEFAULT_SETTINGS.logoUrl).trim() || DEFAULT_SETTINGS.logoUrl,
    brandColor: /^#[0-9a-fA-F]{6}$/.test(parsed.brandColor || "")
      ? parsed.brandColor!
      : DEFAULT_SETTINGS.brandColor,
    supportEmail: (parsed.supportEmail || DEFAULT_SETTINGS.supportEmail).trim(),
    footerTagline: (parsed.footerTagline || DEFAULT_SETTINGS.footerTagline).trim(),
    adminAlertEmail: (parsed.adminAlertEmail || parsed.fromEmail || parsed.user || DEFAULT_SETTINGS.adminAlertEmail).trim(),
    events: {
      ...DEFAULT_EMAIL_EVENTS,
      ...(parsed.events || {}),
    },
  };
}

export async function getEmailSettings(): Promise<{
  settings: EmailSettings;
  source: "database" | "env" | "unconfigured";
}> {
  if (isDatabaseConfigured()) {
    const ok = await ensureSettingsTable();
    if (ok) {
      try {
        const rows = await prisma.$queryRawUnsafe<Array<{ value_json: string }>>(
          `SELECT value_json FROM \`degepe_app_settings\` WHERE \`key\` = ? LIMIT 1`,
          SETTING_KEY
        );
        if (rows && rows.length > 0 && rows[0].value_json) {
          const parsed = JSON.parse(rows[0].value_json) as Partial<EmailSettings>;
          return {
            settings: mergeSettings(parsed),
            source: "database",
          };
        }
      } catch (err) {
        console.error("[EmailSettings] Read error:", err);
      }
    }
  } else if (g.__degepeEmailSettings) {
    return { settings: mergeSettings(g.__degepeEmailSettings), source: "database" };
  }

  // Env fallback
  const envUser = process.env.SMTP_USER || process.env.GMAIL_USER || "";
  const envPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "";
  if (envUser && envPass) {
    const envPort = Number(process.env.SMTP_PORT || 465);
    return {
      settings: mergeSettings({
        enabled: true,
        provider: (process.env.SMTP_HOST || "").includes("gmail") || !process.env.SMTP_HOST ? "GMAIL" : "SMTP",
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: envPort,
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : envPort === 465,
        user: envUser,
        pass: envPass,
        fromName: process.env.SMTP_FROM_NAME || "Degepe",
        fromEmail: process.env.SMTP_FROM_EMAIL || envUser,
        replyTo: process.env.SMTP_REPLY_TO || envUser,
        adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || process.env.SMTP_FROM_EMAIL || envUser,
      }),
      source: "env",
    };
  }

  return { settings: { ...DEFAULT_SETTINGS, events: { ...DEFAULT_EMAIL_EVENTS } }, source: "unconfigured" };
}

export function toPublicEmailSettings(
  settings: EmailSettings,
  source: "database" | "env" | "unconfigured"
): PublicEmailSettings {
  const { pass, ...rest } = settings;
  void pass;
  return {
    ...rest,
    hasPassword: Boolean(settings.pass && settings.pass.trim().length > 0),
    source,
  };
}

export async function saveEmailSettings(
  patch: Partial<Omit<EmailSettings, "events">> & { events?: Partial<EmailEventToggles> }
): Promise<PublicEmailSettings> {
  const current = await getEmailSettings();
  const nextPass =
    typeof patch.pass === "string" && patch.pass.trim().length > 0
      ? patch.pass.trim()
      : current.settings.pass;

  const port = Number(patch.port ?? current.settings.port) || 465;
  const provider: EmailProviderType = patch.provider === "SMTP" ? "SMTP" : patch.provider === "GMAIL" ? "GMAIL" : current.settings.provider;
  const host =
    patch.host !== undefined && patch.host.trim().length > 0
      ? patch.host.trim()
      : provider === "GMAIL"
        ? "smtp.gmail.com"
        : current.settings.host;

  const nextUser = (patch.user ?? current.settings.user).trim();
  const nextFromEmail = (patch.fromEmail ?? current.settings.fromEmail).trim() || nextUser;

  const next: EmailSettings = mergeSettings({
    ...current.settings,
    ...patch,
    provider,
    host,
    port,
    secure: typeof patch.secure === "boolean" ? patch.secure : port === 465,
    user: nextUser,
    pass: nextPass,
    fromName: (patch.fromName ?? current.settings.fromName).trim() || "Degepe",
    fromEmail: nextFromEmail,
    replyTo: (patch.replyTo ?? current.settings.replyTo).trim() || nextFromEmail,
    events: {
      ...current.settings.events,
      ...(patch.events || {}),
    },
    updatedAt: new Date().toISOString(),
  });

  if (isDatabaseConfigured()) {
    const ok = await ensureSettingsTable();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `INSERT INTO \`degepe_app_settings\` (\`key\`, \`value_json\`)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE \`value_json\` = VALUES(\`value_json\`), \`updated_at\` = CURRENT_TIMESTAMP(3)`,
        SETTING_KEY,
        JSON.stringify(next)
      );
      return toPublicEmailSettings(next, "database");
    }
  }

  g.__degepeEmailSettings = next;
  return toPublicEmailSettings(next, "database");
}

// ============================================================
// Email Audit Logs (MySQL + Memory fallback)
// ============================================================
export async function appendEmailLog(entry: {
  event: EmailLogEvent;
  toEmail: string;
  subject: string;
  status: "SENT" | "FAILED" | "SKIPPED";
  messageId?: string | null;
  error?: string | null;
  meta?: Record<string, unknown>;
}): Promise<EmailLogEntry> {
  const id = `eml_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const metaJson = entry.meta ? JSON.stringify(entry.meta).slice(0, 2000) : null;
  const record: EmailLogEntry = {
    id,
    event: entry.event,
    toEmail: entry.toEmail.slice(0, 190),
    subject: entry.subject.slice(0, 250),
    status: entry.status,
    messageId: entry.messageId?.slice(0, 190) ?? null,
    error: entry.error?.slice(0, 1000) ?? null,
    metaJson,
    createdAt: now,
  };

  if (isDatabaseConfigured()) {
    const ok = await ensureLogsTable();
    if (ok) {
      try {
        await prisma.$executeRawUnsafe(
          `INSERT INTO \`degepe_email_logs\` (\`id\`, \`event\`, \`to_email\`, \`subject\`, \`status\`, \`message_id\`, \`error\`, \`meta_json\`)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          record.id,
          record.event,
          record.toEmail,
          record.subject,
          record.status,
          record.messageId,
          record.error,
          record.metaJson
        );
        return record;
      } catch (err) {
        console.error("[EmailLogs] Insert error:", err);
      }
    }
  }

  if (!g.__degepeEmailLogs) g.__degepeEmailLogs = [];
  g.__degepeEmailLogs.unshift(record);
  if (g.__degepeEmailLogs.length > 300) g.__degepeEmailLogs.length = 300;
  return record;
}

export async function listEmailLogs(filters?: {
  status?: string;
  event?: string;
  q?: string;
  limit?: number;
}): Promise<{ logs: EmailLogEntry[]; stats: { total: number; sent: number; failed: number; skipped: number } }> {
  const limit = Math.min(200, Math.max(1, filters?.limit ?? 100));
  let logs: EmailLogEntry[] = [];

  if (isDatabaseConfigured()) {
    const ok = await ensureLogsTable();
    if (ok) {
      try {
        const rows = await prisma.$queryRawUnsafe<
          Array<{
            id: string;
            event: string;
            to_email: string;
            subject: string;
            status: string;
            message_id: string | null;
            error: string | null;
            meta_json: string | null;
            created_at: Date | string;
          }>
        >(
          `SELECT id, event, to_email, subject, status, message_id, error, meta_json, created_at
           FROM \`degepe_email_logs\`
           ORDER BY created_at DESC
           LIMIT ?`,
          limit
        );
        logs = rows.map((r) => ({
          id: r.id,
          event: r.event as EmailLogEvent,
          toEmail: r.to_email,
          subject: r.subject,
          status: r.status as "SENT" | "FAILED" | "SKIPPED",
          messageId: r.message_id,
          error: r.error,
          metaJson: r.meta_json,
          createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
        }));
      } catch (err) {
        console.error("[EmailLogs] Read error:", err);
      }
    }
  } else {
    logs = [...(g.__degepeEmailLogs ?? [])];
  }

  const stats = {
    total: logs.length,
    sent: logs.filter((l) => l.status === "SENT").length,
    failed: logs.filter((l) => l.status === "FAILED").length,
    skipped: logs.filter((l) => l.status === "SKIPPED").length,
  };

  if (filters?.status && filters.status !== "ALL") {
    logs = logs.filter((l) => l.status === filters.status);
  }
  if (filters?.event && filters.event !== "ALL") {
    logs = logs.filter((l) => l.event === filters.event);
  }
  if (filters?.q?.trim()) {
    const q = filters.q.trim().toLowerCase();
    logs = logs.filter(
      (l) =>
        l.toEmail.toLowerCase().includes(q) ||
        l.subject.toLowerCase().includes(q) ||
        l.event.toLowerCase().includes(q) ||
        (l.error || "").toLowerCase().includes(q)
    );
  }

  return { logs: logs.slice(0, limit), stats };
}
