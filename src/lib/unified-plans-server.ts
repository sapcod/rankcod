import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import {
  DEFAULT_UNIFIED_PLANS,
  type PlanCategory,
  type UnifiedPlanDef,
} from "@/lib/unified-plans";

const SETTING_KEY = "unified_plans_catalog_v1";

let memoryPlans: UnifiedPlanDef[] | null = null;
let tableEnsured = false;

async function ensureSettingsTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (tableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_app_settings\` (
        \`key\` VARCHAR(128) NOT NULL,
        \`value_json\` LONGTEXT NOT NULL,
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`key\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
    return true;
  } catch (err) {
    console.error("[UnifiedPlans] Failed to ensure degepe_app_settings table:", err);
    return false;
  }
}

export async function getAllUnifiedPlans(): Promise<{
  plans: UnifiedPlanDef[];
  source: "database" | "defaults";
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
          const parsed = JSON.parse(rows[0].value_json) as UnifiedPlanDef[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            return {
              plans: parsed.sort((a, b) =>
                a.category === b.category
                  ? a.sortOrder - b.sortOrder
                  : a.category.localeCompare(b.category)
              ),
              source: "database",
            };
          }
        }
      } catch (err) {
        console.error("[UnifiedPlans] Read error:", err);
        tableEnsured = false;
      }
    }
  } else if (memoryPlans) {
    return { plans: memoryPlans, source: "database" };
  }

  return {
    plans: [...DEFAULT_UNIFIED_PLANS],
    source: "defaults",
  };
}

export async function getUnifiedPlansByCategory(
  category: PlanCategory,
  activeOnly = true
): Promise<UnifiedPlanDef[]> {
  const { plans } = await getAllUnifiedPlans();
  return plans
    .filter((p) => p.category === category && (!activeOnly || p.isActive))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function saveAllUnifiedPlans(
  plans: UnifiedPlanDef[]
): Promise<UnifiedPlanDef[]> {
  const now = new Date().toISOString();
  const normalized = plans.map((p, idx) => ({
    ...p,
    sortOrder: typeof p.sortOrder === "number" ? p.sortOrder : idx + 1,
    updatedAt: p.updatedAt || now,
  }));

  if (isDatabaseConfigured()) {
    const ok = await ensureSettingsTable();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `INSERT INTO \`degepe_app_settings\` (\`key\`, \`value_json\`)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE \`value_json\` = VALUES(\`value_json\`), \`updated_at\` = CURRENT_TIMESTAMP(3)`,
        SETTING_KEY,
        JSON.stringify(normalized)
      );
      return normalized;
    }
  }

  memoryPlans = normalized;
  return normalized;
}
