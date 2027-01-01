"use client";

import { useState, useMemo, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Images,
  Search,
  Heart,
  Bookmark,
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
  LayoutGrid,
  Columns3,
  Grid3x3,
  Play,
  Pause,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { useGalleryStore, type GalleryItem } from "@/lib/gallery-store";
import { useLocalAuth } from "@/lib/client-auth";
import { isSafeLinkUrl } from "@/lib/media-persist";
import { cn } from "@/lib/utils";

type SortMode = "FEATURED" | "NEWEST" | "MOST_LIKED";
type ViewMode = "MASONRY" | "GRID" | "COMPACT";
type OrientationFilter = "ALL" | "vertical" | "horizontal" | "square";

const SAVED_PINS_KEY = "degepe_gallery_saved_pins_v1";
const PAGE_BATCH = 24;

function readSavedPins(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_PINS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedPins(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVED_PINS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function GalleryPageInner() {
  const searchParams = useSearchParams();
  const { gallery, likedIds, toggleLike } = useGalleryStore();
  const { user } = useLocalAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [category, setCategory] = useState<string>("All");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<OrientationFilter>("ALL");
  const [onlySaved, setOnlySaved] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("FEATURED");
  const [viewMode, setViewMode] = useState<ViewMode>("MASONRY");
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [slideshow, setSlideshow] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fullFit, setFullFit] = useState(true);
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);

  useEffect(() => {
    setSavedIds(readSavedPins());
  }, []);

  const toggleSavePin = useCallback((id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeSavedPins(next);
      return next;
    });
  }, []);

  const publishedItems = useMemo(
    () => gallery.items.filter((i) => i.isPublished && i.imageUrl),
    [gallery.items]
  );

  const totalLikes = useMemo(
    () => publishedItems.reduce((s, i) => s + (i.likes ?? 0), 0),
    [publishedItems]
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
      if (onlySaved && !savedIds.includes(item.id)) return false;
      if (category !== "All" && item.category !== category) return false;
      if (orientation !== "ALL" && item.orientation !== orientation) return false;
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
      return [...list].sort(
        (a, b) => (b.likes ?? 0) - (a.likes ?? 0) || b.createdAt.localeCompare(a.createdAt)
      );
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
  }, [publishedItems, onlySaved, savedIds, category, orientation, selectedTag, search, sort]);

  // Reset batch when filters change
  useEffect(() => {
    setVisibleCount(PAGE_BATCH);
  }, [category, orientation, selectedTag, search, sort, onlySaved]);

  // Handle ?pin=ID deep link
  useEffect(() => {
    if (deepLinkHandled || filtered.length === 0) return;
    const pinId = searchParams.get("pin");
    if (!pinId) return;
    const idx = filtered.findIndex((i) => i.id === pinId);
    if (idx >= 0) {
      setActiveIndex(idx);
      setDeepLinkHandled(true);
    }
  }, [searchParams, filtered, deepLinkHandled]);

  const displayedItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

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

  // Auto-play slideshow inside Lightbox
  useEffect(() => {
    if (activeIndex === null || !slideshow || filtered.length <= 1) return;
    const timer = window.setInterval(() => goNext(), 3500);
    return () => window.clearInterval(timer);
  }, [activeIndex, slideshow, filtered.length, goNext]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (activeIndex === null) {
      setSlideshow(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === " ") {
        e.preventDefault();
        setSlideshow((s) => !s);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIndex, goPrev, goNext]);

  async function shareItem(item: GalleryItem) {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/gallery?pin=${encodeURIComponent(item.id)}`
        : "";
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

  const masonryColsClass =
    gallery.settings.defaultColumnsDesktop === 5
      ? "columns-2 sm:columns-3 lg:columns-4 xl:columns-5"
      : gallery.settings.defaultColumnsDesktop === 3
        ? "columns-1 sm:columns-2 lg:columns-3"
        : "columns-2 sm:columns-3 lg:columns-4";

  return (
    <div className="mx-auto w-full max-w-[1280px] px-3.5 py-8 sm:px-6 space-y-7">
      {/* Unified Centered Animated Hero — Matches /brands, /collaborations, /battles */}
      <section className="relative w-full overflow-hidden py-8 sm:py-12 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Images className="h-3.5 w-3.5" /> Visual Archive · Pinterest-Style Masonry
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            {gallery.settings.pageTitle}
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            {gallery.settings.pageSubtitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                if (filtered.length > 0) {
                  setActiveIndex(0);
                  setSlideshow(true);
                }
              }}
              disabled={filtered.length === 0}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Play className="h-4 w-4" /> Start Slideshow
            </button>
            <button
              type="button"
              onClick={() => setOnlySaved((s) => !s)}
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-xl border px-5 text-sm font-bold transition cursor-pointer",
                onlySaved
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              )}
            >
              <Bookmark className={cn("h-4 w-4", onlySaved && "fill-current")} />
              Saved ({savedIds.length})
            </button>
            {isAdmin && (
              <Link
                href="/admin?tab=gallery"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:border-[var(--accent)]"
              >
                <SlidersHorizontal className="h-4 w-4" /> Manage Gallery
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Gallery Pulse KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Photos", value: publishedItems.length, icon: Images, color: "var(--accent)", bg: "var(--accent-soft)" },
          { label: "Featured Pins", value: publishedItems.filter((i) => i.featured).length, icon: Sparkles, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
          { label: "Saved by You", value: savedIds.length, icon: Bookmark, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
          { label: "Total Likes", value: totalLikes, icon: Heart, color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-4 flex items-center gap-3 backdrop-blur-sm"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: stat.bg, color: stat.color }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{stat.label}</p>
                <p className="text-xl font-black text-[var(--fg)] tabular-nums">
                  {stat.value.toLocaleString("en-US")}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Advanced Controls Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md p-3.5 space-y-3 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, tags, credits, locations..."
              className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-4 text-xs sm:text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Orientation / Size Filter */}
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as OrientationFilter)}
              aria-label="Filter by photo orientation"
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] cursor-pointer"
            >
              <option value="ALL">All Sizes</option>
              <option value="vertical">Portrait / Tall</option>
              <option value="horizontal">Landscape / Wide</option>
              <option value="square">Square</option>
            </select>

            {/* Sort */}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              aria-label="Sort gallery"
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] cursor-pointer"
            >
              <option value="FEATURED">Featured First</option>
              <option value="NEWEST">Newest Added</option>
              <option value="MOST_LIKED">Most Liked</option>
            </select>

            {/* View Mode Switcher */}
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
              {(
                [
                  { id: "MASONRY", icon: Columns3, label: "Masonry" },
                  { id: "GRID", icon: LayoutGrid, label: "Grid" },
                  { id: "COMPACT", icon: Grid3x3, label: "Compact" },
                ] as Array<{ id: ViewMode; icon: typeof LayoutGrid; label: string }>
              ).map((v) => {
                const Icon = v.icon;
                const active = viewMode === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewMode(v.id)}
                    title={`${v.label} view`}
                    aria-label={`${v.label} view`}
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer",
                      active ? "bg-[var(--accent)] text-white shadow-xs" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>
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
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={category === cat ? { backgroundColor: "var(--accent)" } : undefined}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Tag Filter Pills */}
        {(allTags.length > 0 || selectedTag || onlySaved) && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {onlySaved && (
              <button
                type="button"
                onClick={() => setOnlySaved(false)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-1 text-[11px] font-bold text-violet-600 cursor-pointer"
              >
                <X className="h-3 w-3" /> Saved Collection
              </button>
            )}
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

      {/* Gallery Wall */}
      {displayedItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)]/95 py-20 px-6 text-center space-y-3">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Images className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            {publishedItems.length === 0
              ? "Gallery is getting curated"
              : onlySaved
                ? "No saved pins yet"
                : "No photos match your filters"}
          </h2>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-[var(--fg-muted)]">
            {publishedItems.length === 0
              ? "Degepe photos of every shape and size will appear here in a Pinterest-style masonry wall once published by Admin."
              : onlySaved
                ? "Click the bookmark icon on any photo to save it into your personal collection."
                : "Try resetting filters or searching another keyword."}
          </p>
          {publishedItems.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setOrientation("ALL");
                setSelectedTag(null);
                setOnlySaved(false);
                setSearch("");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Reset All Filters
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
        <>
          <div
            className={cn(
              viewMode === "MASONRY" && cn(masonryColsClass, "gap-3 sm:gap-4 space-y-3 sm:space-y-4"),
              viewMode === "GRID" && "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4",
              viewMode === "COMPACT" && "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5"
            )}
          >
            {displayedItems.map((item, idx) => {
              const isLiked = likedIds.includes(item.id);
              const isSaved = savedIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border border-[var(--border)]/80 bg-[var(--surface)] shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(11,18,33,0.35)]",
                    viewMode === "MASONRY" && "break-inside-avoid"
                  )}
                >
                  <div
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "relative w-full overflow-hidden cursor-zoom-in bg-[var(--surface-muted)]",
                      viewMode === "GRID" && "aspect-[4/3]",
                      viewMode === "COMPACT" && "aspect-square"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        "block w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]",
                        viewMode === "MASONRY" ? "h-auto" : "h-full object-cover"
                      )}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                    {item.featured && viewMode !== "COMPACT" && (
                      <span
                        className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        <Sparkles className="h-2.5 w-2.5" /> Featured
                      </span>
                    )}

                    {/* Action Overlay */}
                    <div className="absolute right-2 top-2 flex items-center gap-1 opacity-95 sm:opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSavePin(item.id);
                        }}
                        aria-label={isSaved ? "Remove from saved" : "Save pin"}
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md shadow-md transition cursor-pointer",
                          isSaved ? "bg-[var(--accent)] text-white" : "bg-black/55 text-white hover:bg-[var(--accent)]"
                        )}
                      >
                        <Bookmark className={cn("h-3.5 w-3.5", isSaved && "fill-current")} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleLike(item.id);
                        }}
                        aria-label={isLiked ? "Unlike photo" : "Like photo"}
                        className={cn(
                          "inline-flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-bold backdrop-blur-md shadow-md transition cursor-pointer",
                          isLiked ? "bg-rose-500 text-white" : "bg-black/55 text-white hover:bg-rose-500"
                        )}
                      >
                        <Heart className={cn("h-3 w-3", isLiked && "fill-current")} />
                        {viewMode !== "COMPACT" && <span className="tabular-nums">{item.likes ?? 0}</span>}
                      </button>
                    </div>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold backdrop-blur-md truncate">
                          {item.category}
                        </span>
                        <Maximize2 className="h-3.5 w-3.5 text-white/85 shrink-0" />
                      </div>
                    </div>
                  </div>

                  {gallery.settings.showCaptionsOnCards && viewMode !== "COMPACT" && (
                    <div className="px-3 py-2.5 space-y-1">
                      <button
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className="text-left text-xs sm:text-[13px] font-bold text-[var(--fg)] leading-snug hover:text-[var(--accent)] transition-colors cursor-pointer line-clamp-2"
                      >
                        {item.title}
                      </button>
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

          {filtered.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_BATCH)}
                className="inline-flex h-11 items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 text-xs font-extrabold text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
              >
                Load More Photos ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      <RelatedPagesStrip currentHref="/gallery" />

      {/* Advanced Full-Screen Lightbox with Auto-Slideshow & Filmstrip */}
      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-[155] flex flex-col items-center justify-center bg-[#040812]/92 backdrop-blur-md p-2 sm:p-5 gap-3 cr-backdrop-in"
        >
          {filtered.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Previous photo"
                className="fixed left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/15 hover:bg-white/25 cursor-pointer"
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
                className="fixed right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/15 hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-6xl max-h-[82vh] grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl border border-white/12 bg-[var(--surface)] shadow-2xl"
          >
            {/* Top Controls */}
            <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
              {filtered.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSlideshow((s) => !s)}
                  aria-label={slideshow ? "Pause slideshow" : "Play slideshow"}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black/60 px-3 text-[11px] font-bold text-white backdrop-blur-md border border-white/20 hover:bg-black/80 cursor-pointer"
                >
                  {slideshow ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{slideshow ? "Pause" : "Slideshow"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close lightbox"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md border border-white/20 hover:bg-black/80 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="lg:col-span-8 relative flex items-center justify-center bg-[#060B16] max-h-[52vh] lg:max-h-[82vh] overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeItem.imageUrl}
                alt={activeItem.title}
                onClick={() => setFullFit((f) => !f)}
                className={cn(
                  "transition-all cursor-zoom-in",
                  fullFit ? "max-h-[52vh] lg:max-h-[82vh] w-auto object-contain" : "w-full h-auto"
                )}
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur-md tabular-nums">
                {activeIndex + 1} / {filtered.length}
                {slideshow ? " · Playing" : ""}
              </span>
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between p-5 overflow-y-auto max-h-[30vh] lg:max-h-[82vh] space-y-4">
              <div className="space-y-2.5">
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
                <h2 className="text-lg font-extrabold text-[var(--fg)] leading-snug">
                  {activeItem.title}
                </h2>
                {activeItem.caption && (
                  <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                    {activeItem.caption}
                  </p>
                )}
                <div className="space-y-1 text-xs text-[var(--fg-muted)]">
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
                      {activeItem.width} × {activeItem.height} px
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

              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleLike(activeItem.id)}
                    className={cn(
                      "inline-flex flex-1 h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer",
                      likedIds.includes(activeItem.id)
                        ? "border-rose-500/40 bg-rose-500/12 text-rose-500"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                    )}
                  >
                    <Heart className={cn("h-3.5 w-3.5", likedIds.includes(activeItem.id) && "fill-current")} />
                    <span className="tabular-nums">{activeItem.likes ?? 0}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSavePin(activeItem.id)}
                    className={cn(
                      "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer",
                      savedIds.includes(activeItem.id)
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                    )}
                  >
                    <Bookmark className={cn("h-3.5 w-3.5", savedIds.includes(activeItem.id) && "fill-current")} />
                    {savedIds.includes(activeItem.id) ? "Saved" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => shareItem(activeItem)}
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold cursor-pointer"
                    aria-label="Share pin"
                  >
                    {copiedId === activeItem.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {gallery.settings.showDownloadButton && (
                    <a
                      href={activeItem.imageUrl}
                      download={`${activeItem.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webp`}
                      className="inline-flex h-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold"
                      aria-label="Download photo"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {activeItem.externalUrl && isSafeLinkUrl(activeItem.externalUrl) && (
                  <a
                    href={activeItem.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full h-9 items-center justify-center gap-2 rounded-xl text-xs font-bold text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    <span>{activeItem.externalLabel || "View Source"}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Thumbnail Filmstrip */}
          {filtered.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-w-6xl items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-white/10 bg-black/50 p-2 backdrop-blur-md"
            >
              {filtered.slice(0, 40).map((thumb, idx) => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View ${thumb.title}`}
                  className={cn(
                    "h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer",
                    idx === activeIndex
                      ? "border-white scale-105 opacity-100"
                      : "border-transparent opacity-55 hover:opacity-90"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb.imageUrl} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GalleryPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1280px] px-4 py-12 text-sm text-[var(--fg-muted)]">Loading gallery…</div>}>
      <GalleryPageInner />
    </Suspense>
  );
}
