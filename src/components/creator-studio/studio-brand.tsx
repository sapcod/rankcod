"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Download, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Renders the existing Degepe wordmark asset tinted in burnt orange (#EB5000)
 * matching the approved Creator Studio & Public Bio specifications.
 */
export function StudioWordmark({
  href = "/",
  className,
  widthPx = 165,
}: {
  href?: string;
  className?: string;
  widthPx?: number;
}) {
  const heightPx = Math.round(widthPx * 0.28);
  const inner = (
    <span
      className={cn("relative inline-block shrink-0 select-none", className)}
      style={{ width: widthPx, height: heightPx }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/degepe-logo-uploaded.png"
        alt="degepe"
        className="h-full w-full object-contain opacity-0 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[var(--studio-accent,#EB5000)]"
        style={{
          WebkitMaskImage: "url(/degepe-logo-uploaded.png)",
          maskImage: "url(/degepe-logo-uploaded.png)",
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskPosition: "left center",
          maskPosition: "left center",
        }}
      />
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} aria-label="degepe home" className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EB5000] rounded">
      {inner}
    </Link>
  );
}

/** Clean outline social icons matching 03A and 03B */
export function InstagramOutlineIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function YoutubeOutlineIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <polygon points="10,9.2 15.5,12 10,14.8" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

export function XOutlineIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4.5 4.5l15 15" />
      <path d="M19.5 4.5l-15 15" />
    </svg>
  );
}

/** Verified blue checkmark badge — rendered only when verified evidence exists */
export function VerifiedBlueBadge({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("inline-block shrink-0", className)} aria-label="Verified creator">
      <circle cx="12" cy="12" r="10" fill="#2563EB" />
      <path d="M8 12.4l2.7 2.7 5.5-5.8" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function QrShareModal({
  url,
  title,
  onClose,
}: {
  url: string;
  title: string;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: { dark: "#0B101C", light: "#FFFFFF" },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [url]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Download QR code"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 text-center shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-[var(--studio-fg)]">QR Code</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[var(--studio-bg)] text-[var(--studio-fg-secondary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-[var(--studio-fg-secondary)] mb-4 truncate">{url}</p>
        {dataUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={dataUrl} alt={`QR code for ${title}`} className="mx-auto h-52 w-52 rounded-xl border border-[var(--studio-border)]" />
        ) : (
          <div className="mx-auto h-52 w-52 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] animate-pulse" />
        )}
        {dataUrl && (
          <a
            href={dataUrl}
            download={`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-qr.png`}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)]"
          >
            <Download className="h-4 w-4" /> Download PNG
          </a>
        )}
      </div>
    </div>
  );
}
