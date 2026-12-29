import { readStateSnapshot } from "@/lib/mysql-state";
import type { ThemePreset } from "@/config/themes";
import {
  buildOgThemePalette,
  decodeThemeSnapshot,
  normalizeHex,
  resolveThemeSnapshotFromConfig,
  type OgThemePalette,
} from "@/lib/og-theme";

interface StoredThemeShape {
  activeThemeId?: string;
  autoRotateDaily?: boolean;
  customColors?: Partial<
    Pick<ThemePreset, "primary" | "hover" | "pageBgDark" | "surfaceDark">
  >;
}

/**
 * Resolves the OG image & favicon theme palette on the server.
 * Priority:
 *   1. Locked share-time snapshot (`?tc=PRIMARY-HOVER-BG-SURFACE` or explicit hex params)
 *   2. Current live theme saved in Hostinger MySQL (`crestrank_theme_config_v1`)
 *   3. Default Degepe preset (`ocean-blue`)
 */
export async function resolveServerOgTheme(params?: {
  tc?: string | null;
  pc?: string | null;
  hc?: string | null;
  bg?: string | null;
  sf?: string | null;
}): Promise<OgThemePalette> {
  // 1. Check compact share-time snapshot first (`?tc=...`)
  const decoded = decodeThemeSnapshot(params?.tc);
  if (decoded) {
    return buildOgThemePalette(decoded, "snapshot", true);
  }

  // 2. Check explicit hex query overrides (`?pc=...&bg=...`)
  const pc = normalizeHex(params?.pc);
  if (pc) {
    const hc = normalizeHex(params?.hc) ?? pc;
    const bg = normalizeHex(params?.bg) ?? "#070C17";
    const sf = normalizeHex(params?.sf) ?? "#0D1526";
    return buildOgThemePalette({ primary: pc, hover: hc, bg, surface: sf }, "snapshot", true);
  }

  // 3. Load current live theme from Hostinger MySQL (handles autoRotateDaily & customColors)
  let stored: StoredThemeShape | null = null;
  try {
    const res = await readStateSnapshot("crestrank_theme_config_v1");
    if (res.found && res.value && typeof res.value === "object") {
      stored = res.value as StoredThemeShape;
    }
  } catch {
    stored = null;
  }

  const { snapshot, themeId } = resolveThemeSnapshotFromConfig(stored);
  return buildOgThemePalette(snapshot, themeId, false);
}
