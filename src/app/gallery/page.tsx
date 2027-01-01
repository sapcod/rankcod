"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Images,
  Search,
  Heart,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Download,
  Share2,
  MapPin,
  Camera,
  Check,
  Maximize2,
  SlidersHorizontal,
} from "lucide-react";
import { useGalleryStore, type GalleryItem } from "@/lib/gallery-store";
import { useLocalAuth } from "@/lib/client-auth";
import { isSafeLinkUrl } from "@/lib/media-persist";
import { cn } from "@/lib/utils";

type SortMode = "FEATURED" | "NEWEST" | "MOST_LIKED";

export default function GalleryPage() {
  const { gallery, likedIds, toggleLike } = useGalleryStore();
  const { user } = useLocalAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [category, setCategory] = useState<string>("All");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("FEATURED");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fullFit, setFullFit] = useState(true);

  const publishedItems = useMemo(
    () => gallery.items.filter((i) => i.isPublished && i.imageUrl),
    [gallery.items]
  );

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of publishedItems) {
      for (const t of item.tags ?? []) {
        const clean = t.trim().toLowerCase();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [publishedItems]);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const c of gallery.settings.categories) set.add(c);
    for (const item of publishedItems) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [gallery.settings.categories, publishedItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = publishedItems.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (selectedTag && !(item.tags ?? []).some((t) => t.toLowerCase() === selectedTag)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.caption ?? "").toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.credit ?? "").toLowerCase().includes(q) ||
        (item.location ?? "").toLowerCase().includes(q) ||
        (item.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });

    if (sort === "MOST_LIKED") {
      return [...list].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0) || b.createdAt.localeCompare(a.createdAt));
    }
    if (sort === "NEWEST") {
      return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return [...list].sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
        b.createdAt.localeCompare(a.createdAt)
    );
  }, [publishedItems, category, selectedTag, search, sort]);

  const activeItem: GalleryItem | null =
    activeIndex !== null && filtered[activeIndex] ? filtered[activeIndex] : null;

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filtered.length === 0) return null;
      return (prev - 1 + filtered.length) % filtered.length;
    });
  }, [filtered.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filtered.length === 0) return null;
      return (prev + 1) % filtered.length;
    });
  }, [filtered.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIndex, goPrev, goNext]);

  async function shareItem(item: GalleryItem) {
    const shareUrl =
      typeof window !== "undefined" ? `${window.location.origin}/gallery?pin=${encodeURIComponent(item.id)}` : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, text: item.caption || item.title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore cancelled share
    }
  }

  const desktopColsClass =
    gallery.settings.defaultColumnsDesktop === 5
      ? "columns-2 sm:columns-3 lg:columns-4 xl:columns-5"
      : gallery.settings.defaultColumnsDesktop === 3
        ? "columns-1 sm:columns-2 lg:columns-3"
        : "columns-2 sm:columns-3 lg:columns-4";

  return (
    <div className="mx-auto w-full max-w-[1360px] px-3.5 py-7 sm:px-6 sm:py-10 space-y-6">
      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-[#0B1221] via-[#131E3A] to-[#1E1B4B] p-6 sm:p-9 text-white shadow-[0_20px_50px_-22px_rgba(11,18,33,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full opacity-35 blur-3xl"
          style={{ backgroundColor: "var(--accent)" }}
        />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-fuchsia-500/20 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white/95 backdrop-blur-sm">
              <Images className="h-3.5 w-3.5 text-amber-300" />
              Pinterest-Style Masonry Archive
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {gallery.settings.pageTitle}
            </h1>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              {gallery.settings.pageSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md text-center">
              <p className="text-lg font-extrabold tabular-nums leading-none">{publishedItems.length}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/70">Photos</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md text-center">
              <p className="text-lg font-extrabold tabular-nums leading-none">
                {publishedItems.filter((i) => i.featured).length}
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-white/70">Featured</p>
            </div>
            {isAdmin && (
              <Link
                href="/admin?tab=gallery"
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-4 text-xs font-extrabold text-[#0B1221] shadow-md transition hover:opacity-92"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Manage Gallery
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Search, Sort & Category Controls */}
      <div className="sticky top-[56px] sm:top-[64px] z-30 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 py-2.5 bg-[var(--bg)]/90 backdrop-blur-lg space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, tags, credits, locations..."
              className="w-full h-11 rounded-2xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--fg)] shadow-2xs focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
            aria-label="Sort gallery"
            className="h-11 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] shadow-2xs cursor-pointer"
          >
            <option value="FEATURED">Featured First</option>
            <option value="NEWEST">Newest Added</option>
            <option value="MOST_LIKED">Most Liked</option>
          </select>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap",
                category === cat
                  ? "border-transparent text-white shadow-xs"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={category === cat ? { backgroundColor: "var(--accent)" } : undefined}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Popular Tags */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-1 text-[11px] font-bold text-rose-600 cursor-pointer"
              >
                <X className="h-3 w-3" /> #{selectedTag}
              </button>
            )}
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer",
                  selectedTag === tag
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "bg-[var(--surface-muted)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pinterest-Style Masonry Grid (Preserves Every Natural Image Size!) */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-20 px-6 text-center space-y-3">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Images className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            {publishedItems.length === 0
              ? "Gallery is getting curated"
              : "No photos match your filter"}
          </h2>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-[var(--fg-muted)]">
            {publishedItems.length === 0
              ? "Degepe photos of every shape and size will appear here in a Pinterest-style masonry wall as soon as they are published."
              : "Try clearing your search, switching categories, or picking another tag."}
          </p>
          {publishedItems.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setSelectedTag(null);
                setSearch("");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Reset Filters
            </button>
          ) : isAdmin ? (
            <Link
              href="/admin?tab=gallery"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Upload Photos in Admin
            </Link>
          ) : null}
        </div>
      ) : (
        <div className={cn(desktopColsClass, "gap-3 sm:gap-4 space-y-3 sm:space-y-4")}>
          {filtered.map((item, idx) => {
            const isLiked = likedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-[var(--border)]/80 bg-[var(--surface)] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(11,18,33,0.35)]"
              >
                <div
                  onClick={() => setActiveIndex(idx)}
                  className="relative w-full overflow-hidden cursor-zoom-in bg-[var(--surface-muted)]"
                >
                  {/* Natural image aspect ratio preserved — zero cropping! */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    className="block w-full h-auto transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />

                  {/* Subtle dark gradient scrim on hover */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  {/* Featured Badge */}
                  {item.featured && (
                    <span
                      className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Sparkles className="h-2.5 w-2.5" /> Featured
                    </span>
                  )}

                  {/* Top-right Action Buttons on Hover */}
                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5 opacity-95 sm:opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(item.id);
                      }}
                      aria-label={isLiked ? "Unlike photo" : "Like photo"}
                      className={cn(
                        "inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold backdrop-blur-md shadow-md transition cursor-pointer",
                        isLiked
                          ? "bg-rose-500 text-white"
                          : "bg-black/55 text-white hover:bg-rose-500"
                      )}
                    >
                      <Heart className={cn("h-3.5 w-3.5", isLiked && "fill-current")} />
                      <span className="tabular-nums">{item.likes ?? 0}</span>
                    </button>
                  </div>

                  {/* Bottom Hover Metadata */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold backdrop-blur-md">
                        {item.category}
                      </span>
                      <Maximize2 className="h-3.5 w-3.5 text-white/85" />
                    </div>
                  </div>
                </div>

                {/* Optional Card Caption Below Photo */}
                {gallery.settings.showCaptionsOnCards && (
                  <div className="px-3 py-2.5 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className="text-left text-xs sm:text-[13px] font-bold text-[var(--fg)] leading-snug hover:text-[var(--accent)] transition-colors cursor-pointer line-clamp-2"
                      >
                        {item.title}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--fg-muted)]">
                      <span className="truncate">{item.credit || item.category}</span>
                      {item.width && item.height && (
                        <span className="shrink-0 font-mono text-[9.5px] opacity-75">
                          {item.width}×{item.height}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Full-Screen Lightbox Modal */}
      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-[155] flex items-center justify-center bg-[#040812]/90 backdrop-blur-md p-2 sm:p-6 cr-backdrop-in"
        >
          {/* Prev / Next Navigation */}
          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Previous photo"
                className="fixed left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/15 hover:bg-white/25 transition cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="Next photo"
                className="fixed right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/15 hover:bg-white/25 transition cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-6xl max-h-[92vh] grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl border border-white/12 bg-[var(--surface)] shadow-2xl"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close lightbox"
              className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md border border-white/20 hover:bg-black/80 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Image Panel */}
            <div className="lg:col-span-8 relative flex items-center justify-center bg-[#060B16] max-h-[58vh] lg:max-h-[92vh] overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeItem.imageUrl}
                alt={activeItem.title}
                onClick={() => setFullFit((f) => !f)}
                className={cn(
                  "transition-all cursor-zoom-in",
                  fullFit ? "max-h-[58vh] lg:max-h-[92vh] w-auto object-contain" : "w-full h-auto"
                )}
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white/85 backdrop-blur-md">
                {activeIndex + 1} / {filtered.length}
              </span>
            </div>

            {/* Details Panel */}
            <div className="lg:col-span-4 flex flex-col justify-between p-5 sm:p-6 overflow-y-auto max-h-[34vh] lg:max-h-[92vh] space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {activeItem.category}
                  </span>
                  {activeItem.featured && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-600 dark:text-amber-400">
                      ★ Featured
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold text-[var(--fg)] leading-snug">
                  {activeItem.title}
                </h2>

                {activeItem.caption && (
                  <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                    {activeItem.caption}
                  </p>
                )}

                <div className="space-y-1.5 text-xs text-[var(--fg-muted)] pt-1">
                  {activeItem.credit && (
                    <p className="flex items-center gap-2">
                      <Camera className="h-3.5 w-3.5 shrink-0" />
                      <span>Photo by <strong className="text-[var(--fg)]">{activeItem.credit}</strong></span>
                    </p>
                  )}
                  {activeItem.location && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{activeItem.location}</span>
                    </p>
                  )}
                  {activeItem.width && activeItem.height && (
                    <p className="font-mono text-[11px] opacity-80">
                      Resolution: {activeItem.width} × {activeItem.height} px
                      {activeItem.orientation ? ` · ${activeItem.orientation}` : ""}
                    </p>
                  )}
                </div>

                {activeItem.tags && activeItem.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeItem.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setSelectedTag(t.toLowerCase());
                          setActiveIndex(null);
                        }}
                        className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleLike(activeItem.id)}
                    className={cn(
                      "inline-flex flex-1 h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition cursor-pointer",
                      likedIds.includes(activeItem.id)
                        ? "border-rose-500/40 bg-rose-500/12 text-rose-500"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-rose-400"
                    )}
                  >
                    <Heart
                      className={cn("h-4 w-4", likedIds.includes(activeItem.id) && "fill-current")}
                    />
                    <span className="tabular-nums">{activeItem.likes ?? 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => shareItem(activeItem)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    {copiedId === activeItem.id ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-500" /> Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" /> Share
                      </>
                    )}
                  </button>

                  {gallery.settings.showDownloadButton && (
                    <a
                      href={activeItem.imageUrl}
                      download={`${activeItem.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webp`}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  )}
                </div>

                {activeItem.externalUrl && isSafeLinkUrl(activeItem.externalUrl) && (
                  <a
                    href={activeItem.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full h-10 items-center justify-center gap-2 rounded-xl text-xs font-bold text-white shadow-sm hover:opacity-92"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    <span>{activeItem.externalLabel || "View Source / Link"}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
