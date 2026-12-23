"use client";

import Link from "next/link";
import { Flame, TrendingUp, Swords, ThumbsUp, ArrowUpRight, ShieldCheck } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { formatUsdCents } from "@/lib/utils";

export default function TrendingPage() {
  const { state } = useDemoStore();
  const { engagement } = useEngagementStore();

  const risingCreators = [...state.listings]
    .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
    .sort((a, b) => (engagement.listingVotes[b.id] ?? 0) - (engagement.listingVotes[a.id] ?? 0))
    .slice(0, 6);

  const hotBattles = [...engagement.battles]
    .sort((a, b) => b.votesA + b.votesB - (a.votesA + a.votesB))
    .slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)] flex items-center gap-2">
            <Flame className="h-7 w-7 text-amber-500" />
            Trending Movers
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Fastest-rising creators by community votes, active battles, and daily sponsored momentum.
          </p>
        </div>

        <Link
          href="/creators"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white hover:opacity-90 whitespace-nowrap"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Explore Organic Creators <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <BattleArenaNav />

      {/* Top Rising Creators */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Top Rising Creators (People&apos;s Choice Votes)
          </h2>
          <Link href="/hall-of-fame" className="text-xs font-semibold hover:underline" style={{ color: "var(--accent)" }}>
            Hall of Fame →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {risingCreators.map((c, idx) => (
            <Link
              key={c.id}
              href={`/creator/${c.slug}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-extrabold tabular-nums w-5" style={{ color: "var(--accent)" }}>
                  #{idx + 1}
                </span>
                <div className="relative shrink-0">
                  <CreatorAvatar
                    name={c.displayName}
                    initials={c.initials}
                    accentGradient={c.accentColor}
                    sizePx={42}
                  />
                  <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--surface)] rounded-sm">
                    <PlatformIcon platform={c.platform} sizePx={15} />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-sm font-bold text-[var(--fg)]">{c.displayName}</p>
                    {c.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                  </div>
                  <p className="truncate text-xs text-[var(--fg-muted)]">{c.category}</p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs font-extrabold tabular-nums text-[var(--fg)] flex items-center justify-end gap-1">
                  <ThumbsUp className="h-3 w-3 text-[#10B981]" />
                  {(engagement.listingVotes[c.id] ?? 0).toLocaleString("en-US")}
                </p>
                <p className="text-[11px] text-[var(--fg-muted)] tabular-nums">
                  {formatUsdCents(c.bids.DAILY, { compact: true })} daily
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Battles */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
          <Swords className="h-4 w-4" style={{ color: "var(--accent)" }} />
          Most Active Battles
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {hotBattles.map((b) => (
            <Link
              key={b.id}
              href="/battles"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
                  {b.typeLabel}
                </p>
                <p className="truncate text-sm font-bold text-[var(--fg)]">{b.title}</p>
                <p className="text-xs text-[var(--fg-muted)]">
                  {b.creatorAName} vs {b.creatorBName}
                </p>
              </div>
              <span className="shrink-0 rounded-xl bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-bold tabular-nums text-[var(--fg)]">
                {(b.votesA + b.votesB).toLocaleString("en-US")} votes
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
