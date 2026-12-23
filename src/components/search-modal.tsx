"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  X,
  ArrowUpRight,
  BadgeCheck,
  Swords,
  Layers,
  Sparkles,
} from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { INITIAL_CATEGORIES } from "@/data/catalog";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();
  const { engagement } = useEngagementStore();

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const trimmed = query.trim().toLowerCase();

  const publicListings = useMemo(
    () =>
      demoState.listings.filter(
        (l) => l.status === "ACTIVE" || l.status === "APPROVED"
      ),
    [demoState.listings]
  );

  const matchedListings = useMemo(() => {
    if (!trimmed) {
      return [...publicListings]
        .sort((a, b) => b.bids.ALL_TIME - a.bids.ALL_TIME)
        .slice(0, 6);
    }
    return publicListings
      .filter((l) => {
        const hay = [
          l.displayName,
          l.title,
          l.handle,
          l.platform,
          l.category,
          l.countryCode,
          l.description,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(trimmed);
      })
      .sort((a, b) => b.bids.ALL_TIME - a.bids.ALL_TIME)
      .slice(0, 8);
  }, [publicListings, trimmed]);

  const matchedCategories = useMemo(() => {
    if (!trimmed) return INITIAL_CATEGORIES.slice(0, 6);
    return INITIAL_CATEGORIES.filter((c) => {
      const hay = `${c.name} ${c.slug} ${c.description}`.toLowerCase();
      return hay.includes(trimmed);
    }).slice(0, 6);
  }, [trimmed]);

  const matchedBattles = useMemo(() => {
    const battles = engagement.battles ?? [];
    if (!trimmed) return [];
    return battles
      .filter((b) => {
        const hay = `${b.title} ${b.creatorAName} ${b.creatorBName} ${b.typeLabel} ${b.creatorAPlatform} ${b.creatorBPlatform}`.toLowerCase();
        return hay.includes(trimmed);
      })
      .slice(0, 4);
  }, [engagement.battles, trimmed]);

  if (!open) return null;

  const hasResults =
    matchedListings.length > 0 ||
    matchedCategories.length > 0 ||
    matchedBattles.length > 0;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center bg-black/55 backdrop-blur-xs px-3 pt-12 sm:pt-20 pb-6"
      role="dialog"
      aria-modal="true"
      aria-label="Live Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
          <Search
            className="h-5 w-5 shrink-0"
            style={{ color: "var(--accent)" }}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creators, @handles, YouTube, Instagram, battles..."
            aria-label="Search creators, platforms, and battles"
            className="w-full bg-transparent text-sm sm:text-base font-medium text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search popup"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[11px] font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Live Search Results Body */}
        <div className="max-h-[68vh] overflow-y-auto p-3 sm:p-4 space-y-4">
          {!hasResults ? (
            <div className="py-10 text-center space-y-2">
              <Sparkles className="mx-auto h-7 w-7 text-[var(--fg-muted)]" />
              <p className="text-sm font-bold text-[var(--fg)]">
                No results found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                Try searching by creator name, @handle, platform (YouTube, Instagram, X), or country code.
              </p>
            </div>
          ) : (
            <>
              {/* Creators / Listings */}
              {matchedListings.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      {trimmed ? `Creators (${matchedListings.length})` : "Top Creators"}
                    </span>
                    <Link
                      href="/creators"
                      onClick={onClose}
                      className="text-[11px] font-bold hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      View all →
                    </Link>
                  </div>
                  <div className="space-y-1">
                    {matchedListings.map((item) => {
                      const slug = item.slug || item.id;
                      const media = platform.creatorMedia[slug];
                      return (
                        <Link
                          key={item.id}
                          href={`/creator/${encodeURIComponent(slug)}`}
                          onClick={onClose}
                          className="group flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--surface-muted)] transition-colors"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative shrink-0">
                              <CreatorAvatar
                                name={item.displayName}
                                initials={item.initials}
                                src={media?.src}
                                imageType={media?.imageType ?? "INITIALS"}
                                accentGradient={item.accentColor}
                                sizePx={40}
                                roundedClass="rounded-full"
                                cropZoom={media?.cropZoom}
                                cropX={media?.cropX}
                                cropY={media?.cropY}
                                rotation={media?.rotation}
                              />
                              <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[var(--surface)] p-[1px]">
                                <PlatformIcon
                                  platform={item.platform}
                                  sizePx={14}
                                  className="rounded-full"
                                />
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1 truncate text-sm font-bold text-[var(--fg)]">
                                <span className="truncate">{item.displayName}</span>
                                {item.isVerified && (
                                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                )}
                              </p>
                              <p className="truncate text-xs text-[var(--fg-muted)]">
                                {item.platform} · {item.handle} · {item.countryCode}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className="text-xs font-extrabold tabular-nums"
                              style={{ color: "var(--accent)" }}
                            >
                              ${(item.bids.ALL_TIME / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}
                            </span>
                            <ArrowUpRight className="h-4 w-4 text-[var(--fg-muted)] group-hover:text-[var(--fg)]" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Social Platforms / Categories */}
              {matchedCategories.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5 px-2">
                    <Layers className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      {trimmed ? `Platforms (${matchedCategories.length})` : "Popular Platforms"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {matchedCategories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categories/${cat.slug}`}
                        onClick={onClose}
                        className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors"
                      >
                        <PlatformIcon
                          platform={cat.name}
                          sizePx={18}
                          className="rounded-md"
                        />
                        <span className="truncate">{cat.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Battles */}
              {matchedBattles.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5 px-2">
                    <Swords className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      Battles ({matchedBattles.length})
                    </span>
                  </div>
                  <div className="space-y-1">
                    {matchedBattles.map((b) => (
                      <Link
                        key={b.id}
                        href={`/battles/${b.slug}`}
                        onClick={onClose}
                        className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--surface-muted)] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--fg)]">
                            {b.title}
                          </p>
                          <p className="truncate text-xs text-[var(--fg-muted)]">
                            {b.creatorAName} vs {b.creatorBName} · {b.typeLabel}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                          LIVE
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-2 text-[11px] font-medium text-[var(--fg-muted)]">
          <span>Live results update automatically as you type.</span>
          <span className="hidden sm:inline">Shortcut: Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  );
}
