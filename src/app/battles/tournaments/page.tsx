"use client";

import Link from "next/link";
import { Trophy, ShieldCheck, ArrowRight } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { useEngagementStore } from "@/lib/engagement-store";

export default function TournamentsPage() {
  const { engagement } = useEngagementStore();

  const matches = [
    { round: "Quarterfinal 1", a: "NovaPulse AI", b: "ByteSizedTech", votesA: 142, votesB: 118 },
    { round: "Quarterfinal 2", a: "PixelCraft Studio", b: "CloudKit CLI", votesA: 215, votesB: 164 },
    { round: "Quarterfinal 3", a: "RankForge Labs", b: "GrowthNotes Daily", votesA: 189, votesB: 171 },
    { round: "Quarterfinal 4", a: "Synthwave FM", b: "VoiceCast Studio", votesA: 128, votesB: 96 },
  ];

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Creator Tournaments
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            8-Creator &amp; 16-Creator Knockout Brackets — 100% free community voting, automatic winner advancement, zero paid qualification.
          </p>
        </div>
        <Link
          href="/battles"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white whitespace-nowrap"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Vote in Live Battles <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <BattleArenaNav />

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-[var(--fg)]">Winter 8-Creator Knockout Cup</h2>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-[#10B981]">
            Quarterfinals Live
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {matches.map((m) => {
            const total = m.votesA + m.votesB;
            const pctA = Math.round((m.votesA / total) * 100);
            return (
              <div
                key={m.round}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2.5 text-xs"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  {m.round}
                </p>
                <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold text-[var(--fg)]">
                  <span className="truncate">{m.a}</span>
                  <span className="tabular-nums text-[11px]" style={{ color: "var(--accent)" }}>
                    {m.votesA}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold text-[var(--fg)]">
                  <span className="truncate">{m.b}</span>
                  <span className="tabular-nums text-[11px] text-[var(--fg-muted)]">{m.votesB}</span>
                </div>
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div className="h-full" style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-xs text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            {engagement.battles.length} active arena matchups · Winners advance automatically to Semifinals &amp; Finals.
          </span>
          <Link href="/battle-rules" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>
            Read Tournament Rules →
          </Link>
        </div>
      </div>
    </div>
  );
}
