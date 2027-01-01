"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Swords,
  Globe2,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Search,
} from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { BattleMatchCard } from "@/components/battle-match-card";
import { useEngagementStore } from "@/lib/engagement-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { cn } from "@/lib/utils";

const SCHEDULE_REFERENCE = [
  {
    format: "Daily 24-Hour Battle",
    window: "00:00 UTC – 23:59:59 UTC",
    cadence: "Every day",
    notes: "Default automated matchmaking format for 1v1 creator matchups.",
  },
  {
    format: "Weekly Championship",
    window: "Monday 00:00 UTC – Sunday 23:59:59 UTC",
    cadence: "Every 7 days",
    notes: "Category & platform-wide weekly battles with archived results.",
  },
  {
    format: "Monthly Championship",
    window: "1st day 00:00 UTC – Final second of UTC month",
    cadence: "Monthly",
    notes: "Long-form community battles and Defend the Crown title defenses.",
  },
  {
    format: "Special & Rising Star Events",
    window: "Admin-scheduled UTC windows",
    cadence: "Event-based",
    notes: "Newcomer-only battles, public nominations, and knockout brackets.",
  },
];

export default function BattleCalendarPage() {
  const { engagement } = useEngagementStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();
  const [mounted, setMounted] = useState(false);

  function getAvatar(listingId: string) {
    const l = demoState.listings.find((x) => x.id === listingId);
    return l ? platform.creatorMedia[l.slug]?.src : undefined;
  }
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [sectionFilter, setSectionFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"ENDING" | "VOTES">("ENDING");

  useEffect(() => {
    setMounted(true);
  }, []);

  const battleTypes = useMemo(() => {
    const unique = Array.from(new Set(engagement.battles.map((b) => b.typeLabel)));
    return ["ALL", ...unique];
  }, [engagement.battles]);

  const filteredBattles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = engagement.battles.filter((b) => {
      if (typeFilter !== "ALL" && b.typeLabel !== typeFilter) return false;
      if (sectionFilter !== "ALL" && (b.arenaSection ?? "LIVE") !== sectionFilter) return false;
      if (
        q &&
        !`${b.title} ${b.creatorAName} ${b.creatorBName} ${b.typeLabel} ${b.creatorAPlatform} ${b.creatorBPlatform}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "VOTES") {
        return b.votesA + b.votesB - (a.votesA + a.votesB);
      }
      return new Date(a.endsAtIso).getTime() - new Date(b.endsAtIso).getTime();
    });
  }, [engagement.battles, typeFilter, sectionFilter, searchQuery, sortBy]);

  const totalVotes = engagement.battles.reduce((sum, b) => sum + b.votesA + b.votesB, 0);
  const localTz = mounted ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Battle Calendar &amp; Schedule
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Live and upcoming creator battles tracked in canonical UTC and converted to your local timezone ({localTz}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/battles/challenge"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <Swords className="h-3.5 w-3.5" /> Challenge Creator
          </Link>
          <Link
            href="/battles"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Vote in Live Arena <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <BattleArenaNav />

      {/* Informational Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Active Scheduled Battles</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {engagement.battles.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Total Free Votes Cast</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            {totalVotes.toLocaleString("en-US")}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)] flex items-center gap-1">
            <Globe2 className="h-3.5 w-3.5" /> Your Local Timezone
          </p>
          <p className="mt-1 truncate text-sm font-bold text-[var(--fg)]">{localTz}</p>
          <p className="text-[11px] text-[var(--fg-muted)]">Canonical: UTC</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)] flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" /> Fair-Play Voting
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--fg)]">100% Free</p>
          <p className="text-[11px] text-[var(--fg-muted)]">Zero paid votes or cash stakes</p>
        </div>
      </div>

      {/* Filter, Search & Sort Controls */}
      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search battle or creator..."
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)]"
            />
          </div>
          <select
            aria-label="Filter by arena section"
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] cursor-pointer"
          >
            <option value="ALL">All Arena Sections</option>
            <option value="LIVE">Live Battles</option>
            <option value="UPCOMING">Upcoming Scheduled</option>
            <option value="TRENDING">Trending</option>
            <option value="TOURNAMENT">Tournaments</option>
            <option value="CROWN">Defend the Crown</option>
          </select>
          <select
            aria-label="Sort calendar battles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "ENDING" | "VOTES")}
            className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] cursor-pointer"
          >
            <option value="ENDING">Sort: Ending Soonest</option>
            <option value="VOTES">Sort: Most Votes</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {battleTypes.map((type) => {
            const active = typeFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "text-white"
                    : "bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {type === "ALL" ? `All (${engagement.battles.length})` : type}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Unified Battle Schedule Cards */}
      {filteredBattles.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBattles.map((b) => (
            <BattleMatchCard
              key={b.id}
              battle={b}
              avatarASrc={getAvatar(b.creatorAId)}
              avatarBSrc={getAvatar(b.creatorBId)}
              mounted={mounted}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--fg)]">No battles match your current filters</p>
          <p className="text-xs text-[var(--fg-muted)]">Try clearing your search or switching arena sections.</p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter("ALL");
              setSectionFilter("ALL");
              setSearchQuery("");
            }}
            className="mt-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Canonical UTC Schedule Reference */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
          <h2 className="text-base font-bold text-[var(--fg)]">How Battle Scheduling Works (UTC)</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] text-[var(--fg-muted)]">
              <tr>
                <th className="pb-2.5 font-semibold">Format</th>
                <th className="pb-2.5 font-semibold">Canonical UTC Window</th>
                <th className="pb-2.5 font-semibold">Cadence</th>
                <th className="pb-2.5 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {SCHEDULE_REFERENCE.map((row) => (
                <tr key={row.format}>
                  <td className="py-3 font-bold text-[var(--fg)]">{row.format}</td>
                  <td className="py-3 font-mono text-[11px] text-[var(--fg)]">{row.window}</td>
                  <td className="py-3 text-[var(--fg-muted)]">{row.cadence}</td>
                  <td className="py-3 text-[var(--fg-muted)]">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
