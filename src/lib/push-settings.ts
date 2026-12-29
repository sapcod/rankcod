import { generateVAPIDKeys } from "web-push";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export interface PushSettings {
  enabled: boolean;
  // Web Push (VAPID) — covers Chrome, Edge, Firefox, Safari iOS 16.4+, Android Chrome & PWA/TWA
  vapidPublicKey: string;
  vapidPrivateKey: string; // Stored server-side ONLY; never returned raw to client
  vapidSubject: string; // e.g. mailto:support@degepe.com
  // Native Android App (Firebase Cloud Messaging HTTP v1)
  fcmEnabled: boolean;
  fcmProjectId: string;
  fcmClientEmail: string;
  fcmPrivateKey: string; // Stored server-side ONLY; never returned raw to client
  // Client Prompt Banner Settings
  promptEnabled: boolean;
  promptTitle: string;
  promptBody: string;
  promptDelaySeconds: number;
  // Defaults
  defaultIconUrl: string;
  defaultClickUrl: string;
  updatedAt?: string;
}

export interface PublicAdminPushSettings
  extends Omit<PushSettings, "vapidPrivateKey" | "fcmPrivateKey"> {
  hasVapidPrivateKey: boolean;
  maskedVapidPrivateKey: string;
  hasFcmPrivateKey: boolean;
  maskedFcmPrivateKey: string;
  webPushReady: boolean;
  fcmReady: boolean;
  source: "database" | "env" | "unconfigured";
}

export interface PublicClientPushConfig {
  enabled: boolean;
  vapidPublicKey: string;
  promptEnabled: boolean;
  promptTitle: string;
  promptBody: string;
  promptDelaySeconds: number;
  defaultIconUrl: string;
  defaultClickUrl: string;
}

const SETTING_KEY = "push_notify_settings_v1";

const DEFAULT_SETTINGS: PushSettings = {
  enabled: false,
  vapidPublicKey: "",
  vapidPrivateKey: "",
  vapidSubject: "mailto:support@degepe.com",
  fcmEnabled: false,
  fcmProjectId: "",
  fcmClientEmail: "",
  fcmPrivateKey: "",
  promptEnabled: true,
  promptTitle: "Get Exclusive Offers & Live Updates",
  promptBody:
    "Allow notifications for special creator deals, battle alerts, and instant platform updates.",
  promptDelaySeconds: 6,
  defaultIconUrl: "/icon-192.png",
  defaultClickUrl: "/",
};

let memorySettings: PushSettings | null = null;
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
    console.error("[PushSettings] Failed to ensure degepe_app_settings table:", err);
    return false;
  }
}

export function maskSecret(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) return "••••••";
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

function normalizePemKey(raw: string): string {
  return raw.replace(/\\n/g, "\n").trim();
}

export function generateVapidKeyPair(): { publicKey: string; privateKey: string } {
  return generateVAPIDKeys();
}

export function parseServiceAccountJson(raw: string): {
  ok: true;
  projectId: string;
  clientEmail: string;
  privateKey: string;
} | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const projectId = typeof parsed.project_id === "string" ? parsed.project_id.trim() : "";
    const clientEmail = typeof parsed.client_email === "string" ? parsed.client_email.trim() : "";
    const privateKey =
      typeof parsed.private_key === "string" ? normalizePemKey(parsed.private_key) : "";

    if (!projectId || !clientEmail || !privateKey) {
      return {
        ok: false,
        error: "Service account JSON must contain project_id, client_email, and private_key.",
      };
    }
    if (!privateKey.includes("PRIVATE KEY")) {
      return { ok: false, error: "Invalid private_key in service account JSON." };
    }
    return { ok: true, projectId, clientEmail, privateKey };
  } catch {
    return { ok: false, error: "Invalid JSON format for Firebase service account." };
  }
}

export async function getPushSettings(): Promise<{
  settings: PushSettings;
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
          const parsed = JSON.parse(rows[0].value_json) as Partial<PushSettings>;
          return {
            settings: {
              ...DEFAULT_SETTINGS,
              ...parsed,
              vapidPublicKey:
                typeof parsed.vapidPublicKey === "string" ? parsed.vapidPublicKey.trim() : "",
              vapidPrivateKey:
                typeof parsed.vapidPrivateKey === "string" ? parsed.vapidPrivateKey.trim() : "",
              vapidSubject:
                typeof parsed.vapidSubject === "string" && parsed.vapidSubject.trim()
                  ? parsed.vapidSubject.trim()
                  : DEFAULT_SETTINGS.vapidSubject,
              fcmProjectId:
                typeof parsed.fcmProjectId === "string" ? parsed.fcmProjectId.trim() : "",
              fcmClientEmail:
                typeof parsed.fcmClientEmail === "string" ? parsed.fcmClientEmail.trim() : "",
              fcmPrivateKey:
                typeof parsed.fcmPrivateKey === "string"
                  ? normalizePemKey(parsed.fcmPrivateKey)
                  : "",
              promptDelaySeconds:
                typeof parsed.promptDelaySeconds === "number" &&
                Number.isFinite(parsed.promptDelaySeconds)
                  ? Math.min(120, Math.max(0, Math.round(parsed.promptDelaySeconds)))
                  : DEFAULT_SETTINGS.promptDelaySeconds,
            },
            source: "database",
          };
        }
      } catch (err) {
        console.error("[PushSettings] Read error:", err);
        settingsTableEnsured = false;
      }
    }
  } else if (memorySettings) {
    return { settings: memorySettings, source: "database" };
  }

  // Env var fallback
  const envVapidPublic = (
    process.env.VAPID_PUBLIC_KEY ||
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    ""
  ).trim();
  const envVapidPrivate = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const envVapidSubject = (process.env.VAPID_SUBJECT || "mailto:support@degepe.com").trim();
  const envFcmProjectId = (process.env.FCM_PROJECT_ID || "").trim();
  const envFcmEmail = (process.env.FCM_CLIENT_EMAIL || "").trim();
  const envFcmKey = normalizePemKey(process.env.FCM_PRIVATE_KEY || "");

  if ((envVapidPublic && envVapidPrivate) || (envFcmProjectId && envFcmEmail && envFcmKey)) {
    return {
      settings: {
        ...DEFAULT_SETTINGS,
        enabled: process.env.PUSH_NOTIFY_ENABLED !== "false",
        vapidPublicKey: envVapidPublic,
        vapidPrivateKey: envVapidPrivate,
        vapidSubject: envVapidSubject,
        fcmEnabled: Boolean(envFcmProjectId && envFcmEmail && envFcmKey),
        fcmProjectId: envFcmProjectId,
        fcmClientEmail: envFcmEmail,
        fcmPrivateKey: envFcmKey,
      },
      source: "env",
    };
  }

  return { settings: { ...DEFAULT_SETTINGS }, source: "unconfigured" };
}

export function toPublicAdminPushSettings(
  settings: PushSettings,
  source: "database" | "env" | "unconfigured"
): PublicAdminPushSettings {
  const { vapidPrivateKey, fcmPrivateKey, ...rest } = settings;
  return {
    ...rest,
    hasVapidPrivateKey: Boolean(vapidPrivateKey && vapidPrivateKey.trim().length > 0),
    maskedVapidPrivateKey: maskSecret(vapidPrivateKey),
    hasFcmPrivateKey: Boolean(fcmPrivateKey && fcmPrivateKey.trim().length > 0),
    maskedFcmPrivateKey: maskSecret(fcmPrivateKey),
    webPushReady: Boolean(
      settings.vapidPublicKey.trim().length > 0 && vapidPrivateKey.trim().length > 0
    ),
    fcmReady: Boolean(
      settings.fcmProjectId.trim().length > 0 &&
        settings.fcmClientEmail.trim().length > 0 &&
        fcmPrivateKey.trim().length > 0
    ),
    source,
  };
}

export function toPublicClientPushConfig(settings: PushSettings): PublicClientPushConfig {
  const webPushReady = Boolean(
    settings.vapidPublicKey.trim().length > 0 && settings.vapidPrivateKey.trim().length > 0
  );
  return {
    enabled: Boolean(settings.enabled && webPushReady),
    vapidPublicKey: settings.enabled && webPushReady ? settings.vapidPublicKey.trim() : "",
    promptEnabled: settings.promptEnabled,
    promptTitle: settings.promptTitle || DEFAULT_SETTINGS.promptTitle,
    promptBody: settings.promptBody || DEFAULT_SETTINGS.promptBody,
    promptDelaySeconds: settings.promptDelaySeconds,
    defaultIconUrl: settings.defaultIconUrl || "/icon-192.png",
    defaultClickUrl: settings.defaultClickUrl || "/",
  };
}

export async function savePushSettings(
  patch: Partial<PushSettings> & { fcmServiceAccountJson?: string }
): Promise<PublicAdminPushSettings> {
  const current = await getPushSettings();

  let nextFcmProjectId =
    typeof patch.fcmProjectId === "string"
      ? patch.fcmProjectId.trim()
      : current.settings.fcmProjectId;
  let nextFcmClientEmail =
    typeof patch.fcmClientEmail === "string"
      ? patch.fcmClientEmail.trim()
      : current.settings.fcmClientEmail;
  let nextFcmPrivateKey =
    typeof patch.fcmPrivateKey === "string" && patch.fcmPrivateKey.trim().length > 0
      ? normalizePemKey(patch.fcmPrivateKey)
      : current.settings.fcmPrivateKey;

  if (
    typeof patch.fcmServiceAccountJson === "string" &&
    patch.fcmServiceAccountJson.trim().length > 0
  ) {
    const parsed = parseServiceAccountJson(patch.fcmServiceAccountJson.trim());
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    nextFcmProjectId = parsed.projectId;
    nextFcmClientEmail = parsed.clientEmail;
    nextFcmPrivateKey = parsed.privateKey;
  }

  const nextVapidPrivateKey =
    typeof patch.vapidPrivateKey === "string" && patch.vapidPrivateKey.trim().length > 0
      ? patch.vapidPrivateKey.trim()
      : current.settings.vapidPrivateKey;

  const next: PushSettings = {
    enabled: typeof patch.enabled === "boolean" ? patch.enabled : current.settings.enabled,
    vapidPublicKey:
      typeof patch.vapidPublicKey === "string"
        ? patch.vapidPublicKey.trim()
        : current.settings.vapidPublicKey,
    vapidPrivateKey: nextVapidPrivateKey,
    vapidSubject:
      typeof patch.vapidSubject === "string" && patch.vapidSubject.trim()
        ? patch.vapidSubject.trim()
        : current.settings.vapidSubject || DEFAULT_SETTINGS.vapidSubject,
    fcmEnabled:
      typeof patch.fcmEnabled === "boolean" ? patch.fcmEnabled : current.settings.fcmEnabled,
    fcmProjectId: nextFcmProjectId,
    fcmClientEmail: nextFcmClientEmail,
    fcmPrivateKey: nextFcmPrivateKey,
    promptEnabled:
      typeof patch.promptEnabled === "boolean"
        ? patch.promptEnabled
        : current.settings.promptEnabled,
    promptTitle:
      typeof patch.promptTitle === "string" && patch.promptTitle.trim()
        ? patch.promptTitle.trim().slice(0, 100)
        : current.settings.promptTitle,
    promptBody:
      typeof patch.promptBody === "string" && patch.promptBody.trim()
        ? patch.promptBody.trim().slice(0, 220)
        : current.settings.promptBody,
    promptDelaySeconds:
      typeof patch.promptDelaySeconds === "number" && Number.isFinite(patch.promptDelaySeconds)
        ? Math.min(120, Math.max(0, Math.round(patch.promptDelaySeconds)))
        : current.settings.promptDelaySeconds,
    defaultIconUrl:
      typeof patch.defaultIconUrl === "string" && patch.defaultIconUrl.trim()
        ? patch.defaultIconUrl.trim().slice(0, 300)
        : current.settings.defaultIconUrl,
    defaultClickUrl:
      typeof patch.defaultClickUrl === "string" && patch.defaultClickUrl.trim()
        ? patch.defaultClickUrl.trim().slice(0, 300)
        : current.settings.defaultClickUrl,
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
      return toPublicAdminPushSettings(next, "database");
    }
  }

  memorySettings = next;
  return toPublicAdminPushSettings(next, "database");
}
