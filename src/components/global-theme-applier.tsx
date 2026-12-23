"use client";

import { useEffect } from "react";
import { getThemePresetById, getTodayRotatedThemeId } from "@/config/themes";

const STORAGE_KEY = "crestrank_theme_config_v1";

export interface StoredThemeConfig {
  activeThemeId: string;
  autoRotateDaily: boolean;
}

/**
 * Applies centralized theme CSS variables across the entire project,
 * including a very light, subtle background tint of the chosen color
 * in both light and dark modes.
 */
export function applyThemeCssVars(themeId: string) {
  const preset = getThemePresetById(themeId);
  const root = document.documentElement;
  root.style.setProperty("--accent", preset.primary);
  root.style.setProperty("--accent-hover", preset.hover);
  root.style.setProperty("--accent-soft", preset.softLight);
  root.style.setProperty("--accent-soft-dark", preset.softDark);

  // Very light full-site tint tokens (light mode)
  root.style.setProperty("--theme-bg-light", preset.pageBgLight);
  root.style.setProperty("--theme-muted-light", preset.surfaceMutedLight);
  root.style.setProperty("--theme-border-light", preset.borderLight);

  // Subtle full-site tint tokens (dark mode)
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
        applyThemeCssVars(resolvedId);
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
    applyThemeCssVars(resolvedId);
    window.dispatchEvent(new CustomEvent("crestrank-theme-updated"));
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
