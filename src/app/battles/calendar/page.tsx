"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Swords,
  ThumbsUp,
  Globe2,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { CreatorAvatar } from "@/components/creator-media";
import { useEngagementStore } from "@/lib/engagement-store";
import { formatUtcCountdown, cn } from "@/lib/utils";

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
  const [mounted, setMounted] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"ENDING" | "VOTES">("ENDING");

  useEffect(() => {
    setMounted(true);
  }, []);

  const battleTypes = useMemo(() => {
    const unique = Array.from(new Set(engagement.battles.map((b) => b.typeLabel)));
    return ["ALL", ...unique];
  }, [engagement.battles]);

  const filteredBattles = useMemo(() => {
    const list = engagement.battles.filter((b) =>
      typeFilter === "ALL" ? true : b.typeLabel === typeFilter
    );
    return [...list].sort((a, b) => {
      if (sortBy === "VOTES") {
        return b.votesA + b.votesB - (a.votesA + a.votesB);
      }
      return new Date(a.endsAtIso).getTime() - new Date(b.endsAtIso).getTime();
    });
  }, [engagement.battles, typeFilter, sortBy]);

  const totalVotes = engagement.battles.reduce((sum, b) => sum + b.votesA + b.votesB, 0);
  const localTz = mounted ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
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

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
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

        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-[var(--fg-muted)]">Sort:</span>
          <select
            aria-label="Sort calendar battles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "ENDING" | "VOTES")}
            className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)] cursor-pointer"
          >
            <option value="ENDING">Ending Soonest</option>
            <option value="VOTES">Most Votes</option>
          </select>
        </div>
      </div>

      {/* Rich Informational Battle Schedule Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredBattles.map((b) => {
          const total = Math.max(1, b.votesA + b.votesB);
          const pctA = Math.round((b.votesA / total) * 100);
          const pctB = 100 - pctA;
          const endDate = new Date(b.endsAtIso);
          const localEndStr = mounted
            ? endDate.toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "UTC";

          return (
            <article
              key={b.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hover:border-[var(--accent)]/50 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 font-semibold"
                    style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    <CalendarDays className="h-3.5 w-3.5" /> {b.typeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg-muted)] tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {mounted ? formatUtcCountdown(b.endsAtIso) : "Live"}
                    <span className="text-[11px] font-normal">· Ends {localEndStr}</span>
                  </span>
                </div>

                <h2 className="text-base font-bold text-[var(--fg)]">{b.title}</h2>
              </div>

              {/* Matchup Comparison */}
              <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CreatorAvatar
                      name={b.creatorAName}
                      initials={b.creatorAInitials}
                      accentGradient={b.creatorAGradient}
                      sizePx={36}
                      roundedClass="rounded-full"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--fg)]">{b.creatorAName}</p>
                      <p className="text-[11px] font-semibold tabular-nums" style={{ color: "var(--accent)" }}>
                        {b.votesA.toLocaleString("en-US")} votes ({pctA}%)
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-black text-[var(--fg-muted)]">
                    VS
                  </span>

                  <div className="flex items-center gap-2.5 min-w-0 text-right">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--fg)]">{b.creatorBName}</p>
                      <p className="text-[11px] font-semibold tabular-nums text-[var(--fg-muted)]">
                        {b.votesB.toLocaleString("en-US")} votes ({pctB}%)
                      </p>
                    </div>
                    <CreatorAvatar
                      name={b.creatorBName}
                      initials={b.creatorBInitials}
                      accentGradient={b.creatorBGradient}
                      sizePx={36}
                      roundedClass="rounded-full"
                    />
                  </div>
                </div>

                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div className="h-full" style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }} />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-[var(--fg-muted)] tabular-nums">
                  <ThumbsUp className="h-3.5 w-3.5" /> {(b.votesA + b.votesB).toLocaleString("en-US")} total votes
                </span>
                <Link
                  href="/battles"
                  className="inline-flex items-center gap-1 font-semibold hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  Cast Free Vote →
                </Link>
              </div>
            </article>
          );
        })}
      </div>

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
