"use client";

import { useEffect } from "react";
import { getThemePresetById, getTodayRotatedThemeId, type ThemePreset } from "@/config/themes";
import { scheduleDbSync } from "@/lib/db-sync";

const STORAGE_KEY = "crestrank_theme_config_v1";
const VARS_CACHE_KEY = "crestrank_theme_vars_v1";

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
  document.head
    .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
    .forEach((el) => el.remove());

  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.href = href;
  document.head.appendChild(link);
}

function updateMetaThemeColor(primaryColor: string) {
  if (typeof document === "undefined") return;
  const metas = document.head.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = primaryColor;
    document.head.appendChild(meta);
    return;
  }
  const isDark = document.documentElement.classList.contains("dark");
  metas.forEach((m) => {
    const media = m.getAttribute("media") || "";
    if (!media || (!isDark && media.includes("light"))) {
      m.setAttribute("content", primaryColor);
    }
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
  const vars: Record<string, string> = {
    "--accent": preset.primary,
    "--accent-hover": preset.hover,
    "--accent-soft": preset.softLight,
    "--accent-soft-dark": preset.softDark,
    "--theme-bg-light": preset.pageBgLight,
    "--theme-muted-light": preset.surfaceMutedLight,
    "--theme-border-light": preset.borderLight,
    "--theme-bg-dark": preset.pageBgDark,
    "--theme-surface-dark": preset.surfaceDark,
    "--theme-border-dark": preset.borderDark,
  };
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
  updateDynamicFavicon(preset.primary);
  updateMetaThemeColor(preset.primary);
  try {
    window.localStorage.setItem(VARS_CACHE_KEY, JSON.stringify(vars));
  } catch {
    // ignore storage errors
  }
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
        // When Daily Auto-Rotation is ON, always apply the clean rotated preset
        applyThemeCssVars(resolvedId, cfg.autoRotateDaily ? undefined : cfg.customColors);
      } catch {
        applyThemeCssVars("ocean-blue");
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") sync();
    };

    sync();
    // Periodically re-check daily rotation so themes switch automatically across midnight
    const rotationTimer = window.setInterval(sync, 60_000);
    window.addEventListener("crestrank-theme-updated", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(rotationTimer);
      window.removeEventListener("crestrank-theme-updated", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}

export function saveGlobalThemeConfig(cfg: StoredThemeConfig) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    const resolvedId = cfg.autoRotateDaily ? getTodayRotatedThemeId() : cfg.activeThemeId;
    applyThemeCssVars(resolvedId, cfg.autoRotateDaily ? undefined : cfg.customColors);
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
