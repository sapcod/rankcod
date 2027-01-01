import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export const ALLOWED_STATE_KEYS = [
  "crestrank_demo_state_v5",
  "crestrank_platform_v1",
  "degepe_ecosystem_v1",
  "crestrank_engagement_v4",
  "degepe_account_profiles_v1",
  "crestrank_theme_config_v1",
  "degepe_creator_studio_v1",
  "degepe_promo_popups_v1",
  "degepe_gallery_v1",
  "degepe_community_v1",
  "degepe_site_background_v1",
  "app_version_config",
] as const;

export type AllowedStateKey = (typeof ALLOWED_STATE_KEYS)[number];

const ALLOWED_KEY_SET = new Set<string>(ALLOWED_STATE_KEYS);

export function isAllowedStateKey(key: string): key is AllowedStateKey {
  return ALLOWED_KEY_SET.has(key);
}

export function isEmptyObjectValue(value: unknown): boolean {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value as Record<string, unknown>).length === 0
  );
}

let tableEnsured = false;

/**
 * Ensures the `app_state_snapshots` table exists in Hostinger MySQL.
 * Safe to call repeatedly; cached once it succeeds per server process.
 */
export async function ensureAppStateTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (tableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`app_state_snapshots\` (
        \`key\` VARCHAR(128) NOT NULL,
        \`value_json\` LONGTEXT NOT NULL,
        \`version\` INTEGER NOT NULL DEFAULT 1,
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`key\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
    return true;
  } catch (err) {
    console.error("[MySQL] Failed to ensure app_state_snapshots table:", err);
    return false;
  }
}

export async function readStateMeta(): Promise<{
  connected: boolean;
  versions: Record<string, { version: number; updatedAt: string }>;
}> {
  if (!isDatabaseConfigured()) {
    return { connected: false, versions: {} };
  }
  const ok = await ensureAppStateTable();
  if (!ok) {
    return { connected: false, versions: {} };
  }
  const rows = await prisma.appStateSnapshot.findMany({
    select: { key: true, version: true, updatedAt: true },
  });
  const versions: Record<string, { version: number; updatedAt: string }> = {};
  for (const row of rows) {
    if (!isAllowedStateKey(row.key)) continue;
    versions[row.key] = {
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
  return { connected: true, versions };
}

export async function readAllStateSnapshots(): Promise<{
  connected: boolean;
  items: Record<string, { value: unknown; version: number; updatedAt: string }>;
}> {
  if (!isDatabaseConfigured()) {
    return { connected: false, items: {} };
  }
  const ok = await ensureAppStateTable();
  if (!ok) {
    return { connected: false, items: {} };
  }

  const rows = await prisma.appStateSnapshot.findMany();
  const items: Record<string, { value: unknown; version: number; updatedAt: string }> = {};
  for (const row of rows) {
    if (!isAllowedStateKey(row.key)) continue;
    try {
      const parsed = JSON.parse(row.valueJson) as unknown;
      // Ignore corrupt/empty `{}` placeholder snapshots so clients keep valid data
      if (isEmptyObjectValue(parsed)) continue;
      items[row.key] = {
        value: parsed,
        version: row.version,
        updatedAt: row.updatedAt.toISOString(),
      };
    } catch {
      // skip malformed JSON row
    }
  }
  return { connected: true, items };
}

export async function readStateSnapshot(key: AllowedStateKey): Promise<{
  connected: boolean;
  found: boolean;
  value?: unknown;
  version?: number;
  updatedAt?: string;
}> {
  if (!isDatabaseConfigured()) {
    return { connected: false, found: false };
  }
  const ok = await ensureAppStateTable();
  if (!ok) {
    return { connected: false, found: false };
  }
  const row = await prisma.appStateSnapshot.findUnique({ where: { key } });
  if (!row) {
    return { connected: true, found: false };
  }
  try {
    const parsed = JSON.parse(row.valueJson) as unknown;
    if (isEmptyObjectValue(parsed)) {
      return { connected: true, found: false };
    }
    return {
      connected: true,
      found: true,
      value: parsed,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch {
    return { connected: true, found: false };
  }
}

const localDevStateStore = new Map<string, { value: unknown; version: number; updatedAt: string }>();

export async function writeStateSnapshot(
  key: AllowedStateKey,
  value: unknown,
  expectedVersion?: number
): Promise<{
  saved: boolean;
  conflict?: boolean;
  reason?: string;
  version?: number;
  updatedAt?: string;
  currentValue?: unknown;
}> {
  if (!isDatabaseConfigured()) {
    const prev = localDevStateStore.get(key);
    const nextVersion = (prev?.version ?? 0) + 1;
    const updatedAt = new Date().toISOString();
    localDevStateStore.set(key, { value, version: nextVersion, updatedAt });
    return { saved: true, version: nextVersion, updatedAt };
  }
  if (isEmptyObjectValue(value)) {
    return { saved: false, reason: "Refusing to overwrite state snapshot with an empty object." };
  }
  const ok = await ensureAppStateTable();
  if (!ok) {
    return { saved: false, reason: "Could not connect to MySQL or create app_state_snapshots table." };
  }

  const valueJson = JSON.stringify(value);
  const existing = await prisma.appStateSnapshot.findUnique({ where: { key } });

  // Optimistic concurrency check so Web & Android never silently wipe out each other's updates
  if (
    existing &&
    typeof expectedVersion === "number" &&
    expectedVersion > 0 &&
    existing.version > expectedVersion
  ) {
    let currentValue: unknown;
    try {
      const parsed = JSON.parse(existing.valueJson) as unknown;
      currentValue = isEmptyObjectValue(parsed) ? undefined : parsed;
    } catch {
      currentValue = undefined;
    }
    if (currentValue !== undefined) {
      return {
        saved: false,
        conflict: true,
        reason: "Remote state was updated on another device. Syncing latest copy first.",
        version: existing.version,
        updatedAt: existing.updatedAt.toISOString(),
        currentValue,
      };
    }
  }

  const nextVersion = existing ? existing.version + 1 : 1;

  const saved = await prisma.appStateSnapshot.upsert({
    where: { key },
    create: {
      key,
      valueJson,
      version: 1,
    },
    update: {
      valueJson,
      version: nextVersion,
    },
  });

  return {
    saved: true,
    version: saved.version,
    updatedAt: saved.updatedAt.toISOString(),
  };
}
