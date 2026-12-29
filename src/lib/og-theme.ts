import {
  getThemePresetById,
  getTodayRotatedThemeId,
  type ThemePreset,
} from "@/config/themes";

export interface OgThemeSnapshot {
  primary: string; // #RRGGBB (logo color, favicon color, accents)
  hover: string; // #RRGGBB (secondary / bright accent)
  bg: string; // #RRGGBB (theme background)
  surface: string; // #RRGGBB (card surface)
}

export interface OgThemePalette extends OgThemeSnapshot {
  themeId: string;
  bright: string;
  bgMid: string;
  bgEnd: string;
  soft: string;
  softStrong: string;
  softText: string;
  border: string;
  mutedText: string;
  rgb: [number, number, number];
  isSnapshotLocked: boolean;
}

const HEX_RE = /^#?([0-9a-fA-F]{6})$/;

export function normalizeHex(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const match = raw.trim().match(HEX_RE);
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex) ?? "#1818F5";
  return [
    parseInt(clean.slice(1, 3), 16),
    parseInt(clean.slice(3, 5), 16),
    parseInt(clean.slice(5, 7), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r},${g},${b},${a.toFixed(2)})`;
}

/**
 * Encodes the current theme snapshot into a compact, URL-safe token:
 * e.g. "1818F5-1212D4-070C17-0D1526"
 */
export function encodeThemeSnapshot(snap: OgThemeSnapshot): string {
  const p = (normalizeHex(snap.primary) ?? "#1818F5").slice(1);
  const h = (normalizeHex(snap.hover) ?? "#1212D4").slice(1);
  const b = (normalizeHex(snap.bg) ?? "#070C17").slice(1);
  const s = (normalizeHex(snap.surface) ?? "#0D1526").slice(1);
  return `${p}-${h}-${b}-${s}`;
}

/**
 * Decodes a compact `?tc=...` snapshot parameter back into validated hex colors.
 */
export function decodeThemeSnapshot(raw?: string | null): OgThemeSnapshot | null {
  if (!raw || typeof raw !== "string") return null;
  const parts = raw.trim().split("-");
  if (parts.length < 3) return null;
  const primary = normalizeHex(parts[0]);
  const hover = normalizeHex(parts[1]);
  const bg = normalizeHex(parts[2]);
  const surface = normalizeHex(parts[3]) ?? (bg ? mixHex(bg, "#FFFFFF", 0.06) : null);
  if (!primary || !hover || !bg || !surface) return null;
  return { primary, hover, bg, surface };
}

export function buildOgThemePalette(
  snap: OgThemeSnapshot,
  themeId: string,
  isSnapshotLocked: boolean
): OgThemePalette {
  const primary = normalizeHex(snap.primary) ?? "#1818F5";
  const hover = normalizeHex(snap.hover) ?? mixHex(primary, "#000000", 0.18);
  const bg = normalizeHex(snap.bg) ?? "#070C17";
  const surface = normalizeHex(snap.surface) ?? mixHex(bg, "#FFFFFF", 0.06);
  const bright = mixHex(primary, "#FFFFFF", 0.24);
  const bgMid = mixHex(bg, primary, 0.18);
  const bgEnd = mixHex(bg, "#000000", 0.25);
  const softText = mixHex(primary, "#FFFFFF", 0.82);
  const mutedText = mixHex(primary, "#FFFFFF", 0.68);
  const border = mixHex(primary, "#FFFFFF", 0.35);

  return {
    themeId,
    primary,
    hover,
    bright,
    bg,
    bgMid,
    bgEnd,
    surface,
    soft: hexToRgba(primary, 0.24),
    softStrong: hexToRgba(primary, 0.36),
    softText,
    mutedText,
    border,
    rgb: hexToRgb(primary),
    isSnapshotLocked,
  };
}

export function resolveThemeSnapshotFromConfig(cfg?: {
  activeThemeId?: string;
  autoRotateDaily?: boolean;
  customColors?: Partial<
    Pick<
      ThemePreset,
      "primary" | "hover" | "pageBgDark" | "surfaceDark"
    >
  >;
} | null): { snapshot: OgThemeSnapshot; themeId: string } {
  const themeId = cfg?.autoRotateDaily
    ? getTodayRotatedThemeId()
    : cfg?.activeThemeId || "ocean-blue";
  const base = getThemePresetById(themeId);
  // Ignore custom color overrides while Daily Auto-Rotation is active
  const custom = cfg?.autoRotateDaily ? undefined : cfg?.customColors;

  return {
    themeId: base.id,
    snapshot: {
      primary: normalizeHex(custom?.primary) ?? base.primary,
      hover: normalizeHex(custom?.hover) ?? base.hover,
      bg: normalizeHex(custom?.pageBgDark) ?? base.pageBgDark,
      surface: normalizeHex(custom?.surfaceDark) ?? base.surfaceDark,
    },
  };
}

/**
 * Generates the exact Degepe favicon SVG matching GlobalThemeApplier's dynamic favicon.
 */
export function buildDynamicFaviconSvg(primaryHex: string): string {
  const safeHex = normalizeHex(primaryHex) ?? "#1818F5";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${safeHex}"/><path fill="#ffffff" d="M37.5 11v13.2a13.5 13.5 0 0 0-8.2-2.7C21.2 21.5 15 27.9 15 36.2S21.2 51 29.3 51c3.5 0 6.4-1.2 8.5-3.2V50h8.7V11h-9zm-6.8 32.3c-3.9 0-6.8-3-6.8-7.1s2.9-7.1 6.8-7.1 6.8 3 6.8 7.1-2.9 7.1-6.8 7.1z"/></svg>`;
}

export function buildDynamicFaviconDataUrl(primaryHex: string): string {
  return `data:image/svg+xml,${encodeURIComponent(buildDynamicFaviconSvg(primaryHex))}`;
}
