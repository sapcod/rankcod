"use client";

export interface FetchedAvatarResult {
  ok: boolean;
  src?: string;
  imageType?: "SOCIAL_IMAGE" | "LOGO";
}

function isSafeImageSrc(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/api/v1/media/")) return true;
  if (/^https:\/\//i.test(trimmed)) return true;
  return false;
}

/**
 * Safely fetches the public profile picture (social) or favicon/logo (website)
 * through our SSRF-guarded server endpoints. Never throws and never returns unsafe URLs.
 */
export async function fetchVerifiedAccountAvatar(
  publicUrl: string,
  platform?: string
): Promise<FetchedAvatarResult> {
  if (!publicUrl || typeof window === "undefined") return { ok: false };
  const isWebsite = (platform ?? "").toLowerCase() === "website";
  const endpoint = isWebsite
    ? `/api/v1/website/icon?url=${encodeURIComponent(publicUrl)}`
    : `/api/v1/social/avatar?url=${encodeURIComponent(publicUrl)}`;

  try {
    const res = await fetch(endpoint, { cache: "no-store" });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      ok?: boolean;
      avatarUrl?: string;
      iconUrl?: string;
      kind?: string;
    };
    const candidate = data.avatarUrl || data.iconUrl || "";
    if (data.ok && isSafeImageSrc(candidate)) {
      return {
        ok: true,
        src: candidate,
        imageType: data.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE",
      };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
