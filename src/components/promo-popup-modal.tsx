"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { X, ArrowRight, Clock, Sparkles } from "lucide-react";
import {
  usePromoPopupsStore,
  pickNextPromoBanner,
  PROMO_LAST_SHOWN_KEY,
  PROMO_LAST_DISMISSED_AT_KEY,
  type PromoPopupBanner,
} from "@/lib/promo-popups-store";
import { isSafeLinkUrl } from "@/lib/media-persist";

const SESSION_SHOWN_KEY = "degepe_promo_session_shown_v1";

function parseCountdownParts(msRemaining: number): { label: string; value: string }[] {
  if (msRemaining <= 0) return [];
  const totalSec = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const parts: { label: string; value: string }[] = [];
  if (days > 0) parts.push({ value: String(days), label: "D" });
  parts.push({ value: pad(hrs), label: "H" });
  parts.push({ value: pad(mins), label: "M" });
  parts.push({ value: pad(secs), label: "S" });
  return parts;
}

export function PromoPopupView({
  banner,
  onClose,
  onCtaClick,
  isPreview = false,
}: {
  banner: PromoPopupBanner;
  onClose: () => void;
  onCtaClick?: () => void;
  isPreview?: boolean;
}) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onClose]);

  useEffect(() => {
    if (!banner.expiresAt) {
      setRemainingMs(null);
      return;
    }
    const update = () => {
      const diff = Date.parse(banner.expiresAt!) - Date.now();
      setRemainingMs(diff);
      if (diff <= 0 && !isPreview) {
        onClose();
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [banner.expiresAt, isPreview, onClose]);

  const hasSafeCta = Boolean(banner.ctaLabel?.trim() && isSafeLinkUrl(banner.ctaUrl));
  const isExternal = hasSafeCta && /^https?:\/\//i.test(banner.ctaUrl!.trim());
  const accent = banner.accentColor || "var(--accent)";
  const hasCopy = Boolean(
    banner.title?.trim() || banner.subtitle?.trim() || hasSafeCta
  );
  const countdownParts =
    banner.showCountdown && remainingMs !== null && remainingMs > 0
      ? parseCountdownParts(remainingMs)
      : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={banner.title || "Promotional Announcement"}
      onClick={onClose}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-[#040711]/78 backdrop-blur-md p-3 sm:p-5 overscroll-contain cr-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-full max-w-[540px] max-h-[calc(var(--vvh,100dvh)-1.5rem)] sm:max-h-[calc(var(--vvh,100dvh)-2.5rem)] overflow-hidden rounded-[22px] sm:rounded-[24px] border border-white/15 bg-[var(--surface)] ring-1 ring-black/20 dark:ring-white/10 cr-modal-pop"
        style={{
          boxShadow: `0 38px 90px -18px rgba(0, 0, 0, 0.72), 0 0 48px -16px color-mix(in srgb, ${accent} 38%, transparent)`,
        }}
      >
        {/* Top Accent Hairline */}
        <div
          aria-hidden="true"
          className="h-[3px] w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${accent} 0%, color-mix(in srgb, ${accent} 55%, white) 50%, ${accent} 100%)`,
          }}
        />

        {/* Preview Label */}
        {isPreview && (
          <div className="absolute left-3 top-3.5 sm:left-3.5 sm:top-4 z-30 max-w-[calc(100%-4.5rem)] inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-500/95 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-lg backdrop-blur-md">
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">Admin Preview</span>
          </div>
        )}

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close promotion"
          className="group absolute right-3 top-3.5 sm:right-3.5 sm:top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white/95 backdrop-blur-md transition-all duration-200 hover:bg-black/80 hover:text-white hover:scale-105 active:scale-95 cursor-pointer"
        >
          <X className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
        </button>

        {/* Scrollable Inner Content for Mobile Viewports */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {/* Cinematic Image Banner Stage */}
          <div className="relative w-full bg-[#070B14] overflow-hidden flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={banner.imageUrl}
              alt={banner.imageAlt || banner.title || "Degepe Promotion"}
              className="w-full max-h-[36dvh] sm:max-h-[46dvh] object-cover"
            />

            {/* Subtle vignette gradient for crisp pill legibility & seamless transition */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(6,10,20,0.34) 0%, transparent 34%, transparent 56%, rgba(6,10,20,0.78) 100%)",
              }}
            />

            {/* Top-left Frosted Promo Badge */}
            {!isPreview && banner.badgeText?.trim() && (
              <span
                className="absolute left-3 top-3 sm:left-3.5 sm:top-3.5 max-w-[calc(100%-4.5rem)] inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-white shadow-lg backdrop-blur-md"
                style={{
                  background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 72%, #000) 100%)`,
                }}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white animate-pulse" />
                <span className="truncate">{banner.badgeText.trim()}</span>
              </span>
            )}

            {/* Bottom-left Segmented Live Expiry Countdown */}
            {countdownParts.length > 0 && (
              <div className="absolute bottom-2.5 left-3 right-3 sm:bottom-3 sm:left-3.5 sm:right-3.5 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/60 px-2.5 py-1.5 backdrop-blur-md shadow-lg">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    <Clock className="h-3 w-3" />
                    Ends in
                  </span>
                  <div className="flex items-center gap-1 tabular-nums">
                    {countdownParts.map((part) => (
                      <span
                        key={part.label}
                        className="inline-flex items-baseline gap-0.5 rounded-md bg-white/12 px-1.5 py-0.5 text-[11px] font-extrabold text-white"
                      >
                        <span>{part.value}</span>
                        <span className="text-[9px] font-bold text-white/65">{part.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Editorial Copy & CTA Body */}
          {hasCopy && (
            <div className="relative p-4 sm:p-6 space-y-3.5 sm:space-y-4 bg-[var(--surface)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-45"
                style={{
                  background: `radial-gradient(70% 100% at 50% 0%, color-mix(in srgb, ${accent} 14%, transparent) 0%, transparent 100%)`,
                }}
              />

              <div className="relative space-y-1.5 sm:space-y-2">
                {banner.title?.trim() && (
                  <h3 className="font-display-hero text-[18px] sm:text-[22px] font-extrabold tracking-[-0.025em] text-[var(--fg)] leading-[1.2]">
                    {banner.title.trim()}
                  </h3>
                )}
                {banner.subtitle?.trim() && (
                  <p className="text-[13px] sm:text-[14px] text-[var(--fg-muted)] leading-relaxed">
                    {banner.subtitle.trim()}
                  </p>
                )}
              </div>

              <div className="relative flex flex-col-reverse sm:flex-row sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-11 w-full sm:w-auto shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-4 text-xs font-bold text-[var(--fg-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  Maybe Later
                </button>

                {hasSafeCta &&
                  (isExternal ? (
                    <a
                      href={banner.ctaUrl!.trim()}
                      target={banner.openInNewTab === false ? undefined : "_blank"}
                      rel={banner.openInNewTab === false ? undefined : "noopener noreferrer"}
                      onClick={() => {
                        onCtaClick?.();
                        onClose();
                      }}
                      className="group inline-flex h-11 w-full sm:w-auto sm:flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-extrabold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] cursor-pointer"
                      style={{
                        background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 78%, #000) 100%)`,
                        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 12px 28px -8px ${accent}`,
                      }}
                    >
                      <span>{banner.ctaLabel!.trim()}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </a>
                  ) : (
                    <Link
                      href={banner.ctaUrl!.trim()}
                      onClick={() => {
                        onCtaClick?.();
                        onClose();
                      }}
                      className="group inline-flex h-11 w-full sm:w-auto sm:flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-extrabold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98]"
                      style={{
                        background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 78%, #000) 100%)`,
                        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 12px 28px -8px ${accent}`,
                      }}
                    >
                      <span>{banner.ctaLabel!.trim()}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PromoPopupModal() {
  const pathname = usePathname();
  const { promoState, hydrated, recordImpression, recordClick } = usePromoPopupsStore();
  const [activeBanner, setActiveBanner] = useState<PromoPopupBanner | null>(null);
  const triggeredForLoadRef = useRef(false);

  useEffect(() => {
    if (!hydrated || triggeredForLoadRef.current) return;
    if (!promoState.settings.enabled) return;
    if (promoState.banners.length === 0) return;

    const currentPath = pathname || "/";
    const isExcluded = promoState.settings.excludedPathPrefixes.some((prefix) =>
      currentPath.startsWith(prefix)
    );
    if (isExcluded) return;

    try {
      if (
        promoState.settings.showOncePerSession &&
        window.sessionStorage.getItem(SESSION_SHOWN_KEY) === "1"
      ) {
        return;
      }
      if (promoState.settings.cooldownMinutes > 0) {
        const lastDismissed = Number(
          window.localStorage.getItem(PROMO_LAST_DISMISSED_AT_KEY) || "0"
        );
        const cooldownMs = promoState.settings.cooldownMinutes * 60 * 1000;
        if (lastDismissed > 0 && Date.now() - lastDismissed < cooldownMs) {
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    const delayMs = Math.max(0.5, promoState.settings.delaySeconds ?? 2.5) * 1000;
    let observer: MutationObserver | null = null;
    let retryTimer: number | null = null;

    const showPromoNow = () => {
      if (triggeredForLoadRef.current) return;

      let lastShownId: string | null = null;
      try {
        lastShownId = window.localStorage.getItem(PROMO_LAST_SHOWN_KEY);
      } catch {
        // ignore
      }

      const nextBanner = pickNextPromoBanner(
        promoState.banners,
        promoState.settings.rotationMode,
        lastShownId
      );
      if (!nextBanner) return;

      triggeredForLoadRef.current = true;
      setActiveBanner(nextBanner);
      recordImpression(nextBanner.id);

      try {
        window.localStorage.setItem(PROMO_LAST_SHOWN_KEY, nextBanner.id);
        window.sessionStorage.setItem(SESSION_SHOWN_KEY, "1");
      } catch {
        // ignore
      }
    };

    const tryTrigger = () => {
      if (triggeredForLoadRef.current) return;
      const existingDialog = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (!existingDialog) {
        showPromoNow();
        return;
      }

      // Another modal (e.g. Welcome Guide) is open; wait for it to close then show promo
      if (!observer && typeof MutationObserver !== "undefined") {
        observer = new MutationObserver(() => {
          const stillOpen = document.querySelector('[role="dialog"][aria-modal="true"]');
          if (!stillOpen && !triggeredForLoadRef.current) {
            observer?.disconnect();
            observer = null;
            retryTimer = window.setTimeout(tryTrigger, 650);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
      }
    };

    const timer = window.setTimeout(tryTrigger, delayMs);

    return () => {
      window.clearTimeout(timer);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      observer?.disconnect();
    };
  }, [hydrated, pathname, promoState, recordImpression]);

  function handleClose() {
    setActiveBanner(null);
    try {
      window.localStorage.setItem(PROMO_LAST_DISMISSED_AT_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  }

  if (!activeBanner) return null;

  return (
    <PromoPopupView
      banner={activeBanner}
      onClose={handleClose}
      onCtaClick={() => recordClick(activeBanner.id)}
    />
  );
}
