"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Smartphone, Apple, Download, X, Sparkles, Clock } from "lucide-react";
import { APP_VERSION_CONFIG } from "@/config/app-version";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function AppDownloadButtons({
  variant = "header",
  onAction,
}: {
  variant?: "header" | "drawer" | "footer";
  onAction?: () => void;
}) {
  const [androidUrl, setAndroidUrl] = useState<string>(APP_VERSION_CONFIG.androidDownloadUrl);
  const [iosOpen, setIosOpen] = useState(false);
  const [androidOpen, setAndroidOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetch("/api/v1/app-version", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { androidDownloadUrl?: string } | null) => {
        if (d?.androidDownloadUrl && d.androidDownloadUrl.trim()) {
          setAndroidUrl(d.androidDownloadUrl.trim());
        }
      })
      .catch(() => {});

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  useEffect(() => {
    if (!iosOpen && !androidOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIosOpen(false);
        setAndroidOpen(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [iosOpen, androidOpen]);

  function handleAndroidClick() {
    onAction?.();
    if (androidUrl) {
      window.open(androidUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setAndroidOpen(true);
  }

  function handleIosClick() {
    onAction?.();
    setIosOpen(true);
  }

  async function triggerPwaInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      setDeferredPrompt(null);
      setAndroidOpen(false);
    }
  }

  return (
    <>
      {variant === "header" ? (
        <div className="hidden lg:inline-flex items-center gap-1">
          <button
            type="button"
            onClick={handleAndroidClick}
            title="Download Android App"
            aria-label="Download Android App"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-bold text-[var(--fg)] hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5 text-emerald-500" />
            <span>Android</span>
          </button>
          <button
            type="button"
            onClick={handleIosClick}
            title="iOS App — Coming Soon"
            aria-label="iOS App — Coming Soon"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)]/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Apple className="h-3.5 w-3.5" />
            <span>iOS</span>
          </button>
        </div>
      ) : variant === "footer" ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAndroidClick}
            aria-label="Download Android App"
            className="group inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-emerald-500/10 cursor-pointer"
          >
            <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400 transition-transform group-hover:scale-105" />
            <span className="flex flex-col leading-none">
              <span className="text-[9px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
                Get it for
              </span>
              <span className="mt-0.5 text-[11.5px] font-bold text-[var(--fg)]">Android</span>
            </span>
          </button>
          <button
            type="button"
            onClick={handleIosClick}
            aria-label="iOS App — Coming Soon"
            className="group inline-flex h-10 items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)]/55 px-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <Apple className="h-4 w-4 text-[var(--fg-muted)] transition-transform group-hover:scale-105 group-hover:text-[var(--fg)]" />
            <span className="flex flex-col leading-none">
              <span className="text-[9px] font-medium uppercase tracking-wider text-[var(--fg-muted)]/85">
                Coming soon
              </span>
              <span className="mt-0.5 text-[11.5px] font-bold text-[var(--fg-secondary)] group-hover:text-[var(--fg)]">
                iOS App
              </span>
            </span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleAndroidClick}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition active:scale-[0.98] cursor-pointer"
          >
            <Smartphone className="h-4 w-4" />
            <span>Android App</span>
          </button>
          <button
            type="button"
            onClick={handleIosClick}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] transition active:scale-[0.98] cursor-pointer"
          >
            <Apple className="h-4 w-4" />
            <span>iOS App</span>
          </button>
        </div>
      )}

      {/* iOS Coming Soon Popup */}
      {mounted && iosOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-modal-title"
          onClick={() => setIosOpen(false)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0B1221]/60 dark:bg-black/75 backdrop-blur-sm p-4 cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-2xl space-y-4 cr-modal-pop"
          >
            <button
              type="button"
              onClick={() => setIosOpen(false)}
              aria-label="Close iOS popup"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)]" style={{ color: "var(--accent)" }}>
              <Apple className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                <Clock className="h-3 w-3" /> In Development
              </span>
              <h3 id="ios-modal-title" className="text-lg font-extrabold text-[var(--fg)]">
                iOS App — We&apos;re Working On It!
              </h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Our native iPhone &amp; iPad app is currently under development. Until then, you can use Degepe seamlessly on Safari by tapping <strong>Share → Add to Home Screen</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIosOpen(false)}
              className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-95"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Got It
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Android Install / Download Popup (used when no direct APK/Play Store URL is configured yet) */}
      {mounted && androidOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-modal-title"
          onClick={() => setAndroidOpen(false)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0B1221]/60 dark:bg-black/75 backdrop-blur-sm p-4 cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-2xl space-y-4 cr-modal-pop"
          >
            <button
              type="button"
              onClick={() => setAndroidOpen(false)}
              aria-label="Close Android popup"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Download className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" /> Same Live Data &amp; Features
              </span>
              <h3 id="android-modal-title" className="text-lg font-extrabold text-[var(--fg)]">
                Get Degepe on Android
              </h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Install the Degepe app directly to your Android home screen with real-time MySQL sync — or add your APK / Play Store link via <code className="font-mono">androidDownloadUrl</code> in app config.
              </p>
            </div>
            {deferredPrompt ? (
              <button
                type="button"
                onClick={triggerPwaInstall}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-bold text-white cursor-pointer hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" /> Install Android Web App Now
              </button>
            ) : (
              <p className="rounded-xl bg-[var(--bg)] border border-[var(--border)] px-3 py-2 text-[11px] text-[var(--fg-muted)]">
                In Chrome on Android, tap <strong>⋮ Menu → Install app</strong> (or <strong>Add to Home screen</strong>).
              </p>
            )}
            <button
              type="button"
              onClick={() => setAndroidOpen(false)}
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]"
            >
              Close
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
