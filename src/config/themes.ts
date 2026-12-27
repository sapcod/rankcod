export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  hover: string;
  /** Very light full-site page background tint in light mode */
  pageBgLight: string;
  /** Subtle surface / muted wash in light mode */
  surfaceMutedLight: string;
  /** Soft accent tint for badges/icons in light mode */
  softLight: string;
  /** Very subtle border tint in light mode */
  borderLight: string;
  /** Very subtle full-site page background tint in dark mode */
  pageBgDark: string;
  /** Subtle surface tint in dark mode */
  surfaceDark: string;
  /** Soft accent tint in dark mode */
  softDark: string;
  /** Subtle border tint in dark mode */
  borderDark: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "ocean-blue",
    name: "Degepe Blue",
    primary: "#1818F5",
    hover: "#1212D4",
    pageBgLight: "#F5F8FF",
    surfaceMutedLight: "#EDF3FF",
    softLight: "#E6EFFF",
    borderLight: "#DCE6F8",
    pageBgDark: "#070C17",
    surfaceDark: "#0D1526",
    softDark: "#122142",
    borderDark: "#1C2B47",
  },
  {
    id: "royal-purple",
    name: "Royal Purple",
    primary: "#7C3AED",
    hover: "#6D28D9",
    pageBgLight: "#F9F6FF",
    surfaceMutedLight: "#F2ECFF",
    softLight: "#EBE2FF",
    borderLight: "#E4DAF7",
    pageBgDark: "#0C0816",
    surfaceDark: "#140E24",
    softDark: "#231740",
    borderDark: "#2D214A",
  },
  {
    id: "emerald-green",
    name: "Emerald Green",
    primary: "#059669",
    hover: "#047857",
    pageBgLight: "#F3FBF8",
    surfaceMutedLight: "#E8F6F0",
    softLight: "#DCF2EA",
    borderLight: "#CFEADF",
    pageBgDark: "#06110E",
    surfaceDark: "#0B1B16",
    softDark: "#0F2C24",
    borderDark: "#1A382E",
  },
  {
    id: "ruby-red",
    name: "Ruby Red",
    primary: "#DC2626",
    hover: "#B91C1C",
    pageBgLight: "#FEF6F6",
    surfaceMutedLight: "#FCECEC",
    softLight: "#FAE0E0",
    borderLight: "#F3D4D4",
    pageBgDark: "#120708",
    surfaceDark: "#1D0E10",
    softDark: "#331417",
    borderDark: "#401E22",
  },
  {
    id: "sunset-orange",
    name: "Sunset Orange",
    primary: "#EA580C",
    hover: "#C2410C",
    pageBgLight: "#FEF8F4",
    surfaceMutedLight: "#FCEFE7",
    softLight: "#FBE5D8",
    borderLight: "#F3DACB",
    pageBgDark: "#120A06",
    surfaceDark: "#1C110B",
    softDark: "#311B0E",
    borderDark: "#402616",
  },
  {
    id: "royal-gold",
    name: "Royal Gold",
    primary: "#B45309",
    hover: "#92400E",
    pageBgLight: "#FDFBF3",
    surfaceMutedLight: "#F9F3E1",
    softLight: "#F5ECCD",
    borderLight: "#ECE2C0",
    pageBgDark: "#110E06",
    surfaceDark: "#1B160B",
    softDark: "#2E240F",
    borderDark: "#3B2F17",
  },
  {
    id: "midnight-slate",
    name: "Midnight Slate",
    primary: "#334155",
    hover: "#1E293B",
    pageBgLight: "#F6F8FA",
    surfaceMutedLight: "#ECEFF3",
    softLight: "#E2E7EE",
    borderLight: "#D7DEE7",
    pageBgDark: "#080B10",
    surfaceDark: "#10161F",
    softDark: "#1A2432",
    borderDark: "#263244",
  },
  {
    id: "teal",
    name: "Teal",
    primary: "#0D9488",
    hover: "#0F766E",
    pageBgLight: "#F3FBFA",
    surfaceMutedLight: "#E7F6F4",
    softLight: "#DAEFEC",
    borderLight: "#CDE7E4",
    pageBgDark: "#061110",
    surfaceDark: "#0B1B1A",
    softDark: "#0F2B29",
    borderDark: "#1A3836",
  },
  {
    id: "indigo",
    name: "Indigo",
    primary: "#4F46E5",
    hover: "#4338CA",
    pageBgLight: "#F6F6FF",
    surfaceMutedLight: "#ECEEFF",
    softLight: "#E3E5FF",
    borderLight: "#D9DCF8",
    pageBgDark: "#080917",
    surfaceDark: "#101228",
    softDark: "#1B1E42",
    borderDark: "#262952",
  },
  {
    id: "rose",
    name: "Rose",
    primary: "#E11D48",
    hover: "#BE123C",
    pageBgLight: "#FEF5F8",
    surfaceMutedLight: "#FCEBF0",
    softLight: "#F9DEE7",
    borderLight: "#F2D1DC",
    pageBgDark: "#12070C",
    surfaceDark: "#1D0E15",
    softDark: "#321422",
    borderDark: "#401E2E",
  },
  {
    id: "charcoal",
    name: "Charcoal",
    primary: "#27272A",
    hover: "#18181B",
    pageBgLight: "#F7F7F8",
    surfaceMutedLight: "#EFEFF1",
    softLight: "#E6E6E9",
    borderLight: "#DCDBE0",
    pageBgDark: "#09090B",
    surfaceDark: "#121215",
    softDark: "#202024",
    borderDark: "#2C2C32",
  },
  {
    id: "sapphire-blue",
    name: "Sapphire Blue",
    primary: "#1D4ED8",
    hover: "#1E40AF",
    pageBgLight: "#F4F7FF",
    surfaceMutedLight: "#E9F0FE",
    softLight: "#DFE8FD",
    borderLight: "#D4E0F8",
    pageBgDark: "#060B18",
    surfaceDark: "#0C1428",
    softDark: "#122146",
    borderDark: "#1C2D55",
  },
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
  const day = now.getUTCDay();
  const idx = day === 0 ? 6 : day - 1;
  return DAILY_ROTATION_ORDER[idx] ?? "ocean-blue";
}
