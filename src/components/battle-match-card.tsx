"use client";

import Link from "next/link";
import { Crown, Clock, ThumbsUp, Check, Swords } from "lucide-react";
import { CreatorAvatar } from "@/components/creator-media";
import type { DemoBattle } from "@/lib/engagement-store";
import { formatUtcCountdown, cn } from "@/lib/utils";

export function BattleMatchCard({
  battle: b,
  avatarASrc,
  avatarBSrc,
  votedSide,
  onVote,
  mounted = true,
  ctaHref,
}: {
  battle: DemoBattle;
  avatarASrc?: string;
  avatarBSrc?: string;
  votedSide?: "A" | "B";
  onVote?: (battleId: string, side: "A" | "B") => void;
  mounted?: boolean;
  ctaHref?: string;
}) {
  const total = Math.max(1, b.votesA + b.votesB);
  const pctA = Math.round((b.votesA / total) * 100);
  const pctB = 100 - pctA;
  const status = b.status ?? "LIVE";
  const votingDisabled = Boolean(votedSide) || status !== "LIVE";
  const leader = b.votesA >= b.votesB ? b.creatorAName : b.creatorBName;

  return (
    <section className="overflow-hidden flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs hover:border-[var(--accent)]/60 transition-all">
      {/* Uncropped full banner image when uploaded, or sleek dark gradient header */}
      {b.bannerUrl ? (
        <div className="w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={b.bannerUrl}
            alt={b.title}
            className="block w-full h-auto object-contain"
          />
        </div>
      ) : (
        <div className="relative h-28 w-full bg-gradient-to-br from-[#0B1221] via-[#1E293B] to-[var(--accent)]/70 flex flex-col justify-between p-3.5 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-2 py-0.5 text-[10px] font-bold truncate max-w-[68%]">
              <Crown className="h-2.5 w-2.5 shrink-0 text-amber-300" />
              <span className="truncate">{leader}</span>
            </span>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide",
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
          <h2 className="text-sm font-extrabold leading-snug line-clamp-2">{b.title}</h2>
        </div>
      )}

      {/* Card Body */}
      <div className="p-3.5 space-y-3.5 flex-1 flex flex-col">
        {b.bannerUrl && (
          <div className="space-y-1.5 pb-2 border-b border-[var(--border)]">
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold truncate max-w-[70%]"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Crown className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                <span className="truncate">{leader}</span>
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide",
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
            <h2 className="text-sm font-extrabold leading-snug text-[var(--fg)] line-clamp-2">
              {b.title}
            </h2>
          </div>
        )}

        {/* Profile Pics VS Row */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-1 flex-col items-center text-center min-w-0">
            <CreatorAvatar
              name={b.creatorAName}
              src={avatarASrc}
              imageType={avatarASrc ? "SOCIAL_IMAGE" : "INITIALS"}
              sizePx={46}
              roundedClass="rounded-full ring-2 ring-[var(--accent)]/40"
            />
            <p className="mt-1.5 w-full truncate text-xs font-extrabold text-[var(--fg)]">
              {b.creatorAName}
            </p>
            <p className="text-[10.5px] font-semibold text-[var(--fg-muted)] tabular-nums">
              {b.votesA} · <span style={{ color: "var(--accent)" }}>{pctA}%</span>
            </p>
          </div>

          <span
            aria-hidden="true"
            className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[10px] font-black text-[var(--fg-muted)]"
          >
            VS
          </span>

          <div className="flex flex-1 flex-col items-center text-center min-w-0">
            <CreatorAvatar
              name={b.creatorBName}
              src={avatarBSrc}
              imageType={avatarBSrc ? "SOCIAL_IMAGE" : "INITIALS"}
              sizePx={46}
              roundedClass="rounded-full ring-2 ring-rose-500/40"
            />
            <p className="mt-1.5 w-full truncate text-xs font-extrabold text-[var(--fg)]">
              {b.creatorBName}
            </p>
            <p className="text-[10.5px] font-semibold text-[var(--fg-muted)] tabular-nums">
              {b.votesB} · <span className="text-rose-500">{pctB}%</span>
            </p>
          </div>
        </div>

        {/* Dual-Color Vote Split Bar */}
        <div className="space-y-1.5">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }}
            />
            <div
              className="h-full bg-rose-500 transition-all duration-300"
              style={{ width: `${pctB}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1 font-medium truncate">
              {b.typeLabel.replace(" Battle", "")} · <Clock className="h-2.5 w-2.5" />{" "}
              {status !== "LIVE" ? status : mounted ? formatUtcCountdown(b.endsAtIso) : "Live"}
            </span>
            <span className="tabular-nums font-medium shrink-0">{b.votesA + b.votesB} votes</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-auto pt-2 border-t border-[var(--border)]">
          {onVote ? (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { side: "A" as const, name: b.creatorAName, accent: "var(--accent)" },
                  { side: "B" as const, name: b.creatorBName, accent: "#F43F5E" },
                ]
              ).map((btn) => {
                const chosen = votedSide === btn.side;
                return (
                  <button
                    key={btn.side}
                    type="button"
                    onClick={() => onVote(b.id, btn.side)}
                    disabled={votingDisabled}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition-all cursor-pointer disabled:cursor-default min-w-0",
                      chosen
                        ? "bg-emerald-500/15 text-[#10B981] border border-emerald-500/30"
                        : votingDisabled
                          ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                          : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)] hover:shadow-xs"
                    )}
                  >
                    {chosen ? (
                      <Check className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <ThumbsUp className="h-3 w-3 shrink-0" style={{ color: btn.accent }} />
                    )}
                    <span className="truncate">{chosen ? "Voted" : btn.name.split(" ")[0]}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <Link
              href={ctaHref ?? "/battles"}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Swords className="h-3.5 w-3.5" /> Open Live Battle
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
