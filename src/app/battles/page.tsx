"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Swords, ThumbsUp, Check, Clock, Lock, Crown } from "lucide-react";
import { useEngagementStore } from "@/lib/engagement-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import { formatUtcCountdown, cn } from "@/lib/utils";

export default function BattlesPage() {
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

  const totalBattleVotes = engagement.battles.reduce((s, b) => s + b.votesA + b.votesB, 0);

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

      {/* Summary Bar (Matches Admin Battles Design) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-[var(--fg)]">
          <Swords className="h-4 w-4 text-rose-500" />
          {engagement.battles.length} Active Battles · {totalBattleVotes.toLocaleString()} Total Free Votes
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3 py-1 text-[10.5px] font-semibold text-[var(--fg-muted)]">
          <Crown className="h-3 w-3 text-amber-500" />
          100% Free Voting · Zero Paid Advantage
        </span>
      </div>

      {/* 2-Column Premium Battle Grid (Matches Admin Battles Screenshot) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {engagement.battles.map((b) => {
          const total = Math.max(1, b.votesA + b.votesB);
          const pctA = Math.round((b.votesA / total) * 100);
          const pctB = 100 - pctA;
          const votedSide = engagement.battleVotesCast[b.id];
          const status = b.status ?? "LIVE";
          const votingDisabled = Boolean(votedSide) || status !== "LIVE";
          const leader = b.votesA >= b.votesB ? b.creatorAName : b.creatorBName;

          return (
            <section
              key={b.id}
              className="overflow-hidden flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs hover:border-[var(--accent)]/60 transition-all"
            >
              {/* Banner Header (Admin-uploaded image or sleek dark gradient) */}
              <div className="relative h-32 w-full bg-gradient-to-br from-[#0B1221] via-[#1E293B] to-[var(--accent)]/70 flex items-end p-4 sm:p-5 text-white">
                {b.bannerUrl && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.bannerUrl}
                      alt={b.title}
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
                  </>
                )}
                <div className="relative z-10 flex w-full items-end justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-2.5 py-0.5 text-[10.5px] font-bold">
                      <Crown className="h-3 w-3 text-amber-300" /> Leading: {leader}
                    </span>
                    <h2 className="mt-1.5 text-base sm:text-lg font-extrabold leading-tight truncate">
                      {b.title}
                    </h2>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide",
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
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col">
                {/* Vote Split Header + Dual-Color Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                    <span className="font-bold text-[var(--fg)] truncate">
                      {b.creatorAName}{" "}
                      <span className="font-normal text-[var(--fg-muted)] tabular-nums">
                        ({b.votesA} · {pctA}%)
                      </span>
                    </span>
                    <span className="font-bold text-[var(--fg)] truncate text-right">
                      {b.creatorBName}{" "}
                      <span className="font-normal text-[var(--fg-muted)] tabular-nums">
                        ({b.votesB} · {pctB}%)
                      </span>
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }}
                    />
                    <div
                      className="h-full bg-rose-500 transition-all duration-300"
                      style={{ width: `${pctB}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1 font-medium">
                      {b.typeLabel} ·{" "}
                      <Clock className="h-3 w-3" />{" "}
                      {status !== "LIVE" ? status : mounted ? formatUtcCountdown(b.endsAtIso) : "Live"}
                    </span>
                    <span className="tabular-nums font-medium">
                      {b.votesA + b.votesB} total free votes
                    </span>
                  </div>
                </div>

                {/* Vote Free Buttons */}
                <div className="mt-auto grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border)]">
                  {(
                    [
                      {
                        side: "A" as const,
                        name: b.creatorAName,
                        initials: b.creatorAInitials,
                        gradient: b.creatorAGradient,
                        accent: "var(--accent)",
                      },
                      {
                        side: "B" as const,
                        name: b.creatorBName,
                        initials: b.creatorBInitials,
                        gradient: b.creatorBGradient,
                        accent: "#F43F5E",
                      },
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
                          "inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer disabled:cursor-default min-w-0",
                          chosen
                            ? "bg-emerald-500/15 text-[#10B981] border border-emerald-500/30"
                            : votingDisabled
                              ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                              : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)] hover:shadow-xs"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[10px] font-extrabold text-white",
                            btn.gradient
                          )}
                        >
                          {chosen ? <Check className="h-3.5 w-3.5" /> : btn.initials}
                        </span>
                        <span className="truncate">
                          {chosen ? `Voted ${btn.name.split(" ")[0]}` : `Vote ${btn.name.split(" ")[0]}`}
                        </span>
                        {!chosen && <ThumbsUp className="h-3.5 w-3.5 shrink-0" style={{ color: btn.accent }} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
