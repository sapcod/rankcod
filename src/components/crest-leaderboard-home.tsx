"use client";

import { useState, useMemo } from "react";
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
} from "lucide-react";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { useLocalAuth } from "@/lib/client-auth";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import type { ArenaKey, DemoAdBanner, DemoListing } from "@/data/demo-data";
import { formatUsdCents, cn } from "@/lib/utils";

const ARENA_TABS: Array<{ key: ArenaKey; slug: string; label: string; icon: typeof Trophy }> = [
  { key: "ALL_TIME", slug: "all-time", label: "All-Time", icon: Trophy },
  { key: "MONTHLY", slug: "monthly", label: "Monthly", icon: Calendar },
  { key: "WEEKLY", slug: "weekly", label: "Weekly", icon: CalendarDays },
  { key: "DAILY", slug: "daily", label: "Daily", icon: Clock },
];

function rankDemoListings(listings: DemoListing[], arena: ArenaKey): DemoListing[] {
  return [...listings]
    .filter((l) => (l.status === "ACTIVE" || l.status === "APPROVED") && l.bids[arena] > 0)
    .sort((a, b) => {
      if (b.bids[arena] !== a.bids[arena]) return b.bids[arena] - a.bids[arena];
      return new Date(a.firstPaidAt).getTime() - new Date(b.firstPaidAt).getTime();
    });
}

export function CrestLeaderboardHome() {
  const router = useRouter();
  const { state } = useDemoStore();
  const { user } = useLocalAuth();
  const { engagement, hasVotedCategoryToday, castDailyVote, toggleFollow } = useEngagementStore();

  const [boardMode, setBoardMode] = useState<"SPONSORED" | "PEOPLES_CHOICE">("SPONSORED");
  const [selectedArena, setSelectedArena] = useState<ArenaKey>("ALL_TIME");
  const [urlInput, setUrlInput] = useState("");
  const [categorySlug, setCategorySlug] = useState(INITIAL_CATEGORIES[0].slug);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedInlineAd, setSelectedInlineAd] = useState<DemoAdBanner | null>(null);

  const sponsoredEntries = useMemo(
    () => rankDemoListings(state.listings, selectedArena),
    [state.listings, selectedArena]
  );

  const peoplesChoiceEntries = useMemo(() => {
    return [...state.listings]
      .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
      .sort((a, b) => (engagement.listingVotes[b.id] ?? 0) - (engagement.listingVotes[a.id] ?? 0));
  }, [state.listings, engagement.listingVotes]);

  const activeList = boardMode === "SPONSORED" ? sponsoredEntries : peoplesChoiceEntries;
  const top6Entries = (boardMode === "SPONSORED" ? sponsoredEntries : peoplesChoiceEntries).slice(0, 6);
  const dailyEntries = useMemo(() => rankDemoListings(state.listings, "DAILY"), [state.listings]);
  const featuredBattle = engagement.battles[0];

  const activeArenaMeta = ARENA_TABS.find((a) => a.key === selectedArena) ?? ARENA_TABS[0];
  const topBidCents = sponsoredEntries[0]?.bids[selectedArena] ?? 0;
  const minClaimDollars = Math.max(1, Math.floor(topBidCents / 100) + 1);

  const [bidOverrides, setBidOverrides] = useState<Partial<Record<ArenaKey, number>>>({});
  const bidDollars = Math.max(1, bidOverrides[selectedArena] ?? minClaimDollars);

  function setBid(next: number) {
    const safe = Math.max(1, Math.trunc(Number.isFinite(next) ? next : minClaimDollars));
    setBidOverrides((prev) => ({ ...prev, [selectedArena]: safe }));
  }

  function handleVote(listing: DemoListing) {
    if (!user) {
      setToast("Please login first to cast your free daily vote.");
      setTimeout(() => router.push("/login"), 900);
      return;
    }
    const res = castDailyVote(listing.id, listing.categorySlug);
    setToast(res.message);
    setTimeout(() => setToast(null), 2600);
  }

  function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (urlInput.trim()) params.set("url", urlInput.trim());
    params.set("category", categorySlug);
    params.set("bid", String(bidDollars));
    params.set("arena", activeArenaMeta.slug);
    router.push(`/checkout?${params.toString()}`);
  }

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

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-3 sm:px-6">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* ============================================================
          TOP 6 SHOWCASE (2 columns on mobile, 6 in one row on desktop)
         ============================================================ */}
      <section className="mb-7" aria-label="Top 6 Ranked Showcase">
        <div className="mb-3 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-amber-500" />
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--fg)]">
              Top 6 · {boardMode === "SPONSORED" ? `Sponsored (${activeArenaMeta.label})` : "People's Choice (Free Votes)"}
            </h2>
          </div>
          <Link
            href={boardMode === "SPONSORED" ? `/leaderboard/${activeArenaMeta.slug}` : "/hall-of-fame"}
            className="text-xs sm:text-sm font-medium hover:underline whitespace-nowrap"
            style={{ color: "var(--accent)" }}
          >
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
          {top6Entries.map((entry, idx) => (
            <Link
              key={entry.id}
              href={
                boardMode === "SPONSORED"
                  ? `/checkout?listing=${entry.id}&arena=${activeArenaMeta.slug}&bid=${Math.floor(entry.bids[selectedArena] / 100) + 1}`
                  : `/platform/${entry.platformSlug}`
              }
              className={cn(
                "group flex items-center gap-3 rounded-2xl border p-3 transition-colors hover:border-[var(--accent)]",
                idx === 0
                  ? "border-amber-400/50 bg-[var(--surface-tint-1)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              )}
            >
              <div className="relative shrink-0">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white",
                    entry.accentColor
                  )}
                >
                  {entry.initials}
                </div>
                <span
                  className={cn(
                    "absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                    idx === 0
                      ? "bg-amber-500 text-white"
                      : "bg-[#0B1221] text-white dark:bg-white dark:text-[#0B1221]"
                  )}
                >
                  {idx + 1}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <p className="truncate text-[13px] font-bold text-[var(--fg)]">
                    {entry.displayName}
                  </p>
                  {entry.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                </div>
                <p className="truncate text-[11px] text-[var(--fg-muted)]">{entry.platform}</p>
                <p className="text-[13px] font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                  {boardMode === "SPONSORED"
                    ? formatUsdCents(entry.bids[selectedArena], { compact: true })
                    : `${engagement.listingVotes[entry.id] ?? 0} votes`}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================================================
          LIGHTWEIGHT ACTION-FIRST HERO + SUBTLE FLOATING SOCIAL ICONS
         ============================================================ */}
      <section className="relative mx-auto max-w-5xl">
        <HeroFloatingIcons />
        <div className="relative z-10 mx-auto max-w-2xl text-center space-y-4">
        {/* Dual Leaderboard Switcher (Larger & Prominent) */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-1.5">
          <button
            type="button"
            onClick={() => setBoardMode("SPONSORED")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 sm:px-7 py-2.5 text-sm sm:text-base font-bold transition-colors cursor-pointer",
              boardMode === "SPONSORED"
                ? "text-white shadow-sm"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            )}
            style={boardMode === "SPONSORED" ? { backgroundColor: "var(--accent)" } : undefined}
          >
            <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />
            Sponsored
          </button>
          <button
            type="button"
            onClick={() => setBoardMode("PEOPLES_CHOICE")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 sm:px-7 py-2.5 text-sm sm:text-base font-bold transition-colors cursor-pointer",
              boardMode === "PEOPLES_CHOICE"
                ? "text-white shadow-sm"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            )}
            style={boardMode === "PEOPLES_CHOICE" ? { backgroundColor: "var(--accent)" } : undefined}
          >
            <ThumbsUp className="h-4 w-4 sm:h-5 sm:w-5" />
            People&apos;s Choice (Free)
          </button>
        </div>

        {/* Arena Tabs (All-Time / Monthly / Weekly / Daily) */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {ARENA_TABS.map((arena) => {
            const Icon = arena.icon;
            const active = arena.key === selectedArena;
            return (
              <button
                key={arena.key}
                type="button"
                onClick={() => setSelectedArena(arena.key)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-transparent bg-[#0B1221] text-white dark:bg-white dark:text-[#0B1221]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
              >
                <Icon className="h-3 w-3" />
                {arena.label}
              </button>
            );
          })}
        </div>

        {/* Bold Action Headline */}
        {boardMode === "SPONSORED" ? (
          <>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-[var(--fg)]">
                Claim #1 for
              </h1>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBid(bidDollars - 1)}
                  aria-label="Decrease bid by $1"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <label htmlFor="claim-bid-input" className="sr-only">
                  Bid amount in USD
                </label>
                <div
                  className="inline-flex items-center text-3xl font-extrabold tracking-tight sm:text-4xl tabular-nums"
                  style={{ color: "var(--accent)" }}
                >
                  <span>$</span>
                  <input
                    id="claim-bid-input"
                    type="number"
                    min={1}
                    step={1}
                    value={bidDollars}
                    onChange={(e) => setBid(Number(e.target.value))}
                    style={{ width: `${Math.max(1, String(bidDollars).length) + 0.35}ch` }}
                    className="bg-transparent text-center outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setBid(bidDollars + 1)}
                  aria-label="Increase bid by $1"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleClaimSubmit}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Globe className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                <label htmlFor="hero-url-input" className="sr-only">
                  Your public profile URL or website
                </label>
                <input
                  id="hero-url-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Your public URL or @handle"
                  className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="relative sm:w-48">
                <label htmlFor="hero-category-select" className="sr-only">
                  Category
                </label>
                <select
                  id="hero-category-select"
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="w-full appearance-none rounded-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-4 pr-9 text-sm font-medium text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                >
                  {INITIAL_CATEGORIES.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronRight className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 rotate-90 text-[var(--fg-muted)]" />
              </div>

              <button
                type="submit"
                className="rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Claim rank
              </button>
            </form>
          </>
        ) : (
          <div className="space-y-1.5 py-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-[var(--fg)]">
              Vote Free. Support Creators.
            </h1>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)]">
              100% free community voting — 1 vote per category per day. Paid bids never increase People&apos;s Choice votes.
            </p>
          </div>
        )}
        </div>
      </section>

      {/* ============================================================
          MAIN LIST + RIGHT SIDEBAR (Today's Ranking, Battle, 3 Ads)
         ============================================================ */}
      <div className="mt-9 flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-center">
        <div className="w-full max-w-[720px] mx-auto lg:mx-0 flex-1 space-y-2">
          {activeList.map((entry, idx) => {
            const isTop3 = idx < 3;
            const nextBidDollars = Math.floor(entry.bids[selectedArena] / 100) + 1;
            const claimPrice = formatUsdCents(nextBidDollars * 100, { compact: true });
            const votedId = hasVotedCategoryToday(entry.categorySlug);
            const votedThis = votedId === entry.id;
            const isFollowed = engagement.followedListingIds.includes(entry.id);
            const voteCount = engagement.listingVotes[entry.id] ?? 0;
            const slotAfterThis = (idx + 1) % 10 === 0 ? Math.floor((idx + 1) / 10) : null;
            const inlineAd = slotAfterThis
              ? inlineAds.find((a) => a.slotIndex === slotAfterThis)
              : undefined;

            return (
              <div key={entry.id}>
              <div
                className={cn(
                  "group relative flex items-center gap-3.5 sm:gap-4 px-4 py-3.5 sm:px-5 transition-colors",
                  isTop3
                    ? cn(
                        "mb-2 rounded-2xl border",
                        idx === 0
                          ? "border-[var(--accent)]/30 bg-[var(--surface-tint-1)]"
                          : idx === 1
                            ? "border-[var(--border)] bg-[var(--surface-tint-2)]"
                            : "border-[var(--border)] bg-[var(--surface-tint-3)]"
                      )
                    : "border-b border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]/40"
                )}
              >
                {boardMode === "SPONSORED" && (
                  <Link
                    href={`/checkout?listing=${entry.id}&arena=${activeArenaMeta.slug}&bid=${nextBidDollars}`}
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-3 py-0.5 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap z-10"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    claim this rank for {claimPrice}
                  </Link>
                )}

                <span
                  className="w-7 text-center text-sm font-bold tabular-nums shrink-0"
                  style={{ color: isTop3 ? "var(--accent)" : "var(--fg-muted)" }}
                >
                  #{idx + 1}
                </span>

                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white",
                    entry.accentColor
                  )}
                >
                  {entry.initials}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-[var(--fg)]">
                      {entry.displayName}
                    </span>
                    {entry.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                    <span className="hidden sm:inline rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                      {entry.platform}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[var(--fg-muted)]">{entry.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--fg-muted)]">
                    <span>{entry.category}</span>
                    <span>·</span>
                    <span>{entry.countryCode}</span>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => toggleFollow(entry.id)}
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
                      visit <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>

                <div className="shrink-0 text-right flex flex-col items-end gap-1">
                  {boardMode === "SPONSORED" ? (
                    <>
                      <p className="text-base font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                        {formatUsdCents(entry.bids[selectedArena], { compact: true })}
                      </p>
                      <Link
                        href={`/checkout?listing=${entry.id}&arena=${activeArenaMeta.slug}&bid=${nextBidDollars}`}
                        className="text-[11px] font-medium text-[var(--fg-muted)] hover:underline"
                      >
                        Outbid →
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-extrabold tabular-nums text-[var(--fg)]">
                        {voteCount} <span className="text-[11px] font-normal text-[var(--fg-muted)]">votes</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => handleVote(entry)}
                        disabled={Boolean(votedId)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:cursor-default",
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
                            <ThumbsUp className="h-3 w-3" /> Login to Vote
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

              {inlineAd && (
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
                        <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                          Ad Space · After #{slotAfterThis! * 10}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[var(--fg-muted)]">
                        {inlineAd.subtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-1.5 text-xs font-bold text-white whitespace-nowrap"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {inlineAd.ctaLabel} <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              )}
              </div>
            );
          })}

          {/* Compact Latest Activity Strip */}
          <div className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                <span>Latest activity</span>
              </div>
              <Link href="/dashboard" className="text-xs hover:underline" style={{ color: "var(--accent)" }}>
                Transactions →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {state.activities.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px]"
                >
                  <p className="truncate font-semibold text-[var(--fg)]">{act.label}</p>
                  <p className="text-[var(--fg-muted)] tabular-nums">
                    #{act.rank} · {formatUsdCents(act.amountCents, { compact: true })}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                    {act.gateway} · {act.timeAgo}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Today's Ranking + Mini Creator Battle + 3 Ads */}
        <aside className="w-full lg:w-72 shrink-0 space-y-5">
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

            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              {dailyEntries.slice(0, 4).map((e, i) => (
                <Link
                  key={e.id}
                  href={`/checkout?listing=${e.id}&arena=daily&bid=${Math.floor(e.bids.DAILY / 100) + 1}`}
                  className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-xs hover:bg-[var(--surface-muted)] transition-colors"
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

          {/* Lightweight Creator Battle Teaser */}
          {featuredBattle && (
            <Link
              href="/battles"
              className="block rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5 hover:border-[var(--accent)] transition-colors"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
                  <Swords className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                  Creator Battle
                </span>
                <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                  Free Vote
                </span>
              </div>
              <p className="text-xs font-semibold text-[var(--fg)]">
                {featuredBattle.creatorAName} <span className="text-[var(--fg-muted)]">vs</span> {featuredBattle.creatorBName}
              </p>
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.round((featuredBattle.votesA / Math.max(1, featuredBattle.votesA + featuredBattle.votesB)) * 100)}%`,
                    backgroundColor: "var(--accent)",
                  }}
                />
              </div>
              <p className="text-[11px] font-medium hover:underline" style={{ color: "var(--accent)" }}>
                Cast your free battle vote →
              </p>
            </Link>
          )}

          {/* 3 Responsive Sidebar Ads */}
          <div className="space-y-3" aria-label="Sidebar Sponsored Ads">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                <Megaphone className="h-3 w-3" /> Sponsored Ads
              </span>
              <Link href="/admin?tab=ads" className="text-[11px] hover:underline" style={{ color: "var(--accent)" }}>
                Manage
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {sidebarAds.map((ad) => (
                <Link
                  key={ad.id}
                  href={ad.targetUrl}
                  className={cn(
                    "group block rounded-2xl bg-gradient-to-br p-4 text-white transition-transform hover:-translate-y-0.5",
                    ad.gradient
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                      {ad.badge}
                    </span>
                    <ArrowUpRight className="h-4 w-4 opacity-80" />
                  </div>
                  <h3 className="text-sm font-bold leading-snug">{ad.title}</h3>
                  <p className="mt-1 text-xs text-white/85 leading-relaxed">{ad.subtitle}</p>
                  <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#0B1221]">
                    {ad.ctaLabel}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* ============================================================
          3 RESPONSIVE DISPLAY BANNER ADS
         ============================================================ */}
      <section className="mx-auto mt-14 max-w-6xl space-y-4" aria-label="Display Banner Ads">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            <Megaphone className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            <span>Featured Display Banners</span>
          </div>
          <Link href="/admin?tab=ads" className="text-xs font-medium hover:underline" style={{ color: "var(--accent)" }}>
            Manage ads in Admin →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {bottomBannerAds.map((ad) => (
            <Link
              key={ad.id}
              href={ad.targetUrl}
              className={cn(
                "group relative flex min-h-[180px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white transition-transform hover:-translate-y-0.5",
                ad.gradient
              )}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold">
                  {ad.badge}
                </span>
                <span className="text-[11px] text-white/75 tabular-nums">{ad.clicks} clicks</span>
              </div>
              <div className="my-3 space-y-1">
                <h3 className="text-lg font-extrabold leading-tight">{ad.title}</h3>
                <p className="text-xs text-white/85 leading-relaxed">{ad.subtitle}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#0B1221]">
                  {ad.ctaLabel}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
                <span className="text-[10px] text-white/70">Responsive Ad</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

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
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xl"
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
                  <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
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
                className="rounded-full p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
              {selectedInlineAd.subtitle}
            </p>

            <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs text-[var(--fg-muted)]">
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
              <Link
                href={selectedInlineAd.targetUrl || "/contact"}
                onClick={() => setSelectedInlineAd(null)}
                className="flex-1 rounded-full py-2.5 text-center text-xs font-bold text-white hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Book This Space
              </Link>
              <Link
                href="/promote"
                onClick={() => setSelectedInlineAd(null)}
                className="flex-1 rounded-full border border-[var(--border)] py-2.5 text-center text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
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
