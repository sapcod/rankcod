"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, Settings2, X } from "lucide-react";

const STORAGE_KEY = "crestrank_cookie_consent_v1";

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
  version: string;
}

export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(saved) as CookiePreferences;
        setAnalytics(Boolean(parsed.analytics));
        setMarketing(Boolean(parsed.marketing));
      }
    } catch {
      setVisible(true);
    }

    const onReopen = () => {
      setShowCustomize(true);
      setVisible(true);
    };
    window.addEventListener("crestrank-open-cookies", onReopen);
    return () => window.removeEventListener("crestrank-open-cookies", onReopen);
  }, []);

  function savePreferences(next: { analytics: boolean; marketing: boolean }) {
    const payload: CookiePreferences = {
      essential: true,
      analytics: next.analytics,
      marketing: next.marketing,
      updatedAt: new Date().toISOString(),
      version: "2026-01",
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    setAnalytics(next.analytics);
    setMarketing(next.marketing);
    setShowCustomize(false);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl sm:right-auto"
    >
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl shadow-black/15">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-[#2563EB]">
              <Cookie className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--fg)]">Your Cookie Choices</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">
                GDPR · UK GDPR · India DPDP Act 2023 aligned
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => savePreferences({ analytics: false, marketing: false })}
            aria-label="Close and reject non-essential cookies"
            className="rounded-full p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[var(--fg-muted)]">
          We use essential cookies to keep sessions secure and remember your theme. Optional analytics and marketing cookies stay <strong className="text-[var(--fg)]">off</strong> unless you consent. Read our{" "}
          <Link href="/cookies" className="font-medium text-[#2563EB] hover:underline">
            Cookie Policy
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-medium text-[#2563EB] hover:underline">
            Privacy Policy
          </Link>.
        </p>

        {showCustomize && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[var(--fg)]">Essential Cookies</p>
                <p className="text-[11px] text-[var(--fg-muted)]">Required for login, CSRF security, and theme.</p>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-[#10B981]">
                Always On
              </span>
            </div>

            <label htmlFor="cookie-analytics" className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)] cursor-pointer">
              <div>
                <p className="font-semibold text-[var(--fg)]">Analytics Cookies</p>
                <p className="text-[11px] text-[var(--fg-muted)]">Helps measure aggregate page &amp; leaderboard performance.</p>
              </div>
              <input
                id="cookie-analytics"
                name="analyticsCookies"
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB] cursor-pointer"
              />
            </label>

            <label htmlFor="cookie-marketing" className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)] cursor-pointer">
              <div>
                <p className="font-semibold text-[var(--fg)]">Sponsored Ad Preferences</p>
                <p className="text-[11px] text-[var(--fg-muted)]">Measures banner clicks and avoids repetitive ads.</p>
              </div>
              <input
                id="cookie-marketing"
                name="marketingCookies"
                type="checkbox"
                checked={marketing}
                onChange={(e) => setMarketing(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB] cursor-pointer"
              />
            </label>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => savePreferences({ analytics: false, marketing: false })}
            className="flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Reject Non-Essential
          </button>

          {showCustomize ? (
            <button
              type="button"
              onClick={() => savePreferences({ analytics, marketing })}
              className="flex-1 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Save Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCustomize(true)}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Customize
            </button>
          )}

          <button
            type="button"
            onClick={() => savePreferences({ analytics: true, marketing: true })}
            className="flex-1 rounded-full bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
