"use client";

import { useMemo } from "react";
import { Award, Trophy, ShieldCheck, Vote, Sparkles } from "lucide-react";
import Link from "next/link";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { isListingActivelySponsored } from "@/config/sponsorship";

export default function AwardsPage() {
  const { state } = useDemoStore();
  const { engagement } = useEngagementStore();

  const organicAwards = useMemo(() => {
    const active = state.listings
      .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
      .map((l) => ({
        title: `Community Favorite — ${l.category}`,
        winner: l.displayName,
        votes: engagement.listingVotes[l.id] ?? 0,
        type: "Organic Community Vote",
        badge: "People's Choice",
      }))
      .filter((a) => a.votes > 0)
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 6);
    return active;
  }, [state.listings, engagement.listingVotes]);

  const sponsoredRecords = useMemo(() => {
    const nowMs = Date.now();
    return state.listings
      .filter(
        (l) =>
          (l.status === "ACTIVE" || l.status === "APPROVED") &&
          isListingActivelySponsored(l, nowMs) &&
          (l.bids.QUARTERLY > 0 || l.bids.MONTHLY > 0)
      )
      .sort((a, b) => (b.bids.QUARTERLY || b.bids.MONTHLY) - (a.bids.QUARTERLY || a.bids.MONTHLY))
      .slice(0, 4)
      .map((l) => ({
        title: l.bids.QUARTERLY > 0 ? "3 Months Sponsored Leader" : "Monthly Sponsored Leader",
        winner: l.displayName,
        type: "Paid Promotional Spend",
        badge: "Sponsored",
      }));
  }, [state.listings]);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
          <Award className="h-3.5 w-3.5" /> Global Recognition Archive
        </span>
        <h1 className="font-display-hero text-[clamp(2rem,4vw,3rem)] text-[var(--fg)] leading-tight">
          Global Creator Awards &amp; Milestones
        </h1>
        <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
          Organic awards and sponsored promotional records are permanently separated. Payment can never guarantee an organic award.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)] flex items-center gap-2">
          <Vote className="h-5 w-5 text-emerald-500" /> Organic &amp; Community Awards
        </h2>
        {organicAwards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/70 p-8 text-center space-y-2">
            <Sparkles className="mx-auto h-6 w-6 text-[var(--fg-muted)]" />
            <p className="text-sm font-bold text-[var(--fg)]">No organic awards crowned yet</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Once creators start receiving real community votes, the top earners will automatically show up here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {organicAwards.map((a) => (
              <div key={`${a.title}-${a.winner}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> {a.badge}
                </span>
                <h3 className="text-sm font-bold text-[var(--fg)]">{a.title}</h3>
                <p className="text-base font-extrabold" style={{ color: "var(--accent)" }}>{a.winner}</p>
                <p className="text-xs text-[var(--fg-muted)]">{a.type} · {a.votes} votes</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)] flex items-center gap-2">
          <Trophy className="h-5 w-5" style={{ color: "var(--accent)" }} /> Sponsored Promotional Records
        </h2>
        {sponsoredRecords.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/70 p-8 text-center space-y-2">
            <Trophy className="mx-auto h-6 w-6 text-[var(--fg-muted)]" />
            <p className="text-sm font-bold text-[var(--fg)]">No active sponsored records yet</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Claim a Sponsored leaderboard spot to be listed here transparently.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sponsoredRecords.map((s) => (
              <div key={`${s.title}-${s.winner}`} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>{s.badge}</span>
                  <h3 className="mt-2 text-sm font-bold text-[var(--fg)]">{s.title}</h3>
                  <p className="text-xs text-[var(--fg-muted)]">{s.type}</p>
                </div>
                <p className="text-base font-extrabold text-[var(--fg)]">{s.winner}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/hall-of-fame" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--fg)]">
          View Hall of Fame →
        </Link>
        <Link href="/winners" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--fg)]">
          View Period Winners Archive →
        </Link>
      </div>
    </div>
  );
}
