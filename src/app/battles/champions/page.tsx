"use client";

import { Trophy, ShieldCheck } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { useDemoStore } from "@/lib/demo-store";

export default function ChampionsPage() {
  const { state } = useDemoStore();
  const topChampions = state.listings.slice(0, 8).map((l, idx) => ({
    ...l,
    wins: Math.max(1, 12 - idx),
    winRate: `${Math.max(52, 86 - idx * 4)}%`,
  }));

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
          Battle Champions Ranking
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Independent championship standings based strictly on verified battle wins — separate from Sponsored and People&apos;s Choice leaderboards.
        </p>
      </div>

      <BattleArenaNav />

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-xs sm:text-sm">
          <thead className="bg-[var(--surface-muted)]/60 text-left text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
            <tr>
              <th className="px-5 py-3 font-semibold">Rank</th>
              <th className="px-5 py-3 font-semibold">Creator</th>
              <th className="px-5 py-3 font-semibold">Platform</th>
              <th className="px-5 py-3 font-semibold text-right">Wins</th>
              <th className="px-5 py-3 font-semibold text-right">Win Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {topChampions.map((c, idx) => (
              <tr key={c.id}>
                <td className="px-5 py-3.5 font-bold" style={{ color: idx < 3 ? "var(--accent)" : "var(--fg-muted)" }}>
                  #{idx + 1}
                </td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
                    {idx === 0 && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
                    {c.displayName}
                    {c.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-[var(--fg-muted)]">{c.platform}</td>
                <td className="px-5 py-3.5 text-right font-bold tabular-nums">{c.wins}</td>
                <td className="px-5 py-3.5 text-right text-[var(--fg-muted)] tabular-nums">{c.winRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
