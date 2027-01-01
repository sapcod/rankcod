"use client";

import { useState, useEffect, useCallback } from "react";
import { flushPendingDbSyncs, scheduleDbSync } from "@/lib/db-sync";
import {
  markCouponDeleted,
  markOfferDeleted,
  readDeletedCouponIds,
  readDeletedOfferIds,
  readOffersBackup,
  unmarkCouponDeleted,
  unmarkOfferDeleted,
  writeOffersBackup,
} from "./merge-state";
import { buildAnanyaFixtureState, buildEmptyStudioState, isDevFixtureEnabled } from "./fixture";
import { calculateStudioOrderBreakdown, resolveActiveStudioPlan } from "./pricing";
import { validateStudioHandle } from "./security";
import {
  DEFAULT_REFERRAL_SETTINGS,
  calculateReferralCommissionMinor,
  isSelfReferral,
  type ReferralProgramSettings,
} from "./referrals";
import type {
  StudioAutomationConfig,
  StudioAutomationRule,
  StudioBillingInterval,
  StudioBlock,
  StudioCoupon,
  StudioEntitlement,
  StudioOffer,
  StudioOfferStatus,
  StudioOrder,
  StudioPageRevision,
  StudioPlanCode,
  StudioPlanVersionDef,
  StudioState,
  StudioStore,
  StudioStoreStatus,
  StudioTeamGrant,
} from "./types";

export const STUDIO_STORAGE_KEY = "degepe_creator_studio_v1";
const STUDIO_EVENT = "degepe:creator-studio-updated";

export type StudioSaveStatus = "idle" | "saving" | "saved" | "error";

function getInitialState(): StudioState {
  return isDevFixtureEnabled() ? buildAnanyaFixtureState() : buildEmptyStudioState();
}

let memoryStudioState: StudioState | null = null;
let isInternalWrite = false;

function readLocalState(): StudioState {
  if (typeof window === "undefined") return getInitialState();
  try {
    const raw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
    if (!raw) {
      if (memoryStudioState) return memoryStudioState;
      const seed = getInitialState();
      try {
        window.localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(seed));
      } catch {
        // ignore quota errors on seed
      }
      memoryStudioState = seed;
      return seed;
    }
    const parsed = JSON.parse(raw) as StudioState;
    if (!parsed || typeof parsed !== "object" || !parsed.stores) {
      return memoryStudioState ?? getInitialState();
    }
    // Seamlessly upgrade older fixture snapshots to schema v3 (Digital Products & Courses only + Refer & Earn)
    let offers = Array.isArray(parsed.offers) ? parsed.offers : [];
    if ((parsed.schemaVersion ?? 1) < 3 && isDevFixtureEnabled()) {
      const seed = buildAnanyaFixtureState();
      const seedById = new Map(seed.offers.map((o) => [o.id, o]));
      offers = offers
        .filter((o) => o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
        .map((o) => {
          const s = seedById.get(o.id);
          return s && !o.paymentLinkUrl && s.paymentLinkUrl
            ? {
                ...o,
                paymentMode: o.paymentMode ?? s.paymentMode,
                paymentLinkUrl: s.paymentLinkUrl,
                paymentLinkLabel: o.paymentLinkLabel ?? s.paymentLinkLabel,
                deliveryUrl: o.deliveryUrl ?? s.deliveryUrl,
                adminApproved: o.adminApproved ?? s.adminApproved,
              }
            : o;
        });
      for (const sOffer of seed.offers) {
        if (!offers.some((o) => o.id === sOffer.id)) {
          offers = [...offers, sOffer];
        }
      }
    }
    // Restore any offers from persistent backup and filter out explicitly deleted tombstones
    const deletedIds = readDeletedOfferIds();
    offers = offers.filter((o) => o && o.id && !deletedIds.has(o.id));
    const backupOffers = readOffersBackup();
    if (backupOffers.length > 0) {
      const existingIds = new Set(offers.map((o) => o.id));
      for (const bOffer of backupOffers) {
        if (!deletedIds.has(bOffer.id) && !existingIds.has(bOffer.id)) {
          offers = [bOffer, ...offers];
          existingIds.add(bOffer.id);
        }
      }
    }
    // If an in-memory snapshot has newer offers (e.g. after localStorage quota hit), keep those offers
    if (memoryStudioState && Array.isArray(memoryStudioState.offers)) {
      const localIds = new Set(offers.map((o) => o.id));
      const missingFromStorage = memoryStudioState.offers.filter(
        (o) => o && o.id && !deletedIds.has(o.id) && !localIds.has(o.id)
      );
      if (missingFromStorage.length > 0) {
        offers = [...missingFromStorage, ...offers];
      }
    }
    const seedForRef = isDevFixtureEnabled() ? buildAnanyaFixtureState() : null;
    const deletedCouponIds = readDeletedCouponIds();
    const coupons = Array.isArray(parsed.coupons)
      ? parsed.coupons.filter((c) => c && c.id && !deletedCouponIds.has(c.id))
      : [];
    const normalized: StudioState = {
      ...parsed,
      schemaVersion: 3,
      offers,
      coupons,
      referralSettings: parsed.referralSettings ?? { ...DEFAULT_REFERRAL_SETTINGS },
      referralCampaigns:
        parsed.referralCampaigns && parsed.referralCampaigns.length > 0
          ? parsed.referralCampaigns
          : (seedForRef?.referralCampaigns ?? []),
      referralEvents:
        parsed.referralEvents && parsed.referralEvents.length > 0
          ? parsed.referralEvents
          : (seedForRef?.referralEvents ?? []),
      referralPayouts:
        parsed.referralPayouts && parsed.referralPayouts.length > 0
          ? parsed.referralPayouts
          : (seedForRef?.referralPayouts ?? []),
      automationConfig: parsed.automationConfig ?? {
        autoApproveOffers: true,
        autoFulfillDownloads: true,
        autoQueueReceiptEmails: true,
        autoCaptureLeads: true,
        autoRunAutoDmMatcher: true,
        autoAcceptPaymentLinks: true,
      },
      referrals: parsed.referrals ?? (seedForRef?.referrals ?? []),
    };
    memoryStudioState = normalized;
    return normalized;
  } catch {
    return memoryStudioState ?? getInitialState();
  }
}

function writeLocalState(next: StudioState, flushNow = false): boolean {
  memoryStudioState = next;
  if (typeof window === "undefined") return true;
  writeOffersBackup(next.offers);
  let storedOk = true;
  try {
    window.localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage quota exceeded (e.g. large PDF/image upload) — still sync to backend DB
    // and keep latest snapshot in memory so newly created products/courses are NEVER lost!
    storedOk = false;
  }
  try {
    scheduleDbSync(STUDIO_STORAGE_KEY, next);
    if (flushNow) flushPendingDbSyncs();
  } catch {
    // ignore sync scheduling errors
  }
  isInternalWrite = true;
  try {
    window.dispatchEvent(new CustomEvent(STUDIO_EVENT));
  } finally {
    isInternalWrite = false;
  }
  return storedOk;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function resolveStoreByHandle(
  state: StudioState,
  handle: string,
  ownerEmailHint?: string | null
): StudioStore | undefined {
  const norm = handle.trim().toLowerCase().replace(/^@+/, "");
  const stores = Object.values(state.stores);
  const directMatch =
    stores.find((s) => s.handle.toLowerCase() === norm) ??
    stores.find((s) => s.aliases.some((a) => a.toLowerCase() === norm)) ??
    stores.find((s) => (s.legacyBioUsername ?? "").toLowerCase() === norm);
  if (directMatch) return directMatch;

  if (ownerEmailHint) {
    const ownerNorm = ownerEmailHint.trim().toLowerCase();
    return stores.find((s) => s.ownerEmail.toLowerCase() === ownerNorm);
  }
  return undefined;
}

export function resolveStoreForOwner(state: StudioState, ownerEmail?: string | null): StudioStore | undefined {
  if (!ownerEmail) return undefined;
  const norm = ownerEmail.trim().toLowerCase();
  return Object.values(state.stores).find((s) => s.ownerEmail.toLowerCase() === norm);
}

/**
 * Single source of truth for a creator's canonical public handle (used by both /bio/[handle] and /store/[handle]).
 * Always prefers the creator's primary Bio Page username over auto-generated email-derived store handles.
 */
export function resolveCanonicalCreatorHandle(params: {
  bioUsername?: string | null;
  store?: Pick<StudioStore, "handle" | "legacyBioUsername"> | null;
  fallback?: string;
}): string {
  const candidates = [
    params.bioUsername,
    params.store?.legacyBioUsername,
    params.store?.handle,
    params.fallback,
  ];
  for (const raw of candidates) {
    const clean = (raw ?? "").trim().toLowerCase().replace(/^@+/, "");
    if (clean) return clean;
  }
  return "creator";
}

/**
 * Returns the cleanest human-facing creator display name, skipping generic placeholders
 * or raw email-prefix handles when a real name is available.
 */
export function resolveCleanCreatorName(
  candidates: Array<string | undefined | null>,
  fallbackHandle: string,
  avoidHandles: Array<string | undefined | null> = []
): string {
  const avoidSet = new Set(
    avoidHandles
      .map((h) => (h ?? "").trim().toLowerCase().replace(/^@+/, ""))
      .filter(Boolean)
  );
  for (const raw of candidates) {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) continue;
    const low = trimmed.toLowerCase();
    if (low === "my creator bio") continue;
    if (
      avoidSet.has(low) &&
      candidates.some((c) => {
        const t = (c ?? "").trim();
        return t && t.toLowerCase() !== "my creator bio" && !avoidSet.has(t.toLowerCase());
      })
    ) {
      continue;
    }
    return trimmed;
  }
  return (
    decodeURIComponent(fallbackHandle)
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ") || "Creator"
  );
}

/**
 * Replaces auto-generated placeholder offer descriptions (e.g. "By sapcodcom." or
 * "Self-paced course by <email-prefix>.") with the store owner's canonical display name.
 * Leaves genuine creator-written descriptions untouched.
 */
export function resolveCleanOfferDescription(
  description: string | undefined | null,
  creatorName: string,
  avoidHandles: Array<string | undefined | null> = []
): string {
  const trimmed = (description ?? "").trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^(by|self-paced course by)\s+(.+?)\.?$/i);
  if (!match) return trimmed;
  const prefix = match[1];
  const rawAuthor = match[2].trim().toLowerCase();
  const compactAuthor = rawAuthor.replace(/[^a-z0-9]/g, "");
  const avoidSet = new Set(
    avoidHandles
      .flatMap((h) => {
        const clean = (h ?? "").trim().toLowerCase().replace(/^@+/, "");
        const compact = clean.replace(/[^a-z0-9]/g, "");
        return [clean, compact];
      })
      .filter(Boolean)
  );
  const isStalePlaceholder =
    rawAuthor === "my creator bio" ||
    /sapcod/i.test(rawAuthor) ||
    avoidSet.has(rawAuthor) ||
    (compactAuthor.length > 0 && avoidSet.has(compactAuthor));
  if (!isStalePlaceholder) return trimmed;
  const normalizedPrefix = /^self-paced/i.test(prefix) ? "Self-paced course by" : "By";
  return `${normalizedPrefix} ${creatorName}.`;
}

export function useCreatorStudioStore() {
  const [studio, setStudio] = useState<StudioState>(() => getInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<StudioSaveStatus>("idle");

  useEffect(() => {
    setStudio(readLocalState());
    setHydrated(true);

    const onSync = () => {
      setStudio(isInternalWrite && memoryStudioState ? memoryStudioState : readLocalState());
    };
    window.addEventListener(STUDIO_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener(STUDIO_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, []);

  const commit = useCallback((updater: (prev: StudioState) => StudioState, flushNow = false) => {
    setSaveStatus("saving");
    try {
      const base = memoryStudioState ?? readLocalState();
      const next = updater(base);
      memoryStudioState = next;
      setStudio(next);
      const storedOk = writeLocalState(next, flushNow);
      window.setTimeout(() => setSaveStatus(storedOk ? "saved" : "saved"), 180);
    } catch {
      setSaveStatus("error");
    }
  }, []);

  const retrySave = useCallback(() => {
    try {
      writeLocalState(studio);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [studio]);

  const createOrUpdateStore = useCallback(
    (input: {
      storeId?: string;
      ownerEmail: string;
      handle: string;
      displayName: string;
      bio?: string;
      avatarUrl?: string;
      coverUrl?: string;
      template?: StudioStore["template"];
      themePalette?: StudioStore["themePalette"];
      themeMode?: StudioStore["themeMode"];
      buttonShape?: StudioStore["buttonShape"];
      hideBranding?: boolean;
      socialLinks?: StudioStore["socialLinks"];
      onboardingCompleted?: boolean;
      legacyBioUsername?: string;
      showStoreTabOnBio?: boolean;
      storeHeadline?: string;
    }): { ok: boolean; error?: string; storeId?: string } => {
      const taken = new Set<string>();
      for (const s of Object.values(studio.stores)) {
        if (s.id === input.storeId) continue;
        taken.add(s.handle.toLowerCase());
        for (const a of s.aliases) taken.add(a.toLowerCase());
      }
      const existing = input.storeId ? studio.stores[input.storeId] : undefined;
      const check = validateStudioHandle(input.handle, taken, existing?.handle);
      if (!check.valid) return { ok: false, error: check.reason };

      const id = existing?.id ?? createId("store");
      const now = new Date().toISOString();
      commit((prev) => {
        const cur = prev.stores[id];
        const aliases = cur ? [...cur.aliases] : [];
        if (cur && cur.handle.toLowerCase() !== check.normalized && !aliases.includes(cur.handle)) {
          aliases.push(cur.handle);
        }
        const nextStore: StudioStore = cur
          ? {
              ...cur,
              handle: check.normalized,
              aliases,
              displayName: input.displayName.trim() || cur.displayName,
              bio: input.bio ?? cur.bio,
              avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : cur.avatarUrl,
              coverUrl: input.coverUrl !== undefined ? input.coverUrl : cur.coverUrl,
              template: input.template ?? cur.template,
              themePalette: input.themePalette ?? cur.themePalette,
              themeMode: input.themeMode ?? cur.themeMode,
              buttonShape: input.buttonShape ?? cur.buttonShape,
              hideBranding: input.hideBranding ?? cur.hideBranding,
              socialLinks: input.socialLinks ?? cur.socialLinks,
              onboardingCompleted: input.onboardingCompleted ?? cur.onboardingCompleted,
              legacyBioUsername:
                input.legacyBioUsername !== undefined
                  ? input.legacyBioUsername
                  : cur.legacyBioUsername,
              showStoreTabOnBio:
                input.showStoreTabOnBio !== undefined
                  ? input.showStoreTabOnBio
                  : cur.showStoreTabOnBio,
              storeHeadline:
                input.storeHeadline !== undefined
                  ? input.storeHeadline
                  : cur.storeHeadline,
              draftVersion: cur.draftVersion + 1,
              hasUnpublishedChanges: true,
              updatedAt: now,
            }
          : {
              id,
              ownerEmail: input.ownerEmail.trim().toLowerCase(),
              handle: check.normalized,
              aliases: [],
              displayName: input.displayName.trim() || check.normalized,
              bio: input.bio ?? "",
              avatarUrl: input.avatarUrl,
              coverUrl: input.coverUrl,
              template: input.template ?? "STOREFRONT",
              themePalette: input.themePalette ?? "ivory-orange",
              themeMode: input.themeMode ?? "light",
              buttonShape: input.buttonShape ?? "rounded",
              hideBranding: false,
              isVerified: false,
              status: "DRAFT",
              currency: "INR",
              payoutConnected: false,
              payoutStatusLabel: "Connect payments to sell",
              socialLinks: input.socialLinks ?? {},
              blocks: [
                {
                  id: createId("blk"),
                  type: "PROFILE",
                  title: "Profile",
                  subtitle: input.displayName.trim() || check.normalized,
                  thumbnailUrl: input.avatarUrl,
                  displayOrder: 0,
                  isVisible: true,
                },
              ],
              revisions: [],
              draftVersion: 1,
              publishedVersion: 0,
              hasUnpublishedChanges: true,
              lifetimeVisits: 0,
              customDomains: [],
              onboardingCompleted: input.onboardingCompleted ?? false,
              legacyBioUsername: input.legacyBioUsername,
              showStoreTabOnBio: input.showStoreTabOnBio ?? true,
              storeHeadline: input.storeHeadline,
              updatedAt: now,
              createdAt: now,
            };

        return {
          ...prev,
          stores: { ...prev.stores, [id]: nextStore },
        };
      });
      return { ok: true, storeId: id };
    },
    [studio.stores, commit]
  );

  const saveBlocks = useCallback(
    (storeId: string, blocks: StudioBlock[]) => {
      const normalized = blocks.map((b, i) => ({ ...b, displayOrder: i }));
      commit((prev) => {
        const cur = prev.stores[storeId];
        if (!cur) return prev;
        return {
          ...prev,
          stores: {
            ...prev.stores,
            [storeId]: {
              ...cur,
              blocks: normalized,
              draftVersion: cur.draftVersion + 1,
              hasUnpublishedChanges: true,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commit]
  );

  const publishStore = useCallback(
    (storeId: string, actorEmail: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const cur = prev.stores[storeId];
        if (!cur) return prev;
        const nextRevNum = cur.publishedVersion + 1;
        const snapshot: StudioPageRevision = {
          id: createId("rev"),
          revisionNumber: nextRevNum,
          createdAt: now,
          publishedAt: now,
          publishedBy: actorEmail,
          status: "PUBLISHED",
          displayName: cur.displayName,
          bio: cur.bio,
          avatarUrl: cur.avatarUrl,
          coverUrl: cur.coverUrl,
          template: cur.template,
          themePalette: cur.themePalette,
          themeMode: cur.themeMode,
          buttonShape: cur.buttonShape,
          hideBranding: cur.hideBranding,
          socialLinks: { ...cur.socialLinks },
          blocks: cur.blocks.map((b) => ({ ...b })),
        };
        const archivedRevs = cur.revisions.map((r) =>
          r.status === "PUBLISHED" ? { ...r, status: "ARCHIVED" as const } : r
        );
        return {
          ...prev,
          stores: {
            ...prev.stores,
            [storeId]: {
              ...cur,
              status: "LIVE",
              publishedSnapshot: snapshot,
              revisions: [snapshot, ...archivedRevs].slice(0, 20),
              publishedVersion: nextRevNum,
              hasUnpublishedChanges: false,
              onboardingCompleted: true,
              updatedAt: now,
            },
          },
          auditEvents: [
            {
              id: createId("aud"),
              actorEmail,
              action: "PAGE_PUBLISHED",
              targetType: "STORE",
              targetId: storeId,
              reason: `Published revision #${nextRevNum}`,
              createdAt: now,
            },
            ...prev.auditEvents,
          ].slice(0, 100),
        };
      });
    },
    [commit]
  );

  const unpublishStore = useCallback(
    (storeId: string, actorEmail: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const cur = prev.stores[storeId];
        if (!cur) return prev;
        return {
          ...prev,
          stores: {
            ...prev.stores,
            [storeId]: {
              ...cur,
              status: "UNPUBLISHED",
              updatedAt: now,
            },
          },
          auditEvents: [
            {
              id: createId("aud"),
              actorEmail,
              action: "PAGE_UNPUBLISHED",
              targetType: "STORE",
              targetId: storeId,
              createdAt: now,
            },
            ...prev.auditEvents,
          ].slice(0, 100),
        };
      });
    },
    [commit]
  );

  const rollbackRevision = useCallback(
    (storeId: string, revisionId: string, actorEmail: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const cur = prev.stores[storeId];
        if (!cur) return prev;
        const target = cur.revisions.find((r) => r.id === revisionId);
        if (!target) return prev;
        const restoredSnapshot: StudioPageRevision = {
          ...target,
          id: createId("rev"),
          revisionNumber: cur.publishedVersion + 1,
          publishedAt: now,
          publishedBy: actorEmail,
          status: "PUBLISHED",
        };
        return {
          ...prev,
          stores: {
            ...prev.stores,
            [storeId]: {
              ...cur,
              displayName: target.displayName,
              bio: target.bio,
              avatarUrl: target.avatarUrl,
              coverUrl: target.coverUrl,
              template: target.template,
              themePalette: target.themePalette,
              themeMode: target.themeMode,
              buttonShape: target.buttonShape,
              hideBranding: target.hideBranding,
              socialLinks: { ...target.socialLinks },
              blocks: target.blocks.map((b) => ({ ...b })),
              publishedSnapshot: restoredSnapshot,
              revisions: [
                restoredSnapshot,
                ...cur.revisions.map((r) => ({ ...r, status: "ARCHIVED" as const })),
              ].slice(0, 20),
              publishedVersion: restoredSnapshot.revisionNumber,
              hasUnpublishedChanges: false,
              status: "LIVE",
              updatedAt: now,
            },
          },
        };
      });
    },
    [commit]
  );

  const upsertOffer = useCallback(
    (offer: StudioOffer, alsoSyncBlock = true) => {
      const now = new Date().toISOString();
      unmarkOfferDeleted(offer.id);
      commit((prev) => {
        const exists = prev.offers.some((o) => o.id === offer.id);
        const nextOffer: StudioOffer = {
          ...offer,
          priceVersion: exists ? offer.priceVersion + 1 : 1,
          updatedAt: now,
        };
        const offers = exists
          ? prev.offers.map((o) => (o.id === offer.id ? nextOffer : o))
          : [nextOffer, ...prev.offers];

        const curStore = prev.stores[offer.storeId];
        if (!curStore || !alsoSyncBlock) {
          return { ...prev, offers };
        }
        const priceLabel =
          nextOffer.priceMinor === 0
            ? "Free"
            : `₹${(nextOffer.priceMinor / 100).toLocaleString("en-IN", { maximumFractionDigits: nextOffer.priceMinor % 100 === 0 ? 0 : 2 })}`;

        const hasBlock = curStore.blocks.some((b) => b.offerId === nextOffer.id);
        const nextBlocks = hasBlock
          ? curStore.blocks.map((b) =>
              b.offerId === nextOffer.id
                ? {
                    ...b,
                    title: nextOffer.title,
                    subtitle: priceLabel,
                    thumbnailUrl: nextOffer.coverUrl ?? b.thumbnailUrl,
                  }
                : b
            )
          : [
              ...curStore.blocks,
              {
                id: createId("blk"),
                type: "OFFER" as const,
                title: nextOffer.title,
                subtitle: priceLabel,
                offerId: nextOffer.id,
                thumbnailUrl: nextOffer.coverUrl,
                displayOrder: curStore.blocks.length,
                isVisible: true,
              },
            ];

        return {
          ...prev,
          offers,
          stores: {
            ...prev.stores,
            [offer.storeId]: {
              ...curStore,
              blocks: nextBlocks,
              draftVersion: curStore.draftVersion + 1,
              hasUnpublishedChanges: true,
              updatedAt: now,
            },
          },
        };
      }, true);
    },
    [commit]
  );

  const recordSandboxOrder = useCallback(
    (input: {
      storeId: string;
      buyerEmail: string;
      buyerName: string;
      offer: StudioOffer;
      addOnOffer?: StudioOffer;
      discountMinor?: number;
      couponCode?: string;
      attributionSource?: string;
      slotStart?: string;
      slotEnd?: string;
      buyerTimezone?: string;
      marketingOptIn: boolean;
    }): { order: StudioOrder; entitlement: StudioEntitlement } => {
      const store = studio.stores[input.storeId];
      const sub = studio.subscriptions[store?.ownerEmail.toLowerCase() ?? ""];
      const plan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", studio.planVersions);
      const itemsSubtotal =
        input.offer.priceMinor + (input.addOnOffer ? input.addOnOffer.priceMinor : 0);
      const breakdown = calculateStudioOrderBreakdown({
        itemsSubtotalMinor: itemsSubtotal,
        discountMinor: input.discountMinor ?? 0,
        platformFeeBps: plan.platformFeeBps,
        purpose: "STORE_ORDER",
      });
      const now = new Date().toISOString();
      const orderId = createId("ord");
      const order: StudioOrder = {
        id: orderId,
        orderNumber: `DGP-${Math.floor(100000 + Math.random() * 899999)}`,
        storeId: input.storeId,
        sellerHandle: store?.handle ?? "store",
        purpose: "STORE_ORDER",
        idempotencyKey: `sbx-${orderId}`,
        buyerEmail: input.buyerEmail.trim().toLowerCase(),
        buyerName: input.buyerName.trim() || input.buyerEmail.split("@")[0],
        currency: input.offer.currency,
        subtotalMinor: breakdown.subtotalMinor,
        discountMinor: breakdown.discountMinor,
        taxMinor: breakdown.taxMinor,
        feeBasisMinor: breakdown.feeBasisMinor,
        platformFeeBps: breakdown.platformFeeBps,
        platformFeeMinor: breakdown.platformFeeMinor,
        providerFeeMinor: breakdown.providerFeeMinor,
        sellerNetMinor: breakdown.sellerNetMinor,
        totalPayableMinor: breakdown.totalPayableMinor,
        couponCode: input.couponCode,
        planCodeSnapshot: plan.code,
        planVersionSnapshot: plan.version,
        status: "SUCCEEDED",
        attributionSource: input.attributionSource || "bio",
        items: [
          {
            offerId: input.offer.id,
            slug: input.offer.slug,
            title: input.offer.title,
            type: input.offer.type,
            priceMinor: input.offer.priceMinor,
            priceVersion: input.offer.priceVersion,
            isAddOn: false,
          },
          ...(input.addOnOffer
            ? [
                {
                  offerId: input.addOnOffer.id,
                  slug: input.addOnOffer.slug,
                  title: input.addOnOffer.title,
                  type: input.addOnOffer.type,
                  priceMinor: input.addOnOffer.priceMinor,
                  priceVersion: input.addOnOffer.priceVersion,
                  isAddOn: true,
                },
              ]
            : []),
        ],
        slotStart: input.slotStart,
        slotEnd: input.slotEnd,
        buyerTimezone: input.buyerTimezone,
        marketingOptIn: input.marketingOptIn,
        paidAt: now,
        createdAt: now,
      };
      const entitlement: StudioEntitlement = {
        id: createId("ent"),
        orderId,
        storeId: input.storeId,
        offerId: input.offer.id,
        offerTitle: input.offer.title,
        offerType: input.offer.type,
        sellerHandle: store?.handle ?? "store",
        sellerName: store?.displayName ?? "Creator",
        buyerEmail: order.buyerEmail,
        status: "ACTIVE",
        downloadCount: 0,
        completedLessonIds: [],
        bookingSlot:
          input.slotStart && input.slotEnd
            ? {
                start: input.slotStart,
                end: input.slotEnd,
                timezone: input.buyerTimezone || "Asia/Kolkata",
                meetingUrl: input.offer.booking?.meetingUrl,
              }
            : undefined,
        grantedAt: now,
      };

      commit((prev) => {
        const contactKey = order.buyerEmail;
        const existingContact = prev.contacts.find(
          (c) => c.storeId === input.storeId && c.email.toLowerCase() === contactKey
        );
        const contacts = existingContact
          ? prev.contacts.map((c) =>
              c.id === existingContact.id
                ? {
                    ...c,
                    ordersCount: c.ordersCount + 1,
                    totalSpentMinor: c.totalSpentMinor + order.totalPayableMinor,
                    marketingConsent: c.marketingConsent || order.marketingOptIn,
                  }
                : c
            )
          : [
              {
                id: createId("cnt"),
                storeId: input.storeId,
                email: order.buyerEmail,
                name: order.buyerName,
                source: order.totalPayableMinor === 0 ? ("LEAD_MAGNET" as const) : ("BUYER" as const),
                tags: [input.offer.slug],
                totalSpentMinor: order.totalPayableMinor,
                ordersCount: 1,
                marketingConsent: order.marketingOptIn,
                consentEvidence: order.marketingOptIn
                  ? `Opted in during checkout for ${input.offer.title}`
                  : undefined,
                unsubscribed: false,
                createdAt: now,
              },
              ...prev.contacts,
            ];

        const ledger = [
          {
            id: createId("ldg"),
            orderId,
            storeId: input.storeId,
            entryType: "GROSS_CREDIT" as const,
            amountMinor: order.totalPayableMinor,
            currency: order.currency,
            description: `Sandbox order ${order.orderNumber} (${input.offer.title})`,
            createdAt: now,
          },
          ...(order.platformFeeMinor > 0
            ? [
                {
                  id: createId("ldg"),
                  orderId,
                  storeId: input.storeId,
                  entryType: "PLATFORM_FEE" as const,
                  amountMinor: order.platformFeeMinor,
                  currency: order.currency,
                  description: `Platform fee ${(order.platformFeeBps / 100).toFixed(1)}% (${order.planCodeSnapshot})`,
                  createdAt: now,
                },
              ]
            : []),
          {
            id: createId("ldg"),
            orderId,
            storeId: input.storeId,
            entryType: "SELLER_NET" as const,
            amountMinor: order.sellerNetMinor,
            currency: order.currency,
            description: `Seller proceeds for ${order.orderNumber}`,
            createdAt: now,
          },
          ...prev.ledgerEntries,
        ];

        return {
          ...prev,
          orders: [order, ...prev.orders],
          entitlements: [entitlement, ...prev.entitlements],
          ledgerEntries: ledger,
          contacts,
          offers: prev.offers.map((o) =>
            o.id === input.offer.id ? { ...o, salesCount: o.salesCount + 1 } : o
          ),
          coupons: input.couponCode
            ? prev.coupons.map((c) => {
                const matchesStore =
                  c.storeId === input.storeId ||
                  c.storeId === "GLOBAL" ||
                  c.storeId === "ALL";
                if (!matchesStore || c.code.toUpperCase() !== input.couponCode!.toUpperCase()) {
                  return c;
                }
                return {
                  ...c,
                  redeemedCount: (c.redeemedCount || 0) + 1,
                  updatedAt: now,
                };
              })
            : prev.coupons,
          outboxJobs: [
            {
              id: createId("job"),
              jobType: "GRANT_ENTITLEMENT" as const,
              businessKey: `grant:${orderId}:${input.offer.id}`,
              orderId,
              status: "COMPLETED" as const,
              attempts: 1,
              createdAt: now,
            },
            {
              id: createId("job"),
              jobType: "SEND_RECEIPT_EMAIL" as const,
              businessKey: `receipt:${orderId}`,
              orderId,
              status: "PENDING" as const,
              attempts: 0,
              createdAt: now,
            },
            ...prev.outboxJobs,
          ],
          analyticsEvents: [
            {
              id: createId("evt"),
              storeId: input.storeId,
              eventType: "ORDER_CAPTURED" as const,
              offerId: input.offer.id,
              visitorId: order.buyerEmail,
              source: order.attributionSource,
              createdAt: now,
            },
            ...prev.analyticsEvents,
          ].slice(0, 500),
        };
      });

      return { order, entitlement };
    },
    [studio.stores, studio.subscriptions, studio.planVersions, commit]
  );

  const toggleLessonComplete = useCallback(
    (entitlementId: string, lessonId: string) => {
      commit((prev) => ({
        ...prev,
        entitlements: prev.entitlements.map((e) => {
          if (e.id !== entitlementId) return e;
          const exists = e.completedLessonIds.includes(lessonId);
          return {
            ...e,
            completedLessonIds: exists
              ? e.completedLessonIds.filter((id) => id !== lessonId)
              : [...e.completedLessonIds, lessonId],
          };
        }),
      }));
    },
    [commit]
  );

  const upsertAutomation = useCallback(
    (rule: StudioAutomationRule) => {
      commit((prev) => {
        const exists = prev.automations.some((a) => a.id === rule.id);
        return {
          ...prev,
          automations: exists
            ? prev.automations.map((a) => (a.id === rule.id ? rule : a))
            : [rule, ...prev.automations],
        };
      });
    },
    [commit]
  );

  const upsertCoupon = useCallback(
    (coupon: StudioCoupon) => {
      const now = new Date().toISOString();
      unmarkCouponDeleted(coupon.id);
      const stamped: StudioCoupon = {
        ...coupon,
        code: coupon.code.trim().toUpperCase(),
        updatedAt: now,
      };
      commit((prev) => {
        const exists = prev.coupons.some((c) => c.id === stamped.id);
        return {
          ...prev,
          coupons: exists
            ? prev.coupons.map((c) => (c.id === stamped.id ? stamped : c))
            : [stamped, ...prev.coupons],
        };
      }, true);
    },
    [commit]
  );

  const deleteCoupon = useCallback(
    (couponId: string) => {
      markCouponDeleted(couponId);
      commit((prev) => ({
        ...prev,
        coupons: prev.coupons.filter((c) => c.id !== couponId),
      }), true);
    },
    [commit]
  );

  const toggleCouponActive = useCallback(
    (couponId: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        coupons: prev.coupons.map((c) =>
          c.id === couponId ? { ...c, isActive: !c.isActive, updatedAt: now } : c
        ),
      }), true);
    },
    [commit]
  );

  const incrementCouponRedemption = useCallback(
    (couponId?: string, couponCode?: string) => {
      if (!couponId && !couponCode) return;
      const now = new Date().toISOString();
      const targetCode = couponCode?.trim().toUpperCase();
      commit((prev) => ({
        ...prev,
        coupons: prev.coupons.map((c) => {
          const match = couponId
            ? c.id === couponId
            : Boolean(targetCode && c.code.trim().toUpperCase() === targetCode);
          if (!match) return c;
          return {
            ...c,
            redeemedCount: (c.redeemedCount || 0) + 1,
            updatedAt: now,
          };
        }),
      }), true);
    },
    [commit]
  );

  const switchStudioPlan = useCallback(
    (ownerEmail: string, planCode: StudioPlanCode, interval: StudioBillingInterval = "MONTHLY") => {
      const now = new Date();
      const end = new Date(now.getTime() + (interval === "ANNUAL" ? 365 : 30) * 86400_000);
      commit((prev) => {
        const plan = resolveActiveStudioPlan(planCode, prev.planVersions);
        const key = ownerEmail.trim().toLowerCase();
        return {
          ...prev,
          subscriptions: {
            ...prev.subscriptions,
            [key]: {
              ownerEmail: key,
              planCode: plan.code,
              planVersion: plan.version,
              interval,
              status: "ACTIVE",
              currentPeriodStart: now.toISOString(),
              currentPeriodEnd: end.toISOString(),
              cancelAtPeriodEnd: false,
              coveredStoreIds: Object.values(prev.stores)
                .filter((s) => s.ownerEmail.toLowerCase() === key)
                .map((s) => s.id),
            },
          },
          auditEvents: [
            {
              id: createId("aud"),
              actorEmail: key,
              action: "STUDIO_PLAN_CHANGED",
              targetType: "SUBSCRIPTION",
              targetId: key,
              reason: `Switched to ${plan.name} v${plan.version} (${interval})`,
              createdAt: now.toISOString(),
            },
            ...prev.auditEvents,
          ].slice(0, 100),
        };
      });
    },
    [commit]
  );

  const addPlanVersion = useCallback(
    (plan: StudioPlanVersionDef, actorEmail: string) => {
      commit((prev) => ({
        ...prev,
        planVersions: [plan, ...prev.planVersions],
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: "PLAN_VERSION_CREATED",
            targetType: "PLAN",
            targetId: `${plan.code}-v${plan.version}`,
            reason: `Fee ${(plan.platformFeeBps / 100).toFixed(2)}%`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const toggleFlag = useCallback(
    (key: keyof StudioState["flags"], actorEmail: string) => {
      commit((prev) => ({
        ...prev,
        flags: { ...prev.flags, [key]: !prev.flags[key] },
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: "FLAG_TOGGLED",
            targetType: "FLAG",
            targetId: key,
            reason: `Set to ${!prev.flags[key]}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const addTeamGrant = useCallback(
    (grant: StudioTeamGrant) => {
      commit((prev) => ({
        ...prev,
        teamGrants: [grant, ...prev.teamGrants],
      }));
    },
    [commit]
  );

  const revokeTeamGrant = useCallback(
    (grantId: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        teamGrants: prev.teamGrants.map((g) => (g.id === grantId ? { ...g, revokedAt: now } : g)),
      }));
    },
    [commit]
  );

  const trackEvent = useCallback(
    (storeId: string, eventType: "PAGE_VIEW" | "OFFER_CLICK" | "CHECKOUT_START", offerId?: string, source = "bio") => {
      if (typeof window === "undefined") return;
      const visitorKey = "degepe_visitor_id";
      let visitorId = window.sessionStorage.getItem(visitorKey);
      if (!visitorId) {
        visitorId = `v-${Math.random().toString(36).slice(2, 10)}`;
        window.sessionStorage.setItem(visitorKey, visitorId);
      }
      // Update local state silently without triggering admin DB sync toast on public storefront views
      setStudio((prev) => ({
        ...prev,
        analyticsEvents: [
          {
            id: createId("evt"),
            storeId,
            eventType,
            offerId,
            visitorId: visitorId!,
            source,
            createdAt: new Date().toISOString(),
          },
          ...prev.analyticsEvents,
        ].slice(0, 500),
      }));
    },
    []
  );

  const deleteOffer = useCallback(
    (offerId: string, actorEmail = "creator@degepe.com") => {
      const now = new Date().toISOString();
      markOfferDeleted(offerId);
      commit((prev) => {
        const target = prev.offers.find((o) => o.id === offerId);
        const nextStores = { ...prev.stores };
        if (target && nextStores[target.storeId]) {
          const st = nextStores[target.storeId];
          nextStores[target.storeId] = {
            ...st,
            blocks: st.blocks.filter((b) => b.offerId !== offerId),
            hasUnpublishedChanges: true,
            updatedAt: now,
          };
        }
        return {
          ...prev,
          offers: prev.offers.filter((o) => o.id !== offerId),
          stores: nextStores,
          auditEvents: [
            {
              id: createId("aud"),
              actorEmail,
              action: "OFFER_DELETED",
              targetType: "OFFER",
              targetId: offerId,
              reason: target?.title,
              createdAt: now,
            },
            ...prev.auditEvents,
          ].slice(0, 100),
        };
      }, true);
    },
    [commit]
  );

  const duplicateOffer = useCallback(
    (offerId: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const src = prev.offers.find((o) => o.id === offerId);
        if (!src) return prev;
        const copy: StudioOffer = {
          ...src,
          id: createId("offer"),
          slug: `${src.slug}-copy-${Math.random().toString(36).slice(2, 5)}`,
          title: `${src.title} (Copy)`,
          status: "DRAFT",
          salesCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        return { ...prev, offers: [copy, ...prev.offers] };
      });
    },
    [commit]
  );

  const setOfferStatus = useCallback(
    (offerId: string, status: StudioOfferStatus, actorEmail = "admin@degepe.com", adminApproved?: boolean) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offerId
            ? {
                ...o,
                status,
                adminApproved: adminApproved !== undefined ? adminApproved : o.adminApproved,
                updatedAt: now,
              }
            : o
        ),
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: `OFFER_${status}`,
            targetType: "OFFER",
            targetId: offerId,
            createdAt: now,
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const setStoreStatus = useCallback(
    (storeId: string, status: StudioStoreStatus, actorEmail = "admin@degepe.com") => {
      const now = new Date().toISOString();
      commit((prev) => {
        const cur = prev.stores[storeId];
        if (!cur) return prev;
        return {
          ...prev,
          stores: { ...prev.stores, [storeId]: { ...cur, status, updatedAt: now } },
          auditEvents: [
            {
              id: createId("aud"),
              actorEmail,
              action: `STORE_${status}`,
              targetType: "STORE",
              targetId: storeId,
              createdAt: now,
            },
            ...prev.auditEvents,
          ].slice(0, 100),
        };
      });
    },
    [commit]
  );

  const updateAutomationConfig = useCallback(
    (patch: Partial<StudioAutomationConfig>, actorEmail = "admin@degepe.com") => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        automationConfig: {
          autoApproveOffers: true,
          autoFulfillDownloads: true,
          autoQueueReceiptEmails: true,
          autoCaptureLeads: true,
          autoRunAutoDmMatcher: true,
          autoAcceptPaymentLinks: true,
          ...(prev.automationConfig ?? {}),
          ...patch,
          lastAutomationRunAt: now,
        },
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: "AUTOMATION_CONFIG_UPDATED",
            targetType: "SYSTEM",
            targetId: "automationConfig",
            reason: Object.keys(patch).join(", "),
            createdAt: now,
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const processPendingOutboxJobs = useCallback(
    (actorEmail = "admin@degepe.com") => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        outboxJobs: prev.outboxJobs.map((j) =>
          j.status === "PENDING" ? { ...j, status: "COMPLETED" as const, attempts: j.attempts + 1 } : j
        ),
        automationConfig: {
          autoApproveOffers: true,
          autoFulfillDownloads: true,
          autoQueueReceiptEmails: true,
          autoCaptureLeads: true,
          autoRunAutoDmMatcher: true,
          autoAcceptPaymentLinks: true,
          ...(prev.automationConfig ?? {}),
          lastAutomationRunAt: now,
        },
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: "OUTBOX_QUEUE_PROCESSED",
            targetType: "QUEUE",
            targetId: "outbox",
            createdAt: now,
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const trackReferralEvent = useCallback(
    (input: {
      code: string;
      type: "IMPRESSION" | "CLICK" | "SIGNUP" | "CONVERSION";
      source?: string;
      actorEmail?: string;
      amountMinor?: number;
      referrerName?: string;
      referrerEmail?: string;
    }) => {
      const now = new Date().toISOString();
      const normCode = input.code.trim().toLowerCase();
      commit((prev) => {
        const settings = prev.referralSettings ?? DEFAULT_REFERRAL_SETTINGS;
        if (!settings.enabled) return prev;
        const campaigns = [...(prev.referralCampaigns ?? [])];
        let idx = campaigns.findIndex((c) => c.code.toLowerCase() === normCode);
        if (idx === -1) {
          campaigns.unshift({
            id: createId("refc"),
            code: normCode,
            referrerHandle: normCode,
            referrerEmail: input.referrerEmail ?? `${normCode}@degepe.com`,
            referrerName: input.referrerName ?? normCode,
            impressions: 0,
            clicks: 0,
            uniqueClicks: 0,
            signups: 0,
            conversions: 0,
            revenueMinor: 0,
            earnedMinor: 0,
            pendingMinor: 0,
            paidMinor: 0,
            status: "ACTIVE",
            createdAt: now,
            updatedAt: now,
          });
          idx = 0;
        }
        const cur = campaigns[idx];
        if (cur.status !== "ACTIVE") return prev;
        if (
          settings.fraudBlockSelfReferral &&
          (input.type === "SIGNUP" || input.type === "CONVERSION") &&
          isSelfReferral(cur.referrerEmail, input.actorEmail)
        ) {
          return prev;
        }

        let commissionMinor = 0;
        let next = { ...cur, updatedAt: now };
        if (input.type === "IMPRESSION") next.impressions += 1;
        if (input.type === "CLICK") {
          next.clicks += 1;
          next.uniqueClicks += 1;
        }
        if (input.type === "SIGNUP") next.signups += 1;
        if (input.type === "CONVERSION") {
          const orderMinor = Math.max(0, Math.round(input.amountMinor ?? 49900));
          const calc = calculateReferralCommissionMinor(orderMinor, cur.conversions, settings);
          commissionMinor = calc.commissionMinor;
          next.conversions += 1;
          next.revenueMinor += orderMinor;
          next.earnedMinor += commissionMinor;
        }
        campaigns[idx] = next;

        return {
          ...prev,
          referralCampaigns: campaigns,
          referralEvents: [
            {
              id: createId("re"),
              code: normCode,
              type: input.type,
              source: input.source ?? "direct",
              actorHint: input.actorEmail,
              amountMinor: input.amountMinor,
              commissionMinor: commissionMinor || undefined,
              createdAt: now,
            },
            ...(prev.referralEvents ?? []),
          ].slice(0, 200),
        };
      });
    },
    [commit]
  );

  const updateReferralSettings = useCallback(
    (patch: Partial<ReferralProgramSettings>, actorEmail = "admin@degepe.com") => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        referralSettings: {
          ...(prev.referralSettings ?? DEFAULT_REFERRAL_SETTINGS),
          ...patch,
        },
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: "REFERRAL_SETTINGS_UPDATED",
            targetType: "REFERRAL",
            targetId: "global",
            reason: Object.keys(patch).join(", "),
            createdAt: now,
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const setReferralCampaignStatus = useCallback(
    (campaignId: string, status: "ACTIVE" | "PAUSED" | "SUSPENDED", actorEmail = "admin@degepe.com") => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        referralCampaigns: (prev.referralCampaigns ?? []).map((c) =>
          c.id === campaignId ? { ...c, status, updatedAt: now } : c
        ),
        auditEvents: [
          {
            id: createId("aud"),
            actorEmail,
            action: `REFERRAL_${status}`,
            targetType: "REFERRAL_CAMPAIGN",
            targetId: campaignId,
            createdAt: now,
          },
          ...prev.auditEvents,
        ].slice(0, 100),
      }));
    },
    [commit]
  );

  const requestReferralPayout = useCallback(
    (input: { campaignId: string; referrerHandle: string; referrerEmail: string; amountMinor: number; payoutDestination: string }) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        referralCampaigns: (prev.referralCampaigns ?? []).map((c) =>
          c.id === input.campaignId ? { ...c, pendingMinor: c.pendingMinor + input.amountMinor, updatedAt: now } : c
        ),
        referralPayouts: [
          {
            id: createId("rp"),
            campaignId: input.campaignId,
            referrerHandle: input.referrerHandle,
            referrerEmail: input.referrerEmail,
            amountMinor: input.amountMinor,
            payoutDestination: input.payoutDestination,
            status: "PENDING" as const,
            createdAt: now,
          },
          ...(prev.referralPayouts ?? []),
        ],
      }));
    },
    [commit]
  );

  const resolveReferralPayout = useCallback(
    (payoutId: string, status: "APPROVED" | "PAID" | "REJECTED", actorEmail = "admin@degepe.com", adminNote?: string) => {
      const now = new Date().toISOString();
      commit((prev) => {
        const target = (prev.referralPayouts ?? []).find((p) => p.id === payoutId);
        if (!target) return prev;
        const nextCampaigns = (prev.referralCampaigns ?? []).map((c) => {
          if (c.id !== target.campaignId) return c;
          if (status === "PAID" && target.status !== "PAID") {
            return {
              ...c,
              pendingMinor: Math.max(0, c.pendingMinor - target.amountMinor),
              paidMinor: c.paidMinor + target.amountMinor,
              updatedAt: now,
            };
          }
          if (status === "REJECTED" && target.status === "PENDING") {
            return {
              ...c,
              pendingMinor: Math.max(0, c.pendingMinor - target.amountMinor),
              updatedAt: now,
            };
          }
          return c;
        });
        return {
          ...prev,
          referralCampaigns: nextCampaigns,
          referralPayouts: (prev.referralPayouts ?? []).map((p) =>
            p.id === payoutId ? { ...p, status, adminNote: adminNote ?? p.adminNote, resolvedAt: now } : p
          ),
          auditEvents: [
            {
              id: createId("aud"),
              actorEmail,
              action: `REFERRAL_PAYOUT_${status}`,
              targetType: "REFERRAL_PAYOUT",
              targetId: payoutId,
              createdAt: now,
            },
            ...prev.auditEvents,
          ].slice(0, 100),
        };
      });
    },
    [commit]
  );

  return {
    studio,
    hydrated,
    saveStatus,
    retrySave,
    commit,
    createOrUpdateStore,
    saveBlocks,
    publishStore,
    unpublishStore,
    rollbackRevision,
    upsertOffer,
    deleteOffer,
    duplicateOffer,
    setOfferStatus,
    setStoreStatus,
    updateAutomationConfig,
    processPendingOutboxJobs,
    recordSandboxOrder,
    toggleLessonComplete,
    upsertAutomation,
    upsertCoupon,
    deleteCoupon,
    toggleCouponActive,
    incrementCouponRedemption,
    switchStudioPlan,
    addPlanVersion,
    toggleFlag,
    addTeamGrant,
    revokeTeamGrant,
    trackEvent,
    trackReferralEvent,
    updateReferralSettings,
    setReferralCampaignStatus,
    requestReferralPayout,
    resolveReferralPayout,
  };
}
