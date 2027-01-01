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

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return "Ended";
  const totalSec = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={banner.title || "Promotional Announcement"}
      onClick={onClose}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-[#060B16]/75 backdrop-blur-md p-3 sm:p-5 cr-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/15 bg-[var(--surface)] shadow-[0_32px_80px_-16px_rgba(0,0,0,0.65)] cr-modal-pop"
      >
        {/* Preview Label */}
        {isPreview && (
          <div className="absolute left-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md">
            <Sparkles className="h-3 w-3" /> Admin Preview
          </div>
        )}

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close promotion"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md border border-white/20 transition hover:bg-black/80 hover:scale-105 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Image Banner */}
        <div className="relative w-full bg-[#0B1221] overflow-hidden flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={banner.imageUrl}
            alt={banner.imageAlt || banner.title || "Degepe Promotion"}
            className="w-full max-h-[62vh] object-contain sm:object-cover"
          />
          {/* Top-left Promo Badge */}
          {!isPreview && banner.badgeText?.trim() && (
            <span
              className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-lg"
              style={{ backgroundColor: accent }}
            >
              <Sparkles className="h-3 w-3" />
              {banner.badgeText.trim()}
            </span>
          )}
          {/* Live Expiry Countdown Pill */}
          {banner.showCountdown && remainingMs !== null && remainingMs > 0 && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md border border-white/15 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-amber-300" />
              Ends in {formatCountdown(remainingMs)}
            </span>
          )}
        </div>

        {/* Optional Copy & CTA Footer */}
        {hasCopy && (
          <div className="p-5 sm:p-6 space-y-3 bg-[var(--surface)]">
            {banner.title?.trim() && (
              <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--fg)] leading-snug">
                {banner.title.trim()}
              </h3>
            )}
            {banner.subtitle?.trim() && (
              <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                {banner.subtitle.trim()}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
                    className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition hover:opacity-92 cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    <span>{banner.ctaLabel!.trim()}</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                ) : (
                  <Link
                    href={banner.ctaUrl!.trim()}
                    onClick={() => {
                      onCtaClick?.();
                      onClose();
                    }}
                    className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition hover:opacity-92"
                    style={{ backgroundColor: accent }}
                  >
                    <span>{banner.ctaLabel!.trim()}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ))}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] transition cursor-pointer"
              >
                Maybe Later
              </button>
            </div>
          </div>
        )}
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
    const timer = window.setTimeout(() => {
      // Re-check if another modal (like Welcome Guide) is already visible
      const existingDialog = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (existingDialog) return;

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
    }, delayMs);

    return () => window.clearTimeout(timer);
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
