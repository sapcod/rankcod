"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Swords, ThumbsUp, Check, Clock, Lock, Crown, Upload, Trash2 } from "lucide-react";
import { useEngagementStore } from "@/lib/engagement-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { CreatorAvatar } from "@/components/creator-media";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import { formatUtcCountdown, cn } from "@/lib/utils";

export default function BattlesPage() {
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const { engagement, castBattleVote, updateBattle } = useEngagementStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();
  const [notice, setNotice] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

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

  function handleBannerUpload(battleId: string, file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotice("Image too large (max 2 MB, PNG/JPG/WebP).");
      setTimeout(() => setNotice(null), 2500);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateBattle(battleId, { bannerUrl: reader.result });
        setNotice("Battle banner updated!");
        setTimeout(() => setNotice(null), 2500);
      }
    };
    reader.readAsDataURL(file);
  }

  function getCreatorAvatarSrc(listingId: string) {
    const listing = demoState.listings.find((l) => l.id === listingId);
    if (!listing) return undefined;
    return platform.creatorMedia[listing.slug]?.src;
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

      {/* Summary Bar */}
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

      {/* 3-Column Premium Battle Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {engagement.battles.map((b) => {
          const total = Math.max(1, b.votesA + b.votesB);
          const pctA = Math.round((b.votesA / total) * 100);
          const pctB = 100 - pctA;
          const votedSide = engagement.battleVotesCast[b.id];
          const status = b.status ?? "LIVE";
          const votingDisabled = Boolean(votedSide) || status !== "LIVE";
          const leader = b.votesA >= b.votesB ? b.creatorAName : b.creatorBName;
          const avatarASrc = getCreatorAvatarSrc(b.creatorAId);
          const avatarBSrc = getCreatorAvatarSrc(b.creatorBId);

          return (
            <section
              key={b.id}
              className="overflow-hidden flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs hover:border-[var(--accent)]/60 transition-all"
            >
              {/* Banner Header: full uncropped image when uploaded, or sleek gradient header */}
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
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-2 py-0.5 text-[10px] font-bold truncate max-w-[65%]">
                      <Crown className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                      <span className="truncate">{leader}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {isAdmin && (
                        <label
                          title="Update Battle Banner (1200×500 px)"
                          className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur px-2 text-[9.5px] font-bold text-white transition"
                        >
                          <Upload className="h-2.5 w-2.5" />
                          <span>Banner</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              handleBannerUpload(b.id, e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      )}
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide",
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
                  <h2 className="text-sm font-extrabold leading-snug line-clamp-2">
                    {b.title}
                  </h2>
                </div>
              )}

              {/* Card Body */}
              <div className="p-3.5 space-y-3.5 flex-1 flex flex-col">
                {/* Clean Meta & Title below uploaded banner so image stays 100% clear */}
                {b.bannerUrl && (
                  <div className="space-y-1.5 pb-2 border-b border-[var(--border)]">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold truncate max-w-[60%]"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        <Crown className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                        <span className="truncate">{leader}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {isAdmin && (
                          <>
                            <label
                              title="Update Battle Banner"
                              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 text-[9.5px] font-bold text-[var(--fg)] hover:border-[var(--accent)] transition"
                            >
                              <Upload className="h-2.5 w-2.5" />
                              <span>Banner</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  handleBannerUpload(b.id, e.target.files?.[0]);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => updateBattle(b.id, { bannerUrl: undefined })}
                              title="Remove banner"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </button>
                          </>
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide",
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
                    <h2 className="text-sm font-extrabold leading-snug text-[var(--fg)] line-clamp-2">
                      {b.title}
                    </h2>
                  </div>
                )}
                {/* Competitors Profile Pictures VS Row */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-1 flex-col items-center text-center min-w-0">
                    <CreatorAvatar
                      name={b.creatorAName}
                      src={avatarASrc}
                      imageType={avatarASrc ? "SOCIAL_IMAGE" : "INITIALS"}
                      sizePx={48}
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
                      sizePx={48}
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

                {/* Dual-Color Progress Bar + Meta */}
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
                    <span className="tabular-nums font-medium shrink-0">
                      {b.votesA + b.votesB} votes
                    </span>
                  </div>
                </div>

                {/* Vote Free Buttons */}
                <div className="mt-auto grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]">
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
                        onClick={() => handleVote(b.id, btn.side)}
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
                        <span className="truncate">
                          {chosen ? "Voted" : btn.name.split(" ")[0]}
                        </span>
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
