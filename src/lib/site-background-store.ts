"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";

export const SITE_BACKGROUND_STORAGE_KEY = "degepe_site_background_v1";
export const SITE_BACKGROUND_EVENT = "degepe:site-background-updated";

export const DEFAULT_SITE_BG_DESKTOP = "/backgrounds/default-degepe-bg.webp";
export const DEFAULT_SITE_BG_MOBILE = "/backgrounds/default-degepe-bg-mobile.webp";

export type BackgroundFitMode = "cover" | "contain" | "fill";
export type BackgroundPositionMode =
  | "center center"
  | "center top"
  | "center bottom"
  | "left center"
  | "right center";

export interface SiteBackgroundConfig {
  enabled: boolean;
  /** Desktop / primary WebP image URL */
  imageUrl: string;
  /** Optional smaller mobile image URL for ultra-fast mobile loading */
  mobileImageUrl?: string;
  /** Light-mode opacity (0 to 1) */
  opacity: number;
  /** Dark-mode opacity (0 to 1) */
  darkOpacity: number;
  /** Optional subtle blur in pixels (0 = sharp) */
  blurPx: number;
  /** Object fit mode */
  fitMode: BackgroundFitMode;
  /** Object position */
  position: BackgroundPositionMode;
  /** Keep admin, studio & workspace panels clean without photo behind tables */
  excludePanels: boolean;
  /** Optional subtle tint scrim for readability */
  updatedAt?: string;
}

export const DEFAULT_SITE_BACKGROUND: SiteBackgroundConfig = {
  enabled: true,
  imageUrl: DEFAULT_SITE_BG_DESKTOP,
  mobileImageUrl: DEFAULT_SITE_BG_MOBILE,
  opacity: 0.24,
  darkOpacity: 0.14,
  blurPx: 0,
  fitMode: "cover",
  position: "center center",
  excludePanels: true,
};

export const PANEL_EXCLUDED_PREFIXES = [
  "/admin",
  "/studio",
  "/staff",
  "/dashboard",
  "/brand",
  "/agency",
  "/advertiser",
  "/business",
];

/**
 * Segment-aware check so public directories like `/brands` and `/agencies`
 * keep the site background image while workspace panels like `/brand` and
 * `/agency` remain clean behind data tables.
 */
export function isPanelExcludedPath(pathname: string | null | undefined): boolean {
  const p = pathname || "/";
  return PANEL_EXCLUDED_PREFIXES.some(
    (prefix) => p === prefix || p.startsWith(`${prefix}/`)
  );
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function readSiteBackground(): SiteBackgroundConfig {
  if (typeof window === "undefined") return DEFAULT_SITE_BACKGROUND;
  try {
    const raw = window.localStorage.getItem(SITE_BACKGROUND_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_BACKGROUND;
    const parsed = JSON.parse(raw) as Partial<SiteBackgroundConfig>;
    return {
      ...DEFAULT_SITE_BACKGROUND,
      ...parsed,
      imageUrl: typeof parsed.imageUrl === "string" ? parsed.imageUrl : DEFAULT_SITE_BACKGROUND.imageUrl,
      opacity: clamp(typeof parsed.opacity === "number" ? parsed.opacity : DEFAULT_SITE_BACKGROUND.opacity, 0, 1),
      darkOpacity: clamp(
        typeof parsed.darkOpacity === "number" ? parsed.darkOpacity : DEFAULT_SITE_BACKGROUND.darkOpacity,
        0,
        1
      ),
      blurPx: clamp(typeof parsed.blurPx === "number" ? parsed.blurPx : 0, 0, 20),
    };
  } catch {
    return DEFAULT_SITE_BACKGROUND;
  }
}

function writeSiteBackground(next: SiteBackgroundConfig) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SITE_BACKGROUND_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(SITE_BACKGROUND_EVENT));
    scheduleDbSync(SITE_BACKGROUND_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

export function useSiteBackgroundStore() {
  const [config, setConfig] = useState<SiteBackgroundConfig>(DEFAULT_SITE_BACKGROUND);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setConfig(readSiteBackground());
    setHydrated(true);
    const sync = () => setConfig(readSiteBackground());
    window.addEventListener(SITE_BACKGROUND_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SITE_BACKGROUND_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateBackground = useCallback((patch: Partial<SiteBackgroundConfig>) => {
    const curr = readSiteBackground();
    const next: SiteBackgroundConfig = {
      ...curr,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    setConfig(next);
    writeSiteBackground(next);
  }, []);

  const deleteBackground = useCallback(() => {
    const next: SiteBackgroundConfig = {
      ...readSiteBackground(),
      enabled: false,
      imageUrl: "",
      mobileImageUrl: "",
      updatedAt: new Date().toISOString(),
    };
    setConfig(next);
    writeSiteBackground(next);
  }, []);

  const resetToDefaultBackground = useCallback(() => {
    const next: SiteBackgroundConfig = {
      ...DEFAULT_SITE_BACKGROUND,
      updatedAt: new Date().toISOString(),
    };
    setConfig(next);
    writeSiteBackground(next);
  }, []);

  return {
    background: config,
    hydrated,
    updateBackground,
    deleteBackground,
    resetToDefaultBackground,
  };
}
