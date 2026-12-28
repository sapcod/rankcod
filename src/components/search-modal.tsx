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
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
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

  // Only compute results when the user actually types something (no pre-results)
  const matchedListings = useMemo(() => {
    if (!trimmed) return [];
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
      .sort((a, b) => (b.bids.YEARLY ?? 0) - (a.bids.YEARLY ?? 0))
      .slice(0, 8);
  }, [publicListings, trimmed]);

  const matchedCategories = useMemo(() => {
    if (!trimmed) return [];
    return INITIAL_CATEGORIES.filter((c) => {
      const hay = `${c.name} ${c.slug} ${c.description}`.toLowerCase();
      return hay.includes(trimmed);
    }).slice(0, 6);
  }, [trimmed]);

  const matchedBattles = useMemo(() => {
    if (!trimmed) return [];
    const battles = engagement.battles ?? [];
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
      className="cr-backdrop-in fixed inset-0 z-[120] flex items-start justify-center bg-black/55 backdrop-blur-md px-3 pt-20 sm:pt-28 pb-6"
      role="dialog"
      aria-modal="true"
      aria-label="Live Search"
      onClick={onClose}
    >
      <div
        className="cr-modal-pop w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Search Bar Only (no pre-populated results on open) */}
        <div className="flex items-center gap-3 px-5 py-4 sm:px-6 sm:py-5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Search className="h-5 w-5" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search creators, @handles, platforms, or battles..."
            aria-label="Search creators, platforms, and battles"
            className="w-full bg-transparent text-base sm:text-lg font-medium text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search popup"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Live Search Results — rendered ONLY after the user starts typing */}
        {trimmed.length > 0 && (
          <div className="cr-results-in max-h-[60vh] overflow-y-auto border-t border-[var(--border)] p-3 sm:p-4 space-y-4">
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
                {matchedListings.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center justify-between px-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                        Creators ({matchedListings.length})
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
                                ${((item.bids.YEARLY ?? 0) / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}
                              </span>
                              <ArrowUpRight className="h-4 w-4 text-[var(--fg-muted)] group-hover:text-[var(--fg)]" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {matchedCategories.length > 0 && (
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 px-2">
                      <Layers className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                        Platforms ({matchedCategories.length})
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
        )}
      </div>
    </div>
  );
}
