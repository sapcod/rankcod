import crypto from "crypto";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export type PushChannelType = "WEB_PUSH" | "FCM_ANDROID";
export type PushPlatform = "web" | "android-pwa" | "android-app" | "ios-pwa" | "desktop";
export type PushAudience =
  | "ALL"
  | "ANDROID"
  | "WEB"
  | "CREATORS"
  | "BRANDS"
  | "AGENCIES"
  | "USERS"
  | "EMAIL";

export interface PushSubscriptionRecord {
  id: string;
  channel: PushChannelType;
  endpointHash: string;
  endpoint: string; // Web Push endpoint URL OR FCM device token
  p256dh: string;
  auth: string;
  userEmail: string | null;
  userRole: string | null;
  platform: PushPlatform;
  deviceLabel: string;
  userAgent: string;
  isActive: boolean;
  failCount: number;
  createdAt: string;
  lastSeenAt: string;
}

export interface PushCampaignRecord {
  id: string;
  title: string;
  body: string;
  category: string;
  audience: PushAudience;
  targetEmail: string | null;
  actionUrl: string;
  imageUrl: string | null;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "PDF" | null;
  extraUrl?: string | null;
  extraUrlLabel?: string | null;
  totalTargeted: number;
  sentCount: number;
  failedCount: number;
  webSent: number;
  fcmSent: number;
  createdBy: string;
  createdAt: string;
}

export interface PushStats {
  totalSubscriptions: number;
  activeSubscriptions: number;
  webCount: number;
  androidPwaCount: number;
  androidAppFcmCount: number;
  iosPwaCount: number;
  desktopCount: number;
  campaignsSent: number;
}

const memSubs = new Map<string, PushSubscriptionRecord>();
const memCampaigns: PushCampaignRecord[] = [];
let pushTablesEnsured = false;

function hashEndpoint(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint.trim()).digest("hex");
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(5).toString("hex")}`;
}

export async function ensurePushTables(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (pushTablesEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_push_subscriptions\` (
        \`id\` VARCHAR(64) NOT NULL,
        \`channel\` VARCHAR(24) NOT NULL DEFAULT 'WEB_PUSH',
        \`endpoint_hash\` CHAR(64) NOT NULL,
        \`endpoint\` TEXT NOT NULL,
        \`p256dh\` VARCHAR(255) NOT NULL DEFAULT '',
        \`auth\` VARCHAR(128) NOT NULL DEFAULT '',
        \`user_email\` VARCHAR(191) NULL,
        \`user_role\` VARCHAR(40) NULL,
        \`platform\` VARCHAR(24) NOT NULL DEFAULT 'web',
        \`device_label\` VARCHAR(128) NOT NULL DEFAULT '',
        \`user_agent\` VARCHAR(255) NOT NULL DEFAULT '',
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
        \`fail_count\` INT NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`last_seen_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_endpoint_hash\` (\`endpoint_hash\`),
        KEY \`idx_active_platform\` (\`is_active\`, \`platform\`),
        KEY \`idx_user_email\` (\`user_email\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_push_campaigns\` (
        \`id\` VARCHAR(64) NOT NULL,
        \`title\` VARCHAR(160) NOT NULL,
        \`body\` TEXT NOT NULL,
        \`category\` VARCHAR(32) NOT NULL DEFAULT 'OFFER',
        \`audience\` VARCHAR(32) NOT NULL DEFAULT 'ALL',
        \`target_email\` VARCHAR(191) NULL,
        \`action_url\` VARCHAR(500) NOT NULL DEFAULT '/',
        \`image_url\` VARCHAR(500) NULL,
        \`media_url\` VARCHAR(500) NULL,
        \`media_type\` VARCHAR(16) NULL,
        \`extra_url\` VARCHAR(500) NULL,
        \`extra_url_label\` VARCHAR(64) NULL,
        \`total_targeted\` INT NOT NULL DEFAULT 0,
        \`sent_count\` INT NOT NULL DEFAULT 0,
        \`failed_count\` INT NOT NULL DEFAULT 0,
        \`web_sent\` INT NOT NULL DEFAULT 0,
        \`fcm_sent\` INT NOT NULL DEFAULT 0,
        \`created_by\` VARCHAR(191) NOT NULL DEFAULT 'admin',
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_created_at\` (\`created_at\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    // Safe idempotent column upgrades for existing deployments
    const alters = [
      "ALTER TABLE `degepe_push_campaigns` ADD COLUMN `media_url` VARCHAR(500) NULL",
      "ALTER TABLE `degepe_push_campaigns` ADD COLUMN `media_type` VARCHAR(16) NULL",
      "ALTER TABLE `degepe_push_campaigns` ADD COLUMN `extra_url` VARCHAR(500) NULL",
      "ALTER TABLE `degepe_push_campaigns` ADD COLUMN `extra_url_label` VARCHAR(64) NULL",
      "ALTER TABLE `degepe_push_campaigns` MODIFY COLUMN `action_url` VARCHAR(500) NOT NULL DEFAULT '/'",
    ];
    for (const sql of alters) {
      await prisma.$executeRawUnsafe(sql).catch(() => {});
    }
    pushTablesEnsured = true;
    return true;
  } catch (err) {
    console.error("[PushStore] Failed to ensure push tables:", err);
    return false;
  }
}

function rowToSub(r: Record<string, unknown>): PushSubscriptionRecord {
  return {
    id: String(r.id),
    channel: (r.channel === "FCM_ANDROID" ? "FCM_ANDROID" : "WEB_PUSH") as PushChannelType,
    endpointHash: String(r.endpoint_hash),
    endpoint: String(r.endpoint),
    p256dh: String(r.p256dh ?? ""),
    auth: String(r.auth ?? ""),
    userEmail: r.user_email ? String(r.user_email) : null,
    userRole: r.user_role ? String(r.user_role) : null,
    platform: (String(r.platform || "web") as PushPlatform),
    deviceLabel: String(r.device_label ?? ""),
    userAgent: String(r.user_agent ?? ""),
    isActive: Number(r.is_active ?? 1) === 1,
    failCount: Number(r.fail_count ?? 0),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    lastSeenAt:
      r.last_seen_at instanceof Date ? r.last_seen_at.toISOString() : String(r.last_seen_at),
  };
}

function rowToCampaign(r: Record<string, unknown>): PushCampaignRecord {
  return {
    id: String(r.id),
    title: String(r.title),
    body: String(r.body),
    category: String(r.category ?? "OFFER"),
    audience: String(r.audience ?? "ALL") as PushAudience,
    targetEmail: r.target_email ? String(r.target_email) : null,
    actionUrl: String(r.action_url ?? "/"),
    imageUrl: r.image_url ? String(r.image_url) : null,
    mediaUrl: r.media_url ? String(r.media_url) : null,
    mediaType:
      r.media_type === "IMAGE" || r.media_type === "PDF"
        ? (r.media_type as "IMAGE" | "PDF")
        : null,
    extraUrl: r.extra_url ? String(r.extra_url) : null,
    extraUrlLabel: r.extra_url_label ? String(r.extra_url_label) : null,
    totalTargeted: Number(r.total_targeted ?? 0),
    sentCount: Number(r.sent_count ?? 0),
    failedCount: Number(r.failed_count ?? 0),
    webSent: Number(r.web_sent ?? 0),
    fcmSent: Number(r.fcm_sent ?? 0),
    createdBy: String(r.created_by ?? "admin"),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}

export async function upsertPushSubscription(input: {
  channel: PushChannelType;
  endpoint: string;
  p256dh?: string;
  auth?: string;
  userEmail?: string | null;
  userRole?: string | null;
  platform: PushPlatform;
  deviceLabel?: string;
  userAgent?: string;
}): Promise<PushSubscriptionRecord> {
  const endpoint = input.endpoint.trim();
  const endpointHash = hashEndpoint(endpoint);
  const nowIso = new Date().toISOString();
  const userEmail = input.userEmail ? input.userEmail.trim().toLowerCase() : null;
  const userRole = input.userRole ? input.userRole.trim().toUpperCase() : null;
  const deviceLabel = (input.deviceLabel || "").trim().slice(0, 128);
  const userAgent = (input.userAgent || "").trim().slice(0, 255);
  const p256dh = (input.p256dh || "").trim();
  const auth = (input.auth || "").trim();

  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      const id = makeId("psub");
      await prisma.$executeRawUnsafe(
        `INSERT INTO \`degepe_push_subscriptions\`
          (\`id\`, \`channel\`, \`endpoint_hash\`, \`endpoint\`, \`p256dh\`, \`auth\`, \`user_email\`, \`user_role\`, \`platform\`, \`device_label\`, \`user_agent\`, \`is_active\`, \`fail_count\`, \`created_at\`, \`last_seen_at\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE
          \`channel\` = VALUES(\`channel\`),
          \`endpoint\` = VALUES(\`endpoint\`),
          \`p256dh\` = VALUES(\`p256dh\`),
          \`auth\` = VALUES(\`auth\`),
          \`user_email\` = COALESCE(VALUES(\`user_email\`), \`user_email\`),
          \`user_role\` = COALESCE(VALUES(\`user_role\`), \`user_role\`),
          \`platform\` = VALUES(\`platform\`),
          \`device_label\` = IF(VALUES(\`device_label\`) != '', VALUES(\`device_label\`), \`device_label\`),
          \`user_agent\` = VALUES(\`user_agent\`),
          \`is_active\` = 1,
          \`fail_count\` = 0,
          \`last_seen_at\` = CURRENT_TIMESTAMP(3)`,
        id,
        input.channel,
        endpointHash,
        endpoint,
        p256dh,
        auth,
        userEmail,
        userRole,
        input.platform,
        deviceLabel,
        userAgent
      );
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `SELECT * FROM \`degepe_push_subscriptions\` WHERE \`endpoint_hash\` = ? LIMIT 1`,
        endpointHash
      );
      if (rows[0]) return rowToSub(rows[0]);
    }
  }

  const existing = memSubs.get(endpointHash);
  const record: PushSubscriptionRecord = {
    id: existing?.id ?? makeId("psub"),
    channel: input.channel,
    endpointHash,
    endpoint,
    p256dh,
    auth,
    userEmail: userEmail ?? existing?.userEmail ?? null,
    userRole: userRole ?? existing?.userRole ?? null,
    platform: input.platform,
    deviceLabel: deviceLabel || existing?.deviceLabel || "",
    userAgent,
    isActive: true,
    failCount: 0,
    createdAt: existing?.createdAt ?? nowIso,
    lastSeenAt: nowIso,
  };
  memSubs.set(endpointHash, record);
  return record;
}

export async function removePushSubscriptionByEndpoint(endpoint: string): Promise<boolean> {
  const endpointHash = hashEndpoint(endpoint);
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `DELETE FROM \`degepe_push_subscriptions\` WHERE \`endpoint_hash\` = ?`,
        endpointHash
      );
      return true;
    }
  }
  return memSubs.delete(endpointHash);
}

export async function removePushSubscriptionById(id: string): Promise<boolean> {
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      const affected = await prisma.$executeRawUnsafe(
        `DELETE FROM \`degepe_push_subscriptions\` WHERE \`id\` = ?`,
        id
      );
      return Number(affected) > 0;
    }
  }
  for (const [k, v] of memSubs.entries()) {
    if (v.id === id) {
      memSubs.delete(k);
      return true;
    }
  }
  return false;
}

export async function markSubscriptionFailure(id: string, deactivate: boolean): Promise<void> {
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      if (deactivate) {
        await prisma.$executeRawUnsafe(
          `UPDATE \`degepe_push_subscriptions\` SET \`is_active\` = 0, \`fail_count\` = \`fail_count\` + 1 WHERE \`id\` = ?`,
          id
        );
      } else {
        await prisma.$executeRawUnsafe(
          `UPDATE \`degepe_push_subscriptions\` SET \`fail_count\` = \`fail_count\` + 1, \`is_active\` = IF(\`fail_count\` >= 5, 0, \`is_active\`) WHERE \`id\` = ?`,
          id
        );
      }
      return;
    }
  }
  for (const sub of memSubs.values()) {
    if (sub.id === id) {
      sub.failCount += 1;
      if (deactivate || sub.failCount >= 5) sub.isActive = false;
      break;
    }
  }
}

export async function markSubscriptionSuccess(id: string): Promise<void> {
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `UPDATE \`degepe_push_subscriptions\` SET \`fail_count\` = 0, \`last_seen_at\` = CURRENT_TIMESTAMP(3) WHERE \`id\` = ?`,
        id
      );
      return;
    }
  }
  for (const sub of memSubs.values()) {
    if (sub.id === id) {
      sub.failCount = 0;
      sub.lastSeenAt = new Date().toISOString();
      break;
    }
  }
}

export async function listActiveSubscriptionsForAudience(
  audience: PushAudience,
  targetEmail?: string | null
): Promise<PushSubscriptionRecord[]> {
  let subs: PushSubscriptionRecord[] = [];
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `SELECT * FROM \`degepe_push_subscriptions\` WHERE \`is_active\` = 1 ORDER BY \`last_seen_at\` DESC LIMIT 5000`
      );
      subs = rows.map(rowToSub);
    }
  } else {
    subs = Array.from(memSubs.values()).filter((s) => s.isActive);
  }

  const normalizedEmail = (targetEmail || "").trim().toLowerCase();
  return subs.filter((s) => {
    switch (audience) {
      case "ALL":
        return true;
      case "ANDROID":
        return (
          s.channel === "FCM_ANDROID" ||
          s.platform === "android-app" ||
          s.platform === "android-pwa"
        );
      case "WEB":
        return s.channel === "WEB_PUSH" && s.platform !== "android-app";
      case "CREATORS":
        return s.userRole === "CREATOR";
      case "BRANDS":
        return s.userRole === "BRAND" || s.userRole === "ADVERTISER";
      case "AGENCIES":
        return s.userRole === "AGENCY";
      case "USERS":
        return s.userRole === "USER" || !s.userRole;
      case "EMAIL":
        return Boolean(normalizedEmail && s.userEmail?.toLowerCase() === normalizedEmail);
      default:
        return true;
    }
  });
}

export async function listSubscriptionsAdmin(limit = 200): Promise<
  Array<Omit<PushSubscriptionRecord, "endpoint" | "p256dh" | "auth"> & { endpointPreview: string }>
> {
  let subs: PushSubscriptionRecord[] = [];
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `SELECT * FROM \`degepe_push_subscriptions\` ORDER BY \`last_seen_at\` DESC LIMIT ?`,
        Math.min(500, Math.max(1, limit))
      );
      subs = rows.map(rowToSub);
    }
  } else {
    subs = Array.from(memSubs.values())
      .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
      .slice(0, limit);
  }

  return subs.map(({ endpoint, p256dh: _p, auth: _a, ...rest }) => ({
    ...rest,
    endpointPreview:
      endpoint.length > 42 ? `${endpoint.slice(0, 26)}…${endpoint.slice(-12)}` : endpoint,
  }));
}

export async function recordPushCampaign(
  input: Omit<PushCampaignRecord, "id" | "createdAt">
): Promise<PushCampaignRecord> {
  const id = makeId("pcmp");
  const createdAt = new Date().toISOString();

  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `INSERT INTO \`degepe_push_campaigns\`
          (\`id\`, \`title\`, \`body\`, \`category\`, \`audience\`, \`target_email\`, \`action_url\`, \`image_url\`, \`media_url\`, \`media_type\`, \`extra_url\`, \`extra_url_label\`, \`total_targeted\`, \`sent_count\`, \`failed_count\`, \`web_sent\`, \`fcm_sent\`, \`created_by\`, \`created_at\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3))`,
        id,
        input.title.slice(0, 160),
        input.body,
        input.category.slice(0, 32),
        input.audience,
        input.targetEmail || null,
        input.actionUrl.slice(0, 500),
        input.imageUrl || null,
        input.mediaUrl ? input.mediaUrl.slice(0, 500) : null,
        input.mediaType || null,
        input.extraUrl ? input.extraUrl.slice(0, 500) : null,
        input.extraUrlLabel ? input.extraUrlLabel.slice(0, 64) : null,
        input.totalTargeted,
        input.sentCount,
        input.failedCount,
        input.webSent,
        input.fcmSent,
        input.createdBy.slice(0, 191)
      );
    }
  }

  const record: PushCampaignRecord = {
    ...input,
    mediaUrl: input.mediaUrl ?? null,
    mediaType: input.mediaType ?? null,
    extraUrl: input.extraUrl ?? null,
    extraUrlLabel: input.extraUrlLabel ?? null,
    id,
    createdAt,
  };
  memCampaigns.unshift(record);
  if (memCampaigns.length > 200) memCampaigns.length = 200;
  return record;
}

export async function listPushCampaigns(limit = 50): Promise<PushCampaignRecord[]> {
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
        `SELECT * FROM \`degepe_push_campaigns\` ORDER BY \`created_at\` DESC LIMIT ?`,
        Math.min(200, Math.max(1, limit))
      );
      return rows.map(rowToCampaign);
    }
  }
  return memCampaigns.slice(0, limit);
}

export async function getPushStats(): Promise<PushStats> {
  if (isDatabaseConfigured()) {
    const ok = await ensurePushTables();
    if (ok) {
      const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active,
          SUM(CASE WHEN is_active = 1 AND channel = 'WEB_PUSH' AND platform = 'web' THEN 1 ELSE 0 END) AS web_cnt,
          SUM(CASE WHEN is_active = 1 AND platform = 'android-pwa' THEN 1 ELSE 0 END) AS android_pwa_cnt,
          SUM(CASE WHEN is_active = 1 AND (channel = 'FCM_ANDROID' OR platform = 'android-app') THEN 1 ELSE 0 END) AS android_app_cnt,
          SUM(CASE WHEN is_active = 1 AND platform = 'ios-pwa' THEN 1 ELSE 0 END) AS ios_pwa_cnt,
          SUM(CASE WHEN is_active = 1 AND platform = 'desktop' THEN 1 ELSE 0 END) AS desktop_cnt
        FROM \`degepe_push_subscriptions\`
      `);
      const campRows = await prisma.$queryRawUnsafe<Array<{ cnt: number | bigint }>>(
        `SELECT COUNT(*) AS cnt FROM \`degepe_push_campaigns\``
      );
      const r = rows[0] ?? {};
      return {
        totalSubscriptions: Number(r.total ?? 0),
        activeSubscriptions: Number(r.active ?? 0),
        webCount: Number(r.web_cnt ?? 0),
        androidPwaCount: Number(r.android_pwa_cnt ?? 0),
        androidAppFcmCount: Number(r.android_app_cnt ?? 0),
        iosPwaCount: Number(r.ios_pwa_cnt ?? 0),
        desktopCount: Number(r.desktop_cnt ?? 0),
        campaignsSent: Number(campRows[0]?.cnt ?? 0),
      };
    }
  }

  const all = Array.from(memSubs.values());
  const active = all.filter((s) => s.isActive);
  return {
    totalSubscriptions: all.length,
    activeSubscriptions: active.length,
    webCount: active.filter((s) => s.channel === "WEB_PUSH" && s.platform === "web").length,
    androidPwaCount: active.filter((s) => s.platform === "android-pwa").length,
    androidAppFcmCount: active.filter(
      (s) => s.channel === "FCM_ANDROID" || s.platform === "android-app"
    ).length,
    iosPwaCount: active.filter((s) => s.platform === "ios-pwa").length,
    desktopCount: active.filter((s) => s.platform === "desktop").length,
    campaignsSent: memCampaigns.length,
  };
}
