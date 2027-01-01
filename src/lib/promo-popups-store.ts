"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";

export const PROMO_POPUPS_STORAGE_KEY = "degepe_promo_popups_v1";
export const PROMO_POPUPS_EVENT = "degepe:promo-popups-updated";
export const PROMO_LAST_SHOWN_KEY = "degepe_promo_last_shown_id_v1";
export const PROMO_LAST_DISMISSED_AT_KEY = "degepe_promo_last_dismissed_at_v1";

export type PromoRotationMode = "ROUND_ROBIN" | "RANDOM" | "PRIORITY";

export interface PromoPopupBanner {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  imageUrl: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  ctaLabel?: string;
  ctaUrl?: string;
  openInNewTab?: boolean;
  /** ISO timestamp when banner becomes eligible (optional) */
  startsAt?: string;
  /** ISO timestamp when banner expires and stops showing (required for auto-expiry) */
  expiresAt?: string;
  priority: number; // higher = shown earlier in PRIORITY mode
  isActive: boolean;
  showCountdown: boolean;
  accentColor?: string;
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export interface PromoPopupSettings {
  enabled: boolean;
  rotationMode: PromoRotationMode;
  delaySeconds: number;
  cooldownMinutes: number; // 0 = show on every fresh page load
  showOncePerSession: boolean;
  excludedPathPrefixes: string[];
}

export interface PromoPopupState {
  settings: PromoPopupSettings;
  banners: PromoPopupBanner[];
}

export const DEFAULT_PROMO_POPUP_SETTINGS: PromoPopupSettings = {
  enabled: true,
  rotationMode: "ROUND_ROBIN",
  delaySeconds: 2.5,
  cooldownMinutes: 0,
  showOncePerSession: false,
  excludedPathPrefixes: [
    "/admin",
    "/studio",
    "/staff",
    "/dashboard",
    "/brand",
    "/agency",
    "/advertiser",
    "/business",
    "/checkout",
    "/payment",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/account",
  ],
};

export const DEFAULT_PROMO_POPUP_BANNERS: PromoPopupBanner[] = [
  {
    id: "promo-dummy-leaderboard-2027",
    title: "Claim Your Spot on the 3-Month Leaderboard",
    subtitle:
      "Launch a transparent sponsored listing from just $1 and get discovered across 32+ creator categories for 90 days.",
    badgeText: "LIMITED OFFER",
    imageUrl: "/banners/promo-leaderboard-spotlight.webp",
    imageAlt: "Glowing glass trophy podium symbolizing Degepe leaderboard rankings",
    imageWidth: 1200,
    imageHeight: 675,
    ctaLabel: "Promote · from $1",
    ctaUrl: "/promote?arena=3-months&plan=QUARTERLY",
    openInNewTab: false,
    startsAt: "2027-01-01T00:00:00.000Z",
    expiresAt: "2027-03-31T23:59:59.000Z",
    priority: 20,
    isActive: true,
    showCountdown: true,
    accentColor: "#2563EB",
    impressions: 0,
    clicks: 0,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
  },
  {
    id: "promo-dummy-store-2027",
    title: "Sell Digital Products & Courses — Keep Up to 99%",
    subtitle:
      "Open your free /bio/handle storefront in minutes and sell PDFs, templates, presets, courses, and 1:1 bookings with zero setup cost.",
    badgeText: "NEW FOR CREATORS",
    imageUrl: "/banners/promo-creator-store.webp",
    imageAlt: "Floating glass creator storefront cards with shopping bag and course player",
    imageWidth: 1200,
    imageHeight: 675,
    ctaLabel: "Open Free Store",
    ctaUrl: "/sell",
    openInNewTab: false,
    startsAt: "2027-01-01T00:00:00.000Z",
    expiresAt: "2027-02-28T23:59:59.000Z",
    priority: 10,
    isActive: true,
    showCountdown: true,
    accentColor: "#EA580C",
    impressions: 0,
    clicks: 0,
    createdAt: "2027-01-01T00:01:00.000Z",
    updatedAt: "2027-01-01T00:01:00.000Z",
  },
];

export const DEFAULT_PROMO_POPUP_STATE: PromoPopupState = {
  settings: DEFAULT_PROMO_POPUP_SETTINGS,
  banners: DEFAULT_PROMO_POPUP_BANNERS,
};

export function getBannerScheduleStatus(
  banner: PromoPopupBanner,
  nowMs = Date.now()
): "ACTIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED" {
  if (!banner.isActive) return "PAUSED";
  if (banner.startsAt) {
    const s = Date.parse(banner.startsAt);
    if (!Number.isNaN(s) && s > nowMs) return "SCHEDULED";
  }
  if (banner.expiresAt) {
    const e = Date.parse(banner.expiresAt);
    if (!Number.isNaN(e) && e <= nowMs) return "EXPIRED";
  }
  return "ACTIVE";
}

export function getEligiblePromoBanners(
  banners: PromoPopupBanner[],
  nowMs = Date.now()
): PromoPopupBanner[] {
  return banners
    .filter((b) => Boolean(b.imageUrl) && getBannerScheduleStatus(b, nowMs) === "ACTIVE")
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || b.createdAt.localeCompare(a.createdAt));
}

export function pickNextPromoBanner(
  banners: PromoPopupBanner[],
  mode: PromoRotationMode,
  lastShownId?: string | null
): PromoPopupBanner | null {
  const eligible = getEligiblePromoBanners(banners);
  if (eligible.length === 0) return null;
  if (eligible.length === 1) return eligible[0];

  if (mode === "RANDOM") {
    const pool = lastShownId ? eligible.filter((b) => b.id !== lastShownId) : eligible;
    const list = pool.length > 0 ? pool : eligible;
    return list[Math.floor(Math.random() * list.length)];
  }

  if (mode === "PRIORITY") {
    // Still rotate dynamically among top active banners so repeat visits see variety
    const idx = lastShownId ? eligible.findIndex((b) => b.id === lastShownId) : -1;
    return eligible[(idx + 1) % eligible.length];
  }

  // ROUND_ROBIN (ordered by createdAt asc for predictable cycling)
  const ordered = [...eligible].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const idx = lastShownId ? ordered.findIndex((b) => b.id === lastShownId) : -1;
  return ordered[(idx + 1) % ordered.length];
}

function readPromoState(): PromoPopupState {
  if (typeof window === "undefined") return DEFAULT_PROMO_POPUP_STATE;
  try {
    const raw = window.localStorage.getItem(PROMO_POPUPS_STORAGE_KEY);
    if (!raw) return DEFAULT_PROMO_POPUP_STATE;
    const parsed = JSON.parse(raw) as Partial<PromoPopupState>;
    return {
      settings: {
        ...DEFAULT_PROMO_POPUP_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      banners: Array.isArray(parsed.banners) ? parsed.banners : DEFAULT_PROMO_POPUP_BANNERS,
    };
  } catch {
    return DEFAULT_PROMO_POPUP_STATE;
  }
}

function writePromoState(next: PromoPopupState, sync = true) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROMO_POPUPS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PROMO_POPUPS_EVENT));
    if (sync) {
      scheduleDbSync(PROMO_POPUPS_STORAGE_KEY, next);
    }
  } catch {
    // ignore storage errors
  }
}

export function usePromoPopupsStore() {
  const [state, setState] = useState<PromoPopupState>(DEFAULT_PROMO_POPUP_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readPromoState());
    setHydrated(true);
    const sync = () => setState(readPromoState());
    window.addEventListener(PROMO_POPUPS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PROMO_POPUPS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<PromoPopupSettings>) => {
    const curr = readPromoState();
    const next: PromoPopupState = {
      ...curr,
      settings: { ...curr.settings, ...patch },
    };
    setState(next);
    writePromoState(next);
  }, []);

  const addBanner = useCallback(
    (input: Omit<PromoPopupBanner, "id" | "impressions" | "clicks" | "createdAt" | "updatedAt">) => {
      const curr = readPromoState();
      const now = new Date().toISOString();
      const banner: PromoPopupBanner = {
        ...input,
        id: `promo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        impressions: 0,
        clicks: 0,
        createdAt: now,
        updatedAt: now,
      };
      const next: PromoPopupState = {
        ...curr,
        banners: [banner, ...curr.banners],
      };
      setState(next);
      writePromoState(next);
      return banner;
    },
    []
  );

  const updateBanner = useCallback((id: string, patch: Partial<PromoPopupBanner>) => {
    const curr = readPromoState();
    const next: PromoPopupState = {
      ...curr,
      banners: curr.banners.map((b) =>
        b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b
      ),
    };
    setState(next);
    writePromoState(next);
  }, []);

  const deleteBanner = useCallback((id: string) => {
    const curr = readPromoState();
    const next: PromoPopupState = {
      ...curr,
      banners: curr.banners.filter((b) => b.id !== id),
    };
    setState(next);
    writePromoState(next);
  }, []);

  const recordImpression = useCallback((id: string) => {
    const curr = readPromoState();
    const next: PromoPopupState = {
      ...curr,
      banners: curr.banners.map((b) =>
        b.id === id ? { ...b, impressions: (b.impressions ?? 0) + 1 } : b
      ),
    };
    setState(next);
    // Keep impression counter local to avoid hammering admin-only PUT state from anonymous visitors
    writePromoState(next, false);
  }, []);

  const recordClick = useCallback((id: string) => {
    const curr = readPromoState();
    const next: PromoPopupState = {
      ...curr,
      banners: curr.banners.map((b) =>
        b.id === id ? { ...b, clicks: (b.clicks ?? 0) + 1 } : b
      ),
    };
    setState(next);
    writePromoState(next, false);
  }, []);

  return {
    promoState: state,
    hydrated,
    updateSettings,
    addBanner,
    updateBanner,
    deleteBanner,
    recordImpression,
    recordClick,
  };
}
