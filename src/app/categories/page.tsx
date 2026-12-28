"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, ArrowUpRight, ExternalLink, Link2, Search } from "lucide-react";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { CategoryIcon } from "@/components/category-icon";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { AVATAR_DISPLAY_SIZES } from "@/services/media";
import { formatUsdCents } from "@/lib/utils";

export default function CategoriesPage() {
  const { state } = useDemoStore();
  const { platform } = usePlatformStore();
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();
  const filteredCategories = INITIAL_CATEGORIES.filter((cat) =>
    q ? `${cat.name} ${cat.group} ${cat.description}`.toLowerCase().includes(q) : true
  );

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-7">
      {/* Centered Transparent Hero with Animated Social Icons */}
      <section className="relative w-full overflow-hidden py-8 sm:py-11 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            {INITIAL_CATEGORIES.length} Active Social Platforms &amp; Categories
          </span>
          <h1 className="text-[clamp(1.85rem,3.6vw,2.65rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Explore Your Interests. Discover Incredible Creators.
          </h1>
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[var(--fg-muted)]">
            Discover creators, brands and communities across your favourite social media platforms.
          </p>

          <div className="mx-auto flex max-w-xl flex-wrap sm:flex-nowrap items-center justify-center gap-2 pt-1">
            <div className="relative w-full sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <label htmlFor="cat-search" className="sr-only">
                Search categories
              </label>
              <input
                id="cat-search"
                name="categorySearch"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search YouTube, Instagram, TikTok..."
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs font-medium text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <Link
              href="/creators"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] whitespace-nowrap"
            >
              Explore Creators
            </Link>
            <Link
              href="/promote"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white whitespace-nowrap hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              List Profile <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredCategories.map((cat) => {
          const allCatListings = state.listings.filter((l) => {
            if (l.status !== "ACTIVE" && l.status !== "APPROVED") return false;
            const p = l.platform.toLowerCase();
            const key = cat.slug === "x-twitter" ? "twitter" : cat.slug.split("-")[0];
            return (
              l.categorySlug === cat.slug ||
              l.platformSlug === cat.slug ||
              (cat.slug === "x-twitter" ? p === "x" || p.includes("twitter") : p.includes(key))
            );
          });
          const catListings = [...allCatListings]
            .sort((a, b) => (b.bids.YEARLY ?? 0) - (a.bids.YEARLY ?? 0))
            .slice(0, 3);
          const iconName = platform.categoryIconOverrides[cat.slug] ?? cat.icon;

          return (
            <div
              key={cat.slug}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hover:border-[var(--accent)]/50 transition-colors"
            >
              <Link href={`/categories/${cat.slug}`} className="group flex items-start gap-3 min-h-[4.5rem]">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-muted)] transition-transform group-hover:scale-105">
                  <CategoryIcon name={iconName} slug={cat.slug} className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
                      {cat.group}
                    </p>
                    <span className="rounded-md bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)] tabular-nums">
                      {allCatListings.length}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[var(--fg)] group-hover:underline">
                    {cat.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)] line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </Link>

              {/* Up to 3 Top Creators Under Each Category */}
              <div className="flex-1 space-y-2 border-t border-[var(--border)] pt-3">
                {catListings.length > 0 ? (
                  catListings.map((item, idx) => {
                    const hasBio = Boolean(platform.bioPages[item.slug]?.published);
                    const media = platform.creatorMedia[item.slug];
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)]/60 px-2.5 py-2 text-xs hover:bg-[var(--surface-muted)] transition-colors"
                      >
                        <Link
                          href={`/creator/${item.slug}`}
                          className="flex items-center gap-2 min-w-0 flex-1"
                        >
                          <span
                            className="font-bold tabular-nums w-4 shrink-0 text-[11px]"
                            style={{ color: idx === 0 ? "var(--accent)" : "var(--fg-muted)" }}
                          >
                            #{idx + 1}
                          </span>
                          <div className="relative shrink-0">
                            <CreatorAvatar
                              name={item.displayName}
                              initials={item.initials}
                              src={media?.src}
                              imageType={media?.imageType ?? "INITIALS"}
                              accentGradient={item.accentColor}
                              sizePx={AVATAR_DISPLAY_SIZES.category - 10}
                              roundedClass="rounded-full"
                              cropZoom={media?.cropZoom}
                              cropX={media?.cropX}
                              cropY={media?.cropY}
                              rotation={media?.rotation}
                            />
                            <span className="absolute -bottom-0.5 -right-0.5 ring-1 ring-[var(--surface)] rounded-sm">
                              <PlatformIcon platform={item.platform} sizePx={11} />
                            </span>
                          </div>
                          <span className="truncate font-semibold text-[var(--fg)] hover:underline">
                            {item.displayName}
                          </span>
                          {item.isVerified && (
                            <ShieldCheck className="h-3 w-3 shrink-0 text-[#10B981]" />
                          )}
                        </Link>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="font-bold tabular-nums text-[11px]"
                            style={{ color: "var(--accent)" }}
                          >
                            {formatUsdCents(item.bids.YEARLY ?? 0, { compact: true })}
                          </span>
                          {hasBio && (
                            <Link
                              href={`/bio/${item.slug}`}
                              title={`View ${item.displayName} Bio Page`}
                              className="rounded-md p-1 text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                            >
                              <Link2 className="h-3 w-3" />
                            </Link>
                          )}
                          <a
                            href={item.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            title={`Open ${item.platform} profile`}
                            aria-label={`Open ${item.displayName} on ${item.platform}`}
                            className="rounded-md p-1 text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-[var(--border)] px-3 py-2 text-xs">
                    <span className="text-[var(--fg-muted)]">No listings yet</span>
                    <Link
                      href={`/promote?category=${cat.slug}`}
                      className="font-semibold hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      Claim #1 ($1) →
                    </Link>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <Link
                  href={`/creators?category=${cat.slug}`}
                  className="text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  Organic view
                </Link>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  Explore →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
