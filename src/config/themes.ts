export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  hover: string;
  softLight: string;
  softDark: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: "ocean-blue", name: "Ocean Blue", primary: "#2563EB", hover: "#1D4ED8", softLight: "#EEF4FF", softDark: "#111F3D" },
  { id: "royal-purple", name: "Royal Purple", primary: "#7C3AED", hover: "#6D28D9", softLight: "#F5F3FF", softDark: "#21163A" },
  { id: "emerald-green", name: "Emerald Green", primary: "#059669", hover: "#047857", softLight: "#ECFDF5", softDark: "#0B2922" },
  { id: "ruby-red", name: "Ruby Red", primary: "#DC2626", hover: "#B91C1C", softLight: "#FEF2F2", softDark: "#2F1215" },
  { id: "sunset-orange", name: "Sunset Orange", primary: "#EA580C", hover: "#C2410C", softLight: "#FFF7ED", softDark: "#2E190C" },
  { id: "royal-gold", name: "Royal Gold", primary: "#CA8A04", hover: "#A16207", softLight: "#FEFCE8", softDark: "#2B220B" },
  { id: "midnight-slate", name: "Midnight Slate", primary: "#334155", hover: "#1E293B", softLight: "#F1F5F9", softDark: "#161E2B" },
  { id: "teal", name: "Teal", primary: "#0D9488", hover: "#0F766E", softLight: "#F0FDFA", softDark: "#0C2927" },
  { id: "indigo", name: "Indigo", primary: "#4F46E5", hover: "#4338CA", softLight: "#EEF2FF", softDark: "#16183A" },
  { id: "rose", name: "Rose", primary: "#E11D48", hover: "#BE123C", softLight: "#FFF1F2", softDark: "#2D121D" },
  { id: "charcoal", name: "Charcoal", primary: "#18181B", hover: "#09090B", softLight: "#F4F4F5", softDark: "#1A1A1E" },
  { id: "sapphire-blue", name: "Sapphire Blue", primary: "#1D4ED8", hover: "#1E40AF", softLight: "#EFF6FF", softDark: "#101E3A" },
];

export const DAILY_ROTATION_ORDER = [
  "ocean-blue",
  "royal-purple",
  "emerald-green",
  "teal",
  "ruby-red",
  "royal-gold",
  "midnight-slate",
];

export function getThemePresetById(id: string): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}

export function getTodayRotatedThemeId(now = new Date()): string {
  // 0=Sun..6=Sat -> map Mon(1)->0..Sun(0)->6
  const day = now.getUTCDay();
  const idx = day === 0 ? 6 : day - 1;
  return DAILY_ROTATION_ORDER[idx] ?? "ocean-blue";
}
