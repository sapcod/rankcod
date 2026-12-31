"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { RefreshCw, Download, X, AlertTriangle, CheckCircle2, AlertCircle } from "lucide-react";
import { APP_VERSION_CONFIG, type AppVersionPayload } from "@/config/app-version";
import {
  flushPendingDbSyncs,
  hydrateAllStatesFromDb,
  pollRemoteStateChanges,
  SYNC_STATUS_EVENT,
  type DbSyncStatus,
} from "@/lib/db-sync";
import {
  GLOBAL_NOTICE_EVENT,
  getStoreKeyLabel,
  type GlobalNoticeDetail,
  type GlobalNoticeType,
} from "@/lib/global-notice";

declare global {
  interface Window {
    __DEGEPE_APP_BUILD__?: number;
  }
}

const DISMISSED_BUILD_KEY = "degepe_dismissed_update_build";
const APPLIED_BUILD_KEY = "degepe_applied_update_build";
const APPLIED_SW_KEY = "degepe_applied_sw_version";
const JUST_UPDATED_KEY = "degepe_just_updated_version";

function getLocalStorageNum(key: string): number {
  try {
    const val = Number(window.localStorage.getItem(key) || "0");
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

function getWorkerKey(worker: ServiceWorker | null): string {
  if (!worker) return "";
  return `${worker.scriptURL}:${APP_VERSION_CONFIG.version}:${APP_VERSION_CONFIG.build}`;
}

function getClientBuildNumber(): number {
  if (typeof window === "undefined") return APP_VERSION_CONFIG.build;
  if (typeof window.__DEGEPE_APP_BUILD__ === "number" && window.__DEGEPE_APP_BUILD__ > 0) {
    return window.__DEGEPE_APP_BUILD__;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const qBuild = Number(params.get("appBuild"));
    if (Number.isFinite(qBuild) && qBuild > 0) return qBuild;
  } catch {
    // ignore URL errors
  }
  return APP_VERSION_CONFIG.build;
}

export function AppSyncAndUpdate() {
  const [updateInfo, setUpdateInfo] = useState<AppVersionPayload | null>(null);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isMandatory, setIsMandatory] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{
    status: DbSyncStatus;
    message: string;
    pendingCount: number;
  } | null>(null);
  const [savedPopup, setSavedPopup] = useState<{
    type: GlobalNoticeType;
    title: string;
    description: string;
  } | null>(null);

  const sawSyncingRef = useRef(false);
  const lastSyncKeyRef = useRef<string | null>(null);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updatingRef = useRef(false);
  const reloadedRef = useRef(false);

  const showNoticePopup = useCallback(
    (type: GlobalNoticeType, title: string, description: string, ms = 3500) => {
      setSavedPopup({ type, title, description });
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
      popupTimerRef.current = setTimeout(() => setSavedPopup(null), ms);
    },
    []
  );

  const checkForUpdate = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/app-version", { cache: "no-store" });
      if (!res.ok) return;
      const remote = (await res.json()) as AppVersionPayload;
      const clientBuild = getClientBuildNumber();

      if (remote.build > clientBuild) {
        const appliedBuild = getLocalStorageNum(APPLIED_BUILD_KEY);
        const dismissedBuild = getLocalStorageNum(DISMISSED_BUILD_KEY);
        const mandatory = clientBuild < remote.minSupportedBuild;
        // Never prompt again for a build the user already updated to
        if (!mandatory && appliedBuild >= remote.build) return;
        setIsMandatory(mandatory);
        if (mandatory || dismissedBuild !== remote.build) {
          setUpdateInfo(remote);
        }
      }
    } catch {
      // silent when offline
    }
  }, []);

  useEffect(() => {
    // Show one-time confirmation if user just completed an app update reload
    try {
      const justUpdated = window.sessionStorage.getItem(JUST_UPDATED_KEY);
      if (justUpdated) {
        window.sessionStorage.removeItem(JUST_UPDATED_KEY);
        showNoticePopup(
          "success",
          `Updated to v${justUpdated}!`,
          "Latest features and live data sync are now active.",
          4500
        );
      }
    } catch {
      // ignore storage errors
    }

    // 1. Defer initial MySQL sync & version check until after first paint so page loads stay snappy
    const hasIdle = typeof window !== "undefined" && "requestIdleCallback" in window;
    const runInitialBgWork = () => {
      void hydrateAllStatesFromDb();
      void checkForUpdate();
    };
    const idleId = hasIdle
      ? (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
          runInitialBgWork,
          { timeout: 1500 }
        )
      : window.setTimeout(runInitialBgWork, 600);

    // 2. Listen for sync status events (confirm saves visually + alert on errors)
    const onSyncStatus = (evt: Event) => {
      const detail = (evt as CustomEvent<{
        status: DbSyncStatus;
        lastError?: string | null;
        pendingCount?: number;
        key?: string | null;
      }>).detail;
      if (!detail) return;
      if (detail.key) lastSyncKeyRef.current = detail.key;
      const label = getStoreKeyLabel(detail.key || lastSyncKeyRef.current);

      if (detail.status === "syncing") {
        sawSyncingRef.current = true;
      } else if (detail.status === "auth_required" && detail.lastError) {
        sawSyncingRef.current = false;
        setSyncNotice({
          status: detail.status,
          message: detail.lastError,
          pendingCount: detail.pendingCount ?? 0,
        });
        showNoticePopup("error", `${label} Update Failed`, detail.lastError, 5500);
      } else if (detail.status === "offline" && (detail.pendingCount ?? 0) > 0 && detail.lastError) {
        sawSyncingRef.current = false;
        setSyncNotice({
          status: detail.status,
          message: detail.lastError,
          pendingCount: detail.pendingCount ?? 0,
        });
        showNoticePopup("error", `${label} Sync Error`, detail.lastError, 5500);
      } else if (detail.status === "saved") {
        setSyncNotice(null);
        // Only pop up when an actual user-triggered save finished (not initial silent hydration)
        if (sawSyncingRef.current) {
          sawSyncingRef.current = false;
          showNoticePopup(
            "success",
            `${label} Updated!`,
            "Changes are saved permanently & synced across Web and Android."
          );
        }
      }
    };
    const onGlobalNotice = (evt: Event) => {
      const detail = (evt as CustomEvent<GlobalNoticeDetail>).detail;
      if (!detail?.message) return;
      showNoticePopup(
        detail.type,
        detail.title || (detail.type === "success" ? "Update Successful" : "Update Failed"),
        detail.message,
        detail.durationMs ?? (detail.type === "success" ? 3800 : 5500)
      );
    };
    window.addEventListener(SYNC_STATUS_EVENT, onSyncStatus);
    window.addEventListener(GLOBAL_NOTICE_EVENT, onGlobalNotice);

    // 3. Register Service Worker for Web/PWA/Android Home Screen updates
    let removeSwListener: (() => void) | null = null;
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      const maybeShowWaiting = (worker: ServiceWorker | null) => {
        if (!worker || updatingRef.current) return;
        try {
          const appliedSw = window.localStorage.getItem(APPLIED_SW_KEY) || "";
          if (appliedSw === getWorkerKey(worker)) return;
        } catch {
          // ignore
        }
        setWaitingWorker(worker);
      };

      const onControllerChange = () => {
        if (!updatingRef.current || reloadedRef.current) return;
        reloadedRef.current = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      removeSwListener = () => {
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      };

      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          if (reg.waiting) {
            maybeShowWaiting(reg.waiting);
          }
          reg.addEventListener("updatefound", () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener("statechange", () => {
              if (next.state === "installed" && navigator.serviceWorker.controller) {
                maybeShowWaiting(next);
              }
            });
          });
          void reg.update();
        })
        .catch(() => {});
    }

    // 4. Lightweight 30s real-time version poll (paused when tab is hidden)
    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void pollRemoteStateChanges();
      }
    }, 30_000);

    // 5. Sync with MySQL whenever tab/app returns to foreground or network reconnects
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void hydrateAllStatesFromDb();
        void checkForUpdate();
      } else {
        flushPendingDbSyncs();
      }
    };
    const onFocus = () => {
      void hydrateAllStatesFromDb();
      void checkForUpdate();
    };
    const onOnline = () => {
      flushPendingDbSyncs();
      void hydrateAllStatesFromDb();
    };
    const onPageHide = () => flushPendingDbSyncs();

    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (hasIdle && "cancelIdleCallback" in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      } else {
        window.clearTimeout(idleId);
      }
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
      if (removeSwListener) removeSwListener();
      window.clearInterval(pollInterval);
      window.removeEventListener(SYNC_STATUS_EVENT, onSyncStatus);
      window.removeEventListener(GLOBAL_NOTICE_EVENT, onGlobalNotice);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [checkForUpdate, showNoticePopup]);

  const handleUpdateNow = useCallback(async () => {
    if (updatingRef.current) return;
    updatingRef.current = true;

    const targetBuild = updateInfo?.build ?? APP_VERSION_CONFIG.build;
    const targetVersion = updateInfo?.version ?? APP_VERSION_CONFIG.version;
    const workerToActivate = waitingWorker;

    // Immediately hide the popup so the user sees instant feedback
    setUpdateInfo(null);
    setWaitingWorker(null);

    // Persist applied version permanently so this update NEVER prompts again
    try {
      window.localStorage.setItem(APPLIED_BUILD_KEY, String(targetBuild));
      window.localStorage.setItem(DISMISSED_BUILD_KEY, String(targetBuild));
      if (workerToActivate) {
        window.localStorage.setItem(APPLIED_SW_KEY, getWorkerKey(workerToActivate));
      }
      window.sessionStorage.setItem(JUST_UPDATED_KEY, targetVersion);
    } catch {
      // ignore storage errors
    }

    if (
      updateInfo?.androidDownloadUrl &&
      typeof window !== "undefined" &&
      typeof window.__DEGEPE_APP_BUILD__ === "number"
    ) {
      window.location.href = updateInfo.androidDownloadUrl;
      return;
    }

    if (typeof window !== "undefined" && "caches" in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      } catch {
        // ignore cache clear error
      }
    }

    if (workerToActivate) {
      workerToActivate.postMessage({ type: "SKIP_WAITING" });
      // Fallback reload if controllerchange doesn't fire within 1.5s
      window.setTimeout(() => {
        if (!reloadedRef.current) {
          reloadedRef.current = true;
          window.location.reload();
        }
      }, 1500);
      return;
    }

    reloadedRef.current = true;
    window.location.reload();
  }, [updateInfo, waitingWorker]);

  const handleDismiss = useCallback(() => {
    if (updateInfo && !isMandatory) {
      try {
        window.localStorage.setItem(DISMISSED_BUILD_KEY, String(updateInfo.build));
      } catch {
        // ignore
      }
    }
    if (waitingWorker) {
      try {
        window.localStorage.setItem(APPLIED_SW_KEY, getWorkerKey(waitingWorker));
      } catch {
        // ignore
      }
    }
    setUpdateInfo(null);
    setWaitingWorker(null);
  }, [isMandatory, updateInfo, waitingWorker]);

  const showUpdate = Boolean(updateInfo || waitingWorker);

  return (
    <>
      {/* Global Green/Red Update Notification Toast */}
      {savedPopup && (
        <div
          role={savedPopup.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`fixed bottom-20 left-3 right-3 z-[125] mx-auto max-w-sm rounded-2xl border px-4 py-3 text-white shadow-2xl backdrop-blur md:bottom-5 md:left-5 md:right-auto flex items-start gap-3 cr-modal-pop ${
            savedPopup.type === "error"
              ? "border-rose-500/40 bg-rose-950/95"
              : "border-emerald-500/40 bg-emerald-950/95"
          }`}
        >
          <span
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              savedPopup.type === "error"
                ? "bg-rose-500/20 text-rose-400"
                : "bg-emerald-500/20 text-emerald-400"
            }`}
          >
            {savedPopup.type === "error" ? (
              <AlertCircle className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold">{savedPopup.title}</p>
            <p
              className={`mt-0.5 text-[11px] leading-snug ${
                savedPopup.type === "error" ? "text-rose-100/85" : "text-emerald-100/85"
              }`}
            >
              {savedPopup.description}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSavedPopup(null)}
            aria-label="Close notification"
            className={`rounded-lg p-1 hover:text-white cursor-pointer ${
              savedPopup.type === "error" ? "text-rose-200/80" : "text-emerald-200/80"
            }`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {syncNotice && (
        <div
          role="alert"
          className="fixed bottom-20 left-3 right-3 z-[124] mx-auto max-w-md rounded-xl border border-amber-500/40 bg-amber-950/95 px-3.5 py-2.5 text-xs text-amber-100 shadow-lg backdrop-blur md:bottom-5 md:left-5 md:right-auto flex items-center gap-2.5"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="flex-1">{syncNotice.message}</span>
          <button
            type="button"
            onClick={() => flushPendingDbSyncs()}
            className="rounded-lg bg-amber-500/20 px-2 py-1 text-[10px] font-bold hover:bg-amber-500/30 cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            aria-label="Dismiss sync notice"
            className="p-0.5 text-amber-200 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showUpdate && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-3 right-3 z-[126] mx-auto max-w-md rounded-2xl border border-blue-500/40 bg-slate-950/95 p-4 text-white shadow-2xl backdrop-blur md:bottom-5 md:left-auto md:right-5"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
              {updateInfo?.androidDownloadUrl ? (
                <Download className="h-4 w-4" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {updateInfo ? `New Update Available (v${updateInfo.version})` : "App Update Ready"}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                {updateInfo?.releaseNotes ||
                  "A newer version of Degepe is ready. Tap Update Now to get the latest features."}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUpdateNow}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Update Now
                </button>
                {!isMandatory && (
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="rounded-lg px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    Later
                  </button>
                )}
              </div>
            </div>
            {!isMandatory && (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss update notification"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
