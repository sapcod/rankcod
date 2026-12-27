"use client";

import Link from "next/link";
import { Trophy, ShieldCheck, ArrowRight } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { BattleMatchCard } from "@/components/battle-match-card";
import { useEngagementStore } from "@/lib/engagement-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";

export default function TournamentsPage() {
  const { engagement } = useEngagementStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();

  const tournamentBattles = engagement.battles.filter((b) => b.arenaSection === "TOURNAMENT");
  const displayBattles = tournamentBattles.length > 0 ? tournamentBattles : engagement.battles.slice(0, 6);

  function getAvatar(listingId: string) {
    const l = demoState.listings.find((x) => x.id === listingId);
    return l ? platform.creatorMedia[l.slug]?.src : undefined;
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Creator Tournaments
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Knockout Brackets — 100% free community voting, automatic winner advancement, managed by Admin.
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

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-[var(--fg)]">
          <Trophy className="h-4 w-4 text-amber-500" />
          Winter Knockout Cup · {displayBattles.length} Active Bracket Matchups
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-bold text-[#10B981]">
          <ShieldCheck className="h-3.5 w-3.5" /> Zero Paid Qualification
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {displayBattles.map((b) => (
          <BattleMatchCard
            key={b.id}
            battle={b}
            avatarASrc={getAvatar(b.creatorAId)}
            avatarBSrc={getAvatar(b.creatorBId)}
          />
        ))}
      </div>
    </div>
  );
}
