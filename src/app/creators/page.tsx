"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Shuffle,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Megaphone,
  Swords,
  ThumbsUp,
  Heart,
  Link2,
} from "lucide-react";
import { INITIAL_CATEGORIES, PLATFORM_GROUPS } from "@/data/catalog";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { ShareButton } from "@/components/share-modal";
import { AVATAR_DISPLAY_SIZES } from "@/services/media";
import {
  generateDailyDiscoverySeed,
  paginateDiscovery,
  interleaveFeaturedAds,
  shuffleCreatorsWithSeed,
  type DiscoverySort,
} from "@/services/discovery";
import { cn } from "@/lib/utils";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) => g.items);

function CreatorsDiscoveryInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { state } = useDemoStore();
  const { engagement, castDailyVote, toggleFollow } = useEngagementStore();
  const { platform, recordCpcClick } = usePlatformStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  const [seed, setSeed] = useState<string>(() => generateDailyDiscoverySeed());

  // Fresh random mix on every page visit / reload (stable across pagination within the visit)
  useEffect(() => {
    setSeed(`visit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  }, []);
  const [query, setQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState(searchParams.get("category") ?? "");
  const [platformSlug, setPlatformSlug] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [battleOnly, setBattleOnly] = useState(false);
  const [sort, setSort] = useState<DiscoverySort>("FAIR_RANDOM");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const catParam = searchParams.get("category");
    if (catParam !== null) {
      setCategorySlug(catParam);
      setPage(1);
    }
  }, [searchParams]);

  const battleParticipantNames = useMemo(() => {
    const set = new Set<string>();
    for (const b of engagement.battles) {
      set.add(b.creatorAName.toLowerCase());
      set.add(b.creatorBName.toLowerCase());
    }
    return set;
  }, [engagement.battles]);

  const countries = useMemo(() => {
    return Array.from(new Set(state.listings.map((l) => l.countryCode))).sort();
  }, [state.listings]);

  const discoverable = useMemo(() => {
    return state.listings
      .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
      .map((l) => ({
        ...l,
        votes: engagement.listingVotes[l.id] ?? 0,
        inBattle: battleParticipantNames.has(l.displayName.toLowerCase()),
        language: "en",
      }));
  }, [state.listings, engagement.listingVotes, battleParticipantNames]);

  const paginated = useMemo(
    () =>
      paginateDiscovery(discoverable, {
        seed,
        page,
        pageSize: 30,
        filters: {
          query,
          categorySlug: categorySlug || undefined,
          platformSlug: platformSlug || undefined,
          countryCode: countryCode || undefined,
          verifiedOnly,
          battleOnly,
          sort,
        },
      }),
    [discoverable, seed, page, query, categorySlug, platformSlug, countryCode, verifiedOnly, battleOnly, sort]
  );

  const activeCpcCampaigns = useMemo(() => {
    const active = platform.cpcCampaigns.filter(
      (c) => c.status === "ACTIVE" && c.remainingCredits > 0
    );
    return shuffleCreatorsWithSeed(active, `cpc-${seed}`);
  }, [platform.cpcCampaigns, seed]);

  const interleaved = useMemo(
    () =>
      interleaveFeaturedAds(paginated.items, activeCpcCampaigns, {
        maxTop: platform.homepageSettings.maxTopCpcAds,
        interval: platform.homepageSettings.cpcInlineInterval,
        maxPerPage: platform.homepageSettings.maxCpcPerPage,
      }),
    [
      paginated.items,
      activeCpcCampaigns,
      platform.homepageSettings.maxTopCpcAds,
      platform.homepageSettings.cpcInlineInterval,
      platform.homepageSettings.maxCpcPerPage,
    ]
  );

  function handleShuffle() {
    setSeed(`shuffle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    setSort("FAIR_RANDOM");
    setPage(1);
    setToast("Shuffled fairly — payment never affects organic order.");
    setTimeout(() => setToast(null), 2200);
  }

  function handleAdClick(campaignId: string, targetUrl: string) {
    recordCpcClick(campaignId, user?.email);
    router.push(targetUrl);
  }

  function handleQuickVote(e: React.MouseEvent, id: string, catSlug: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      openAuthModal("login", "/creators");
      return;
    }
    const res = castDailyVote(id, catSlug);
    setToast(res.message);
    setTimeout(() => setToast(null), 2400);
  }

  function resetFilters() {
    setQuery("");
    setCategorySlug("");
    setPlatformSlug("");
    setCountryCode("");
    setVerifiedOnly(false);
    setBattleOnly(false);
    setSort("FAIR_RANDOM");
    setPage(1);
  }

  const activeFilterCount = [
    categorySlug,
    platformSlug,
    countryCode,
    verifiedOnly,
    battleOnly,
  ].filter(Boolean).length;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Transparent Full-Width Organic Discovery Hero with Animated Social Icons */}
      <section className="relative w-full overflow-hidden py-8 sm:py-11 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
        <div
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold"
          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          100% Fair Organic Discovery · Zero Pay-to-Rank Bias
        </div>

        <div className="space-y-1">
          <h1 className="text-[clamp(1.85rem,3.8vw,2.9rem)] font-bold tracking-tight text-[var(--fg)] leading-tight">
            Money Doesn&apos;t Define Talent.
          </h1>
          <p className="text-[clamp(1.1rem,2vw,1.45rem)] font-semibold" style={{ color: "var(--accent)" }}>
            Everyone Deserves to Be Discovered.
          </p>
        </div>

        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
          Big or small. New or established. Free or paid. Every creator deserves an opportunity to be seen, discovered and celebrated.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => openAuthModal("register", "/dashboard")}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Join as a Creator — Free
          </button>
          <a
            href="#creators-grid"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors"
          >
            Discover Creators
          </a>
        </div>
        <div className="mx-auto grid max-w-2xl grid-cols-3 gap-2.5 pt-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur px-3 py-2.5">
            <p className="text-base font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>100%</p>
            <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Fair Shuffle</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur px-3 py-2.5">
            <p className="text-base font-extrabold tabular-nums text-[#10B981]">Free</p>
            <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Daily Voting</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur px-3 py-2.5">
            <p className="text-base font-extrabold tabular-nums text-violet-600 dark:text-violet-300">0%</p>
            <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Pay-to-Rank Bias</p>
          </div>
        </div>
        </div>
      </section>

      {/* Compact Single-Row Toolbar: Search + Filters + Shuffle */}
      <section
        id="creators-grid"
        className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 lg:flex-row lg:items-center"
      >
        <div className="relative flex-1 min-w-[160px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <label htmlFor="discover-search" className="sr-only">
            Search creators
          </label>
          <input
            id="discover-search"
            name="search"
            autoComplete="off"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search creators..."
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-xs sm:text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        {/* Desktop Single-Row Filters */}
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          <div className="relative">
            <select
              id="discover-category"
              name="category"
              aria-label="Filter by category"
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value);
                setPage(1);
              }}
              className="h-10 w-[142px] appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-2.5 pr-7 text-xs font-medium text-[var(--fg)] cursor-pointer truncate"
            >
              <option value="">All Categories</option>
              {INITIAL_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          </div>

          <div className="relative">
            <select
              id="discover-platform"
              name="platform"
              aria-label="Filter by platform"
              value={platformSlug}
              onChange={(e) => {
                setPlatformSlug(e.target.value);
                setPage(1);
              }}
              className="h-10 w-[132px] appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-2.5 pr-7 text-xs font-medium text-[var(--fg)] cursor-pointer truncate"
            >
              <option value="">All Platforms</option>
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>
                  {p}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          </div>

          <div className="relative">
            <select
              id="discover-country"
              name="country"
              aria-label="Filter by country"
              value={countryCode}
              onChange={(e) => {
                setCountryCode(e.target.value);
                setPage(1);
              }}
              className="h-10 w-[108px] appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-2.5 pr-7 text-xs font-medium text-[var(--fg)] cursor-pointer"
            >
              <option value="">Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          </div>

          <div className="relative">
            <select
              id="discover-sort"
              name="sort"
              aria-label="Sort creators"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as DiscoverySort);
                setPage(1);
              }}
              className="h-10 w-[112px] appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-2.5 pr-7 text-xs font-medium text-[var(--fg)] cursor-pointer"
            >
              <option value="FAIR_RANDOM">Fair Random</option>
              <option value="MOST_VOTED">Most Voted</option>
              <option value="NEWEST">Newest</option>
              <option value="ALPHABETICAL">A → Z</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          </div>

          <button
            type="button"
            onClick={() => {
              setVerifiedOnly((v) => !v);
              setPage(1);
            }}
            className={cn(
              "h-10 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
              verifiedOnly
                ? "border-transparent text-white"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            )}
            style={verifiedOnly ? { backgroundColor: "var(--accent)" } : undefined}
          >
            Verified
          </button>

          <button
            type="button"
            onClick={() => {
              setBattleOnly((v) => !v);
              setPage(1);
            }}
            className={cn(
              "h-10 inline-flex items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
              battleOnly
                ? "border-transparent text-white"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            )}
            style={battleOnly ? { backgroundColor: "var(--accent)" } : undefined}
          >
            <Swords className="h-3.5 w-3.5" /> Battle
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>

          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle
          </button>
        </div>
      </section>

      {/* Featured CPC Top Row — Up to 6 profiles displayed together */}
      {interleaved.topAds.length > 0 && (
        <section aria-label="Featured Paid Promotions" className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              <Megaphone className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              Featured · Paid Promotion ({interleaved.topAds.length}/6)
            </span>
            <Link href="/dashboard?tab=cpc" className="text-xs font-medium hover:underline" style={{ color: "var(--accent)" }}>
              Boost your creator profile →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {interleaved.topAds.map((ad) => (
              <button
                key={ad.id}
                type="button"
                onClick={() => handleAdClick(ad.id, ad.targetUrl)}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface-tint-1)] p-3.5 text-left transition-all hover:border-[var(--accent)] cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                      style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      Sponsored
                    </span>
                    <PlatformIcon platform={ad.platform} sizePx={16} />
                  </div>
                  <CreatorAvatar
                    name={ad.displayName}
                    initials={ad.initials}
                    src={platform.creatorMedia[ad.listingSlug]?.src}
                    imageType={platform.creatorMedia[ad.listingSlug]?.imageType ?? "INITIALS"}
                    accentGradient={ad.accentColor}
                    sizePx={56}
                    roundedClass="rounded-full"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--fg)] group-hover:underline">
                      {ad.displayName}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--fg-muted)]">
                      {ad.title}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
                  <span>{ad.category.split(" ")[0]}</span>
                  <span>Visit →</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Meta Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)] px-0.5">
        <p>
          Showing <strong className="text-[var(--fg)]">{paginated.items.length}</strong> organic creators (of{" "}
          <strong className="text-[var(--fg)]">{paginated.total}</strong>) · Page{" "}
          <strong className="text-[var(--fg)]">{paginated.page}</strong> of {paginated.totalPages}
          {activeFilterCount > 0 && (
            <>
              {" · "}
              <button type="button" onClick={resetFilters} className="underline hover:text-[var(--fg)] cursor-pointer">
                Clear filters
              </button>
            </>
          )}
        </p>
        <p className="text-[11px]">
          Organic order is seeded for fairness · Zero duplicates across pages
        </p>
      </div>

      {/* 6-COLUMN DESKTOP ORGANIC DISCOVERY GRID (30 organic creators/page) */}
      {/* 3-Column Row of Admin-Managed Featured Paid Promotions */}
      {activeCpcCampaigns.length > 0 && (
        <section aria-label="Featured Paid Promotions" className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {activeCpcCampaigns.slice(0, 3).map((ad) => (
            <button
              key={`featured-top-${ad.id}`}
              type="button"
              onClick={() => handleAdClick(ad.id, ad.targetUrl)}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--surface-tint-1)] p-4 text-left transition-all hover:border-[var(--accent)] hover:shadow-xs cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white",
                    ad.accentColor
                  )}
                >
                  {ad.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className="inline-block rounded-md px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide mb-1"
                    style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    Featured · Paid Promotion
                  </span>
                  <p className="truncate text-sm font-bold text-[var(--fg)] group-hover:underline">
                    {ad.displayName}
                  </p>
                  <p className="line-clamp-1 text-xs text-[var(--fg-muted)]">
                    {ad.title} · {ad.platform}
                  </p>
                </div>
              </div>
              <span
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Megaphone className="h-3.5 w-3.5" /> Visit Featured →
              </span>
            </button>
          ))}
        </section>
      )}

      {paginated.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--fg)]">No creators matched your filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {interleaved.slots.map((slot) => {
            if (slot.kind === "FEATURED_CPC") {
              return null;
            }

            const creator = slot.item;
            const isFollowed = engagement.followedListingIds.includes(creator.id);
            const hasBio = Boolean(platform.bioPages[creator.slug]?.published);
            return (
              <article
                key={creator.id}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-all hover:border-[var(--accent)]/60"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/creator/${creator.slug}`} className="relative shrink-0">
                      <CreatorAvatar
                        name={creator.displayName}
                        initials={creator.initials}
                        src={platform.creatorMedia[creator.slug]?.src}
                        imageType={platform.creatorMedia[creator.slug]?.imageType ?? "INITIALS"}
                        accentGradient={creator.accentColor}
                        sizePx={AVATAR_DISPLAY_SIZES.discovery}
                        cropZoom={platform.creatorMedia[creator.slug]?.cropZoom}
                        cropX={platform.creatorMedia[creator.slug]?.cropX}
                        cropY={platform.creatorMedia[creator.slug]?.cropY}
                        rotation={platform.creatorMedia[creator.slug]?.rotation}
                      />
                      <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--surface)] rounded-md">
                        <PlatformIcon platform={creator.platform} sizePx={18} />
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFollow(creator.id);
                      }}
                      aria-label={isFollowed ? `Unfollow ${creator.displayName}` : `Follow ${creator.displayName}`}
                      className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-rose-500 cursor-pointer"
                    >
                      <Heart className={cn("h-3.5 w-3.5", isFollowed && "fill-rose-500 text-rose-500")} />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/creator/${creator.slug}`}
                        className="truncate text-xs font-bold text-[var(--fg)] group-hover:underline"
                      >
                        {creator.displayName}
                      </Link>
                      {creator.isVerified && (
                        <ShieldCheck className="h-3 w-3 shrink-0 text-[#10B981]" />
                      )}
                    </div>
                    <p className="truncate text-[11px] text-[var(--fg-muted)]">
                      {creator.platform} · {creator.countryCode}
                    </p>
                    <p className="mt-1 line-clamp-2 min-h-[2rem] text-[11px] text-[var(--fg-muted)]">
                      {creator.category}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={(e) => handleQuickVote(e, creator.id, creator.categorySlug)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-muted)] px-2 py-1 font-semibold text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer tabular-nums"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {creator.votes}
                  </button>
                  <div className="flex items-center gap-0.5">
                    {hasBio && (
                      <Link
                        href={`/bio/${creator.slug}`}
                        title="Open Bio Page"
                        className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                      >
                        <Link2 className="h-3 w-3" />
                      </Link>
                    )}
                    <ShareButton
                      title={creator.displayName}
                      url={`/creator/${creator.slug}`}
                      className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                    />
                    <a
                      href={creator.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      aria-label={`Visit ${creator.displayName} on ${creator.platform}`}
                      className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Stable Seeded Pagination */}
      {paginated.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={paginated.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="px-3 text-xs font-medium text-[var(--fg-muted)] tabular-nums">
            Page {paginated.page} / {paginated.totalPages}
          </span>
          <button
            type="button"
            disabled={paginated.page >= paginated.totalPages}
            onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter Creators"
          className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--fg)]">Filter Creators</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-[var(--fg-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[var(--fg-muted)]">Category</label>
                <select
                  value={categorySlug}
                  onChange={(e) => {
                    setCategorySlug(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="">All Categories</option>
                  {INITIAL_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--fg-muted)]">Platform</label>
                <select
                  value={platformSlug}
                  onChange={(e) => {
                    setPlatformSlug(e.target.value);
                    setPage(1);
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="">All Platforms</option>
                  {ALL_PLATFORMS.map((p) => (
                    <option key={p} value={p.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--fg-muted)]">Sort</label>
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as DiscoverySort);
                    setPage(1);
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                >
                  <option value="FAIR_RANDOM">Fair Random</option>
                  <option value="MOST_VOTED">Most Voted</option>
                  <option value="NEWEST">Newest</option>
                  <option value="ALPHABETICAL">A → Z</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setVerifiedOnly((v) => !v)}
                  className={cn(
                    "flex-1 h-10 rounded-xl border text-xs font-semibold",
                    verifiedOnly ? "border-transparent text-white" : "border-[var(--border)] text-[var(--fg)]"
                  )}
                  style={verifiedOnly ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  Verified Only
                </button>
                <button
                  type="button"
                  onClick={() => setBattleOnly((v) => !v)}
                  className={cn(
                    "flex-1 h-10 rounded-xl border text-xs font-semibold",
                    battleOnly ? "border-transparent text-white" : "border-[var(--border)] text-[var(--fg)]"
                  )}
                  style={battleOnly ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  In Battle
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 h-11 rounded-xl border border-[var(--border)] text-xs font-semibold text-[var(--fg)]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 h-11 rounded-xl text-xs font-semibold text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Show {paginated.total} Creators
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreatorsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1200px] px-6 py-16 text-center text-sm text-[var(--fg-muted)]">
          Loading organic creator discovery...
        </div>
      }
    >
      <CreatorsDiscoveryInner />
    </Suspense>
  );
}
