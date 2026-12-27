"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionTier,
  type SubscriptionStatus,
  computeDowngradeVisibility,
  canAddSocialAccount,
} from "@/services/subscriptions";
import {
  DEFAULT_CPC_PACKAGES,
  type CpcPackageDef,
  type CpcCampaignStatus,
  restoreInvalidatedClickCredit,
  DEFAULT_DEDUP_WINDOW_MS,
} from "@/services/cpc";
import {
  type CreatorImageType,
  type BannerFitMode,
  type MediaPurpose,
} from "@/services/media";
import { DEFAULT_BLOCKED_URL_DOMAINS } from "@/services/trust-safety";

export type BioTemplateId = "MINIMAL" | "EDITORIAL" | "GRID" | "ACCENT";

export interface BioLinkItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  avatarUrl?: string;
  clicks: number;
  order: number;
  isVisible: boolean;
}

export interface CreatorBioPageState {
  username: string;
  ownerEmail: string;
  displayName: string;
  headline: string;
  bio: string;
  initials: string;
  accentColor: string;
  coverGradient: string;
  avatarUrl?: string;
  avatarType?: CreatorImageType;
  useProfileAvatar?: boolean;
  linkedProfileSlug?: string;
  bannerUrl?: string;
  bannerFit?: "cover" | "contain";
  template: BioTemplateId;
  hideBranding: boolean;
  published: boolean;
  categorySlug: string;
  countryCode: string;
  links: BioLinkItem[];
  updatedAt: string;
}

export interface CreatorSubscriptionState {
  ownerEmail: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  renewsAt: string;
  priceMonthlyUsdCents: number;
  history: Array<{
    id: string;
    tier: SubscriptionTier;
    action: "UPGRADE" | "DOWNGRADE" | "CANCEL" | "ACTIVATE";
    amountUsdCents: number;
    createdAt: string;
  }>;
}

export interface CpcCampaignState {
  id: string;
  ownerEmail: string;
  listingId: string;
  listingSlug: string;
  displayName: string;
  title: string;
  platform: string;
  category: string;
  categorySlug: string;
  initials: string;
  accentColor: string;
  packageId: string;
  packageName: string;
  pricePaidUsdCents: number;
  totalCredits: number;
  remainingCredits: number;
  impressions: number;
  validClicks: number;
  rejectedClicks: number;
  status: CpcCampaignStatus;
  targetUrl: string;
  invoiceNumber?: string;
  approvalNote?: string;
  approvedBy?: string;
  approvedAt?: string;
  requestedApprovalAt?: string;
  createdAt: string;
}

export interface ApprovalRequestRecord {
  id: string;
  type: "CPC_CAMPAIGN" | "PLAN_ORDER";
  refId: string;
  ownerEmail: string;
  title: string;
  summary: string;
  invoiceNumber?: string;
  amountUsdCents: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface CpcClickRecord {
  id: string;
  campaignId: string;
  campaignName: string;
  visitorKey: string;
  billable: boolean;
  reason?: string;
  invalidatedByAdmin?: boolean;
  createdAt: string;
}

export interface CreatorMediaState {
  imageType: CreatorImageType;
  src?: string;
  thumbnailSrc?: string;
  cropZoom?: number; // 1–2.5
  cropX?: number; // 0–100 (%)
  cropY?: number; // 0–100 (%)
  rotation?: number; // 0 | 90 | 180 | 270
  orientation?: "square" | "horizontal" | "vertical";
  updatedAt: string;
}

export interface MediaAssetRecord {
  id: string;
  filename: string;
  ownerEmail: string;
  purpose: MediaPurpose;
  originalBytes: number;
  optimizedBytes: number;
  savedPercent: number;
  width: number;
  height: number;
  outputFormat: string;
  status: "APPROVED" | "FLAGGED";
  createdAt: string;
}

export interface SafetyReportRecord {
  id: string;
  reporterEmail: string;
  targetType: "CREATOR" | "BIO_PAGE" | "AD_BANNER" | "BATTLE" | "LINK";
  targetLabel: string;
  category: "SPAM" | "IMPERSONATION" | "PHISHING" | "SCAM" | "IP_VIOLATION" | "OTHER";
  details: string;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  createdAt: string;
}

export interface HomepageSettingsState {
  heroBgEnabled: boolean;
  heroIconDensity: "LOW" | "MEDIUM" | "HIGH";
  heroAnimationSpeed: "SLOW" | "NORMAL" | "LIVELY";
  heroIconOpacity: number; // 10–32
  heroMobileAnimEnabled: boolean;
  showTop6Sidebar: boolean;
  showBattleTeaserSidebar: boolean;
  showSidebarAds: boolean;
  maxTopCpcAds: number;
  cpcInlineInterval: number;
  maxCpcPerPage: number;
}

export interface PlatformStoreState {
  bioPages: Record<string, CreatorBioPageState>;
  subscriptions: Record<string, CreatorSubscriptionState>;
  cpcPackages: CpcPackageDef[];
  cpcCampaigns: CpcCampaignState[];
  cpcClicks: CpcClickRecord[];
  homepageSettings: HomepageSettingsState;
  categoryIconOverrides: Record<string, string>;
  creatorMedia: Record<string, CreatorMediaState>;
  bannerFitModes: Record<string, BannerFitMode>;
  mediaLibrary: MediaAssetRecord[];
  safetyReports: SafetyReportRecord[];
  approvalRequests: ApprovalRequestRecord[];
  blockedDomains: string[];
  blockedCreatorIds: string[];
}

const STORAGE_KEY = "crestrank_platform_v1";
const SYNC_EVENT = "crestrank:platform-sync";

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

export const INITIAL_PLATFORM_STATE: PlatformStoreState = {
  bioPages: {
    "novapulse-ai": {
      username: "novapulse-ai",
      ownerEmail: "creator@degepe.com",
      displayName: "NovaPulse AI",
      headline: "Daily AI workflows, open benchmarks & indie tool launches",
      bio: "Exploring practical AI tools, creator automation, and developer workflows across YouTube, X, GitHub, and Substack.",
      initials: "NP",
      accentColor: "from-sky-500 to-indigo-600",
      coverGradient: "from-slate-900 via-indigo-950 to-slate-800",
      bannerUrl: "/banners/novapulse-ai.webp",
      useProfileAvatar: true,
      linkedProfileSlug: "creator-demo",
      bannerFit: "cover",
      template: "MINIMAL",
      hideBranding: false,
      published: true,
      categorySlug: "ai-tools-creators",
      countryCode: "US",
      links: [
        { id: "bl-1", platform: "YouTube", label: "Watch AI Tutorials", url: "https://youtube.com/@novapulseai", clicks: 184, order: 0, isVisible: true },
        { id: "bl-2", platform: "X", label: "Daily Prompt Threads", url: "https://x.com/novapulseai", clicks: 142, order: 1, isVisible: true },
        { id: "bl-3", platform: "GitHub", label: "Open-Source Workflows", url: "https://github.com/novapulseai", clicks: 96, order: 2, isVisible: true },
        { id: "bl-4", platform: "Substack", label: "Weekly AI Dispatch", url: "https://novapulseai.substack.com", clicks: 71, order: 3, isVisible: true },
      ],
      updatedAt: "2026-12-20T09:00:00.000Z",
    },
    "creator-demo": {
      username: "creator-demo",
      ownerEmail: "creator@degepe.com",
      displayName: "Alex Rivera",
      headline: "Tech Creator · Filmmaker · Builder",
      bio: "Sharing honest gear reviews, coding tutorials, and behind-the-scenes creator playbooks.",
      initials: "AR",
      accentColor: "from-emerald-500 to-teal-600",
      coverGradient: "from-teal-900 via-emerald-900 to-slate-900",
      bannerUrl: "/banners/creator-demo.webp",
      useProfileAvatar: true,
      linkedProfileSlug: "creator-demo",
      bannerFit: "cover",
      template: "EDITORIAL",
      hideBranding: false,
      published: true,
      categorySlug: "technology-developers",
      countryCode: "IN",
      links: [
        { id: "bl-c1", platform: "YouTube", label: "Main YouTube Channel", url: "https://youtube.com/@alexrivera", clicks: 64, order: 0, isVisible: true },
        { id: "bl-c2", platform: "Instagram", label: "Reels & Studio Setup", url: "https://instagram.com/alexrivera", clicks: 49, order: 1, isVisible: true },
        { id: "bl-c3", platform: "LinkedIn", label: "Connect Professionally", url: "https://linkedin.com/in/alexrivera", clicks: 28, order: 2, isVisible: true },
      ],
      updatedAt: "2026-12-21T10:30:00.000Z",
    },
  },
  subscriptions: {
    "creator@degepe.com": {
      ownerEmail: "creator@degepe.com",
      tier: "PRO",
      status: "ACTIVE",
      renewsAt: addDaysIso(26),
      priceMonthlyUsdCents: 300,
      history: [
        {
          id: "sub-h1",
          tier: "PRO",
          action: "ACTIVATE",
          amountUsdCents: 300,
          createdAt: "2026-12-01T10:00:00.000Z",
        },
      ],
    },
    "user@degepe.com": {
      ownerEmail: "user@degepe.com",
      tier: "FREE",
      status: "ACTIVE",
      renewsAt: addDaysIso(30),
      priceMonthlyUsdCents: 0,
      history: [],
    },
  },
  cpcPackages: DEFAULT_CPC_PACKAGES,
  cpcCampaigns: [
    {
      id: "cmp-1",
      ownerEmail: "creator@degepe.com",
      listingId: "l-1",
      listingSlug: "novapulse-ai",
      displayName: "NovaPulse AI",
      title: "Practical AI workflows & indie launches",
      platform: "YouTube",
      category: "AI Tools & Creators",
      categorySlug: "ai-tools-creators",
      initials: "NP",
      accentColor: "from-sky-500 to-indigo-600",
      packageId: "cpc-growth",
      packageName: "Growth Boost",
      pricePaidUsdCents: 1000,
      totalCredits: 2500,
      remainingCredits: 2384,
      impressions: 6420,
      validClicks: 116,
      rejectedClicks: 4,
      status: "ACTIVE",
      targetUrl: "/creator/novapulse-ai",
      createdAt: "2026-12-18T12:00:00.000Z",
    },
    {
      id: "cmp-2",
      ownerEmail: "admin@degepe.com",
      listingId: "l-2",
      listingSlug: "pixelcraft-studio",
      displayName: "PixelCraft Studio",
      title: "UI design systems & motion templates",
      platform: "Dribbble",
      category: "Art & Design",
      categorySlug: "art-design",
      initials: "PC",
      accentColor: "from-fuchsia-500 to-rose-600",
      packageId: "cpc-starter",
      packageName: "Starter Boost",
      pricePaidUsdCents: 500,
      totalCredits: 1000,
      remainingCredits: 912,
      impressions: 3210,
      validClicks: 88,
      rejectedClicks: 2,
      status: "ACTIVE",
      targetUrl: "/creator/pixelcraft-studio",
      createdAt: "2026-12-19T08:00:00.000Z",
    },
    {
      id: "cmp-3",
      ownerEmail: "creator@degepe.com",
      listingId: "l-3",
      listingSlug: "devforge-hq",
      displayName: "DevForge HQ",
      title: "Open-source developer tools & benchmarks",
      platform: "GitHub",
      category: "Technology & Developers",
      categorySlug: "technology-developers",
      initials: "DF",
      accentColor: "from-emerald-500 to-cyan-600",
      packageId: "cpc-creator",
      packageName: "Creator Boost",
      pricePaidUsdCents: 2000,
      totalCredits: 6000,
      remainingCredits: 5845,
      impressions: 8140,
      validClicks: 155,
      rejectedClicks: 7,
      status: "ACTIVE",
      targetUrl: "/creator/devforge-hq",
      createdAt: "2026-12-20T14:30:00.000Z",
    },
    {
      id: "cmp-4",
      ownerEmail: "creator@degepe.com",
      listingId: "l-4",
      listingSlug: "soundwave-labs",
      displayName: "SoundWave Labs",
      title: "Ambient beats & creator audio packs",
      platform: "Spotify",
      category: "Music & Audio",
      categorySlug: "music-audio",
      initials: "SW",
      accentColor: "from-emerald-500 to-green-700",
      packageId: "cpc-starter",
      packageName: "Starter Boost",
      pricePaidUsdCents: 500,
      totalCredits: 1000,
      remainingCredits: 942,
      impressions: 2410,
      validClicks: 58,
      rejectedClicks: 1,
      status: "ACTIVE",
      targetUrl: "/creator/soundwave-labs",
      createdAt: "2026-12-21T07:20:00.000Z",
    },
    {
      id: "cmp-5",
      ownerEmail: "admin@degepe.com",
      listingId: "l-5",
      listingSlug: "launchradar-io",
      displayName: "LaunchRadar",
      title: "Indie startup launches & founder interviews",
      platform: "X",
      category: "Startups & SaaS",
      categorySlug: "startups-saas",
      initials: "LR",
      accentColor: "from-amber-500 to-orange-600",
      packageId: "cpc-growth",
      packageName: "Growth Boost",
      pricePaidUsdCents: 1000,
      totalCredits: 2500,
      remainingCredits: 2410,
      impressions: 4320,
      validClicks: 90,
      rejectedClicks: 3,
      status: "ACTIVE",
      targetUrl: "/creator/launchradar-io",
      createdAt: "2026-12-21T11:10:00.000Z",
    },
    {
      id: "cmp-6",
      ownerEmail: "creator@degepe.com",
      listingId: "l-6",
      listingSlug: "lenscraft-co",
      displayName: "LensCraft Co",
      title: "Cinematic LUTs & travel photography reels",
      platform: "Instagram",
      category: "Photography",
      categorySlug: "photography",
      initials: "LC",
      accentColor: "from-rose-500 to-pink-600",
      packageId: "cpc-growth",
      packageName: "Growth Boost",
      pricePaidUsdCents: 1000,
      totalCredits: 2500,
      remainingCredits: 2390,
      impressions: 5110,
      validClicks: 110,
      rejectedClicks: 2,
      status: "ACTIVE",
      targetUrl: "/creator/lenscraft-co",
      createdAt: "2026-12-22T09:05:00.000Z",
    },
  ],
  cpcClicks: [
    {
      id: "clk-1",
      campaignId: "cmp-1",
      campaignName: "NovaPulse AI",
      visitorKey: "visitor-a91f",
      billable: true,
      createdAt: "2026-12-22T15:10:00.000Z",
    },
    {
      id: "clk-2",
      campaignId: "cmp-2",
      campaignName: "PixelCraft Studio",
      visitorKey: "visitor-b42d",
      billable: true,
      createdAt: "2026-12-22T16:22:00.000Z",
    },
    {
      id: "clk-3",
      campaignId: "cmp-3",
      campaignName: "DevForge HQ",
      visitorKey: "bot-ua-curl",
      billable: false,
      reason: "BOT_DETECTED",
      createdAt: "2026-12-22T17:05:00.000Z",
    },
  ],
  homepageSettings: {
    heroBgEnabled: true,
    heroIconDensity: "HIGH",
    heroAnimationSpeed: "NORMAL",
    heroIconOpacity: 22,
    heroMobileAnimEnabled: true,
    showTop6Sidebar: true,
    showBattleTeaserSidebar: true,
    showSidebarAds: true,
    maxTopCpcAds: 6,
    cpcInlineInterval: 12,
    maxCpcPerPage: 6,
  },
  categoryIconOverrides: {},
  creatorMedia: {},
  bannerFitModes: {},
  mediaLibrary: [
    {
      id: "med-demo-1",
      filename: "avatar-8a42c1d9e0f2.webp",
      ownerEmail: "creator@degepe.com",
      purpose: "AVATAR",
      originalBytes: 1_840_000,
      optimizedBytes: 38_400,
      savedPercent: 98,
      width: 512,
      height: 512,
      outputFormat: "webp",
      status: "APPROVED",
      createdAt: "2026-12-21T10:15:00.000Z",
    },
    {
      id: "med-demo-2",
      filename: "logo-3f7c0b12a9e4.webp",
      ownerEmail: "admin@degepe.com",
      purpose: "LOGO",
      originalBytes: 642_000,
      optimizedBytes: 24_100,
      savedPercent: 96,
      width: 512,
      height: 196,
      outputFormat: "webp",
      status: "APPROVED",
      createdAt: "2026-12-22T08:40:00.000Z",
    },
  ],
  safetyReports: [
    {
      id: "rep-demo-1",
      reporterEmail: "user@degepe.com",
      targetType: "LINK",
      targetLabel: "Promo shortlink submission",
      category: "PHISHING",
      details: "URL shortener detected during automated pre-check.",
      status: "OPEN",
      createdAt: "2026-12-22T18:20:00.000Z",
    },
  ],
  approvalRequests: [],
  blockedDomains: [...DEFAULT_BLOCKED_URL_DOMAINS],
  blockedCreatorIds: [],
};

export function resolveActiveBioPage(
  bioPages: Record<string, CreatorBioPageState>,
  ownerEmail?: string | null,
  preferredUsername?: string | null
): CreatorBioPageState | undefined {
  const cleanPref = preferredUsername?.trim().toLowerCase().replace(/^@+/, "");
  const ownerLower = ownerEmail?.trim().toLowerCase() ?? "";

  if (cleanPref && bioPages[cleanPref]) {
    const candidate = bioPages[cleanPref];
    if (!ownerLower || candidate.ownerEmail.toLowerCase() === ownerLower) {
      return candidate;
    }
  }
  if (ownerLower) {
    return Object.values(bioPages).find(
      (p) => p.ownerEmail.toLowerCase() === ownerLower
    );
  }
  return undefined;
}

let lastInMemoryPlatformState: PlatformStoreState | null = null;
let platformQuotaFailed = false;

function readState(): PlatformStoreState {
  if (typeof window === "undefined") return INITIAL_PLATFORM_STATE;
  if (platformQuotaFailed && lastInMemoryPlatformState) return lastInMemoryPlatformState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PLATFORM_STATE;
    const parsed = JSON.parse(raw) as Partial<PlatformStoreState>;
    return {
      ...INITIAL_PLATFORM_STATE,
      ...parsed,
      bioPages:
        parsed.bioPages !== undefined
          ? parsed.bioPages
          : INITIAL_PLATFORM_STATE.bioPages,
      subscriptions: {
        ...INITIAL_PLATFORM_STATE.subscriptions,
        ...(parsed.subscriptions ?? {}),
      },
      homepageSettings: {
        ...INITIAL_PLATFORM_STATE.homepageSettings,
        ...(parsed.homepageSettings ?? {}),
      },
      categoryIconOverrides: parsed.categoryIconOverrides ?? {},
      creatorMedia: parsed.creatorMedia ?? {},
      bannerFitModes: parsed.bannerFitModes ?? {},
      mediaLibrary: parsed.mediaLibrary ?? INITIAL_PLATFORM_STATE.mediaLibrary,
      safetyReports: parsed.safetyReports ?? INITIAL_PLATFORM_STATE.safetyReports,
      approvalRequests: parsed.approvalRequests ?? [],
      blockedDomains: parsed.blockedDomains ?? INITIAL_PLATFORM_STATE.blockedDomains,
      blockedCreatorIds: parsed.blockedCreatorIds ?? [],
    };
  } catch {
    return INITIAL_PLATFORM_STATE;
  }
}

function writeState(next: PlatformStoreState) {
  lastInMemoryPlatformState = next;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    platformQuotaFailed = false;
  } catch {
    platformQuotaFailed = true;
    console.warn("localStorage quota reached for platform state; still syncing to MySQL.");
  }
  window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  scheduleDbSync(STORAGE_KEY, next);
}

function getVisitorKey(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "crestrank_visitor_id";
  let val = window.sessionStorage.getItem(key);
  if (!val) {
    val = `v-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, val);
  }
  return val;
}

export function usePlatformStore() {
  const [state, setState] = useState<PlatformStoreState>(INITIAL_PLATFORM_STATE);

  useEffect(() => {
    setState(readState());
    const onSync = () => setState(readState());
    const onVisible = () => {
      if (document.visibilityState === "visible") onSync();
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener("storage", onSync);
    window.addEventListener("focus", onSync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener("storage", onSync);
      window.removeEventListener("focus", onSync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const update = useCallback((fn: (prev: PlatformStoreState) => PlatformStoreState) => {
    const next = fn(readState());
    writeState(next);
    setState(next);
  }, []);

  const getSubscription = useCallback(
    (email?: string | null): CreatorSubscriptionState => {
      const safeEmail = email || "guest";
      return (
        state.subscriptions[safeEmail] ?? {
          ownerEmail: safeEmail,
          tier: "FREE",
          status: "ACTIVE",
          renewsAt: addDaysIso(30),
          priceMonthlyUsdCents: 0,
          history: [],
        }
      );
    },
    [state.subscriptions]
  );

  const changeSubscriptionPlan = useCallback(
    (ownerEmail: string, nextTier: SubscriptionTier) => {
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === nextTier) ?? SUBSCRIPTION_PLANS[0];
      update((prev) => {
        const existing = prev.subscriptions[ownerEmail];
        const prevPrice = existing?.priceMonthlyUsdCents ?? 0;
        const action =
          !existing
            ? "ACTIVATE"
            : plan.priceMonthlyUsdCents > prevPrice
              ? "UPGRADE"
              : "DOWNGRADE";

        // Preserve excess Bio Page links on downgrade — hide beyond limit, never delete
        const nextBioPages = { ...prev.bioPages };
        for (const [uname, page] of Object.entries(nextBioPages)) {
          if (page.ownerEmail === ownerEmail) {
            const computed = computeDowngradeVisibility(page.links, nextTier, false);
            nextBioPages[uname] = {
              ...page,
              links: computed.links,
              hideBranding: plan.allowsRemoveBranding ? page.hideBranding : false,
              template: plan.allowsCustomTemplate ? page.template : "MINIMAL",
              updatedAt: new Date().toISOString(),
            };
          }
        }

        return {
          ...prev,
          bioPages: nextBioPages,
          subscriptions: {
            ...prev.subscriptions,
            [ownerEmail]: {
              ownerEmail,
              tier: nextTier,
              status: "ACTIVE",
              renewsAt: addDaysIso(30),
              priceMonthlyUsdCents: plan.priceMonthlyUsdCents,
              history: [
                {
                  id: `sub-${Date.now()}`,
                  tier: nextTier,
                  action,
                  amountUsdCents: plan.priceMonthlyUsdCents,
                  createdAt: new Date().toISOString(),
                },
                ...(existing?.history ?? []),
              ],
            },
          },
        };
      });
    },
    [update]
  );

  const cancelSubscription = useCallback(
    (ownerEmail: string) => {
      update((prev) => {
        const existing = prev.subscriptions[ownerEmail];
        if (!existing) return prev;
        return {
          ...prev,
          subscriptions: {
            ...prev.subscriptions,
            [ownerEmail]: {
              ...existing,
              status: "CANCELLED",
              history: [
                {
                  id: `sub-${Date.now()}`,
                  tier: existing.tier,
                  action: "CANCEL",
                  amountUsdCents: 0,
                  createdAt: new Date().toISOString(),
                },
                ...existing.history,
              ],
            },
          },
        };
      });
    },
    [update]
  );

  const saveBioPage = useCallback(
    (page: CreatorBioPageState) => {
      update((prev) => ({
        ...prev,
        bioPages: {
          ...prev.bioPages,
          [page.username]: { ...page, updatedAt: new Date().toISOString() },
        },
      }));
    },
    [update]
  );

  const renameBioPage = useCallback(
    (oldUsername: string, newUsername: string, page: CreatorBioPageState) => {
      update((prev) => {
        const nextBioPages = { ...prev.bioPages };
        const oldPage = nextBioPages[oldUsername];
        if (oldUsername !== newUsername) {
          delete nextBioPages[oldUsername];
        }
        nextBioPages[newUsername] = {
          ...oldPage,
          ...page,
          username: newUsername,
          updatedAt: new Date().toISOString(),
        };
        const nextCreatorMedia = { ...prev.creatorMedia };
        if (oldUsername !== newUsername && nextCreatorMedia[oldUsername]) {
          nextCreatorMedia[newUsername] = nextCreatorMedia[oldUsername];
          delete nextCreatorMedia[oldUsername];
        }
        return {
          ...prev,
          bioPages: nextBioPages,
          creatorMedia: nextCreatorMedia,
        };
      });
    },
    [update]
  );

  const removeLinkedChannelData = useCallback(
    (input: { listingId: string; slug: string; publicUrl?: string }) => {
      const normUrl = (input.publicUrl ?? "").trim().toLowerCase().replace(/\/+$/, "");
      update((prev) => {
        const nextCreatorMedia = { ...prev.creatorMedia };
        delete nextCreatorMedia[input.slug];

        const nextBioPages = { ...prev.bioPages };
        for (const [uname, page] of Object.entries(nextBioPages)) {
          const filtered = page.links.filter((l) => {
            const linkUrl = (l.url ?? "").trim().toLowerCase().replace(/\/+$/, "");
            if (normUrl && linkUrl === normUrl) return false;
            if (l.id.includes(`bl-auto-${input.listingId}`)) return false;
            return true;
          });
          if (filtered.length !== page.links.length) {
            nextBioPages[uname] = {
              ...page,
              links: filtered,
              updatedAt: new Date().toISOString(),
            };
          }
        }

        const removedCampaignIds = new Set(
          prev.cpcCampaigns
            .filter((c) => c.listingId === input.listingId || c.listingSlug === input.slug)
            .map((c) => c.id)
        );

        return {
          ...prev,
          creatorMedia: nextCreatorMedia,
          bioPages: nextBioPages,
          cpcCampaigns: prev.cpcCampaigns.filter((c) => !removedCampaignIds.has(c.id)),
          cpcClicks: prev.cpcClicks.filter((cl) => !removedCampaignIds.has(cl.campaignId)),
          approvalRequests: (prev.approvalRequests ?? []).filter(
            (r) => !removedCampaignIds.has(r.refId)
          ),
        };
      });
    },
    [update]
  );

  const deleteBioPage = useCallback(
    (
      username: string,
      options?: {
        ownerEmail?: string;
        channelListingIds?: string[];
        channelSlugs?: string[];
        onlySingleBio?: boolean;
      }
    ) => {
      const idSet = new Set(options?.channelListingIds ?? []);
      const slugSet = new Set([username, ...(options?.channelSlugs ?? [])]);
      const ownerLower = options?.ownerEmail?.toLowerCase();

      update((prev) => {
        const nextBioPages = { ...prev.bioPages };
        delete nextBioPages[username];
        if (ownerLower && !options?.onlySingleBio) {
          for (const [uname, page] of Object.entries(nextBioPages)) {
            if (page.ownerEmail.toLowerCase() === ownerLower) {
              delete nextBioPages[uname];
            }
          }
        }

        const nextCreatorMedia = { ...prev.creatorMedia };
        for (const s of slugSet) {
          delete nextCreatorMedia[s];
        }

        const removedCampaignIds = new Set(
          prev.cpcCampaigns
            .filter(
              (c) =>
                idSet.has(c.listingId) ||
                slugSet.has(c.listingSlug) ||
                (ownerLower && !options?.onlySingleBio && c.ownerEmail.toLowerCase() === ownerLower)
            )
            .map((c) => c.id)
        );

        return {
          ...prev,
          bioPages: nextBioPages,
          creatorMedia: nextCreatorMedia,
          cpcCampaigns: prev.cpcCampaigns.filter((c) => !removedCampaignIds.has(c.id)),
          cpcClicks: prev.cpcClicks.filter((cl) => !removedCampaignIds.has(cl.campaignId)),
          approvalRequests: (prev.approvalRequests ?? []).filter(
            (r) => !removedCampaignIds.has(r.refId)
          ),
        };
      });
    },
    [update]
  );

  const addBioLink = useCallback(
    (
      username: string,
      ownerEmail: string,
      link: { platform: string; label: string; url: string }
    ): { ok: boolean; error?: string } => {
      const current = readState();
      const sub = current.subscriptions[ownerEmail];
      const tier: SubscriptionTier = sub?.tier ?? "FREE";
      const page = current.bioPages[username];
      const visibleCount = page ? page.links.filter((l) => l.isVisible).length : 0;
      const check = canAddSocialAccount(tier, visibleCount);
      if (!check.allowed) {
        return { ok: false, error: check.reason };
      }

      update((prev) => {
        const existing = prev.bioPages[username];
        if (!existing) return prev;
        const newLink: BioLinkItem = {
          id: `bl-${Date.now()}`,
          platform: link.platform,
          label: link.label,
          url: link.url,
          clicks: 0,
          order: existing.links.length,
          isVisible: true,
        };
        return {
          ...prev,
          bioPages: {
            ...prev.bioPages,
            [username]: {
              ...existing,
              links: [...existing.links, newLink],
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
      return { ok: true };
    },
    [update]
  );

  const recordBioLinkClick = useCallback(
    (username: string, linkId: string) => {
      update((prev) => {
        const page = prev.bioPages[username];
        if (!page) return prev;
        return {
          ...prev,
          bioPages: {
            ...prev.bioPages,
            [username]: {
              ...page,
              links: page.links.map((l) =>
                l.id === linkId ? { ...l, clicks: l.clicks + 1 } : l
              ),
            },
          },
        };
      });
    },
    [update]
  );

  const createCpcCampaign = useCallback(
    (input: {
      ownerEmail: string;
      listingId: string;
      listingSlug: string;
      displayName: string;
      title: string;
      platform: string;
      category: string;
      categorySlug: string;
      initials: string;
      accentColor: string;
      packageId: string;
      status?: CpcCampaignStatus;
      invoiceNumber?: string;
      approvalNote?: string;
    }): { ok: boolean; campaign?: CpcCampaignState; error?: string } => {
      const current = readState();
      const pkg = current.cpcPackages.find((p) => p.id === input.packageId && p.isActive);
      if (!pkg) return { ok: false, error: "Selected CPC package is unavailable." };

      const nextStatus: CpcCampaignStatus = input.status ?? "ACTIVE";
      const nowIso = new Date().toISOString();

      const campaign: CpcCampaignState = {
        id: `cmp-${Date.now()}`,
        ownerEmail: input.ownerEmail,
        listingId: input.listingId,
        listingSlug: input.listingSlug,
        displayName: input.displayName,
        title: input.title,
        platform: input.platform,
        category: input.category,
        categorySlug: input.categorySlug,
        initials: input.initials,
        accentColor: input.accentColor,
        packageId: pkg.id,
        packageName: pkg.name,
        pricePaidUsdCents: pkg.priceUsdCents,
        totalCredits: pkg.clickCredits,
        remainingCredits: pkg.clickCredits,
        impressions: 0,
        validClicks: 0,
        rejectedClicks: 0,
        status: nextStatus,
        targetUrl: `/creator/${input.listingSlug}`,
        invoiceNumber: input.invoiceNumber,
        approvalNote: input.approvalNote,
        requestedApprovalAt: nextStatus === "PENDING_REVIEW" ? nowIso : undefined,
        createdAt: nowIso,
      };
      update((prev) => ({
        ...prev,
        cpcCampaigns: [campaign, ...prev.cpcCampaigns],
        approvalRequests:
          nextStatus === "PENDING_REVIEW"
            ? [
                {
                  id: `apr-${Date.now()}`,
                  type: "CPC_CAMPAIGN",
                  refId: campaign.id,
                  ownerEmail: input.ownerEmail,
                  title: `${input.displayName} — ${pkg.name}`,
                  summary: input.approvalNote || "Awaiting admin policy approval before activation.",
                  invoiceNumber: input.invoiceNumber,
                  amountUsdCents: pkg.priceUsdCents,
                  status: "PENDING",
                  createdAt: nowIso,
                },
                ...(prev.approvalRequests ?? []),
              ]
            : (prev.approvalRequests ?? []),
      }));
      return { ok: true, campaign };
    },
    [update]
  );

  const approveCpcCampaign = useCallback(
    (campaignId: string, actorEmail = "admin@degepe.com", note?: string) => {
      const nowIso = new Date().toISOString();
      update((prev) => ({
        ...prev,
        cpcCampaigns: prev.cpcCampaigns.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                status: "ACTIVE" as const,
                approvedBy: actorEmail,
                approvedAt: nowIso,
                approvalNote: note ?? "Approved & activated by admin.",
              }
            : c
        ),
        approvalRequests: (prev.approvalRequests ?? []).map((r) =>
          r.refId === campaignId
            ? {
                ...r,
                status: "APPROVED" as const,
                adminNote: note ?? "Approved & activated.",
                resolvedAt: nowIso,
              }
            : r
        ),
      }));
    },
    [update]
  );

  const rejectCpcCampaign = useCallback(
    (campaignId: string, reason = "Did not meet promotion policy.") => {
      const nowIso = new Date().toISOString();
      update((prev) => ({
        ...prev,
        cpcCampaigns: prev.cpcCampaigns.map((c) =>
          c.id === campaignId
            ? {
                ...c,
                status: "REJECTED" as const,
                approvalNote: reason,
              }
            : c
        ),
        approvalRequests: (prev.approvalRequests ?? []).map((r) =>
          r.refId === campaignId
            ? {
                ...r,
                status: "REJECTED" as const,
                adminNote: reason,
                resolvedAt: nowIso,
              }
            : r
        ),
      }));
    },
    [update]
  );

  const requestCampaignApproval = useCallback(
    (campaignId: string, note?: string) => {
      const nowIso = new Date().toISOString();
      update((prev) => {
        const campaign = prev.cpcCampaigns.find((c) => c.id === campaignId);
        if (!campaign) return prev;
        const alreadyPending = (prev.approvalRequests ?? []).some(
          (r) => r.refId === campaignId && r.status === "PENDING"
        );
        return {
          ...prev,
          cpcCampaigns: prev.cpcCampaigns.map((c) =>
            c.id === campaignId
              ? {
                  ...c,
                  status: "PENDING_REVIEW" as const,
                  requestedApprovalAt: nowIso,
                  approvalNote: note ?? c.approvalNote ?? "Approval requested by creator.",
                }
              : c
          ),
          approvalRequests: alreadyPending
            ? (prev.approvalRequests ?? []).map((r) =>
                r.refId === campaignId && r.status === "PENDING"
                  ? { ...r, summary: note ?? r.summary, createdAt: nowIso }
                  : r
              )
            : [
                {
                  id: `apr-${Date.now()}`,
                  type: "CPC_CAMPAIGN",
                  refId: campaign.id,
                  ownerEmail: campaign.ownerEmail,
                  title: `${campaign.displayName} — ${campaign.packageName}`,
                  summary: note ?? campaign.approvalNote ?? "Approval requested by creator.",
                  invoiceNumber: campaign.invoiceNumber,
                  amountUsdCents: campaign.pricePaidUsdCents,
                  status: "PENDING",
                  createdAt: nowIso,
                },
                ...(prev.approvalRequests ?? []),
              ],
        };
      });
    },
    [update]
  );

  const setCpcCampaignStatus = useCallback(
    (campaignId: string, status: CpcCampaignStatus) => {
      update((prev) => ({
        ...prev,
        cpcCampaigns: prev.cpcCampaigns.map((c) =>
          c.id === campaignId ? { ...c, status } : c
        ),
      }));
    },
    [update]
  );

  const recordCpcClick = useCallback(
    (campaignId: string, viewerEmail?: string | null): { billable: boolean; reason?: string } => {
      const visitorKey = getVisitorKey();
      const nowMs = Date.now();
      let outcome: { billable: boolean; reason?: string } = { billable: false };

      update((prev) => {
        const cmp = prev.cpcCampaigns.find((c) => c.id === campaignId);
        if (!cmp) return prev;

        let rejectReason: string | undefined;
        if (cmp.status !== "ACTIVE") rejectReason = "CAMPAIGN_INACTIVE";
        else if (cmp.remainingCredits <= 0) rejectReason = "EXHAUSTED_CREDITS";
        else if (viewerEmail && viewerEmail === cmp.ownerEmail) rejectReason = "SELF_CLICK";
        else {
          const dup = prev.cpcClicks.some(
            (cl) =>
              cl.campaignId === campaignId &&
              cl.visitorKey === visitorKey &&
              cl.billable &&
              nowMs - new Date(cl.createdAt).getTime() < DEFAULT_DEDUP_WINDOW_MS
          );
          if (dup) rejectReason = "DUPLICATE_CLICK";
        }

        const billable = !rejectReason;
        outcome = { billable, reason: rejectReason };

        const nextRemaining = billable ? Math.max(0, cmp.remainingCredits - 1) : cmp.remainingCredits;
        const nextStatus: CpcCampaignStatus =
          billable && nextRemaining === 0 ? "EXHAUSTED" : cmp.status;

        const clickRec: CpcClickRecord = {
          id: `clk-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          campaignId,
          campaignName: cmp.displayName,
          visitorKey,
          billable,
          reason: rejectReason,
          createdAt: new Date(nowMs).toISOString(),
        };

        return {
          ...prev,
          cpcCampaigns: prev.cpcCampaigns.map((c) =>
            c.id === campaignId
              ? {
                  ...c,
                  remainingCredits: nextRemaining,
                  status: nextStatus,
                  validClicks: billable ? c.validClicks + 1 : c.validClicks,
                  rejectedClicks: billable ? c.rejectedClicks : c.rejectedClicks + 1,
                }
              : c
          ),
          cpcClicks: [clickRec, ...prev.cpcClicks].slice(0, 200),
        };
      });

      return outcome;
    },
    [update]
  );

  const invalidateClickAndRestoreCredit = useCallback(
    (clickId: string) => {
      update((prev) => {
        const click = prev.cpcClicks.find((cl) => cl.id === clickId);
        if (!click || !click.billable || click.invalidatedByAdmin) return prev;
        return {
          ...prev,
          cpcClicks: prev.cpcClicks.map((cl) =>
            cl.id === clickId
              ? { ...cl, billable: false, invalidatedByAdmin: true, reason: "ADMIN_INVALIDATED" }
              : cl
          ),
          cpcCampaigns: prev.cpcCampaigns.map((c) => {
            if (c.id !== click.campaignId) return c;
            const restored = restoreInvalidatedClickCredit(c.remainingCredits, c.status, c.totalCredits);
            return {
              ...c,
              remainingCredits: restored.nextRemainingCredits,
              status: restored.nextStatus,
              validClicks: Math.max(0, c.validClicks - 1),
              rejectedClicks: c.rejectedClicks + 1,
            };
          }),
        };
      });
    },
    [update]
  );

  const updateCpcPackage = useCallback(
    (pkgId: string, patch: Partial<CpcPackageDef>) => {
      update((prev) => ({
        ...prev,
        cpcPackages: prev.cpcPackages.map((p) => (p.id === pkgId ? { ...p, ...patch } : p)),
      }));
    },
    [update]
  );

  const addCpcPackage = useCallback(
    (pkg: CpcPackageDef) => {
      update((prev) => ({ ...prev, cpcPackages: [...prev.cpcPackages, pkg] }));
    },
    [update]
  );

  const addCpcCampaign = useCallback(
    (input: {
      displayName: string;
      title: string;
      platform: string;
      category: string;
      targetUrl: string;
      totalCredits?: number;
    }) => {
      const slug = input.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "featured";
      const initials = input.displayName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "FP";
      const palettes = [
        "from-blue-600 to-indigo-600",
        "from-emerald-500 to-teal-600",
        "from-violet-600 to-purple-600",
        "from-rose-500 to-orange-500",
      ];
      const newCampaign: CpcCampaignState = {
        id: `cpc-${Date.now()}`,
        ownerEmail: "admin@degepe.com",
        listingId: `lst-${slug}`,
        listingSlug: slug,
        displayName: input.displayName,
        title: input.title,
        platform: input.platform || "YouTube",
        category: input.category || input.platform || "YouTube",
        categorySlug: (input.category || "youtube").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        initials,
        accentColor: palettes[Math.floor(Math.random() * palettes.length)],
        packageId: "admin-custom",
        packageName: "Admin Featured",
        pricePaidUsdCents: 0,
        totalCredits: input.totalCredits ?? 1000,
        remainingCredits: input.totalCredits ?? 1000,
        validClicks: 0,
        rejectedClicks: 0,
        impressions: 0,
        status: "ACTIVE",
        createdAt: new Date().toISOString(),
        targetUrl: input.targetUrl || "/promote",
      };
      update((prev) => ({
        ...prev,
        cpcCampaigns: [newCampaign, ...prev.cpcCampaigns],
      }));
    },
    [update]
  );

  const updateCpcCampaign = useCallback(
    (campaignId: string, patch: Partial<CpcCampaignState>) => {
      update((prev) => ({
        ...prev,
        cpcCampaigns: prev.cpcCampaigns.map((c) => (c.id === campaignId ? { ...c, ...patch } : c)),
      }));
    },
    [update]
  );

  const deleteCpcCampaign = useCallback(
    (campaignId: string) => {
      update((prev) => ({
        ...prev,
        cpcCampaigns: prev.cpcCampaigns.filter((c) => c.id !== campaignId),
      }));
    },
    [update]
  );

  const updateHomepageSettings = useCallback(
    (patch: Partial<HomepageSettingsState>) => {
      update((prev) => ({
        ...prev,
        homepageSettings: { ...prev.homepageSettings, ...patch },
      }));
    },
    [update]
  );

  const setCategoryIconOverride = useCallback(
    (categorySlug: string, iconName: string) => {
      update((prev) => ({
        ...prev,
        categoryIconOverrides: { ...prev.categoryIconOverrides, [categorySlug]: iconName },
      }));
    },
    [update]
  );

  const setCreatorMedia = useCallback(
    (slug: string, media: CreatorMediaState) => {
      update((prev) => ({
        ...prev,
        creatorMedia: { ...prev.creatorMedia, [slug]: media },
      }));
    },
    [update]
  );

  const addMediaRecord = useCallback(
    (record: MediaAssetRecord) => {
      update((prev) => ({
        ...prev,
        mediaLibrary: [record, ...prev.mediaLibrary].slice(0, 100),
      }));
    },
    [update]
  );

  const removeMediaRecord = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        mediaLibrary: prev.mediaLibrary.filter((m) => m.id !== id),
      }));
    },
    [update]
  );

  const setBannerFitMode = useCallback(
    (adId: string, mode: BannerFitMode) => {
      update((prev) => ({
        ...prev,
        bannerFitModes: { ...prev.bannerFitModes, [adId]: mode },
      }));
    },
    [update]
  );

  const submitSafetyReport = useCallback(
    (report: Omit<SafetyReportRecord, "id" | "status" | "createdAt">) => {
      update((prev) => ({
        ...prev,
        safetyReports: [
          {
            ...report,
            id: `rep-${Date.now()}`,
            status: "OPEN",
            createdAt: new Date().toISOString(),
          },
          ...prev.safetyReports,
        ],
      }));
    },
    [update]
  );

  const resolveSafetyReport = useCallback(
    (id: string, status: "RESOLVED" | "DISMISSED") => {
      update((prev) => ({
        ...prev,
        safetyReports: prev.safetyReports.map((r) => (r.id === id ? { ...r, status } : r)),
      }));
    },
    [update]
  );

  const addBlockedDomain = useCallback(
    (domain: string) => {
      const clean = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
      if (!clean) return;
      update((prev) => ({
        ...prev,
        blockedDomains: Array.from(new Set([...prev.blockedDomains, clean])),
      }));
    },
    [update]
  );

  const removeBlockedDomain = useCallback(
    (domain: string) => {
      update((prev) => ({
        ...prev,
        blockedDomains: prev.blockedDomains.filter((d) => d !== domain),
      }));
    },
    [update]
  );

  const toggleBlockCreator = useCallback(
    (creatorId: string) => {
      update((prev) => {
        const exists = prev.blockedCreatorIds.includes(creatorId);
        return {
          ...prev,
          blockedCreatorIds: exists
            ? prev.blockedCreatorIds.filter((id) => id !== creatorId)
            : [...prev.blockedCreatorIds, creatorId],
        };
      });
    },
    [update]
  );

  const restoreStarterBioPages = useCallback(() => {
    let addedCount = 0;
    update((prev) => {
      const nextBioPages = { ...prev.bioPages };
      for (const [k, page] of Object.entries(INITIAL_PLATFORM_STATE.bioPages)) {
        if (!nextBioPages[k]) {
          nextBioPages[k] = page;
          addedCount += 1;
        }
      }
      if (addedCount === 0) return prev;
      return {
        ...prev,
        bioPages: nextBioPages,
      };
    });
    return addedCount;
  }, [update]);

  return {
    platform: state,
    getSubscription,
    changeSubscriptionPlan,
    cancelSubscription,
    saveBioPage,
    renameBioPage,
    deleteBioPage,
    restoreStarterBioPages,
    removeLinkedChannelData,
    addBioLink,
    recordBioLinkClick,
    createCpcCampaign,
    approveCpcCampaign,
    rejectCpcCampaign,
    requestCampaignApproval,
    setCpcCampaignStatus,
    recordCpcClick,
    invalidateClickAndRestoreCredit,
    updateCpcPackage,
    addCpcPackage,
    addCpcCampaign,
    updateCpcCampaign,
    deleteCpcCampaign,
    updateHomepageSettings,
    setCategoryIconOverride,
    setCreatorMedia,
    addMediaRecord,
    removeMediaRecord,
    setBannerFitMode,
    submitSafetyReport,
    resolveSafetyReport,
    addBlockedDomain,
    removeBlockedDomain,
    toggleBlockCreator,
  };
}
