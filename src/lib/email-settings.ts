import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export type EmailProviderType = "GMAIL" | "SMTP";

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
  updatedAt?: string;
}

export interface PublicEmailSettings extends Omit<EmailSettings, "pass"> {
  hasPassword: boolean;
  source: "database" | "env" | "unconfigured";
}

const SETTING_KEY = "smtp_email_settings_v1";

const DEFAULT_SETTINGS: EmailSettings = {
  enabled: false,
  provider: "GMAIL",
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  user: "degepe.com@gmail.com",
  pass: "",
  fromName: "Degepe",
  fromEmail: "degepe.com@gmail.com",
  replyTo: "degepe.com@gmail.com",
};

let memorySettings: EmailSettings | null = null;
let settingsTableEnsured = false;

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
            settings: {
              ...DEFAULT_SETTINGS,
              ...parsed,
              port: Number(parsed.port) || 465,
              secure: typeof parsed.secure === "boolean" ? parsed.secure : Number(parsed.port) === 465,
            },
            source: "database",
          };
        }
      } catch (err) {
        console.error("[EmailSettings] Read error:", err);
      }
    }
  } else if (memorySettings) {
    return { settings: memorySettings, source: "database" };
  }

  // Env fallback
  const envUser = process.env.SMTP_USER || process.env.GMAIL_USER || "";
  const envPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "";
  if (envUser && envPass) {
    const envPort = Number(process.env.SMTP_PORT || 465);
    return {
      settings: {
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
      },
      source: "env",
    };
  }

  return { settings: { ...DEFAULT_SETTINGS }, source: "unconfigured" };
}

export function toPublicEmailSettings(
  settings: EmailSettings,
  source: "database" | "env" | "unconfigured"
): PublicEmailSettings {
  const { pass, ...rest } = settings;
  return {
    ...rest,
    hasPassword: Boolean(pass && pass.trim().length > 0),
    source,
  };
}

export async function saveEmailSettings(patch: Partial<EmailSettings>): Promise<PublicEmailSettings> {
  const current = await getEmailSettings();
  const nextPass =
    typeof patch.pass === "string" && patch.pass.trim().length > 0
      ? patch.pass.trim()
      : current.settings.pass;

  const port = Number(patch.port ?? current.settings.port) || 465;
  const provider: EmailProviderType = patch.provider === "SMTP" ? "SMTP" : "GMAIL";
  const host =
    patch.host !== undefined && patch.host.trim().length > 0
      ? patch.host.trim()
      : provider === "GMAIL"
        ? "smtp.gmail.com"
        : current.settings.host;

  const next: EmailSettings = {
    enabled: typeof patch.enabled === "boolean" ? patch.enabled : current.settings.enabled,
    provider,
    host,
    port,
    secure: typeof patch.secure === "boolean" ? patch.secure : port === 465,
    user: (patch.user ?? current.settings.user).trim(),
    pass: nextPass,
    fromName: (patch.fromName ?? current.settings.fromName).trim() || "Degepe",
    fromEmail: (patch.fromEmail ?? current.settings.fromEmail).trim() || (patch.user ?? current.settings.user).trim(),
    replyTo: (patch.replyTo ?? current.settings.replyTo).trim(),
    updatedAt: new Date().toISOString(),
  };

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

  memorySettings = next;
  return toPublicEmailSettings(next, "database");
}
