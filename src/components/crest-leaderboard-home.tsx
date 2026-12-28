"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Globe,
  Minus,
  Plus,
  Trophy,
  Clock,
  Calendar,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Crown,
  ArrowUpRight,
  Megaphone,
  ThumbsUp,
  Swords,
  Heart,
  Check,
  X,
  Info,
  Sparkles,
  Link2,
  ShoppingBag,
} from "lucide-react";
import { getEnabledAdapters, detectAndValidateDestination } from "@/services/destination-registry";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { CreatorAvatar, CreatorAvatarWithBadge } from "@/components/creator-media";
import { ShareButton } from "@/components/share-modal";
import { AVATAR_DISPLAY_SIZES } from "@/services/media";
import {
  isListingActivelySponsored,
  isListingInPeoplesChoice,
  isListingSponsorshipExpired,
  getRemainingSponsorshipDays,
  getMinEntryDollarsForArena,
} from "@/config/sponsorship";
import type { ArenaKey, DemoAdBanner, DemoListing } from "@/data/demo-data";
import { formatUsdCents, cn } from "@/lib/utils";

const ARENA_TABS: Array<{ key: ArenaKey; slug: string; label: string; icon: typeof Trophy }> = [
  { key: "QUARTERLY", slug: "3-months", label: "3 Months", icon: Trophy },
  { key: "MONTHLY", slug: "monthly", label: "Monthly", icon: Calendar },
  { key: "WEEKLY", slug: "weekly", label: "Weekly", icon: CalendarDays },
  { key: "DAILY", slug: "daily", label: "Daily", icon: Clock },
];

const HERO_PLATFORMS = getEnabledAdapters().map((a) => a.name);

function rankDemoListings(listings: DemoListing[], arena: ArenaKey): DemoListing[] {
  const nowMs = Date.now();
  return [...listings]
    .filter(
      (l) =>
        (l.status === "ACTIVE" || l.status === "APPROVED") &&
        isListingActivelySponsored(l, nowMs) &&
        (l.bids[arena] ?? 0) > 0
    )
    .sort((a, b) => {
      if (b.bids[arena] !== a.bids[arena]) return b.bids[arena] - a.bids[arena];
      return new Date(a.firstPaidAt).getTime() - new Date(b.firstPaidAt).getTime();
    });
}

function formatHeroUsd(dollars: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function CrestLeaderboardHome() {
  const router = useRouter();
  const { state } = useDemoStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const { engagement, hasVotedCategoryToday, castDailyVote, toggleFollow } = useEngagementStore();
  const { platform } = usePlatformStore();

  const [boardMode, setBoardMode] = useState<"SPONSORED" | "PEOPLES_CHOICE">("SPONSORED");
  const [selectedArena, setSelectedArena] = useState<ArenaKey>("QUARTERLY");
  const [urlInput, setUrlInput] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("YouTube");
  const [destError, setDestError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedInlineAd, setSelectedInlineAd] = useState<DemoAdBanner | null>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const [sidebarTopPx, setSidebarTopPx] = useState<number>(16);

  // Sticky-bottom behavior: scroll smoothly with the page until sidebar bottom hits viewport bottom, then pin!
  useEffect(() => {
    function recomputeStickyTop() {
      const el = sidebarRef.current;
      if (!el) return;
      const vh = window.innerHeight;
      const h = el.offsetHeight;
      if (h > vh - 32) {
        setSidebarTopPx(Math.round(vh - h - 16));
      } else {
        setSidebarTopPx(16);
      }
    }
    recomputeStickyTop();
    window.addEventListener("resize", recomputeStickyTop);
    const timer = setTimeout(recomputeStickyTop, 200);
    return () => {
      window.removeEventListener("resize", recomputeStickyTop);
      clearTimeout(timer);
    };
  }, [platform.homepageSettings, boardMode]);

  const sponsoredEntries = useMemo(
    () => rankDemoListings(state.listings, selectedArena),
    [state.listings, selectedArena]
  );

  const peoplesChoiceEntries = useMemo(() => {
    const nowMs = Date.now();
    // STRICT RULE: Actively sponsored channels NEVER appear in People's Choice — Free.
    // Once sponsorship expires, listings automatically shift here.
    return [...state.listings]
      .filter(
        (l) =>
          (l.status === "ACTIVE" || l.status === "APPROVED") &&
          isListingInPeoplesChoice(l, nowMs)
      )
      .sort((a, b) => (engagement.listingVotes[b.id] ?? 0) - (engagement.listingVotes[a.id] ?? 0));
  }, [state.listings, engagement.listingVotes]);

  const activeList = boardMode === "SPONSORED" ? sponsoredEntries : peoplesChoiceEntries;
  const top6Entries = (boardMode === "SPONSORED" ? sponsoredEntries : peoplesChoiceEntries).slice(0, 6);
  const dailyEntries = useMemo(() => rankDemoListings(state.listings, "DAILY"), [state.listings]);
  const featuredBattle = engagement.battles[0];

  const activeArenaMeta = ARENA_TABS.find((a) => a.key === selectedArena) ?? ARENA_TABS[0];
  const minPlanDollars = getMinEntryDollarsForArena(selectedArena);
  const topBidCents = sponsoredEntries[0]?.bids[selectedArena] ?? 0;
  const minClaimDollars = Math.max(minPlanDollars, Math.floor(topBidCents / 100) + 1);

  const [bidOverrides, setBidOverrides] = useState<Partial<Record<ArenaKey, number>>>({});
  const bidDollars = Math.max(minPlanDollars, bidOverrides[selectedArena] ?? minClaimDollars);

  function setBid(next: number) {
    const safe = Math.max(minPlanDollars, Math.trunc(Number.isFinite(next) ? next : minClaimDollars));
    setBidOverrides((prev) => ({ ...prev, [selectedArena]: safe }));
  }

  function handleVote(listing: DemoListing) {
    if (!user) {
      openAuthModal("login", "/");
      return;
    }
    const res = castDailyVote(listing.id, listing.categorySlug);
    setToast(res.message);
    setTimeout(() => setToast(null), 2600);
  }

  function handleUrlInputChange(value: string) {
    setUrlInput(value);
    setDestError(null);
    const trimmed = value.trim();
    if (!trimmed) return;
    // Auto-detect known host and preselect matching adapter without forcing bare @handles
    if (/^https?:\/\//i.test(trimmed) || (trimmed.includes(".") && !trimmed.startsWith("@"))) {
      const check = detectAndValidateDestination(trimmed, null);
      if (check.suggestedPlatform && HERO_PLATFORMS.includes(check.suggestedPlatform)) {
        setSelectedPlatform(check.suggestedPlatform);
      }
    }
  }

  function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (trimmed) {
      const check = detectAndValidateDestination(trimmed, selectedPlatform);
      if (!check.ok) {
        setDestError(check.message);
        if (check.suggestedPlatform && HERO_PLATFORMS.includes(check.suggestedPlatform)) {
          setSelectedPlatform(check.suggestedPlatform);
        }
        return;
      }
      setDestError(null);
      const params = new URLSearchParams();
      params.set("url", check.canonicalUrl ?? trimmed);
      params.set("platform", check.detectedPlatformName ?? selectedPlatform);
      params.set("bid", String(bidDollars));
      params.set("arena", activeArenaMeta.slug);
      params.set("plan", "QUARTERLY");
      router.push(`/checkout?${params.toString()}`);
      return;
    }
    const params = new URLSearchParams();
    params.set("platform", selectedPlatform);
    params.set("bid", String(bidDollars));
    params.set("arena", activeArenaMeta.slug);
    params.set("plan", "QUARTERLY");
    router.push(`/checkout?${params.toString()}`);
  }

  const [failedAdIds, setFailedAdIds] = useState<Record<string, boolean>>({});

  const bottomBannerAds = state.ads
    .filter((a) => a.placement === "BOTTOM_BANNER" && a.isActive)
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .slice(0, 3);

  const sidebarAds = state.ads
    .filter((a) => a.placement === "SIDEBAR" && a.isActive)
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .slice(0, 3);

  const inlineAds = state.ads
    .filter((a) => a.placement === "INLINE_FEED" && a.isActive)
    .sort((a, b) => a.slotIndex - b.slotIndex);

  const activeCpcHome = useMemo(
    () =>
      platform.cpcCampaigns
        .filter((c) => c.status === "ACTIVE" && c.remainingCredits > 0)
        .slice(0, 6),
    [platform.cpcCampaigns]
  );

  const hs = platform.homepageSettings;

  return (
    <div className="w-full pb-24 md:pb-12">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* ============================================================
          SECTION 3: FULL-WIDTH TRANSPARENT PROMOTION HERO
          (Above Main Content + Right Sidebar — blends into active theme!)
         ============================================================ */}
      <section
        aria-label="Promotion Hero"
        className="relative mx-auto w-full max-w-[1200px] overflow-hidden py-5 sm:py-14 lg:py-16 px-3.5 sm:px-6"
      >
        <HeroFloatingIcons
          enabled={hs.heroBgEnabled}
          density={hs.heroIconDensity}
          speed={hs.heroAnimationSpeed}
          opacityPercent={hs.heroIconOpacity}
          mobileEnabled={hs.heroMobileAnimEnabled}
        />

        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center gap-3.5 sm:gap-4 rounded-3xl border border-[var(--border)]/80 bg-[var(--surface)]/92 p-4 shadow-[0_14px_40px_-18px_rgba(11,18,33,0.14)] backdrop-blur-md dark:shadow-[0_14px_40px_-18px_rgba(0,0,0,0.5)] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
              {/* Compact Dual Leaderboard Segmented Switcher */}
              <div
                role="tablist"
                aria-label="Leaderboard Mode"
                className="grid w-full grid-cols-2 items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 sm:inline-flex sm:w-auto sm:rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={boardMode === "SPONSORED"}
                  onClick={() => setBoardMode("SPONSORED")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-lg px-2.5 sm:px-5 py-2.5 sm:py-2 text-[12px] sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap",
                    boardMode === "SPONSORED"
                      ? "text-white shadow-xs"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={boardMode === "SPONSORED" ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  Sponsored
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={boardMode === "PEOPLES_CHOICE"}
                  onClick={() => setBoardMode("PEOPLES_CHOICE")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-lg px-2.5 sm:px-5 py-2.5 sm:py-2 text-[12px] sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap",
                    boardMode === "PEOPLES_CHOICE"
                      ? "text-white shadow-xs"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={boardMode === "PEOPLES_CHOICE" ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <ThumbsUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span className="sm:hidden">Free Votes</span>
                  <span className="hidden sm:inline">People&apos;s Choice — Free</span>
                </button>
              </div>

              {/* Period Selector — Single crisp 4-column bar on mobile */}
              <div className="grid w-full grid-cols-4 gap-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center sm:gap-1.5">
                {ARENA_TABS.map((arena) => {
                  const Icon = arena.icon;
                  const active = arena.key === selectedArena;
                  return (
                    <button
                      key={arena.key}
                      type="button"
                      onClick={() => setSelectedArena(arena.key)}
                      className={cn(
                        "inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl sm:rounded-lg border px-1.5 sm:px-3 py-1.5 text-[10.5px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 whitespace-nowrap",
                        active
                          ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] sm:border-transparent sm:bg-[#0B1221] sm:text-white dark:sm:bg-white dark:sm:text-[#0B1221]"
                          : "border-[var(--border)] bg-[var(--surface)]/90 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{arena.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Main Action Heading & Dynamic Price */}
              {boardMode === "SPONSORED" ? (
                <>
                  <div className="space-y-2.5 pt-0.5 w-full">
                    <div className="space-y-1">
                      <h1 className="text-[1.45rem] sm:text-[clamp(1.6rem,3vw,2.35rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
                        Claim the #1 Sponsored Position
                      </h1>
                      <p className="text-[11.5px] text-[var(--fg-muted)] sm:hidden">
                        Instant top placement · Outbid to climb higher
                      </p>
                    </div>

                    <div className="flex items-center justify-center">
                      <div className="inline-flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/80 px-2 py-1.5 shadow-2xs sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
                        <button
                          type="button"
                          onClick={() => setBid(bidDollars - 1)}
                          aria-label="Decrease bid by $1"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-2xs hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all active:scale-90 cursor-pointer"
                        >
                          <Minus className="h-4 w-4" />
                        </button>

                        <label htmlFor="claim-bid-input" className="sr-only">
                          Bid amount in USD
                        </label>
                        <div className="min-w-[104px] text-center">
                          <span
                            className="text-[2rem] sm:text-4xl font-extrabold tracking-tight tabular-nums leading-none"
                            style={{ color: "var(--accent)" }}
                          >
                            {formatHeroUsd(bidDollars)}
                          </span>
                          <input
                            id="claim-bid-input"
                            type="number"
                            min={1}
                            step={1}
                            value={bidDollars}
                            onChange={(e) => setBid(Number(e.target.value))}
                            className="sr-only"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setBid(bidDollars + 1)}
                          aria-label="Increase bid by $1"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-2xs hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all active:scale-90 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Uniform-Height Aligned Promotion Form */}
                  <form
                    onSubmit={handleClaimSubmit}
                    className="w-full flex flex-col gap-2.5 sm:flex-row sm:items-stretch pt-0.5 sm:pt-1"
                  >
                    <div className="relative flex-1">
                      <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                      <label htmlFor="hero-url-input" className="sr-only">
                        Public profile URL or @handle
                      </label>
                      <input
                        id="hero-url-input"
                        type="text"
                        value={urlInput}
                        onChange={(e) => handleUrlInputChange(e.target.value)}
                        placeholder="Public URL, Website or @handle"
                        aria-invalid={Boolean(destError)}
                        className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 sm:bg-[var(--surface)] pl-10 pr-3.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/75 focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                      />
                    </div>

                    <div className="relative sm:w-44">
                      <label htmlFor="hero-platform-select" className="sr-only">
                        Social platform
                      </label>
                      <select
                        id="hero-platform-select"
                        value={selectedPlatform}
                        onChange={(e) => setSelectedPlatform(e.target.value)}
                        className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 sm:bg-[var(--surface)] pl-3.5 pr-9 text-sm font-semibold text-[var(--fg)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 cursor-pointer"
                      >
                        {HERO_PLATFORMS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    </div>

                    <button
                      type="submit"
                      className="h-11.5 sm:h-11 shrink-0 rounded-xl px-6 text-sm font-bold text-white shadow-[0_8px_20px_-8px_var(--accent)] sm:shadow-none transition-all active:scale-[0.985] hover:opacity-90 whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <span>Claim Rank</span>
                      <ArrowUpRight className="h-4 w-4 sm:hidden" />
                    </button>
                  </form>

                  {destError && (
                    <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400 max-w-xl">
                      {destError}
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <h1 className="text-[clamp(1.6rem,3vw,2.35rem)] font-bold tracking-tight text-[var(--fg)] leading-tight">
                      Vote Free. Support Creators.
                    </h1>
                    <p className="text-xs sm:text-sm text-[var(--fg-muted)] max-w-lg mx-auto">
                      100% free community rankings — 1 vote per category per day. Active sponsored channels are strictly excluded here; once their 3-month sponsorship expires, they automatically shift here.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <Link
                      href="/creators"
                      className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Sparkles className="h-4 w-4" />
                      Discover Creators
                    </Link>
                    <Link
                      href="/battles"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <Swords className="h-4 w-4" />
                      Live Battles
                    </Link>
                  </div>
                </div>
              )}
        </div>
      </section>

      {/* ============================================================
          SECTION 4: FULL-WIDTH TWO-COLUMN LAYOUT BELOW HERO
          (Main 75–80% | Right Sidebar 20–25%)
         ============================================================ */}
      <div className="mx-auto w-full max-w-[1200px] px-3.5 sm:px-6 mt-2 sm:mt-4">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1 space-y-6">

          {/* ============================================================
              TOP 50 LEADERBOARD LIST
             ============================================================ */}
          <section className="space-y-2.5 sm:space-y-2" aria-label="Leaderboard List">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pb-1">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="truncate text-[14.5px] sm:text-sm font-extrabold text-[var(--fg)]">
                  {boardMode === "SPONSORED"
                    ? `Sponsored · ${activeArenaMeta.label}`
                    : "People's Choice · Free"}
                </h2>
                <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--fg-muted)]">
                  {activeList.length} ranked
                </span>
              </div>
              <Link
                href="/creators"
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold hover:opacity-90 sm:bg-transparent sm:p-0 sm:text-xs sm:font-medium sm:hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Organic →
              </Link>
            </div>

            {activeList.map((entry, idx) => {
              const isTop3 = idx < 3;
              const nextBidDollars = Math.floor(entry.bids[selectedArena] / 100) + 1;
              const claimPrice = formatUsdCents(nextBidDollars * 100, { compact: true });
              const votedId = hasVotedCategoryToday(entry.categorySlug);
              const votedThis = votedId === entry.id;
              const isFollowed = engagement.followedListingIds.includes(entry.id);
              const voteCount = engagement.listingVotes[entry.id] ?? 0;
              const hasBioPage = Boolean(platform.bioPages[entry.slug]?.published);
              const slotAfterThis = (idx + 1) % 10 === 0 ? Math.floor((idx + 1) / 10) : null;
              const inlineAd = slotAfterThis
                ? inlineAds.find((a) => a.slotIndex === slotAfterThis)
                : undefined;

              return (
                <div key={entry.id}>
                  <div
                    className={cn(
                      "group relative flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 p-3.5 sm:px-5 sm:py-3.5 transition-all",
                      isTop3
                        ? cn(
                            "mb-2.5 sm:mb-2 rounded-2xl border shadow-2xs sm:shadow-none",
                            idx === 0
                              ? "border-[var(--accent)]/40 bg-[var(--surface-tint-1)]"
                              : idx === 1
                                ? "border-[var(--border)] bg-[var(--surface-tint-2)]"
                                : "border-[var(--border)] bg-[var(--surface-tint-3)]"
                          )
                        : "rounded-2xl sm:rounded-xl border border-[var(--border)]/80 sm:border-transparent sm:border-b-[var(--border)] bg-[var(--surface)] hover:border-[var(--border)] hover:bg-[var(--surface-muted)]/35 shadow-2xs sm:shadow-none"
                    )}
                  >
                    {boardMode === "SPONSORED" && (
                      <Link
                        href={`/checkout?listing=${entry.id}&arena=${activeArenaMeta.slug}&bid=${nextBidDollars}`}
                        className="hidden sm:inline-flex absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-3 py-0.5 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap z-10"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        claim this rank for {claimPrice}
                      </Link>
                    )}

                    {/* Top Row on Mobile / Full Row on Desktop */}
                    <div className="flex items-center gap-3 sm:contents min-w-0">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center shrink-0 font-extrabold tabular-nums text-xs sm:text-sm sm:w-7",
                          isTop3
                            ? "h-6 min-w-[28px] rounded-full px-1.5 sm:h-auto sm:min-w-0 sm:rounded-none sm:px-0 sm:bg-transparent sm:text-[var(--accent)]"
                            : "w-6 text-[var(--fg-muted)]"
                        )}
                        style={
                          idx === 0
                            ? { backgroundColor: "var(--accent)", color: "#ffffff" }
                            : isTop3
                              ? { color: "var(--accent)" }
                              : undefined
                        }
                      >
                        #{idx + 1}
                      </span>

                      <Link
                        href={`/creator/${entry.slug}`}
                        aria-label={`View ${entry.displayName} profile`}
                        className="shrink-0 overflow-visible transition-transform hover:scale-[1.03]"
                      >
                        <CreatorAvatarWithBadge
                          name={entry.displayName}
                          initials={entry.initials}
                          src={platform.creatorMedia[entry.slug]?.src}
                          imageType={platform.creatorMedia[entry.slug]?.imageType ?? "INITIALS"}
                          accentGradient={entry.accentColor}
                          sizePx={AVATAR_DISPLAY_SIZES.leaderboard}
                          cropZoom={platform.creatorMedia[entry.slug]?.cropZoom}
                          cropX={platform.creatorMedia[entry.slug]?.cropX}
                          cropY={platform.creatorMedia[entry.slug]?.cropY}
                          rotation={platform.creatorMedia[entry.slug]?.rotation}
                          platform={entry.platform}
                          badgeSizePx={18}
                          surfaceClassName="bg-[var(--surface)]"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Link
                            href={`/creator/${entry.slug}`}
                            className="truncate text-[14.5px] sm:text-[15px] font-extrabold text-[var(--fg)] hover:underline"
                          >
                            {entry.displayName}
                          </Link>
                          {entry.isVerified && (
                            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
                          )}
                          <span className="hidden sm:inline rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]">
                            {entry.platform}
                          </span>
                          {boardMode === "SPONSORED" && (
                            <span className="hidden sm:inline rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
                              Sponsored · {getRemainingSponsorshipDays(entry)}d left
                            </span>
                          )}
                          {boardMode === "PEOPLES_CHOICE" && isListingSponsorshipExpired(entry) && (
                            <span className="hidden sm:inline rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Auto-shifted to Free
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[12px] sm:text-[13px] text-[var(--fg-muted)] mt-0.5 sm:mt-0">
                          {entry.title}
                        </p>
                        {/* Mobile compact status badge */}
                        <div className="mt-1 flex items-center gap-1.5 sm:hidden">
                          {boardMode === "SPONSORED" && (
                            <span
                              className="inline-flex items-center rounded-md bg-[var(--surface)]/90 border border-[var(--accent)]/20 px-1.5 py-0.5 text-[10px] font-bold"
                              style={{ color: "var(--accent)" }}
                            >
                              Sponsored · {getRemainingSponsorshipDays(entry)}d left
                            </span>
                          )}
                          {boardMode === "PEOPLES_CHOICE" && isListingSponsorshipExpired(entry) && (
                            <span className="inline-flex items-center rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              Free
                            </span>
                          )}
                        </div>
                        {/* Desktop metadata row */}
                        <div className="hidden sm:flex mt-1 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--fg-muted)]">
                          <Link href={`/categories/${entry.categorySlug}`} className="hover:text-[var(--fg)]">
                            {entry.category}
                          </Link>
                          <span>·</span>
                          <span>{entry.countryCode}</span>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFollow(entry.id);
                            }}
                            className="inline-flex items-center gap-0.5 hover:text-[var(--fg)] cursor-pointer"
                          >
                            <Heart className={cn("h-3 w-3", isFollowed && "fill-rose-500 text-rose-500")} />
                            {isFollowed ? "Following" : "Follow"}
                          </button>
                          <span>·</span>
                          <a
                            href={entry.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="inline-flex items-center gap-0.5 hover:underline"
                            style={{ color: "var(--accent)" }}
                          >
                            Social <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                          {hasBioPage && (
                            <>
                              <span>·</span>
                              <Link
                                href={`/bio/${entry.slug}`}
                                className="inline-flex items-center gap-0.5 hover:underline"
                                style={{ color: "var(--accent)" }}
                              >
                                <Link2 className="h-2.5 w-2.5" /> Bio
                              </Link>
                            </>
                          )}
                          <span>·</span>
                          <ShareButton
                            title={entry.displayName}
                            url={`/creator/${entry.slug}`}
                            className="hover:text-[var(--fg)]"
                          />
                        </div>
                      </div>

                      <div className="shrink-0 text-right flex flex-col items-end gap-1">
                        {boardMode === "SPONSORED" ? (
                          <>
                            <p
                              className="text-lg sm:text-base font-extrabold tabular-nums leading-none"
                              style={{ color: "var(--accent)" }}
                            >
                              {formatUsdCents(entry.bids[selectedArena], { compact: true })}
                            </p>
                            <Link
                              href={`/checkout?listing=${entry.id}&arena=${activeArenaMeta.slug}&bid=${nextBidDollars}`}
                              className="inline-flex items-center rounded-lg border border-[var(--accent)]/25 bg-[var(--surface)]/90 px-2 py-0.5 text-[10.5px] font-bold hover:opacity-90 sm:border-0 sm:bg-transparent sm:p-0 sm:text-[11px] sm:font-medium sm:text-[var(--fg-muted)] sm:hover:underline whitespace-nowrap"
                              style={{ color: "var(--accent)" }}
                            >
                              Outbid →
                            </Link>
                          </>
                        ) : (
                          <>
                            <p className="text-sm font-extrabold tabular-nums text-[var(--fg)] leading-none">
                              {voteCount}{" "}
                              <span className="text-[10.5px] font-normal text-[var(--fg-muted)]">
                                votes
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => handleVote(entry)}
                              disabled={Boolean(votedId)}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 text-[10.5px] sm:text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap",
                                votedThis
                                  ? "bg-emerald-500/15 text-[#10B981]"
                                  : votedId
                                    ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                                    : "text-white hover:opacity-90"
                              )}
                              style={!votedId ? { backgroundColor: "var(--accent)" } : undefined}
                            >
                              {votedThis ? (
                                <>
                                  <Check className="h-3 w-3" /> Voted
                                </>
                              ) : !user ? (
                                <>
                                  <ThumbsUp className="h-3 w-3" /> Vote
                                </>
                              ) : (
                                <>
                                  <ThumbsUp className="h-3 w-3" /> Vote Free
                                </>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Clean Mobile Footer Strip — zero orphan dots, crisp touch actions */}
                    <div className="flex sm:hidden items-center justify-between gap-2 pt-2 border-t border-[var(--border)]/60 text-[11px] text-[var(--fg-muted)]">
                      <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <Link href={`/categories/${entry.categorySlug}`} className="truncate font-semibold text-[var(--fg-secondary)]">
                          {entry.category}
                        </Link>
                        <span className="opacity-50">·</span>
                        <span className="font-medium shrink-0">{entry.countryCode}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFollow(entry.id);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition-colors active:scale-95 cursor-pointer",
                            isFollowed
                              ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : "border-[var(--border)] bg-[var(--surface)]/90 text-[var(--fg-secondary)]"
                          )}
                        >
                          <Heart className={cn("h-3 w-3", isFollowed && "fill-rose-500 text-rose-500")} />
                          {isFollowed ? "Following" : "Follow"}
                        </button>
                        <a
                          href={entry.publicUrl}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)]/90 px-2 py-1 text-[10.5px] font-bold"
                          style={{ color: "var(--accent)" }}
                        >
                          Visit <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                        {hasBioPage && (
                          <Link
                            href={`/bio/${entry.slug}`}
                            className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]/90 px-2 py-1 text-[10.5px] font-bold"
                            style={{ color: "var(--accent)" }}
                          >
                            <Link2 className="h-2.5 w-2.5" /> Bio
                          </Link>
                        )}
                        <ShareButton
                          title={entry.displayName}
                          url={`/creator/${entry.slug}`}
                          className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--fg-secondary)]"
                        />
                      </div>
                    </div>
                  </div>

                  {inlineAd && (
                    inlineAd.imageUrl ? (
                      <a
                        href={inlineAd.targetUrl || "/contact"}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={inlineAd.title}
                        className="my-3 block w-full aspect-[4/1] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-transform hover:-translate-y-0.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={inlineAd.imageUrl}
                          alt={inlineAd.title}
                          className="block h-full w-full object-cover"
                        />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedInlineAd(inlineAd)}
                        className="my-3 flex w-full items-center justify-between gap-4 rounded-2xl border border-dashed border-[var(--accent)]/45 bg-[var(--surface-tint-1)]/70 px-5 py-4 text-left transition-all hover:border-[var(--accent)] hover:shadow-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: "var(--accent)" }}
                          >
                            <Megaphone className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-extrabold text-[var(--fg)]">
                                {inlineAd.title}
                              </p>
                              <span className="rounded-md bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                                Ad Space · After #{slotAfterThis! * 10}
                              </span>
                            </div>
                            <p className="truncate text-xs text-[var(--fg-muted)]">
                              {inlineAd.subtitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold text-white whitespace-nowrap"
                          style={{ backgroundColor: "var(--accent)" }}
                        >
                          {inlineAd.ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    )
                  )}
                </div>
              );
            })}

            {/* Creator Commerce Showcase: Rich points from /sell */}
            <div className="mt-5 rounded-3xl border border-[#EA580C]/30 bg-gradient-to-br from-[#EA580C]/10 via-[var(--surface)] to-[var(--surface)] p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EA580C] text-white shadow-sm">
                    <ShoppingBag className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                      Creator Commerce · Digital Products &amp; Courses
                    </p>
                    <h3 className="text-base sm:text-lg font-extrabold text-[var(--fg)]">
                      Sell eBooks, PDFs, Templates, Online Courses &amp; 1:1 Calls
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)] leading-relaxed">
                      Upload images &amp; PDFs manually, edit anytime, create coupons, and accept payments via Razorpay, Cashfree, UPI, Stripe &amp; PayPal.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <Link
                    href="/sell"
                    className="flex-1 sm:flex-none inline-flex h-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] whitespace-nowrap"
                  >
                    Explore /sell
                  </Link>
                  <Link
                    href="/studio"
                    className="flex-1 sm:flex-none inline-flex h-10 items-center justify-center rounded-xl bg-[#EA580C] px-4 text-xs font-bold text-white hover:opacity-90 whitespace-nowrap"
                  >
                    Start Selling →
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  { title: "Digital Downloads", desc: "PDFs, eBooks, ZIPs & presets" },
                  { title: "Online Courses", desc: "Modules, lessons & free previews" },
                  { title: "1:1 Paid Bookings", desc: "Coaching, audits & mentoring" },
                  { title: "Bio Storefront", desc: "Branded /bio/handle store page" },
                  { title: "Coupons & Analytics", desc: "% / flat codes & CSV receipts" },
                  { title: "95%–99% Net Share", desc: "5% Free · 2% Pro · 1% Agency" },
                ].map((pt) => (
                  <div
                    key={pt.title}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-2.5"
                  >
                    <p className="font-bold text-[var(--fg)]">{pt.title}</p>
                    <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{pt.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* ============================================================
            RIGHT SIDEBAR (~20–25%): Top 6 Sponsored + Today's Ranking + Battle + 3 Ads
           ============================================================ */}
        <aside
          ref={sidebarRef}
          style={{ top: `${sidebarTopPx}px` }}
          className="w-full lg:w-[300px] xl:w-[320px] shrink-0 space-y-5 lg:sticky"
        >
          {/* TOP 6 SPONSORED (relocated from top full-width area) */}
          {hs.showTop6Sidebar && (
            <div
              className="hidden lg:block rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
              aria-label="Top 6 Sponsored Sidebar"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-amber-500" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
                    Top 6 · {boardMode === "SPONSORED" ? activeArenaMeta.label : "People's Choice"}
                  </h2>
                </div>
                <Link
                  href={boardMode === "SPONSORED" ? `/leaderboard/${activeArenaMeta.slug}` : "/hall-of-fame"}
                  className="text-xs font-medium hover:underline whitespace-nowrap"
                  style={{ color: "var(--accent)" }}
                >
                  View All
                </Link>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {top6Entries.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2.5 py-2.5 first:pt-1 last:pb-0"
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold tabular-nums",
                        idx === 0
                          ? "bg-amber-500 text-white"
                          : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      )}
                    >
                      {idx + 1}
                    </span>

                    <Link
                      href={`/creator/${entry.slug}`}
                      className="relative shrink-0"
                    >
                      <CreatorAvatar
                        name={entry.displayName}
                        initials={entry.initials}
                        src={platform.creatorMedia[entry.slug]?.src}
                        imageType={platform.creatorMedia[entry.slug]?.imageType ?? "INITIALS"}
                        accentGradient={entry.accentColor}
                        sizePx={AVATAR_DISPLAY_SIZES.top6}
                        roundedClass="rounded-full"
                        cropZoom={platform.creatorMedia[entry.slug]?.cropZoom}
                        cropX={platform.creatorMedia[entry.slug]?.cropX}
                        cropY={platform.creatorMedia[entry.slug]?.cropY}
                        rotation={platform.creatorMedia[entry.slug]?.rotation}
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/creator/${entry.slug}`}
                          className="truncate text-[13.5px] font-bold text-[var(--fg)] hover:underline"
                        >
                          {entry.displayName}
                        </Link>
                        {entry.isVerified && (
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-[var(--fg-muted)]">
                        {entry.platform}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className="text-xs font-extrabold tabular-nums"
                        style={{ color: "var(--accent)" }}
                      >
                        {boardMode === "SPONSORED"
                          ? formatUsdCents(entry.bids[selectedArena], { compact: true })
                          : `${engagement.listingVotes[entry.id] ?? 0}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Today's Ranking */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--fg)]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                <span>Today&apos;s ranking</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBoardMode("SPONSORED");
                  setSelectedArena("DAILY");
                }}
                className="inline-flex items-center text-xs font-medium hover:underline cursor-pointer"
                style={{ color: "var(--accent)" }}
              >
                See all <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
              {dailyEntries.slice(0, 4).map((e, i) => (
                <Link
                  key={e.id}
                  href={`/creator/${e.slug}`}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <strong className="tabular-nums w-4" style={{ color: "var(--accent)" }}>
                      #{i + 1}
                    </strong>
                    <span className="truncate font-medium text-[var(--fg)]">{e.displayName}</span>
                  </span>
                  <span className="font-bold tabular-nums shrink-0" style={{ color: "var(--accent)" }}>
                    {formatUsdCents(e.bids.DAILY, { compact: true })}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Mobile: Top 6 Sponsored below Today's ranking */}
          {hs.showTop6Sidebar && (
            <div
              className="lg:hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
              aria-label="Top 6 Sponsored Mobile"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-amber-500" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
                    Top 6 · {boardMode === "SPONSORED" ? activeArenaMeta.label : "People's Choice"}
                  </h2>
                </div>
                <Link
                  href={boardMode === "SPONSORED" ? `/leaderboard/${activeArenaMeta.slug}` : "/hall-of-fame"}
                  className="text-xs font-medium hover:underline whitespace-nowrap"
                  style={{ color: "var(--accent)" }}
                >
                  View All
                </Link>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {top6Entries.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2.5 py-2.5 first:pt-1 last:pb-0"
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold tabular-nums",
                        idx === 0
                          ? "bg-amber-500 text-white"
                          : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      )}
                    >
                      {idx + 1}
                    </span>

                    <Link
                      href={`/creator/${entry.slug}`}
                      className="relative shrink-0"
                    >
                      <CreatorAvatar
                        name={entry.displayName}
                        initials={entry.initials}
                        src={platform.creatorMedia[entry.slug]?.src}
                        imageType={platform.creatorMedia[entry.slug]?.imageType ?? "INITIALS"}
                        accentGradient={entry.accentColor}
                        sizePx={AVATAR_DISPLAY_SIZES.top6}
                        roundedClass="rounded-full"
                        cropZoom={platform.creatorMedia[entry.slug]?.cropZoom}
                        cropX={platform.creatorMedia[entry.slug]?.cropX}
                        cropY={platform.creatorMedia[entry.slug]?.cropY}
                        rotation={platform.creatorMedia[entry.slug]?.rotation}
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/creator/${entry.slug}`}
                          className="truncate text-[13.5px] font-bold text-[var(--fg)] hover:underline"
                        >
                          {entry.displayName}
                        </Link>
                        {entry.isVerified && (
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-[var(--fg-muted)]">
                        {entry.platform}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className="text-xs font-extrabold tabular-nums"
                        style={{ color: "var(--accent)" }}
                      >
                        {boardMode === "SPONSORED"
                          ? formatUsdCents(entry.bids[selectedArena], { compact: true })
                          : `${engagement.listingVotes[entry.id] ?? 0}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Creator Battle Teaser */}
          {hs.showBattleTeaserSidebar && featuredBattle && (() => {
            const fbTotal = Math.max(1, featuredBattle.votesA + featuredBattle.votesB);
            const fbPctA = Math.round((featuredBattle.votesA / fbTotal) * 100);
            const fbPctB = 100 - fbPctA;
            const fbLeader = featuredBattle.votesA >= featuredBattle.votesB ? featuredBattle.creatorAName : featuredBattle.creatorBName;
            const fbStatus = featuredBattle.status ?? "LIVE";
            return (
              <Link
                href="/battles"
                className="block overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] transition-colors"
              >
                {featuredBattle.bannerUrl ? (
                  <div className="w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={featuredBattle.bannerUrl} alt={featuredBattle.title} className="block w-full h-auto object-contain" />
                  </div>
                ) : (
                  <div className="relative h-24 w-full bg-gradient-to-br from-[#0B1221] via-[#1E293B] to-[var(--accent)]/70 flex items-end p-3.5 text-white">
                    <div className="flex w-full items-end justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-2 py-0.5 text-[9.5px] font-bold">
                          <Crown className="h-2.5 w-2.5 text-amber-300" /> {fbLeader}
                        </span>
                        <p className="mt-1 text-xs font-extrabold truncate">{featuredBattle.title}</p>
                      </div>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase", fbStatus === "LIVE" ? "bg-emerald-500 text-white" : fbStatus === "PAUSED" ? "bg-amber-500 text-white" : "bg-slate-600 text-white")}>
                        {fbStatus}
                      </span>
                    </div>
                  </div>
                )}
                <div className="p-3.5 space-y-2.5">
                  {featuredBattle.bannerUrl && (
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border)]">
                      <p className="text-xs font-extrabold text-[var(--fg)] truncate">{featuredBattle.title}</p>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase", fbStatus === "LIVE" ? "bg-emerald-500 text-white" : fbStatus === "PAUSED" ? "bg-amber-500 text-white" : "bg-slate-600 text-white")}>
                        {fbStatus}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] font-bold text-[var(--fg)]">
                    <span className="truncate">{featuredBattle.creatorAName.split(" ")[0]} ({fbPctA}%)</span>
                    <span className="truncate">{featuredBattle.creatorBName.split(" ")[0]} ({fbPctB}%)</span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div className="h-full" style={{ width: `${fbPctA}%`, backgroundColor: "var(--accent)" }} />
                    <div className="h-full bg-rose-500" style={{ width: `${fbPctB}%` }} />
                  </div>
                  <p className="text-[11px] font-bold hover:underline" style={{ color: "var(--accent)" }}>
                    Cast your free battle vote →
                  </p>
                </div>
              </Link>
            );
          })()}

          {/* 3 Responsive Sidebar Ads */}
          {hs.showSidebarAds && (
            <div className="space-y-3" aria-label="Sidebar Sponsored Ads">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  <Megaphone className="h-3 w-3" /> Sponsored Ads
                </span>
                <Link href="/dashboard/plans" className="text-[11px] hover:underline" style={{ color: "var(--accent)" }}>
                  Plans Center
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                {sidebarAds.map((ad) =>
                  ad.imageUrl && !failedAdIds[ad.id] ? (
                    <a
                      key={ad.id}
                      href={ad.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={ad.title}
                      className="block w-full aspect-[6/5] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-transform hover:-translate-y-0.5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ad.imageUrl}
                        alt={ad.title}
                        onError={() =>
                          setFailedAdIds((prev) => ({ ...prev, [ad.id]: true }))
                        }
                        className="block h-full w-full object-cover"
                      />
                    </a>
                  ) : (
                    <a
                      key={ad.id}
                      href={ad.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "group flex flex-col justify-between w-full aspect-[6/5] rounded-2xl bg-gradient-to-br p-4 text-white transition-transform hover:-translate-y-0.5",
                        ad.gradient
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                          {ad.badge}
                        </span>
                        <ArrowUpRight className="h-4 w-4 opacity-80" />
                      </div>
                      <h3 className="text-sm font-bold leading-snug">{ad.title}</h3>
                      <p className="mt-1 text-xs text-white/85 leading-relaxed">{ad.subtitle}</p>
                      <span className="mt-3 inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 text-[11px] font-bold text-[#0B1221] self-start">
                        {ad.ctaLabel}
                      </span>
                    </a>
                  )
                )}
              </div>
            </div>
          )}
        </aside>
        </div>
      </div>

      {/* ============================================================
          FEATURED CPC CAMPAIGNS (Synced live from Admin CPC & Fraud)
         ============================================================ */}
      {activeCpcHome.length > 0 && (
        <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mt-12 space-y-4" aria-label="Featured CPC Creators">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              <span>Featured · Paid Promotions (CPC)</span>
            </div>
            <Link href="/creators" className="text-[11px] font-bold hover:underline" style={{ color: "var(--accent)" }}>
              Explore all →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeCpcHome.map((cmp) => (
              <Link
                key={cmp.id}
                href={`/creator/${cmp.listingSlug}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent)]/30 bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CreatorAvatar
                    name={cmp.displayName}
                    initials={cmp.initials}
                    src={platform.creatorMedia[cmp.listingSlug]?.src}
                    imageType={platform.creatorMedia[cmp.listingSlug]?.imageType ?? "INITIALS"}
                    accentGradient={cmp.accentColor}
                    sizePx={42}
                    roundedClass="rounded-xl"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-[var(--fg)]">{cmp.displayName}</span>
                      <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
                        Sponsored
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {cmp.platform}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================
          SECTION 5: FULL-WIDTH FEATURED DISPLAY BANNERS (Auto-Fit)
         ============================================================ */}
      {bottomBannerAds.length > 0 && (
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mt-14 space-y-4" aria-label="Display Banner Ads">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            <Megaphone className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            <span>Featured Display Banners</span>
          </div>
          <span className="text-[11px] font-medium text-[var(--fg-muted)]">
            Paid Promotional Slots
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {bottomBannerAds.map((ad) =>
            ad.imageUrl && !failedAdIds[ad.id] ? (
              <a
                key={ad.id}
                href={ad.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ad.title}
                className="block w-full aspect-[2/1] min-h-[180px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-transform hover:-translate-y-0.5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  onError={() =>
                    setFailedAdIds((prev) => ({ ...prev, [ad.id]: true }))
                  }
                  className="block h-full w-full object-cover"
                />
              </a>
            ) : (
              <a
                key={ad.id}
                href={ad.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "group relative flex min-h-[180px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-6 text-white transition-transform hover:-translate-y-0.5",
                  ad.gradient
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold">
                    {ad.badge}
                  </span>
                  <span className="text-[11px] text-white/75 tabular-nums">{ad.clicks} clicks</span>
                </div>
                <div className="my-3 flex-1 space-y-1.5">
                  <h3 className="text-lg font-extrabold leading-tight line-clamp-2 min-h-[2.75rem]">{ad.title}</h3>
                  <p className="text-xs text-white/85 leading-relaxed line-clamp-2">{ad.subtitle}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-1.5 text-xs font-bold text-[#0B1221]">
                    {ad.ctaLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-[10px] text-white/70">Sponsored Banner</span>
                </div>
              </a>
            )
          )}
        </div>
      </section>
      )}

      {/* Inline Promo Ad Space Booking Info Popup */}
      {selectedInlineAd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedInlineAd.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedInlineAd(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Megaphone className="h-5 w-5" />
                </span>
                <div>
                  <p
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: "var(--accent)" }}
                  >
                    {selectedInlineAd.badge}
                  </p>
                  <h2 className="text-lg font-extrabold text-[var(--fg)]">
                    {selectedInlineAd.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInlineAd(null)}
                aria-label="Close popup"
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
              {selectedInlineAd.subtitle}
            </p>

            <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs text-[var(--fg-muted)]">
              <p className="flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <Info className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                How to use this promo space:
              </p>
              <ol className="list-decimal space-y-1.5 pl-4">
                <li>Submit your headline, short message, and public URL.</li>
                <li>Admin reviews and approves your sponsored creative for safety.</li>
                <li>Pay securely via <strong>Razorpay, Cashfree, PayPal, or Stripe</strong>.</li>
                <li>Your ad goes live instantly right after Rank <strong>#{selectedInlineAd.slotIndex * 10}</strong>.</li>
              </ol>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={selectedInlineAd.targetUrl || "/contact"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSelectedInlineAd(null)}
                className="flex-1 rounded-xl py-2.5 text-center text-xs font-bold text-white hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Book This Space
              </a>
              <Link
                href="/promote"
                onClick={() => setSelectedInlineAd(null)}
                className="flex-1 rounded-xl border border-[var(--border)] py-2.5 text-center text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              >
                Or Promote Profile ($1)
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
