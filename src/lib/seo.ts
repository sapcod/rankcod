import type { Metadata } from "next";
import { BRAND } from "@/config/brand";

export interface OgImageParams {
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: string;
}

export function buildOgImageUrl({
  title,
  subtitle = BRAND.tagline,
  badge = "GLOBAL CREATOR ECOSYSTEM",
  accent = "#1818F5",
}: OgImageParams): string {
  const params = new URLSearchParams();
  params.set("title", title.slice(0, 90));
  if (subtitle) params.set("subtitle", subtitle.slice(0, 140));
  if (badge) params.set("badge", badge.slice(0, 40));
  if (accent) params.set("accent", accent);
  return `${BRAND.url}/api/og?${params.toString()}`;
}

export function buildPageMetadata({
  title,
  description = BRAND.description,
  path = "/",
  badge = "DEGEPE",
  keywords,
  noIndex = false,
  type = "website",
}: {
  title: string;
  description?: string;
  path?: string;
  badge?: string;
  keywords?: string[];
  noIndex?: boolean;
  type?: "website" | "article" | "profile";
}): Metadata {
  const canonicalUrl = path.startsWith("http") ? path : `${BRAND.url}${path.startsWith("/") ? path : `/${path}`}`;
  const ogImageUrl = buildOgImageUrl({ title, subtitle: description, badge });

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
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
