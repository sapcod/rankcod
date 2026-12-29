"use client";

import { useState, useEffect } from "react";
import { Share2, Copy, Check, X, Download } from "lucide-react";
import { loadGlobalThemeConfig } from "@/components/global-theme-applier";
import {
  encodeThemeSnapshot,
  resolveThemeSnapshotFromConfig,
} from "@/lib/og-theme";

function appendThemeSnapshotParam(rawUrl: string, tc: string): string {
  try {
    const isRelative = rawUrl.startsWith("/");
    const base =
      typeof window !== "undefined" ? window.location.origin : "https://www.degepe.com";
    const parsed = new URL(rawUrl, base);
    parsed.searchParams.set("tc", tc);
    return isRelative
      ? `${parsed.pathname}${parsed.search}${parsed.hash}`
      : parsed.toString();
  } catch {
    return rawUrl;
  }
}

interface ShareModalProps {
  title: string;
  url: string;
  label?: string;
  subtitle?: string;
  badge?: string;
  variant?: "default" | "sell" | "product" | "creator" | "leaderboard" | "battle" | "legal";
  handle?: string;
  price?: string;
  className?: string;
}

export function ShareButton({
  title,
  url,
  label,
  subtitle,
  badge,
  variant = "creator",
  handle,
  price,
  className = "",
}: ShareModalProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [themeToken, setThemeToken] = useState<string>("");

  useEffect(() => {
    const captureTheme = () => {
      try {
        const cfg = loadGlobalThemeConfig();
        const { snapshot } = resolveThemeSnapshotFromConfig(cfg);
        setThemeToken(encodeThemeSnapshot(snapshot));
      } catch {
        // ignore theme read errors
      }
    };
    captureTheme();
    window.addEventListener("crestrank-theme-updated", captureTheme);
    window.addEventListener("storage", captureTheme);
    return () => {
      window.removeEventListener("crestrank-theme-updated", captureTheme);
      window.removeEventListener("storage", captureTheme);
    };
  }, []);

  const getCurrentThemeToken = (): string => {
    try {
      const cfg = loadGlobalThemeConfig();
      const { snapshot } = resolveThemeSnapshotFromConfig(cfg);
      return encodeThemeSnapshot(snapshot);
    } catch {
      return themeToken;
    }
  };

  const activeTc = themeToken || getCurrentThemeToken();
  const relativePath = url.startsWith("/") ? url : "/";
  const baseFullUrl =
    typeof window !== "undefined" && url.startsWith("/")
      ? `${window.location.origin}${url}`
      : url;
  const fullUrl = activeTc ? appendThemeSnapshotParam(baseFullUrl, activeTc) : baseFullUrl;

  const previewParams = new URLSearchParams();
  previewParams.set("title", title.slice(0, 80));
  if (subtitle) previewParams.set("subtitle", subtitle.slice(0, 140));
  if (badge) previewParams.set("badge", badge.slice(0, 36));
  previewParams.set("variant", variant);
  if (handle) previewParams.set("handle", handle);
  if (price) previewParams.set("price", price);
  previewParams.set("path", relativePath);
  if (activeTc) previewParams.set("tc", activeTc);
  const previewImgUrl = `/api/og?${previewParams.toString()}`;

  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedText = encodeURIComponent(`Check out ${title} on Degepe!`);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function handleNativeShare(e: React.MouseEvent) {
    e.stopPropagation();
    const freshTc = getCurrentThemeToken();
    setThemeToken(freshTc);
    const shareUrlNow = freshTc ? appendThemeSnapshotParam(baseFullUrl, freshTc) : baseFullUrl;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url: shareUrlNow });
        return;
      } catch {
        // user cancelled or unsupported -> open fallback modal
      }
    }
    setOpen(true);
  }

  const targets = [
    { name: "WhatsApp", href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`, color: "bg-[#25D366]" },
    { name: "Telegram", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`, color: "bg-[#229ED9]" },
    { name: "X / Twitter", href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, color: "bg-[#111827]" },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, color: "bg-[#0A66C2]" },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, color: "bg-[#1877F2]" },
    { name: "Reddit", href: `https://reddit.com/submit?url=${encodedUrl}&title=${encodedText}`, color: "bg-[#FF4500]" },
  ];

  return (
    <>
      <button
        type="button"
        onClick={handleNativeShare}
        aria-label={`Share ${title}`}
        className={`inline-flex items-center gap-1 cursor-pointer ${className}`}
      >
        <Share2 className="h-3.5 w-3.5" />
        {label && <span>{label}</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Share ${title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--fg)]">Share {title}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close share dialog"
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Branded OG Image Preview with real Degepe Logo */}
            <div className="space-y-2">
              <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[#0B1221] aspect-[1200/630]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewImgUrl}
                  alt={`Share preview for ${title}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                <span>Auto-generated branded preview</span>
                <a
                  href={previewImgUrl}
                  download={`degepe-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`}
                  className="inline-flex items-center gap-1 font-semibold hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  <Download className="h-3 w-3" /> Save Image
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {targets.map((t) => (
                <a
                  key={t.name}
                  href={t.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${t.color} rounded-xl px-3 py-2 text-center text-xs font-semibold text-white hover:opacity-90`}
                >
                  {t.name}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2">
              <input
                readOnly
                value={fullUrl}
                aria-label="Share URL"
                className="min-w-0 flex-1 bg-transparent text-xs text-[var(--fg-muted)] outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
