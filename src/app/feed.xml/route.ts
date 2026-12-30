import { NextResponse } from "next/server";
import { BRAND } from "@/config/brand";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { escapeXml } from "@/lib/seo";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export const revalidate = 3600;

interface FeedItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  category?: string;
}

export async function GET() {
  const base = BRAND.url.replace(/\/+$/, "");
  const nowRfc = new Date().toUTCString();

  const items: FeedItem[] = [
    {
      title: `${BRAND.name} Sponsored Leaderboards — Daily, Weekly, Monthly & 3 Months`,
      link: `${base}/leaderboard`,
      description:
        "Transparent promotional discovery leaderboards starting at $1.00 USD, strictly separated from People's Choice — Free voting.",
      pubDate: nowRfc,
      category: "Leaderboards",
    },
    {
      title: `Sell Digital Products & Online Courses on ${BRAND.name}`,
      link: `${base}/sell`,
      description:
        "Launch eBooks, PDFs, templates, presets, online courses, and 1:1 bookings on your /bio/handle storefront and keep 95%–99% of every eligible sale.",
      pubDate: nowRfc,
      category: "Creator Commerce",
    },
    {
      title: "Creator Battles — 100% Free Voting Arena",
      link: `${base}/battles`,
      description:
        "Vote 100% free in live 1v1 Creator Battles and tournaments with zero paid advantage.",
      pubDate: nowRfc,
      category: "Battles",
    },
    {
      title: "Discover Verified Creators Across 32+ Categories",
      link: `${base}/creators`,
      description:
        "Browse verified YouTube, Instagram, TikTok, X, LinkedIn, GitHub, Twitch, Spotify, and website creators worldwide.",
      pubDate: nowRfc,
      category: "Discovery",
    },
    ...INITIAL_CATEGORIES.slice(0, 12).map((cat) => ({
      title: `Top ${cat.name} Creators on ${BRAND.name}`,
      link: `${base}/categories/${cat.slug}`,
      description: cat.description,
      pubDate: nowRfc,
      category: cat.group,
    })),
  ];

  if (isDatabaseConfigured()) {
    try {
      const listings = await prisma.listing.findMany({
        where: { status: { in: ["APPROVED", "ACTIVE"] } },
        select: { slug: true, displayName: true, description: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 25,
      });
      for (const l of listings) {
        items.push({
          title: l.displayName,
          link: `${base}/listings/${encodeURIComponent(l.slug)}`,
          description: l.description || `Explore ${l.displayName} on ${BRAND.name}.`,
          pubDate: (l.updatedAt || new Date()).toUTCString(),
          category: "Listing",
        });
      }
    } catch {
      // ignore if DB unreachable
    }
  }

  const itemsXml = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${escapeXml(item.pubDate)}</pubDate>${
        item.category ? `\n      <category>${escapeXml(item.category)}</category>` : ""
      }
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(BRAND.name)} — ${escapeXml(BRAND.tagline)}</title>
    <link>${escapeXml(base)}</link>
    <description>${escapeXml(BRAND.description)}</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(nowRfc)}</lastBuildDate>
    <atom:link href="${escapeXml(`${base}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
