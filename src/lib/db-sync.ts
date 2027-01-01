"use client";

import {
  mergeStudioStates,
  readDeletedCouponIds,
  readDeletedOfferIds,
  readOffersBackup,
  writeOffersBackup,
} from "@/services/creator-studio/merge-state";
import type { StudioState } from "@/services/creator-studio/types";

export type DbSyncStatus = "idle" | "syncing" | "saved" | "offline" | "auth_required";

const STATE_EVENT_MAP: Record<string, string> = {
  crestrank_demo_state_v5: "crestrank-state-updated",
  crestrank_platform_v1: "crestrank:platform-sync",
  degepe_ecosystem_v1: "crestrank-ecosystem-updated",
  crestrank_engagement_v4: "crestrank-engagement-updated",
  degepe_account_profiles_v1: "crestrank-auth-updated",
  crestrank_theme_config_v1: "crestrank-theme-updated",
  degepe_creator_studio_v1: "degepe:creator-studio-updated",
  degepe_promo_popups_v1: "degepe:promo-popups-updated",
  degepe_gallery_v1: "degepe:gallery-updated",
  degepe_community_v1: "degepe:community-updated",
  degepe_site_background_v1: "degepe:site-background-updated",
};

const SYNCED_KEYS = Object.keys(STATE_EVENT_MAP);
const SYNC_STATUS_EVENT = "degepe:db-sync-status";
const PENDING_QUEUE_STORAGE_KEY = "degepe_pending_sync_v1";
const VERSIONS_STORAGE_KEY = "degepe_state_versions_v1";
const FRESH_SLATE_MARKER_KEY = "degepe_fresh_slate_epoch";
const FRESH_SLATE_EPOCH = "fresh_slate_2026_12_27_v2";
const STALE_DUMMY_KEYS = [
  "crestrank_demo_state_v5",
  "crestrank_engagement_v4",
  "crestrank_platform_v1",
  "degepe_ecosystem_v1",
  PENDING_QUEUE_STORAGE_KEY,
  VERSIONS_STORAGE_KEY,
] as const;

let isApplyingRemote = false;
let currentStatus: DbSyncStatus = "idle";
let lastSavedAt: string | null = null;
let lastError: string | null = null;
let hydrateInFlight: Promise<boolean> | null = null;
let pollInFlight = false;
let lastHydratedAtMs = 0;
const HYDRATE_THROTTLE_MS = 20_000;

const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingPayloads = new Map<string, unknown>();
const remoteVersions = new Map<string, number>();

function isEmptyObject(val: unknown): boolean {
  return (
    val !== null &&
    typeof val === "object" &&
    !Array.isArray(val) &&
    Object.keys(val as Record<string, unknown>).length === 0
  );
}

function loadPersistedQueue() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(PENDING_QUEUE_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    for (const [k, v] of Object.entries(saved)) {
      if (k in STATE_EVENT_MAP && v !== undefined && !isEmptyObject(v)) {
        pendingPayloads.set(k, v);
      }
    }
  } catch {
    // ignore corrupt queue
  }
}

function persistQueue() {
  if (typeof window === "undefined") return;
  try {
    if (pendingPayloads.size === 0) {
      window.localStorage.removeItem(PENDING_QUEUE_STORAGE_KEY);
      return;
    }
    const obj: Record<string, unknown> = {};
    for (const [k, v] of pendingPayloads.entries()) {
      obj[k] = v;
    }
    const serialized = JSON.stringify(obj);
    // Avoid doubling localStorage quota pressure for multi-MB snapshots; keep in memory queue instead
    if (serialized.length > 1_500_000) {
      window.localStorage.removeItem(PENDING_QUEUE_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(PENDING_QUEUE_STORAGE_KEY, serialized);
  } catch {
    // Keep queue in memory if localStorage is full so DB sync still retries cleanly
  }
}

function loadPersistedVersions() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(VERSIONS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, number>;
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v)) remoteVersions.set(k, v);
    }
  } catch {
    // ignore
  }
}

function persistVersions() {
  if (typeof window === "undefined") return;
  try {
    const obj: Record<string, number> = {};
    for (const [k, v] of remoteVersions.entries()) {
      obj[k] = v;
    }
    window.localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

/**
 * One-time automatic browser cache reset after clearing dummy seed data on the server.
 * Preserves login session, cookies, account profiles, and theme preferences.
 */
export function ensureFreshSlateCacheReset(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(FRESH_SLATE_MARKER_KEY) === FRESH_SLATE_EPOCH) {
      return false;
    }
    for (const timer of pendingTimers.values()) {
      clearTimeout(timer);
    }
    pendingTimers.clear();
    pendingPayloads.clear();
    remoteVersions.clear();

    for (const k of STALE_DUMMY_KEYS) {
      window.localStorage.removeItem(k);
    }
    window.localStorage.setItem(FRESH_SLATE_MARKER_KEY, FRESH_SLATE_EPOCH);

    for (const key of [
      "crestrank_demo_state_v5",
      "crestrank_engagement_v4",
      "crestrank_platform_v1",
      "degepe_ecosystem_v1",
    ]) {
      const evtName = STATE_EVENT_MAP[key];
      if (evtName) window.dispatchEvent(new CustomEvent(evtName));
    }
    return true;
  } catch {
    return false;
  }
}

if (typeof window !== "undefined") {
  ensureFreshSlateCacheReset();
  loadPersistedQueue();
  loadPersistedVersions();
}

function emitStatus(status: DbSyncStatus, error?: string | null, key?: string | null) {
  currentStatus = status;
  if (status === "saved") {
    lastSavedAt = new Date().toISOString();
    lastError = null;
  } else if (error !== undefined) {
    lastError = error;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SYNC_STATUS_EVENT, {
        detail: {
          status: currentStatus,
          lastSavedAt,
          lastError,
          key: key ?? null,
          pendingCount: pendingPayloads.size,
        },
      })
    );
  }
}

export function getDbSyncStatus() {
  return {
    status: currentStatus,
    lastSavedAt,
    lastError,
    pendingCount: pendingPayloads.size,
  };
}

function applyRemoteSnapshot(key: string, value: unknown, version?: number) {
  if (typeof window === "undefined" || isEmptyObject(value)) return false;
  if (typeof version === "number" && Number.isFinite(version)) {
    remoteVersions.set(key, version);
    persistVersions();
  }

  let nextValue: unknown = value;
  let shouldPushMergedBack = false;

  // Never let a stale remote snapshot delete locally created Digital Products or Courses
  if (key === "degepe_creator_studio_v1") {
    try {
      const deletedIds = readDeletedOfferIds();
      const deletedCouponIds = readDeletedCouponIds();
      const rawLocal = window.localStorage.getItem(key);
      const remoteState = value as StudioState;
      if (rawLocal) {
        const localState = JSON.parse(rawLocal) as StudioState;
        const { merged, hasLocalOnlyChanges } = mergeStudioStates(
          localState,
          remoteState,
          deletedIds,
          deletedCouponIds
        );
        nextValue = merged;
        shouldPushMergedBack = hasLocalOnlyChanges;
        writeOffersBackup(merged.offers);
      } else {
        const backupOffers = readOffersBackup();
        if (backupOffers.length > 0) {
          const fakeLocal: StudioState = { ...remoteState, offers: backupOffers };
          const { merged, hasLocalOnlyChanges } = mergeStudioStates(
            fakeLocal,
            remoteState,
            deletedIds,
            deletedCouponIds
          );
          nextValue = merged;
          shouldPushMergedBack = hasLocalOnlyChanges;
        }
        writeOffersBackup((nextValue as StudioState).offers ?? []);
      }
    } catch {
      // fall through to standard apply
    }
  }

  const nextStr = JSON.stringify(nextValue);
  const localStr = window.localStorage.getItem(key);
  if (localStr !== nextStr) {
    isApplyingRemote = true;
    try {
      window.localStorage.setItem(key, nextStr);
      window.dispatchEvent(new CustomEvent(STATE_EVENT_MAP[key]));
    } catch {
      // ignore quota error
    } finally {
      isApplyingRemote = false;
    }
  }

  if (shouldPushMergedBack) {
    scheduleDbSync(key, nextValue);
  }
  return localStr !== nextStr;
}

async function pushKeyToMySql(key: string, value: unknown, retryCount = 0): Promise<boolean> {
  if (typeof window === "undefined" || isEmptyObject(value)) return false;

  // Keep payload queued until server confirms persistence (never silently lose edits!)
  pendingPayloads.set(key, value);
  persistQueue();
  emitStatus("syncing", undefined, key);

  try {
    const expectedVersion = remoteVersions.get(key);
    const res = await fetch("/api/v1/state", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value, expectedVersion }),
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      emitStatus(
        "auth_required",
        res.status === 401
          ? "Please sign in again to save changes permanently to the database."
          : "Admin permission required to save this change.",
        key
      );
      return false;
    }

    if (res.status === 409) {
      const data = (await res.json().catch(() => ({}))) as {
        version?: number;
        currentValue?: unknown;
      };
      if (typeof data.version === "number" && Number.isFinite(data.version)) {
        remoteVersions.set(key, data.version);
        persistVersions();
      }
      // For Creator Studio, automatically merge & retry so products/courses are NEVER lost!
      if (key === "degepe_creator_studio_v1" && data.currentValue && retryCount < 2) {
        const deletedIds = readDeletedOfferIds();
        const deletedCouponIds = readDeletedCouponIds();
        const { merged } = mergeStudioStates(
          value as StudioState,
          data.currentValue as StudioState,
          deletedIds,
          deletedCouponIds
        );
        try {
          writeOffersBackup(merged.offers);
          window.localStorage.setItem(key, JSON.stringify(merged));
          window.dispatchEvent(new CustomEvent(STATE_EVENT_MAP[key]));
        } catch {
          // ignore
        }
        return pushKeyToMySql(key, merged, retryCount + 1);
      }
      // Keep the user's latest edit queued instead of silently wiping it out!
      emitStatus(
        "offline",
        "Another tab/device updated this record. Click Retry to save your latest changes.",
        key
      );
      return false;
    }

    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      emitStatus("offline", data.error ?? `HTTP ${res.status} — change queued to retry`, key);
      return false;
    }

    const data = (await res.json().catch(() => ({}))) as { version?: number };
    if (typeof data.version === "number") {
      remoteVersions.set(key, data.version);
      persistVersions();
    }

    // Only remove from queue if no newer edit arrived while this request was in flight
    if (pendingPayloads.get(key) === value) {
      pendingPayloads.delete(key);
      persistQueue();
    }
    emitStatus("saved", null, key);
    return true;
  } catch (err) {
    emitStatus(
      "offline",
      err instanceof Error ? `${err.message} — queued to retry` : "Offline — queued to retry",
      key
    );
    return false;
  }
}

/**
 * Schedules a debounced save of a store key directly into Hostinger MySQL.
 * Persists in a retry queue until the server confirms saved.
 */
export function scheduleDbSync(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  if (isApplyingRemote) return;
  if (!(key in STATE_EVENT_MAP)) return;
  if (isEmptyObject(value)) return;

  pendingPayloads.set(key, value);
  persistQueue();

  const existing = pendingTimers.get(key);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    pendingTimers.delete(key);
    const payload = pendingPayloads.get(key);
    if (payload !== undefined) {
      void pushKeyToMySql(key, payload);
    }
  }, 200);

  pendingTimers.set(key, timer);
}

/**
 * Flushes all queued local updates immediately (on login, focus, reconnect, pagehide).
 */
export function flushPendingDbSyncs() {
  if (typeof window === "undefined") return;
  for (const [key, timer] of pendingTimers.entries()) {
    clearTimeout(timer);
    pendingTimers.delete(key);
  }
  for (const [key, payload] of pendingPayloads.entries()) {
    if (payload !== undefined) {
      void pushKeyToMySql(key, payload);
    }
  }
}

/**
 * Pulls only changed state keys from Hostinger MySQL (using a tiny ~250B meta check first)
 * so page loads and tab switches are fast instead of downloading multi-MB snapshots every time.
 * Never overwrites keys that have unsaved local updates in the retry queue.
 */
export async function hydrateAllStatesFromDb(options?: { force?: boolean }): Promise<boolean> {
  if (typeof window === "undefined") return false;
  ensureFreshSlateCacheReset();
  if (hydrateInFlight) return hydrateInFlight;

  const now = Date.now();
  if (!options?.force && remoteVersions.size > 0 && now - lastHydratedAtMs < HYDRATE_THROTTLE_MS) {
    return true;
  }

  hydrateInFlight = (async () => {
    try {
      // Fast delta check when we already have cached local versions
      let keysToFetch: string[] | null = null;
      if (!options?.force && remoteVersions.size > 0) {
        try {
          const metaRes = await fetch("/api/v1/state?meta=1", {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          });
          if (metaRes.ok) {
            const metaData = (await metaRes.json()) as {
              connected?: boolean;
              versions?: Record<string, { version: number; updatedAt: string }>;
            };
            if (!metaData.connected) {
              emitStatus("offline", "MySQL not configured");
              lastHydratedAtMs = Date.now();
              return false;
            }
            const versions = metaData.versions ?? {};
            const changed: string[] = [];
            for (const key of SYNCED_KEYS) {
              if (pendingPayloads.has(key) || pendingTimers.has(key)) continue;
              const remoteVer = versions[key]?.version;
              const hasLocal = Boolean(window.localStorage.getItem(key));
              const localVer = remoteVersions.get(key) ?? 0;
              if (remoteVer !== undefined && (!hasLocal || remoteVer > localVer)) {
                changed.push(key);
              }
            }
            if (changed.length === 0) {
              lastHydratedAtMs = Date.now();
              if (pendingPayloads.size > 0) {
                flushPendingDbSyncs();
              } else {
                emitStatus("saved");
              }
              return true;
            }
            keysToFetch = changed;
          }
        } catch {
          // fall through to full fetch if meta check failed transiently
        }
      }

      const fetchUrl =
        keysToFetch && keysToFetch.length < SYNCED_KEYS.length
          ? `/api/v1/state?keys=${encodeURIComponent(keysToFetch.join(","))}`
          : "/api/v1/state";

      const res = await fetch(fetchUrl, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        emitStatus("offline", `HTTP ${res.status}`);
        return false;
      }

      const data = (await res.json()) as {
        ok?: boolean;
        connected?: boolean;
        items?: Record<string, { value: unknown; version: number; updatedAt: string }>;
      };

      if (!data.connected) {
        emitStatus("offline", "MySQL not configured");
        return false;
      }

      const items = data.items ?? {};
      let updatedAny = false;

      for (const key of SYNCED_KEYS) {
        if (pendingPayloads.has(key) || pendingTimers.has(key)) continue;
        const remote = items[key];
        if (remote && remote.value !== undefined && !isEmptyObject(remote.value)) {
          if (applyRemoteSnapshot(key, remote.value, remote.version)) {
            updatedAny = true;
          }
        }
      }

      lastHydratedAtMs = Date.now();

      // If we have queued local changes waiting, try pushing them now
      if (pendingPayloads.size > 0) {
        flushPendingDbSyncs();
      } else {
        emitStatus("saved");
      }
      return updatedAny || true;
    } catch (err) {
      emitStatus("offline", err instanceof Error ? err.message : "Network error");
      return false;
    } finally {
      hydrateInFlight = null;
    }
  })();

  return hydrateInFlight;
}

/**
 * Lightweight version poll (~250 bytes) so Website and Android App stay
 * automatically synchronized in real time when any device updates data.
 */
export async function pollRemoteStateChanges(): Promise<void> {
  if (typeof window === "undefined" || pollInFlight || document.visibilityState !== "visible") {
    return;
  }
  pollInFlight = true;
  try {
    const res = await fetch("/api/v1/state?meta=1", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      connected?: boolean;
      versions?: Record<string, { version: number; updatedAt: string }>;
    };
    if (!data.connected || !data.versions) return;

    const changedKeys: string[] = [];
    for (const key of SYNCED_KEYS) {
      if (pendingPayloads.has(key) || pendingTimers.has(key)) continue;
      const remoteMeta = data.versions[key];
      if (!remoteMeta) continue;
      const localVer = remoteVersions.get(key) ?? 0;
      if (remoteMeta.version > localVer) {
        changedKeys.push(key);
      }
    }

    if (changedKeys.length > 0) {
      await hydrateAllStatesFromDb();
    } else if (pendingPayloads.size > 0 && currentStatus === "offline") {
      flushPendingDbSyncs();
    }
  } catch {
    // ignore transient offline polls
  } finally {
    pollInFlight = false;
  }
}

export { SYNC_STATUS_EVENT };
