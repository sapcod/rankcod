"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Swords,
  ThumbsUp,
  Check,
  Clock,
  Lock,
  Crown,
  Search,
  Flame,
  ShieldCheck,
  Share2,
  X,
  Trophy,
  Sparkles,
  Copy,
  CheckCircle2,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import { useEngagementStore } from "@/lib/engagement-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { CreatorAvatar } from "@/components/creator-media";
import { formatUtcCountdown, cn } from "@/lib/utils";
import type { DemoBattle } from "@/lib/engagement-store";

type BattleStatusFilter = "ALL" | "LIVE" | "PAUSED" | "ENDED";
type BattleSort = "TRENDING" | "CLOSEST" | "MOST_VOTES" | "ENDING_SOON";

export default function BattlesPage() {
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const { engagement, castBattleVote } = useEngagementStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();

  const [notice, setNotice] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Advanced Filter, Search & Sort Controls
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BattleStatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<BattleSort>("TRENDING");
  const [onlyUnvoted, setOnlyUnvoted] = useState(false);

  // Battle Details Modal
  const [selectedBattle, setSelectedBattle] = useState<DemoBattle | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  function handleVote(battleId: string, side: "A" | "B") {
    if (!user) {
      openAuthModal("login", "/battles");
      return;
    }
    const res = castBattleVote(battleId, side);
    setNotice(res.message);
    setTimeout(() => setNotice(null), 2600);
  }

  function handleShareBattle(battle: DemoBattle) {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/battles?focus=${encodeURIComponent(battle.id)}`
        : `/battles?focus=${encodeURIComponent(battle.id)}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setCopiedId(battle.id);
    setNotice(`Matchup link copied for "${battle.title}"!`);
    setTimeout(() => {
      setCopiedId(null);
      setNotice(null);
    }, 2400);
  }

  function getCreatorAvatarSrc(listingId: string) {
    const listing = demoState.listings.find((l) => l.id === listingId);
    if (!listing) return undefined;
    return platform.creatorMedia[listing.slug]?.src;
  }

  const battleTypes = useMemo(
    () => Array.from(new Set(engagement.battles.map((b) => b.typeLabel).filter(Boolean))),
    [engagement.battles]
  );

  const totalBattleVotes = useMemo(
    () => engagement.battles.reduce((s, b) => s + b.votesA + b.votesB, 0),
    [engagement.battles]
  );

  const liveCount = useMemo(
    () => engagement.battles.filter((b) => (b.status ?? "LIVE") === "LIVE").length,
    [engagement.battles]
  );

  const userVotesCount = useMemo(
    () => Object.keys(engagement.battleVotesCast ?? {}).length,
    [engagement.battleVotesCast]
  );

  const closestBattle = useMemo(() => {
    const live = engagement.battles.filter((b) => (b.status ?? "LIVE") === "LIVE" && b.votesA + b.votesB > 0);
    if (live.length === 0) return null;
    return [...live].sort((a, b) => {
      const spA = Math.abs(a.votesA - a.votesB) / Math.max(1, a.votesA + a.votesB);
      const spB = Math.abs(b.votesA - b.votesB) / Math.max(1, b.votesA + b.votesB);
      return spA - spB;
    })[0];
  }, [engagement.battles]);

  const filteredBattles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = engagement.battles.filter((b) => {
      const st = (b.status ?? "LIVE") as BattleStatusFilter;
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (typeFilter !== "ALL" && b.typeLabel !== typeFilter) return false;
      if (onlyUnvoted && engagement.battleVotesCast[b.id]) return false;
      if (
        q &&
        !`${b.title} ${b.creatorAName} ${b.creatorBName} ${b.typeLabel}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "MOST_VOTES") {
      sorted.sort((a, b) => b.votesA + b.votesB - (a.votesA + a.votesB));
    } else if (sortBy === "CLOSEST") {
      sorted.sort((a, b) => {
        const spA = Math.abs(a.votesA - a.votesB) / Math.max(1, a.votesA + a.votesB);
        const spB = Math.abs(b.votesA - b.votesB) / Math.max(1, b.votesA + b.votesB);
        return spA - spB;
      });
    } else if (sortBy === "ENDING_SOON") {
      sorted.sort((a, b) => new Date(a.endsAtIso).getTime() - new Date(b.endsAtIso).getTime());
    } else {
      // TRENDING: live first, then highest total engagement
      sorted.sort((a, b) => {
        const liveDiff = ((b.status ?? "LIVE") === "LIVE" ? 1 : 0) - ((a.status ?? "LIVE") === "LIVE" ? 1 : 0);
        if (liveDiff !== 0) return liveDiff;
        return b.votesA + b.votesB - (a.votesA + a.votesB);
      });
    }
    return sorted;
  }, [engagement.battles, engagement.battleVotesCast, searchQuery, statusFilter, typeFilter, onlyUnvoted, sortBy]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      {notice && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 flex items-center gap-2 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Centered Transparent Hero with Animated Social Icons */}
      <section className="relative w-full overflow-hidden py-8 sm:py-10 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={22} />
        <div className="relative z-10 space-y-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Swords className="h-3.5 w-3.5" /> Free Community Voting Arena · 0% Paid Advantage
          </span>
          <h1 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Creator Battles
          </h1>
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
            Built to beat the algorithmic visibility squeeze — real creators go head-to-head in fair 1v1 matchups protected by anti-bot rate limiting and 1 free vote per battle.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href="/battles/challenge"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Swords className="h-3.5 w-3.5" /> Challenge a Creator
            </Link>
            <Link
              href="/battles/nominate"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              <Sparkles className="h-3.5 w-3.5" /> Nominate
            </Link>
            <Link
              href="/battle-rules"
              className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Fair Play Rules →
            </Link>
          </div>
        </div>
      </section>

      <BattleArenaNav />

      {/* Arena Pulse KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
            <Flame className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Live Matchups</p>
            <p className="text-xl font-black text-[var(--fg)] tabular-nums">{liveCount}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <ThumbsUp className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Total Free Votes</p>
            <p className="text-xl font-black text-[var(--fg)] tabular-nums">
              {totalBattleVotes.toLocaleString("en-US")}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Your Votes Cast</p>
            <p className="text-xl font-black text-[var(--fg)] tabular-nums">{userVotesCount}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => closestBattle && setSelectedBattle(closestBattle)}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center gap-3 text-left hover:border-[var(--accent)]/60 transition-colors cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <Trophy className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Closest Matchup</p>
            <p className="text-xs font-extrabold text-[var(--fg)] truncate">
              {closestBattle ? closestBattle.title : "No live battles"}
            </p>
          </div>
        </button>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-tint-1)] px-5 py-3 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--fg)]">
            <Lock className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Sign in once to cast fair, anti-bot verified free votes in Creator Battles.
          </span>
          <button
            type="button"
            onClick={() => openAuthModal("login", "/battles")}
            className="rounded-xl px-4 py-1.5 font-semibold text-white hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Login to Vote
          </button>
        </div>
      )}

      {/* Advanced Search, Filter & Sort Toolbar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search creator or battle title..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BattleStatusFilter)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Statuses</option>
            <option value="LIVE">Live Now</option>
            <option value="PAUSED">Paused</option>
            <option value="ENDED">Ended</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Formats</option>
            {battleTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as BattleSort)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="TRENDING">Sort: Trending Live</option>
            <option value="CLOSEST">Sort: Closest Finish</option>
            <option value="MOST_VOTES">Sort: Most Votes</option>
            <option value="ENDING_SOON">Sort: Ending Soon</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[var(--fg)]">
              Showing {filteredBattles.length} of {engagement.battles.length} battles
            </span>
            <button
              type="button"
              onClick={() => setOnlyUnvoted((v) => !v)}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors",
                onlyUnvoted
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
            >
              {onlyUnvoted ? "✓ Unvoted Only" : "Show Unvoted Only"}
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Anti-Bot Shield · Zero Paid Boosts
          </span>
        </div>
      </div>

      {/* Empty State */}
      {filteredBattles.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
          <Swords className="mx-auto h-8 w-8 text-[var(--fg-muted)]" />
          <p className="text-sm font-bold text-[var(--fg)]">No battles match your filters</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Try clearing your search or challenge a creator to start a fresh 1v1 matchup.
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setTypeFilter("ALL");
                setOnlyUnvoted(false);
              }}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
            >
              Reset Filters
            </button>
            <Link
              href="/battles/challenge"
              className="rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Challenge a Creator
            </Link>
          </div>
        </div>
      ) : (
        /* 3-Column Premium Battle Grid */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBattles.map((b) => {
            const total = Math.max(1, b.votesA + b.votesB);
            const pctA = Math.round((b.votesA / total) * 100);
            const pctB = 100 - pctA;
            const spread = Math.abs(pctA - pctB);
            const isCloseMatch = (b.status ?? "LIVE") === "LIVE" && b.votesA + b.votesB >= 5 && spread <= 10;
            const votedSide = engagement.battleVotesCast[b.id];
            const status = b.status ?? "LIVE";
            const votingDisabled = Boolean(votedSide) || status !== "LIVE";
            const leader = b.votesA >= b.votesB ? b.creatorAName : b.creatorBName;
            const avatarASrc = getCreatorAvatarSrc(b.creatorAId);
            const avatarBSrc = getCreatorAvatarSrc(b.creatorBId);

            return (
              <section
                key={b.id}
                className="overflow-hidden flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs hover:border-[var(--accent)]/60 transition-all"
              >
                {b.bannerUrl ? (
                  <div className="w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.bannerUrl}
                      alt={b.title}
                      className="block w-full h-auto object-contain"
                    />
                  </div>
                ) : (
                  <div className="relative h-28 w-full bg-gradient-to-br from-[#0B1221] via-[#1E293B] to-[var(--accent)]/70 flex flex-col justify-between p-3.5 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-2 py-0.5 text-[10px] font-bold truncate max-w-[140px]">
                          <Crown className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                          <span className="truncate">{leader}</span>
                        </span>
                        {isCloseMatch && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 text-[#0B1221] px-2 py-0.5 text-[9.5px] font-black uppercase shrink-0">
                            <Flame className="h-2.5 w-2.5" /> Close
                          </span>
                        )}
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide",
                          status === "LIVE"
                            ? "bg-emerald-500 text-white"
                            : status === "PAUSED"
                              ? "bg-amber-500 text-white"
                              : "bg-slate-600 text-white"
                        )}
                      >
                        {status}
                      </span>
                    </div>
                    <h2 className="text-sm font-extrabold leading-snug line-clamp-2">{b.title}</h2>
                  </div>
                )}

                <div className="p-3.5 space-y-3.5 flex-1 flex flex-col">
                  {b.bannerUrl && (
                    <div className="space-y-1.5 pb-2 border-b border-[var(--border)]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold truncate max-w-[140px]"
                            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                          >
                            <Crown className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                            <span className="truncate">{leader}</span>
                          </span>
                          {isCloseMatch && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[9.5px] font-black uppercase shrink-0">
                              <Flame className="h-2.5 w-2.5" /> Close
                            </span>
                          )}
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide",
                            status === "LIVE"
                              ? "bg-emerald-500 text-white"
                              : status === "PAUSED"
                                ? "bg-amber-500 text-white"
                                : "bg-slate-600 text-white"
                          )}
                        >
                          {status}
                        </span>
                      </div>
                      <h2 className="text-sm font-extrabold leading-snug text-[var(--fg)] line-clamp-2">
                        {b.title}
                      </h2>
                    </div>
                  )}

                  {/* Competitors VS Row */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-1 flex-col items-center text-center min-w-0">
                      <CreatorAvatar
                        name={b.creatorAName}
                        src={avatarASrc}
                        imageType={avatarASrc ? "SOCIAL_IMAGE" : "INITIALS"}
                        sizePx={48}
                        roundedClass="rounded-full ring-2 ring-[var(--accent)]/40"
                      />
                      <p className="mt-1.5 w-full truncate text-xs font-extrabold text-[var(--fg)]">
                        {b.creatorAName}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)] tabular-nums">
                        {b.votesA} · <span style={{ color: "var(--accent)" }}>{pctA}%</span>
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[10px] font-black text-[var(--fg-muted)]"
                    >
                      VS
                    </span>

                    <div className="flex flex-1 flex-col items-center text-center min-w-0">
                      <CreatorAvatar
                        name={b.creatorBName}
                        src={avatarBSrc}
                        imageType={avatarBSrc ? "SOCIAL_IMAGE" : "INITIALS"}
                        sizePx={48}
                        roundedClass="rounded-full ring-2 ring-rose-500/40"
                      />
                      <p className="mt-1.5 w-full truncate text-xs font-extrabold text-[var(--fg)]">
                        {b.creatorBName}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)] tabular-nums">
                        {b.votesB} · <span className="text-rose-500">{pctB}%</span>
                      </p>
                    </div>
                  </div>

                  {/* Dual-Color Progress Bar + Meta */}
                  <div className="space-y-1.5">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }}
                      />
                      <div
                        className="h-full bg-rose-500 transition-all duration-300"
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-muted)]">
                      <span className="inline-flex items-center gap-1 font-medium truncate">
                        {b.typeLabel.replace(" Battle", "")} · <Clock className="h-2.5 w-2.5" />{" "}
                        {status !== "LIVE" ? status : mounted ? formatUtcCountdown(b.endsAtIso) : "Live"}
                      </span>
                      <span className="tabular-nums font-medium shrink-0">
                        {b.votesA + b.votesB} votes
                      </span>
                    </div>
                  </div>

                  {/* Vote Free Buttons + Details/Share Actions */}
                  <div className="mt-auto space-y-2 pt-2 border-t border-[var(--border)]">
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { side: "A" as const, name: b.creatorAName, accent: "var(--accent)" },
                          { side: "B" as const, name: b.creatorBName, accent: "#F43F5E" },
                        ]
                      ).map((btn) => {
                        const chosen = votedSide === btn.side;
                        return (
                          <button
                            key={btn.side}
                            type="button"
                            onClick={() => handleVote(b.id, btn.side)}
                            disabled={votingDisabled}
                            className={cn(
                              "inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition-all cursor-pointer disabled:cursor-default min-w-0",
                              chosen
                                ? "bg-emerald-500/15 text-[#10B981] border border-emerald-500/30"
                                : votingDisabled
                                  ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)] hover:shadow-xs"
                            )}
                          >
                            {chosen ? (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <ThumbsUp className="h-3 w-3 shrink-0" style={{ color: btn.accent }} />
                            )}
                            <span className="truncate">
                              {chosen ? "Voted" : btn.name.split(" ")[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <button
                        type="button"
                        onClick={() => setSelectedBattle(b)}
                        className="inline-flex items-center gap-1 font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <BarChart3 className="h-3 w-3" /> Matchup Stats
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareBattle(b)}
                        className="inline-flex items-center gap-1 font-bold text-[var(--fg-muted)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        {copiedId === b.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" /> Copied
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3 w-3" /> Share
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Why Free Battles Solve Real Creator & Brand Problems */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-500">
            <Flame className="h-3.5 w-3.5" /> Beats Visibility Squeeze
          </span>
          <h3 className="text-sm font-extrabold text-[var(--fg)]">Fresh Organic Reach Without Ad Spend</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Small and mid-tier creators gain real cross-audience discovery when fans share matchups to rally votes.
          </p>
        </div>
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Anti-Pod Integrity
          </span>
          <h3 className="text-sm font-extrabold text-[var(--fg)]">One Authenticated Vote Per Battle</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Solves the fake-engagement problem so brands and agencies can trust real community preference over bought likes.
          </p>
        </div>
        <div className="space-y-1.5 flex flex-col justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              <Trophy className="h-3.5 w-3.5" /> Turn Wins into Deals
            </span>
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Showcase Championships in Your Media Kit</h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Champions get permanent Hall of Fame proof that boosts credibility when pitching brands or selling digital products.
            </p>
          </div>
          <Link
            href="/battles/champions"
            className="inline-flex items-center gap-1 pt-2 text-xs font-bold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            View Champions <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Battle Details & Live Stats Modal */}
      {selectedBattle && (() => {
        const b = engagement.battles.find((x) => x.id === selectedBattle.id) ?? selectedBattle;
        const total = Math.max(1, b.votesA + b.votesB);
        const pctA = Math.round((b.votesA / total) * 100);
        const pctB = 100 - pctA;
        const votedSide = engagement.battleVotesCast[b.id];
        const status = b.status ?? "LIVE";
        const avatarASrc = getCreatorAvatarSrc(b.creatorAId);
        const avatarBSrc = getCreatorAvatarSrc(b.creatorBId);
        const leadDiff = Math.abs(b.votesA - b.votesB);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
            onClick={() => setSelectedBattle(null)}
          >
            <div
              className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    {b.typeLabel} · {status}
                  </span>
                  <h3 className="text-lg font-extrabold text-[var(--fg)] mt-0.5">{b.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBattle(null)}
                  aria-label="Close battle details"
                  className="rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex flex-1 flex-col items-center text-center min-w-0">
                  <CreatorAvatar
                    name={b.creatorAName}
                    src={avatarASrc}
                    imageType={avatarASrc ? "SOCIAL_IMAGE" : "INITIALS"}
                    sizePx={56}
                    roundedClass="rounded-full ring-2 ring-[var(--accent)]"
                  />
                  <p className="mt-2 text-xs font-extrabold text-[var(--fg)] truncate max-w-full">
                    {b.creatorAName}
                  </p>
                  <p className="text-lg font-black tabular-nums" style={{ color: "var(--accent)" }}>
                    {pctA}%
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">{b.votesA} free votes</p>
                </div>
                <div className="text-center shrink-0 space-y-1">
                  <span className="inline-block rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[10px] font-black text-[var(--fg-muted)]">
                    VS
                  </span>
                  <p className="text-[10px] font-bold text-[var(--fg-muted)]">
                    Lead: {leadDiff} votes
                  </p>
                </div>
                <div className="flex flex-1 flex-col items-center text-center min-w-0">
                  <CreatorAvatar
                    name={b.creatorBName}
                    src={avatarBSrc}
                    imageType={avatarBSrc ? "SOCIAL_IMAGE" : "INITIALS"}
                    sizePx={56}
                    roundedClass="rounded-full ring-2 ring-rose-500"
                  />
                  <p className="mt-2 text-xs font-extrabold text-[var(--fg)] truncate max-w-full">
                    {b.creatorBName}
                  </p>
                  <p className="text-lg font-black text-rose-500 tabular-nums">{pctB}%</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">{b.votesB} free votes</p>
                </div>
              </div>

              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div className="h-full transition-all duration-300" style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }} />
                <div className="h-full bg-rose-500 transition-all duration-300" style={{ width: `${pctB}%` }} />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(votedSide) || status !== "LIVE"}
                  onClick={() => handleVote(b.id, "A")}
                  className="h-10 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-55 hover:opacity-90"
                  style={{ backgroundColor: votedSide === "A" ? "#10b981" : "var(--accent)" }}
                >
                  {votedSide === "A" ? "✓ Voted " : "Vote "}
                  {b.creatorAName.split(" ")[0]}
                </button>
                <button
                  type="button"
                  disabled={Boolean(votedSide) || status !== "LIVE"}
                  onClick={() => handleVote(b.id, "B")}
                  className="h-10 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-55 hover:opacity-90"
                  style={{ backgroundColor: votedSide === "B" ? "#10b981" : "#f43f5e" }}
                >
                  {votedSide === "B" ? "✓ Voted " : "Vote "}
                  {b.creatorBName.split(" ")[0]}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--fg-muted)] font-medium">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  {status === "LIVE" && mounted ? formatUtcCountdown(b.endsAtIso) : status} · 0% paid bias
                </span>
                <button
                  type="button"
                  onClick={() => handleShareBattle(b)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Link
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
