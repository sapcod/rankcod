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

function updateDynamicFavicon(primaryColor: string) {
  if (typeof document === "undefined") return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${primaryColor}"/><path fill="#ffffff" d="M37.5 11v13.2a13.5 13.5 0 0 0-8.2-2.7C21.2 21.5 15 27.9 15 36.2S21.2 51 29.3 51c3.5 0 6.4-1.2 8.5-3.2V50h8.7V11h-9zm-6.8 32.3c-3.9 0-6.8-3-6.8-7.1s2.9-7.1 6.8-7.1 6.8 3 6.8 7.1-2.9 7.1-6.8 7.1z"/></svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  const selectors = ['link[rel="icon"]', 'link[rel="shortcut icon"]'];
  selectors.forEach((sel) => {
    let link = document.head.querySelector<HTMLLinkElement>(sel);
    if (!link) {
      link = document.createElement("link");
      link.rel = sel.includes("shortcut") ? "shortcut icon" : "icon";
      document.head.appendChild(link);
    }
    link.type = "image/svg+xml";
    link.href = href;
  });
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
  updateDynamicFavicon(preset.primary);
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
