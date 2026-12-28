import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export interface TelegramSettings {
  enabled: boolean;
  botToken: string; // Stored server-side ONLY; never returned raw to client
  chatId: string; // Channel @username or numeric ID (e.g., -100xxxxxxxxxx)
  notifyOnRegistration: boolean;
  notifyOnPayment: boolean;
  notifyOnPaymentSubmitted: boolean;
  notifyOnPaymentApproved: boolean;
  notifyOnPaymentRejected: boolean;
  updatedAt?: string;
}

export interface PublicTelegramSettings extends Omit<TelegramSettings, "botToken"> {
  hasBotToken: boolean;
  maskedBotToken: string;
  source: "database" | "env" | "unconfigured";
}

const SETTING_KEY = "telegram_notify_settings_v1";

const DEFAULT_SETTINGS: TelegramSettings = {
  enabled: false,
  botToken: "",
  chatId: "",
  notifyOnRegistration: true,
  notifyOnPayment: true,
  notifyOnPaymentSubmitted: true,
  notifyOnPaymentApproved: true,
  notifyOnPaymentRejected: false,
};

let memorySettings: TelegramSettings | null = null;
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
    console.error("[TelegramSettings] Failed to ensure degepe_app_settings table:", err);
    return false;
  }
}

export function maskBotToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) return "••••••";
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

export async function getTelegramSettings(): Promise<{
  settings: TelegramSettings;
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
          const parsed = JSON.parse(rows[0].value_json) as Partial<TelegramSettings>;
          return {
            settings: {
              ...DEFAULT_SETTINGS,
              ...parsed,
              botToken: typeof parsed.botToken === "string" ? parsed.botToken.trim() : "",
              chatId: typeof parsed.chatId === "string" ? parsed.chatId.trim() : "",
            },
            source: "database",
          };
        }
      } catch (err) {
        console.error("[TelegramSettings] Read error:", err);
        settingsTableEnsured = false;
      }
    }
  } else if (memorySettings) {
    return { settings: memorySettings, source: "database" };
  }

  // Env var fallback
  const envToken = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const envChatId = (process.env.TELEGRAM_CHAT_ID || "").trim();
  if (envToken && envChatId) {
    return {
      settings: {
        ...DEFAULT_SETTINGS,
        enabled: process.env.TELEGRAM_NOTIFY_ENABLED !== "false",
        botToken: envToken,
        chatId: envChatId,
      },
      source: "env",
    };
  }

  return { settings: { ...DEFAULT_SETTINGS }, source: "unconfigured" };
}

export function toPublicTelegramSettings(
  settings: TelegramSettings,
  source: "database" | "env" | "unconfigured"
): PublicTelegramSettings {
  const { botToken, ...rest } = settings;
  return {
    ...rest,
    hasBotToken: Boolean(botToken && botToken.trim().length > 0),
    maskedBotToken: maskBotToken(botToken),
    source,
  };
}

export async function saveTelegramSettings(
  patch: Partial<TelegramSettings>
): Promise<PublicTelegramSettings> {
  const current = await getTelegramSettings();
  const nextToken =
    typeof patch.botToken === "string" && patch.botToken.trim().length > 0
      ? patch.botToken.trim()
      : current.settings.botToken;

  const next: TelegramSettings = {
    enabled: typeof patch.enabled === "boolean" ? patch.enabled : current.settings.enabled,
    botToken: nextToken,
    chatId:
      typeof patch.chatId === "string" ? patch.chatId.trim() : current.settings.chatId,
    notifyOnRegistration:
      typeof patch.notifyOnRegistration === "boolean"
        ? patch.notifyOnRegistration
        : current.settings.notifyOnRegistration,
    notifyOnPayment:
      typeof patch.notifyOnPayment === "boolean"
        ? patch.notifyOnPayment
        : current.settings.notifyOnPayment,
    notifyOnPaymentSubmitted:
      typeof patch.notifyOnPaymentSubmitted === "boolean"
        ? patch.notifyOnPaymentSubmitted
        : current.settings.notifyOnPaymentSubmitted,
    notifyOnPaymentApproved:
      typeof patch.notifyOnPaymentApproved === "boolean"
        ? patch.notifyOnPaymentApproved
        : current.settings.notifyOnPaymentApproved,
    notifyOnPaymentRejected:
      typeof patch.notifyOnPaymentRejected === "boolean"
        ? patch.notifyOnPaymentRejected
        : current.settings.notifyOnPaymentRejected,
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
      return toPublicTelegramSettings(next, "database");
    }
  }

  memorySettings = next;
  return toPublicTelegramSettings(next, "database");
}
