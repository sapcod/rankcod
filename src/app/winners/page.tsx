"use client";

import Link from "next/link";
import { Trophy, Clock, Calendar, CalendarDays, ShieldCheck } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { useDemoStore } from "@/lib/demo-store";
import { formatUsdCents, cn } from "@/lib/utils";
import type { ArenaKey } from "@/data/demo-data";

const ARENA_ARCHIVE: Array<{ key: ArenaKey; label: string; schedule: string; icon: typeof Trophy }> = [
  { key: "YEARLY", label: "Yearly Leaders (1 Year)", schedule: "Annual sponsored ranking (12 months · $2+ min)", icon: Trophy },
  { key: "HALF_YEARLY", label: "Half-Yearly Leaders (6 Months)", schedule: "6-month sponsored ranking ($1+ min)", icon: Trophy },
  { key: "MONTHLY", label: "Monthly Summit Leaders", schedule: "Archived on the final second of each UTC month", icon: Calendar },
  { key: "WEEKLY", label: "Weekly Arena Leaders", schedule: "Archived every Sunday at 23:59:59 UTC", icon: CalendarDays },
  { key: "DAILY", label: "Daily Spotlight Leaders", schedule: "Archived every day at 23:59:59 UTC", icon: Clock },
];

export default function WinnersPage() {
  const { state } = useDemoStore();

  return (
    <LegalPageShell
      title="Winners Archive"
      subtitle="Historical and current leading promotional entries across all four independent UTC competitions. Demo preview entries are shown below until live PostgreSQL archiving is connected."
      badge="Historical Archives"
    >
      <BattleArenaNav />

      <div className="grid gap-4 md:grid-cols-2">
        {ARENA_ARCHIVE.map((arena) => {
          const Icon = arena.icon;
          const top3 = [...state.listings]
            .filter((l) => l.bids[arena.key] > 0 && (l.status === "ACTIVE" || l.status === "APPROVED"))
            .sort((a, b) => b.bids[arena.key] - a.bids[arena.key])
            .slice(0, 3);

          return (
            <section
              key={arena.key}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-[#2563EB]">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--fg)]">{arena.label}</h2>
                  <p className="text-xs text-[var(--fg-muted)]">{arena.schedule}</p>
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                {top3.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)]/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "font-extrabold w-5",
                          idx === 0 ? "text-amber-500" : "text-[#2563EB]"
                        )}
                      >
                        #{idx + 1}
                      </span>
                      <span className="truncate font-semibold text-[var(--fg)]">
                        {entry.displayName}
                      </span>
                      {entry.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981] shrink-0" />}
                    </div>
                    <span className="font-bold text-[#2563EB] tabular-nums shrink-0">
                      {formatUsdCents(entry.bids[arena.key], { compact: true })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-xs space-y-2">
        <h3 className="text-sm font-bold text-[var(--fg)]">Archive Transparency Disclosure</h3>
        <p>
          Winning positions represent the highest confirmed paid promotional bids at the close of each independent UTC period. Free <strong>People&apos;s Choice</strong> rankings, <strong>Creator Battles</strong>, and <strong>Organic Discovery</strong> (/creators) remain completely separate and unaffected by paid bids, CPC credits, or Creator Bio subscriptions.
        </p>
        <div className="flex flex-wrap gap-4 pt-1">
          <Link href="/leaderboard" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>
            Explore live leaderboards →
          </Link>
          <Link href="/creators" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>
            Explore organic creators →
          </Link>
          <Link href="/hall-of-fame" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>
            View Hall of Fame →
          </Link>
        </div>
      </section>
    </LegalPageShell>
  );
}
