"use client";

import { useEffect } from "react";
import { getThemePresetById, getTodayRotatedThemeId, type ThemePreset } from "@/config/themes";
import { scheduleDbSync } from "@/lib/db-sync";

const STORAGE_KEY = "crestrank_theme_config_v1";

export type CustomThemeColors = Partial<
  Pick<
    ThemePreset,
    | "primary"
    | "hover"
    | "pageBgLight"
    | "surfaceMutedLight"
    | "softLight"
    | "borderLight"
    | "pageBgDark"
    | "surfaceDark"
    | "softDark"
    | "borderDark"
  >
>;

export interface StoredThemeConfig {
  activeThemeId: string;
  autoRotateDaily: boolean;
  customColors?: CustomThemeColors;
}

/**
 * Applies centralized theme CSS variables across the entire project,
 * supporting both the 12 presets AND Admin-defined custom layout colors
 * in both light and dark modes.
 */
export function applyThemeCssVars(themeId: string, customColors?: CustomThemeColors) {
  const base = getThemePresetById(themeId);
  const preset: ThemePreset = customColors ? { ...base, ...customColors } : base;
  const root = document.documentElement;
  root.style.setProperty("--accent", preset.primary);
  root.style.setProperty("--accent-hover", preset.hover);
  root.style.setProperty("--accent-soft", preset.softLight);
  root.style.setProperty("--accent-soft-dark", preset.softDark);

  // Full-site background/surface/border tint tokens (light mode)
  root.style.setProperty("--theme-bg-light", preset.pageBgLight);
  root.style.setProperty("--theme-muted-light", preset.surfaceMutedLight);
  root.style.setProperty("--theme-border-light", preset.borderLight);

  // Full-site background/surface/border tint tokens (dark mode)
  root.style.setProperty("--theme-bg-dark", preset.pageBgDark);
  root.style.setProperty("--theme-surface-dark", preset.surfaceDark);
  root.style.setProperty("--theme-border-dark", preset.borderDark);
}

export function GlobalThemeApplier() {
  useEffect(() => {
    const sync = () => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          applyThemeCssVars("ocean-blue");
          return;
        }
        const cfg = JSON.parse(raw) as StoredThemeConfig;
        const resolvedId = cfg.autoRotateDaily
          ? getTodayRotatedThemeId()
          : cfg.activeThemeId || "ocean-blue";
        applyThemeCssVars(resolvedId, cfg.customColors);
      } catch {
        applyThemeCssVars("ocean-blue");
      }
    };

    sync();
    window.addEventListener("crestrank-theme-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("crestrank-theme-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return null;
}

export function saveGlobalThemeConfig(cfg: StoredThemeConfig) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    const resolvedId = cfg.autoRotateDaily ? getTodayRotatedThemeId() : cfg.activeThemeId;
    applyThemeCssVars(resolvedId, cfg.customColors);
    window.dispatchEvent(new CustomEvent("crestrank-theme-updated"));
    // Persist globally to Hostinger MySQL so Web & Android reflect Admin's theme colors
    scheduleDbSync(STORAGE_KEY, cfg);
  } catch {
    // ignore storage errors
  }
}

export function loadGlobalThemeConfig(): StoredThemeConfig {
  if (typeof window === "undefined") {
    return { activeThemeId: "ocean-blue", autoRotateDaily: false };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { activeThemeId: "ocean-blue", autoRotateDaily: false };
    return JSON.parse(raw) as StoredThemeConfig;
  } catch {
    return { activeThemeId: "ocean-blue", autoRotateDaily: false };
  }
}
