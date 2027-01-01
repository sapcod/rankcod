"use client";

import type { MediaPurpose } from "@/services/media";

export interface UploadedPersistedImage {
  url: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: "square" | "horizontal" | "vertical";
  optimizedBytes: number;
  savedPercent: number;
  storage: "mysql" | "disk" | "inline";
}

/**
 * Uploads an image through Degepe's server-side Sharp optimizer (/api/v1/media/upload)
 * which validates magic bytes, blocks SVG XSS, strips EXIF/GPS, and encodes WebP,
 * then persists the resulting binary in Hostinger MySQL / disk cache via /api/v1/media/banner
 * so state snapshots only store tiny immutable URLs.
 */
export async function uploadAndPersistImage(
  file: File,
  purpose: MediaPurpose,
  prefix: string
): Promise<{ ok: true; asset: UploadedPersistedImage } | { ok: false; error: string }> {
  if (!file || !file.type.startsWith("image/")) {
    return { ok: false, error: "Please select a valid image file (PNG, JPG, WebP, or AVIF)." };
  }
  if (file.type === "image/svg+xml") {
    return { ok: false, error: "SVG uploads are blocked for security. Use PNG, JPG, or WebP." };
  }
  const maxBytes = purpose === "GALLERY" || purpose === "BANNER" ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `Image exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit.`,
    };
  }

  try {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", purpose);

    const optRes = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
    const optData = await optRes.json().catch(() => ({}));
    if (!optRes.ok || !optData.ok || !optData.asset) {
      return { ok: false, error: optData.error || "Image optimization failed." };
    }

    const opt = optData.asset as {
      dataUrl: string;
      width: number;
      height: number;
      aspectRatio: number;
      orientation: "square" | "horizontal" | "vertical";
      optimizedBytes: number;
      savedPercent: number;
    };

    // Persist to permanent MySQL/disk media endpoint so snapshots stay tiny
    let finalUrl = opt.dataUrl;
    let storage: "mysql" | "disk" | "inline" = "inline";
    try {
      const saveRes = await fetch("/api/v1/media/banner", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: opt.dataUrl, prefix }),
      });
      const saveData = (await saveRes.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        storage?: "mysql" | "disk";
      };
      if (saveRes.ok && saveData.ok && saveData.url) {
        finalUrl = saveData.url;
        storage = saveData.storage ?? "disk";
      }
    } catch {
      // Fallback to inline optimized WebP data URL if banner endpoint fails transiently
    }

    return {
      ok: true,
      asset: {
        url: finalUrl,
        width: opt.width,
        height: opt.height,
        aspectRatio: opt.aspectRatio,
        orientation: opt.orientation,
        optimizedBytes: opt.optimizedBytes,
        savedPercent: opt.savedPercent,
        storage,
      },
    };
  } catch {
    return { ok: false, error: "Network error while uploading image. Please try again." };
  }
}

export function isSafeLinkUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
