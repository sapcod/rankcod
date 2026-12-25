import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export const ALLOWED_STATE_KEYS = [
  "crestrank_demo_state_v5",
  "crestrank_platform_v1",
  "degepe_ecosystem_v1",
  "crestrank_engagement_v4",
  "degepe_account_profiles_v1",
  "app_version_config",
] as const;

export type AllowedStateKey = (typeof ALLOWED_STATE_KEYS)[number];

const ALLOWED_KEY_SET = new Set<string>(ALLOWED_STATE_KEYS);

export function isAllowedStateKey(key: string): key is AllowedStateKey {
  return ALLOWED_KEY_SET.has(key);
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
      items[row.key] = {
        value: JSON.parse(row.valueJson),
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
    return {
      connected: true,
      found: true,
      value: JSON.parse(row.valueJson),
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch {
    return { connected: true, found: false };
  }
}

export async function writeStateSnapshot(
  key: AllowedStateKey,
  value: unknown
): Promise<{
  saved: boolean;
  reason?: string;
  version?: number;
  updatedAt?: string;
}> {
  if (!isDatabaseConfigured()) {
    return { saved: false, reason: "DATABASE_URL is not configured on this server." };
  }
  const ok = await ensureAppStateTable();
  if (!ok) {
    return { saved: false, reason: "Could not connect to MySQL or create app_state_snapshots table." };
  }

  const valueJson = JSON.stringify(value);
  const existing = await prisma.appStateSnapshot.findUnique({ where: { key } });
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
