"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getEnabledSocialPlatformCount } from "@/services/destination-registry";

const SOCIAL_PLATFORM_COUNT = getEnabledSocialPlatformCount();

const ALL_PAGES = [
  {
    href: "/creators",
    title: "Creators Directory",
    desc: `Discover verified creators across ${SOCIAL_PLATFORM_COUNT} enabled social platforms & websites.`,
  },
  {
    href: "/collaborations",
    title: "Collaboration Hub",
    desc: "Barter deals, brand partnerships, paid UGC & joint collabs.",
  },
  {
    href: "/brands",
    title: "For Brands",
    desc: "Launch verified campaigns with transparent #ad disclosures.",
  },
  {
    href: "/agencies",
    title: "For Agencies",
    desc: "Manage consent-first rosters and clear commission splits.",
  },
  {
    href: "/advertise",
    title: "Advertise",
    desc: "Sponsored leaderboards, CPC cards & fraud-shielded banners.",
  },
  {
    href: "/battles",
    title: "Creator Battles",
    desc: "Daily & weekly head-to-head community vote competitions.",
  },
  {
    href: "/marketplace",
    title: "Marketplace",
    desc: "Book fixed-price Reels, YouTube integrations & threads.",
  },
  {
    href: "/gallery",
    title: "Degepe Gallery",
    desc: "Pinterest-style visual showcase of creator moments in every frame size.",
  },
  {
    href: "/community",
    title: "Creator Community",
    desc: "Moderated discussions, polls, collabs, badges & fan clubs.",
  },
  {
    href: "/compare",
    title: "Compare Creators",
    desc: "Side-by-side Growth Score, reach & engagement comparison.",
  },
];

export function RelatedPagesStrip({ currentHref }: { currentHref: string }) {
  const items = ALL_PAGES.filter((p) => p.href !== currentHref).slice(0, 4);

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-[var(--fg)]">Explore Connected Pages</h2>
        <Link href="/ecosystem" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
          View All Ecosystem Pages →
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5 hover:border-[var(--accent)] transition-colors"
          >
            <p className="text-sm font-bold text-[var(--fg)] flex items-center justify-between gap-1">
              <span>{item.title}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fg-muted)] group-hover:text-[var(--accent)]" />
            </p>
            <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
