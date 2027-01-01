"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, X, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import type { PublicClientPushConfig } from "@/lib/push-settings";
import { useLocalAuth } from "@/lib/client-auth";
import { isStudioStandaloneRoute } from "@/components/creator-studio/studio-chrome-guard";

declare global {
  interface Window {
    DegepePush?: {
      subscribeCurrentBrowser: () => Promise<{ ok: boolean; error?: string }>;
      registerFcmToken: (
        fcmToken: string,
        meta?: { email?: string; role?: string; deviceLabel?: string }
      ) => Promise<{ ok: boolean; error?: string }>;
      getPermissionState: () => NotificationPermission | "unsupported";
    };
  }
}

const DISMISS_KEY = "degepe_push_prompt_dismissed_at";
const SNOOZE_MS = 1000 * 60 * 60 * 24 * 3; // 3 days

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isNativeAndroidApp(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent.toLowerCase();
  return (
    typeof (window as Window & { __DEGEPE_APP_BUILD__?: number }).__DEGEPE_APP_BUILD__ === "number" ||
    ua.includes("degepeandroidapp") ||
    (ua.includes("android") && ua.includes("wv"))
  );
}

function detectClientPlatform(): "android-app" | "android-pwa" | "ios-pwa" | "desktop" | "web" {
  if (typeof window === "undefined") return "web";
  const ua = navigator.userAgent.toLowerCase();
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (ua.includes("android")) {
    if (isNativeAndroidApp()) {
      return "android-app";
    }
    return isStandalone ? "android-pwa" : "android-pwa";
  }
  if (ua.includes("iphone") || ua.includes("ipad")) {
    return "ios-pwa";
  }
  if (ua.includes("windows") || ua.includes("macintosh") || ua.includes("linux")) {
    return "desktop";
  }
  return "web";
}

function canUseWebPush(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

async function ensureServiceWorkerReady(timeoutMs = 10_000): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  }
  let timer: number | undefined;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error("Service worker took too long to activate. Please reload and try again.")),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) window.clearTimeout(timer);
  }
}

export function PushNotificationManager() {
  const pathname = usePathname();
  const isStandalone = isStudioStandaloneRoute(pathname);
  const { user } = useLocalAuth();
  const [config, setConfig] = useState<PublicClientPushConfig | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const userRef = useRef(user);
  userRef.current = user;

  const syncFcmToken = useCallback(
    async (
      fcmToken: string,
      meta?: { email?: string; role?: string; deviceLabel?: string }
    ): Promise<{ ok: boolean; error?: string }> => {
      const token = fcmToken.trim();
      if (!token) return { ok: false, error: "Empty FCM token." };
      try {
        const res = await fetch("/api/v1/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            channel: "FCM_ANDROID",
            fcmToken: token,
            platform: "android-app",
            deviceLabel: meta?.deviceLabel || "Android App",
            userEmail: meta?.email || userRef.current?.email || null,
            userRole: meta?.role || userRef.current?.role || null,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Failed to register Android push token." };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error registering Android push token." };
      }
    },
    []
  );

  const subscribeBrowser = useCallback(
    async (vapidKeyOverride?: string): Promise<{ ok: boolean; error?: string }> => {
      if (!canUseWebPush()) {
        return { ok: false, error: "Push notifications are not supported on this browser/device." };
      }
      let vapidKey = vapidKeyOverride || config?.vapidPublicKey || "";
      if (!vapidKey) {
        try {
          const cfgRes = await fetch("/api/v1/push/public-config", { cache: "no-store" });
          if (cfgRes.ok) {
            const cfgData = (await cfgRes.json()) as { ok?: boolean; config?: PublicClientPushConfig };
            if (cfgData.config) {
              setConfig(cfgData.config);
              vapidKey = cfgData.config.vapidPublicKey || "";
            }
          }
        } catch {
          // handled below
        }
      }
      if (!vapidKey) {
        return { ok: false, error: "Push notifications are not configured yet by Admin." };
      }
      try {
        const permission =
          Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();
        if (permission !== "granted") {
          return { ok: false, error: "Notification permission was denied." };
        }

        const reg = await ensureServiceWorkerReady();
        const appServerKey = urlBase64ToUint8Array(vapidKey);
        let sub = await reg.pushManager.getSubscription();

        // If the browser holds a subscription bound to an old/rotated VAPID key, replace it.
        if (sub && sub.options?.applicationServerKey) {
          const existingKey = new Uint8Array(sub.options.applicationServerKey);
          if (!uint8ArraysEqual(existingKey, appServerKey)) {
            await sub.unsubscribe().catch(() => {});
            sub = null;
          }
        }

        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: appServerKey.buffer as ArrayBuffer,
          });
        }

        const res = await fetch("/api/v1/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            channel: "WEB_PUSH",
            subscription: sub.toJSON(),
            platform: detectClientPlatform(),
            userEmail: userRef.current?.email || null,
            userRole: userRef.current?.role || null,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "Failed to save subscription." };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not enable push notifications.",
        };
      }
    },
    [config?.vapidPublicKey]
  );

  // Load public config
  useEffect(() => {
    let cancelled = false;
    const loadConfig = async () => {
      try {
        const res = await fetch("/api/v1/push/public-config", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; config?: PublicClientPushConfig };
        if (!cancelled && data.config) {
          setConfig(data.config);
        }
      } catch {
        // silent offline
      }
    };
    const hasIdle = typeof window !== "undefined" && "requestIdleCallback" in window;
    const timerId = hasIdle
      ? (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(
          () => {
            if (!cancelled) void loadConfig();
          },
          { timeout: 2200 }
        )
      : window.setTimeout(() => {
          if (!cancelled) void loadConfig();
        }, 900);
    return () => {
      cancelled = true;
      if (hasIdle && "cancelIdleCallback" in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(timerId);
      } else {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  // Expose window.DegepePush bridge for Android native WebView wrapper & Admin test subscribe
  useEffect(() => {
    window.DegepePush = {
      subscribeCurrentBrowser: () => subscribeBrowser(),
      registerFcmToken: (token, meta) => syncFcmToken(token, meta),
      getPermissionState: () =>
        canUseWebPush() ? Notification.permission : "unsupported",
    };

    const onFcmEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<{
        token?: string;
        email?: string;
        role?: string;
        deviceLabel?: string;
      }>).detail;
      if (detail?.token) {
        void syncFcmToken(detail.token, detail);
      }
    };
    window.addEventListener("degepe-fcm-token", onFcmEvent);
    return () => {
      window.removeEventListener("degepe-fcm-token", onFcmEvent);
    };
  }, [subscribeBrowser, syncFcmToken]);

  // If user already granted notification permission, silently keep subscription synced with active account
  useEffect(() => {
    if (!config?.enabled || !config.vapidPublicKey || !canUseWebPush()) return;
    if (Notification.permission !== "granted") return;

    (async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/v1/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              channel: "WEB_PUSH",
              subscription: sub.toJSON(),
              platform: detectClientPlatform(),
              userEmail: user?.email || null,
              userRole: user?.role || null,
            }),
          });
        }
      } catch {
        // silent background sync
      }
    })();
  }, [config?.enabled, config?.vapidPublicKey, user?.email, user?.role]);

  // Show opt-in banner after delay if eligible (web only — never nag inside downloaded Android app)
  useEffect(() => {
    if (isStandalone) return;
    if (isNativeAndroidApp()) return;
    if (!config?.enabled || !config.promptEnabled || !config.vapidPublicKey) return;
    if (!canUseWebPush()) return;
    if (Notification.permission !== "default") return;

    try {
      const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) || "0");
      if (dismissedAt > 0 && Date.now() - dismissedAt < SNOOZE_MS) return;
    } catch {
      // ignore storage errors
    }

    const delayMs = Math.max(0, (config.promptDelaySeconds ?? 6) * 1000);
    const timer = window.setTimeout(() => {
      if (Notification.permission === "default") {
        setShowPrompt(true);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [config, isStandalone]);

  const handleEnable = async () => {
    setBusy(true);
    const res = await subscribeBrowser();
    setBusy(false);
    setShowPrompt(false);
    if (res.ok) {
      setToast({ ok: true, msg: "Notifications enabled! You will now receive offers & updates." });
      window.setTimeout(() => setToast(null), 4000);
    } else {
      setToast({ ok: false, msg: res.error || "Could not enable push notifications." });
      window.setTimeout(() => setToast(null), 5000);
      try {
        window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // ignore
      }
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  return (
    <>
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 left-3 right-3 z-[123] mx-auto max-w-sm rounded-2xl border px-4 py-3 text-white shadow-2xl backdrop-blur md:bottom-5 md:left-5 md:right-auto flex items-center gap-2.5 ${
            toast.ok
              ? "border-emerald-500/40 bg-emerald-950/95"
              : "border-rose-500/40 bg-rose-950/95"
          }`}
        >
          {toast.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span className="text-xs font-semibold flex-1">{toast.msg}</span>
        </div>
      )}

      {!isStandalone && showPrompt && config && (
        <div
          role="dialog"
          aria-label="Enable notifications"
          className="fixed bottom-20 left-3 right-3 z-[122] mx-auto max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--fg)] shadow-2xl backdrop-blur md:bottom-5 md:left-5 md:right-auto"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 text-blue-600 dark:text-blue-400">
              <Bell className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{config.promptTitle}</p>
              <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">
                {config.promptBody}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleEnable}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                  Allow Alerts
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  Not Now
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close notification prompt"
              className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
