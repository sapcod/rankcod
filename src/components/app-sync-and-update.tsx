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
const JUST_UPDATED_KEY = "degepe_just_updated_version";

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
        const mandatory = clientBuild < remote.minSupportedBuild;
        const dismissed = Number(window.sessionStorage.getItem(DISMISSED_BUILD_KEY) || "0");
        setIsMandatory(mandatory);
        if (mandatory || dismissed !== remote.build) {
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

    // 1. Hydrate all client stores from Hostinger MySQL on load
    void hydrateAllStatesFromDb();
    void checkForUpdate();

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
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          if (reg.waiting) {
            setWaitingWorker(reg.waiting);
          }
          reg.addEventListener("updatefound", () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener("statechange", () => {
              if (next.state === "installed" && navigator.serviceWorker.controller) {
                setWaitingWorker(next);
              }
            });
          });
          void reg.update();
        })
        .catch(() => {});
    }

    // 4. Lightweight 8s real-time version poll so Web & Android stay automatically synced
    const pollInterval = window.setInterval(() => {
      void pollRemoteStateChanges();
    }, 8000);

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
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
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
    if (
      updateInfo?.androidDownloadUrl &&
      typeof window !== "undefined" &&
      typeof window.__DEGEPE_APP_BUILD__ === "number"
    ) {
      window.location.href = updateInfo.androidDownloadUrl;
      return;
    }

    try {
      window.sessionStorage.setItem(
        JUST_UPDATED_KEY,
        updateInfo?.version ?? APP_VERSION_CONFIG.version
      );
    } catch {
      // ignore
    }

    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    }

    if (typeof window !== "undefined" && "caches" in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      } catch {
        // ignore cache clear error
      }
    }

    window.location.reload();
  }, [updateInfo, waitingWorker]);

  const handleDismiss = useCallback(() => {
    if (updateInfo && !isMandatory) {
      window.sessionStorage.setItem(DISMISSED_BUILD_KEY, String(updateInfo.build));
    }
    setUpdateInfo(null);
    setWaitingWorker(null);
  }, [isMandatory, updateInfo]);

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
