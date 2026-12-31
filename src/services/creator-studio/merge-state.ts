import type { StudioCoupon, StudioOffer, StudioState, StudioStore } from "./types";

export const DELETED_OFFERS_KEY = "degepe_studio_deleted_offer_ids_v1";
export const DELETED_COUPONS_KEY = "degepe_studio_deleted_coupon_ids_v1";
export const OFFERS_BACKUP_KEY = "degepe_studio_offers_backup_v1";
const MAX_TOMBSTONES = 500;

export function readDeletedCouponIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(DELETED_COUPONS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x): x is string => typeof x === "string" && x.length > 0));
  } catch {
    return new Set();
  }
}

export function markCouponDeleted(couponId: string): void {
  if (typeof window === "undefined" || !couponId) return;
  try {
    const ids = Array.from(readDeletedCouponIds());
    if (!ids.includes(couponId)) ids.unshift(couponId);
    window.localStorage.setItem(DELETED_COUPONS_KEY, JSON.stringify(ids.slice(0, MAX_TOMBSTONES)));
  } catch {
    // ignore storage errors
  }
}

export function unmarkCouponDeleted(couponId: string): void {
  if (typeof window === "undefined" || !couponId) return;
  try {
    const ids = readDeletedCouponIds();
    if (!ids.has(couponId)) return;
    ids.delete(couponId);
    window.localStorage.setItem(DELETED_COUPONS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export function readDeletedOfferIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(DELETED_OFFERS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x): x is string => typeof x === "string" && x.length > 0));
  } catch {
    return new Set();
  }
}

export function markOfferDeleted(offerId: string): void {
  if (typeof window === "undefined" || !offerId) return;
  try {
    const ids = Array.from(readDeletedOfferIds());
    if (!ids.includes(offerId)) {
      ids.unshift(offerId);
    }
    window.localStorage.setItem(DELETED_OFFERS_KEY, JSON.stringify(ids.slice(0, MAX_TOMBSTONES)));
  } catch {
    // ignore storage errors
  }
  try {
    const backup = readOffersBackup();
    const filtered = backup.filter((o) => o.id !== offerId);
    writeOffersBackup(filtered);
  } catch {
    // ignore storage errors
  }
}

export function unmarkOfferDeleted(offerId: string): void {
  if (typeof window === "undefined" || !offerId) return;
  try {
    const ids = readDeletedOfferIds();
    if (!ids.has(offerId)) return;
    ids.delete(offerId);
    window.localStorage.setItem(DELETED_OFFERS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export function readOffersBackup(): StudioOffer[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFERS_BACKUP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const deleted = readDeletedOfferIds();
    return (parsed as StudioOffer[]).filter(
      (o) => o && typeof o.id === "string" && !deleted.has(o.id)
    );
  } catch {
    return [];
  }
}

export function writeOffersBackup(offers: StudioOffer[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFERS_BACKUP_KEY, JSON.stringify(offers));
  } catch {
    // If full offers (with large base64 attachments) exceed localStorage quota,
    // save a lightweight backup without embedded dataUrls so offer metadata is never lost
    try {
      const compact = offers.map((o) => ({
        ...o,
        coverUrl: o.coverUrl && o.coverUrl.startsWith("data:") ? undefined : o.coverUrl,
        galleryUrls: (o.galleryUrls ?? []).filter((u) => !u.startsWith("data:")),
        uploadedFiles: (o.uploadedFiles ?? []).map((f) => ({
          ...f,
          dataUrl: f.dataUrl.length > 100_000 ? "" : f.dataUrl,
        })),
      }));
      window.localStorage.setItem(OFFERS_BACKUP_KEY, JSON.stringify(compact));
    } catch {
      // ignore
    }
  }
}

function parseTime(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Safely merges local and remote coupons by ID so creating, editing, toggling,
 * deleting, or redeeming coupons across tabs/devices never drops or reverts changes.
 */
export function mergeCoupons(
  localCoupons: StudioCoupon[] = [],
  remoteCoupons: StudioCoupon[] = [],
  deletedCouponIds: Set<string> = new Set()
): { mergedCoupons: StudioCoupon[]; changedFromRemote: boolean } {
  let changedFromRemote = false;
  const mergedMap = new Map<string, StudioCoupon>();

  for (const c of Array.isArray(remoteCoupons) ? remoteCoupons : []) {
    if (!c || !c.id) continue;
    if (deletedCouponIds.has(c.id)) {
      changedFromRemote = true;
      continue;
    }
    mergedMap.set(c.id, c);
  }

  for (const lCoupon of Array.isArray(localCoupons) ? localCoupons : []) {
    if (!lCoupon || !lCoupon.id || deletedCouponIds.has(lCoupon.id)) continue;
    const rCoupon = mergedMap.get(lCoupon.id);
    if (!rCoupon) {
      mergedMap.set(lCoupon.id, lCoupon);
      changedFromRemote = true;
      continue;
    }
    const lTime = parseTime(lCoupon.updatedAt);
    const rTime = parseTime(rCoupon.updatedAt);
    const maxRedeemed = Math.max(lCoupon.redeemedCount || 0, rCoupon.redeemedCount || 0);
    if (lTime > rTime) {
      mergedMap.set(lCoupon.id, { ...lCoupon, redeemedCount: maxRedeemed });
      changedFromRemote = true;
    } else if (lTime === rTime && JSON.stringify(lCoupon) !== JSON.stringify(rCoupon)) {
      // Same/missing timestamp: keep local edit if redeemedCount grew or fields differ
      mergedMap.set(lCoupon.id, { ...lCoupon, redeemedCount: maxRedeemed });
      changedFromRemote = true;
    } else if (maxRedeemed > (rCoupon.redeemedCount || 0)) {
      mergedMap.set(lCoupon.id, { ...rCoupon, redeemedCount: maxRedeemed });
      changedFromRemote = true;
    }
  }

  return {
    mergedCoupons: Array.from(mergedMap.values()),
    changedFromRemote,
  };
}

/**
 * Safely merges a local and remote StudioState so a stale server snapshot or
 * concurrent 409 write NEVER deletes newly created Digital Products, Courses, or Coupons.
 * Only offer/coupon IDs explicitly recorded in deleted tombstone sets are removed.
 */
export function mergeStudioStates(
  local: StudioState,
  remote: StudioState,
  deletedIds: Set<string> = new Set(),
  deletedCouponIds: Set<string> = new Set()
): { merged: StudioState; hasLocalOnlyChanges: boolean } {
  let hasLocalOnlyChanges = false;

  // 1. Merge stores (latest updatedAt wins per storeId)
  const mergedStores: Record<string, StudioStore> = { ...(remote.stores ?? {}) };
  for (const [storeId, localStore] of Object.entries(local.stores ?? {})) {
    const remoteStore = mergedStores[storeId];
    if (!remoteStore) {
      mergedStores[storeId] = localStore;
      hasLocalOnlyChanges = true;
      continue;
    }
    const localTime = parseTime(localStore.updatedAt);
    const remoteTime = parseTime(remoteStore.updatedAt);
    if (localTime > remoteTime || (localStore.draftVersion ?? 0) > (remoteStore.draftVersion ?? 0)) {
      mergedStores[storeId] = localStore;
      hasLocalOnlyChanges = true;
    }
  }

  // 2. Merge offers (union by id, excluding explicitly deleted tombstones)
  const remoteMap = new Map<string, StudioOffer>();
  for (const o of Array.isArray(remote.offers) ? remote.offers : []) {
    if (!o || !o.id || deletedIds.has(o.id)) continue;
    remoteMap.set(o.id, o);
  }

  const localMap = new Map<string, StudioOffer>();
  for (const o of Array.isArray(local.offers) ? local.offers : []) {
    if (!o || !o.id || deletedIds.has(o.id)) continue;
    localMap.set(o.id, o);
  }

  const mergedOffersMap = new Map<string, StudioOffer>();

  // First add all remote offers (unless deleted locally)
  for (const [id, rOffer] of remoteMap.entries()) {
    mergedOffersMap.set(id, rOffer);
  }
  if (Array.isArray(remote.offers) && remote.offers.some((o) => o && deletedIds.has(o.id))) {
    hasLocalOnlyChanges = true;
  }

  // Then merge local offers (newer wins, local-only offers are NEVER dropped!)
  for (const [id, lOffer] of localMap.entries()) {
    const rOffer = mergedOffersMap.get(id);
    if (!rOffer) {
      mergedOffersMap.set(id, lOffer);
      hasLocalOnlyChanges = true;
      continue;
    }
    const lTime = parseTime(lOffer.updatedAt);
    const rTime = parseTime(rOffer.updatedAt);
    const lVer = lOffer.priceVersion ?? 1;
    const rVer = rOffer.priceVersion ?? 1;
    if (lTime > rTime || (lTime === rTime && lVer > rVer)) {
      mergedOffersMap.set(id, lOffer);
      hasLocalOnlyChanges = true;
    }
  }

  const mergedOffers = Array.from(mergedOffersMap.values()).sort(
    (a, b) => parseTime(b.updatedAt || b.createdAt) - parseTime(a.updatedAt || a.createdAt)
  );

  const { mergedCoupons, changedFromRemote: couponsChanged } = mergeCoupons(
    local.coupons,
    remote.coupons,
    deletedCouponIds
  );
  if (couponsChanged) hasLocalOnlyChanges = true;

  // Use remote as base for everything else, keeping properly merged stores, offers, and coupons
  const merged: StudioState = {
    ...remote,
    stores: mergedStores,
    offers: mergedOffers,
    coupons: mergedCoupons,
    schemaVersion: Math.max(local.schemaVersion ?? 3, remote.schemaVersion ?? 3),
  };

  return { merged, hasLocalOnlyChanges };
}
