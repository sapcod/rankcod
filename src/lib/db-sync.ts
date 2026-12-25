"use client";

export type DbSyncStatus = "idle" | "syncing" | "saved" | "offline";

const STATE_EVENT_MAP: Record<string, string> = {
  crestrank_demo_state_v5: "crestrank-state-updated",
  crestrank_platform_v1: "crestrank:platform-sync",
  degepe_ecosystem_v1: "crestrank-ecosystem-updated",
  crestrank_engagement_v4: "crestrank-engagement-updated",
  degepe_account_profiles_v1: "crestrank-auth-updated",
};

const SYNCED_KEYS = Object.keys(STATE_EVENT_MAP);
const SYNC_STATUS_EVENT = "degepe:db-sync-status";

let isApplyingRemote = false;
let currentStatus: DbSyncStatus = "idle";
let lastSavedAt: string | null = null;
let lastError: string | null = null;
let hydrateInFlight: Promise<boolean> | null = null;

const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingPayloads = new Map<string, unknown>();

function emitStatus(status: DbSyncStatus, error?: string | null) {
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
        detail: { status: currentStatus, lastSavedAt, lastError },
      })
    );
  }
}

export function getDbSyncStatus() {
  return { status: currentStatus, lastSavedAt, lastError };
}

async function pushKeyToMySql(key: string, value: unknown): Promise<boolean> {
  if (typeof window === "undefined") return false;
  emitStatus("syncing");
  try {
    const res = await fetch("/api/v1/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
      cache: "no-store",
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      emitStatus("offline", data.error ?? `HTTP ${res.status}`);
      return false;
    }
    emitStatus("saved");
    return true;
  } catch (err) {
    emitStatus("offline", err instanceof Error ? err.message : "Network error");
    return false;
  }
}

/**
 * Schedules a debounced save of a store key directly into Hostinger MySQL.
 * Local state is already updated optimistically in localStorage for instant UX.
 */
export function scheduleDbSync(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  if (isApplyingRemote) return;
  if (!(key in STATE_EVENT_MAP)) return;

  pendingPayloads.set(key, value);
  const existing = pendingTimers.get(key);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    pendingTimers.delete(key);
    const payload = pendingPayloads.get(key);
    pendingPayloads.delete(key);
    if (payload !== undefined) {
      void pushKeyToMySql(key, payload);
    }
  }, 250);

  pendingTimers.set(key, timer);
}

/**
 * Flushes any queued local updates immediately (useful on page hide / visibility change).
 */
export function flushPendingDbSyncs() {
  if (typeof window === "undefined") return;
  for (const [key, timer] of pendingTimers.entries()) {
    clearTimeout(timer);
    pendingTimers.delete(key);
    const payload = pendingPayloads.get(key);
    pendingPayloads.delete(key);
    if (payload !== undefined) {
      void pushKeyToMySql(key, payload);
    }
  }
}

/**
 * Pulls the latest shared live state from Hostinger MySQL and updates local caches + UI.
 * If a key is not yet present in MySQL but exists locally, it pushes the local copy to MySQL.
 */
export async function hydrateAllStatesFromDb(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (hydrateInFlight) return hydrateInFlight;

  hydrateInFlight = (async () => {
    try {
      const res = await fetch("/api/v1/state", {
        method: "GET",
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

      isApplyingRemote = true;
      try {
        for (const key of SYNCED_KEYS) {
          // Don't overwrite a key that has unsaved local edits queued right now
          if (pendingPayloads.has(key) || pendingTimers.has(key)) continue;

          const remote = items[key];
          if (remote && remote.value !== undefined) {
            const remoteStr = JSON.stringify(remote.value);
            const localStr = window.localStorage.getItem(key);
            if (localStr !== remoteStr) {
              window.localStorage.setItem(key, remoteStr);
              window.dispatchEvent(new CustomEvent(STATE_EVENT_MAP[key]));
              updatedAny = true;
            }
          }
        }
      } finally {
        isApplyingRemote = false;
      }

      // Seed missing keys from existing localStorage (if any) into MySQL
      for (const key of SYNCED_KEYS) {
        if (!items[key]) {
          const localStr = window.localStorage.getItem(key);
          if (localStr) {
            try {
              const parsed = JSON.parse(localStr);
              await pushKeyToMySql(key, parsed);
            } catch {
              // ignore invalid local JSON
            }
          }
        }
      }

      emitStatus("saved");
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

export { SYNC_STATUS_EVENT };
