"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Swords, ThumbsUp, Check, Clock, Lock, ArrowLeft } from "lucide-react";
import { useEngagementStore } from "@/lib/engagement-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import { formatUtcCountdown, cn } from "@/lib/utils";

export default function BattlesPage() {
  const router = useRouter();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const { engagement, castBattleVote } = useEngagementStore();
  const [notice, setNotice] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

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
    setTimeout(() => setNotice(null), 2500);
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      {notice && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {notice}
        </div>
      )}

      {/* Centered Transparent Hero with Animated Social Icons */}
      <section className="relative w-full overflow-hidden py-8 sm:py-10 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Swords className="h-3.5 w-3.5" /> Free Community Voting Arena
          </span>
          <h1 className="text-[clamp(1.85rem,3.8vw,2.75rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Creator Battles
          </h1>
          <p className="mx-auto max-w-xl text-xs sm:text-sm text-[var(--fg-muted)]">
            {engagement.battles.length} live free matchups · Login required · 1 free vote per battle. Zero paid advantage.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href="/battles/challenge"
              className="inline-flex h-10 items-center rounded-xl px-5 text-xs font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Challenge a Creator
            </Link>
            <Link
              href="/battle-rules"
              className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Battle Rules →
            </Link>
          </div>
        </div>
      </section>

      <BattleArenaNav />

      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS.battles} />

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-tint-1)] px-5 py-3 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--fg)]">
            <Lock className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Sign in to cast your free votes in Creator Battles.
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

      {/* 4-Column Minimal Battle Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {engagement.battles.map((b) => {
          const total = Math.max(1, b.votesA + b.votesB);
          const pctA = Math.round((b.votesA / total) * 100);
          const pctB = 100 - pctA;
          const votedSide = engagement.battleVotesCast[b.id];
          const status = b.status ?? "LIVE";
          const votingDisabled = Boolean(votedSide) || status !== "LIVE";

          return (
            <section
              key={b.id}
              className="overflow-hidden flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50 transition-colors"
            >
              {/* Optional Admin-Uploaded Battle Banner */}
              {b.bannerUrl ? (
                <div className="relative h-24 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.bannerUrl} alt={b.title} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] text-white">
                    <span className="rounded-full bg-white/20 backdrop-blur px-2 py-0.5 font-bold uppercase tracking-wide">
                      {b.typeLabel.replace(" Battle", "")}
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 font-extrabold uppercase", status === "LIVE" ? "bg-emerald-500" : status === "PAUSED" ? "bg-amber-500" : "bg-slate-600")}>
                      {status}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
              {/* Meta */}
              <div className="space-y-1.5">
                {!b.bannerUrl && (
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold uppercase tracking-wide"
                      style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      <Swords className="h-3 w-3" /> {b.typeLabel.replace(" Battle", "")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--fg-muted)] tabular-nums">
                      <Clock className="h-3 w-3" /> {status !== "LIVE" ? status : mounted ? formatUtcCountdown(b.endsAtIso) : "Live"}
                    </span>
                  </div>
                )}
                <h2 className="text-sm font-bold leading-snug text-[var(--fg)] line-clamp-2 min-h-[2.45rem]">
                  {b.title}
                </h2>
              </div>

              {/* Compact Side-by-Side Avatars with VS */}
              <div className="relative flex items-center justify-between gap-2 py-1">
                <div className="flex flex-1 flex-col items-center text-center min-w-0">
                  <div
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white",
                      b.creatorAGradient
                    )}
                  >
                    {b.creatorAInitials}
                  </div>
                  <p className="mt-1.5 w-full truncate text-xs font-bold text-[var(--fg)]">
                    {b.creatorAName.split(" ")[0]}
                  </p>
                  <p className="text-[11px] font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    {pctA}%
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[9px] font-black text-[var(--fg-muted)]"
                >
                  VS
                </span>

                <div className="flex flex-1 flex-col items-center text-center min-w-0">
                  <div
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white",
                      b.creatorBGradient
                    )}
                  >
                    {b.creatorBInitials}
                  </div>
                  <p className="mt-1.5 w-full truncate text-xs font-bold text-[var(--fg)]">
                    {b.creatorBName.split(" ")[0]}
                  </p>
                  <p className="text-[11px] font-extrabold tabular-nums text-[var(--fg-muted)]">
                    {pctB}%
                  </p>
                </div>
              </div>

              {/* Progress Bar + Votes */}
              <div className="space-y-2.5">
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div className="h-full" style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }} />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { side: "A" as const, label: b.creatorAName.split(" ")[0] },
                      { side: "B" as const, label: b.creatorBName.split(" ")[0] },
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
                          "inline-flex items-center justify-center gap-1 rounded-full py-1.5 px-1.5 text-[10px] font-semibold transition-colors cursor-pointer disabled:cursor-default min-w-0",
                          chosen
                            ? "bg-emerald-500/15 text-[#10B981]"
                            : votingDisabled
                              ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                              : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        )}
                      >
                        {chosen ? <Check className="h-3 w-3 shrink-0" /> : <ThumbsUp className="h-3 w-3 shrink-0" />}
                        <span className="truncate">{chosen ? "Voted" : btn.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-center text-[10px] text-[var(--fg-muted)] tabular-nums">
                  {b.votesA + b.votesB} total free votes{status !== "LIVE" ? ` · ${status}` : ""}
                </p>
              </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
