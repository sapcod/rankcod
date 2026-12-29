"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import { saveActiveRolePlanId } from "@/lib/use-unified-plans";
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
  bioPages: {},
  subscriptions: {},
  cpcPackages: DEFAULT_CPC_PACKAGES,
  cpcCampaigns: [],
  cpcClicks: [],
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
  mediaLibrary: [],
  safetyReports: [],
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
      const safeEmail = (email || "guest").trim().toLowerCase();
      const direct = state.subscriptions[safeEmail] ?? (email ? state.subscriptions[email] : undefined);
      if (direct) return direct;
      const foundEntry = Object.entries(state.subscriptions).find(
        ([k]) => k.trim().toLowerCase() === safeEmail
      );
      if (foundEntry) return foundEntry[1];
      return {
        ownerEmail: safeEmail,
        tier: "FREE",
        status: "ACTIVE",
        renewsAt: addDaysIso(30),
        priceMonthlyUsdCents: 0,
        history: [],
      };
    },
    [state.subscriptions]
  );

  const changeSubscriptionPlan = useCallback(
    (ownerEmail: string, nextTier: SubscriptionTier) => {
      const normalizedEmail = (ownerEmail || "guest").trim().toLowerCase();
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === nextTier) ?? SUBSCRIPTION_PLANS[0];
      update((prev) => {
        const existingEntry = Object.entries(prev.subscriptions).find(
          ([k]) => k.trim().toLowerCase() === normalizedEmail
        );
        const existing = existingEntry?.[1] ?? prev.subscriptions[normalizedEmail];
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
          if (page.ownerEmail.trim().toLowerCase() === normalizedEmail) {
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

        const nextSubs: Record<string, CreatorSubscriptionState> = { ...prev.subscriptions };
        if (existingEntry && existingEntry[0] !== normalizedEmail) {
          delete nextSubs[existingEntry[0]];
        }
        nextSubs[normalizedEmail] = {
          ownerEmail: normalizedEmail,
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
        };

        return {
          ...prev,
          bioPages: nextBioPages,
          subscriptions: nextSubs,
        };
      });
      saveActiveRolePlanId("BIO", normalizedEmail, `bio-${nextTier.toLowerCase()}`);
    },
    [update]
  );

  const cancelSubscription = useCallback(
    (ownerEmail: string) => {
      const normalizedEmail = (ownerEmail || "guest").trim().toLowerCase();
      update((prev) => {
        const existingEntry = Object.entries(prev.subscriptions).find(
          ([k]) => k.trim().toLowerCase() === normalizedEmail
        );
        const key = existingEntry?.[0] ?? normalizedEmail;
        const existing = existingEntry?.[1] ?? prev.subscriptions[key];
        if (!existing) return prev;
        const nextSubs: Record<string, CreatorSubscriptionState> = { ...prev.subscriptions };
        if (existingEntry && existingEntry[0] !== normalizedEmail) {
          delete nextSubs[existingEntry[0]];
        }
        nextSubs[normalizedEmail] = {
          ...existing,
          ownerEmail: normalizedEmail,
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
        };
        return {
          ...prev,
          subscriptions: nextSubs,
        };
      });
      saveActiveRolePlanId("BIO", normalizedEmail, "bio-free");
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
