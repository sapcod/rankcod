import type { Metadata } from "next";
import { BRAND } from "@/config/brand";

export type OgVariant =
  | "default"
  | "sell"
  | "product"
  | "creator"
  | "leaderboard"
  | "battle"
  | "legal";

export interface OgImageParams {
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: string;
  variant?: OgVariant;
  handle?: string;
  price?: string;
  initials?: string;
  meta?: string[];
  path?: string;
  tc?: string; // Optional locked theme snapshot ("PRIMARY-HOVER-BG-SURFACE")
}

function inferVariantFromPath(path: string): OgVariant {
  const p = path.toLowerCase();
  if (p.startsWith("/sell") || p.startsWith("/studio")) return "sell";
  if (p.includes("/bio/") && p.includes("/p/")) return "product";
  if (p.startsWith("/bio/") || p.startsWith("/creator/") || p.startsWith("/media-kit/")) return "creator";
  if (p.startsWith("/leaderboard") || p.startsWith("/categories") || p.startsWith("/platform") || p.startsWith("/promote") || p.startsWith("/winners") || p.startsWith("/hall-of-fame")) return "leaderboard";
  if (p.startsWith("/battles")) return "battle";
  if (
    p.startsWith("/terms") ||
    p.startsWith("/privacy") ||
    p.startsWith("/refund") ||
    p.startsWith("/rules") ||
    p.startsWith("/cookies") ||
    p.startsWith("/disclosure") ||
    p.startsWith("/about") ||
    p.startsWith("/faq") ||
    p.startsWith("/contact") ||
    p.startsWith("/how-it-works") ||
    p.startsWith("/acceptable-use") ||
    p.startsWith("/grievance") ||
    p.startsWith("/imprint") ||
    p.startsWith("/security")
  ) {
    return "legal";
  }
  return "default";
}

export function buildOgImageUrl({
  title,
  subtitle = BRAND.tagline,
  badge,
  accent,
  variant,
  handle,
  price,
  initials,
  meta,
  path,
  tc,
}: OgImageParams): string {
  const params = new URLSearchParams();
  params.set("title", title.slice(0, 88));
  if (subtitle) params.set("subtitle", subtitle.slice(0, 145));
  if (badge) params.set("badge", badge.slice(0, 38));
  if (accent) params.set("accent", accent);
  const resolvedVariant = variant ?? (path ? inferVariantFromPath(path) : "default");
  params.set("variant", resolvedVariant);
  if (handle) params.set("handle", handle.slice(0, 34));
  if (price) params.set("price", price.slice(0, 24));
  if (initials) params.set("initials", initials.slice(0, 3));
  if (meta && meta.length > 0) params.set("meta", meta.slice(0, 3).join("|"));
  if (path) params.set("path", path);
  if (tc) params.set("tc", tc);
  return `${BRAND.url}/api/og?${params.toString()}`;
}

export function toAbsoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BRAND.url.replace(/\/+$/, "")}${normalized}`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildPageMetadata({
  title,
  description = BRAND.description,
  path = "/",
  badge,
  accent,
  variant,
  handle,
  price,
  initials,
  meta,
  keywords,
  tc,
  noIndex = false,
  type = "website",
}: {
  title: string;
  description?: string;
  path?: string;
  badge?: string;
  accent?: string;
  variant?: OgVariant;
  handle?: string;
  price?: string;
  initials?: string;
  meta?: string[];
  keywords?: string[];
  tc?: string;
  noIndex?: boolean;
  type?: "website" | "article" | "profile";
}): Metadata {
  const canonicalUrl = toAbsoluteUrl(path);
  const ogImageUrl = buildOgImageUrl({
    title,
    subtitle: description,
    badge,
    accent,
    variant,
    handle,
    price,
    initials,
    meta,
    path,
    tc,
  });

  return {
    title,
    description,
    keywords,
    authors: [{ name: BRAND.name, url: BRAND.url }],
    creator: BRAND.name,
    publisher: BRAND.name,
    icons: tc
      ? {
          icon: [{ url: `/api/favicon?tc=${encodeURIComponent(tc)}`, type: "image/svg+xml" }],
          shortcut: `/api/favicon?tc=${encodeURIComponent(tc)}`,
        }
      : {
          icon: [{ url: "/api/favicon", type: "image/svg+xml" }],
          shortcut: "/api/favicon",
        },
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: `${title} | ${BRAND.name}`,
      description,
      url: canonicalUrl,
      siteName: BRAND.name,
      type,
      locale: "en_US",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${title} — ${BRAND.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${BRAND.name}`,
      description,
      images: [ogImageUrl],
    },
  };
}
