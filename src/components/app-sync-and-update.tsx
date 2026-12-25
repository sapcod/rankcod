"use client";

import { useEffect, useState, useCallback } from "react";
import { RefreshCw, Download, X } from "lucide-react";
import { APP_VERSION_CONFIG, type AppVersionPayload } from "@/config/app-version";
import { flushPendingDbSyncs, hydrateAllStatesFromDb } from "@/lib/db-sync";

declare global {
  interface Window {
    __DEGEPE_APP_BUILD__?: number;
  }
}

const DISMISSED_BUILD_KEY = "degepe_dismissed_update_build";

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
    // 1. Hydrate all client stores from Hostinger MySQL on load
    void hydrateAllStatesFromDb();
    void checkForUpdate();

    // 2. Register Service Worker for Web/PWA/Android Home Screen updates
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
          // Periodically check for SW updates
          void reg.update();
        })
        .catch(() => {
          // ignore SW registration failure in unsupported webviews
        });
    }

    // 3. Sync with MySQL whenever tab/app returns to foreground or network reconnects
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
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [checkForUpdate]);

  const handleUpdateNow = useCallback(async () => {
    // If a native Android APK download URL is configured and the WebView reports an older build
    if (
      updateInfo?.androidDownloadUrl &&
      typeof window !== "undefined" &&
      typeof window.__DEGEPE_APP_BUILD__ === "number"
    ) {
      window.location.href = updateInfo.androidDownloadUrl;
      return;
    }

    // Activate waiting service worker if present
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    }

    // Clear app shell caches so the latest web/PWA assets load immediately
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

  const showBanner = Boolean(updateInfo || waitingWorker);
  if (!showBanner) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-3 right-3 z-50 mx-auto max-w-md rounded-2xl border border-blue-500/40 bg-slate-950/95 p-4 text-white shadow-2xl backdrop-blur md:bottom-5 md:left-auto md:right-5"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Update Now
            </button>
            {!isMandatory && (
              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-lg px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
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
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
