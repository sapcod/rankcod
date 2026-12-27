"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";

export interface DemoBattle {
  id: string;
  slug: string;
  title: string;
  typeLabel: string;
  endsAtIso: string;
  creatorAId: string;
  creatorAName: string;
  creatorAPlatform: string;
  creatorABio: string;
  creatorAInitials: string;
  creatorAGradient: string;
  votesA: number;
  creatorBId: string;
  creatorBName: string;
  creatorBPlatform: string;
  creatorBBio: string;
  creatorBInitials: string;
  creatorBGradient: string;
  votesB: number;
  bannerUrl?: string;
  status?: "LIVE" | "PAUSED" | "ENDED";
  arenaSection?: "LIVE" | "UPCOMING" | "TRENDING" | "TOURNAMENT" | "CROWN";
}

export interface BattleNomination {
  id: string;
  matchup: string;
  category: string;
  supports: number;
  threshold: number;
  supported?: boolean;
  status: "OPEN" | "APPROVED" | "DISMISSED";
}

export interface BattleChallenge {
  id: string;
  challengerName: string;
  opponentId: string;
  opponentName: string;
  duration: string;
  status: "PENDING" | "APPROVED" | "DECLINED";
  createdAtIso: string;
}

export interface EngagementState {
  // Listing ID -> total free valid community votes (independent of paid bids)
  listingVotes: Record<string, number>;
  // YYYY-MM-DD:categorySlug -> listingId voted today
  votedCategoriesToday: Record<string, string>;
  // battleId -> "A" | "B"
  battleVotesCast: Record<string, "A" | "B">;
  battles: DemoBattle[];
  followedListingIds: string[];
  nominations?: BattleNomination[];
  challenges?: BattleChallenge[];
}

const STORAGE_KEY = "crestrank_engagement_v4";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}


const INITIAL_ENGAGEMENT: EngagementState = {
  listingVotes: {},
  votedCategoriesToday: {},
  battleVotesCast: {},
  followedListingIds: [],
  battles: [],
  nominations: [],
  challenges: [],
};

let lastInMemoryEngagement: EngagementState | null = null;
let engagementQuotaFailed = false;

function loadEngagement(): EngagementState {
  if (typeof window === "undefined") return INITIAL_ENGAGEMENT;
  if (engagementQuotaFailed && lastInMemoryEngagement) return lastInMemoryEngagement;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ENGAGEMENT;
    return { ...INITIAL_ENGAGEMENT, ...(JSON.parse(raw) as Partial<EngagementState>) };
  } catch {
    return INITIAL_ENGAGEMENT;
  }
}

function saveEngagement(next: EngagementState) {
  lastInMemoryEngagement = next;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    engagementQuotaFailed = false;
  } catch {
    engagementQuotaFailed = true;
    console.warn("localStorage quota reached for engagement state; still syncing to MySQL.");
  }
  window.dispatchEvent(new CustomEvent("crestrank-engagement-updated"));
  scheduleDbSync(STORAGE_KEY, next);
}

export function useEngagementStore() {
  const [data, setData] = useState<EngagementState>(INITIAL_ENGAGEMENT);

  useEffect(() => {
    setData(loadEngagement());
    const sync = () => setData(loadEngagement());
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener("crestrank-engagement-updated", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("crestrank-engagement-updated", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const update = useCallback((fn: (prev: EngagementState) => EngagementState) => {
    const latest = loadEngagement();
    const next = fn(latest);
    saveEngagement(next);
    setData(next);
  }, []);

  const hasVotedCategoryToday = useCallback(
    (categorySlug: string) => {
      const key = `${todayKey()}:${categorySlug}`;
      return data.votedCategoriesToday[key] ?? null;
    },
    [data.votedCategoriesToday]
  );

  const castDailyVote = useCallback(
    (listingId: string, categorySlug: string): { ok: boolean; message: string } => {
      const key = `${todayKey()}:${categorySlug}`;
      if (data.votedCategoriesToday[key]) {
        return { ok: false, message: "You already used today's free vote in this category." };
      }
      update((prev) => ({
        ...prev,
        listingVotes: {
          ...prev.listingVotes,
          [listingId]: (prev.listingVotes[listingId] ?? 0) + 1,
        },
        votedCategoriesToday: {
          ...prev.votedCategoriesToday,
          [key]: listingId,
        },
      }));
      return { ok: true, message: "Vote recorded! Thanks for supporting this creator." };
    },
    [data.votedCategoriesToday, update]
  );

  const castBattleVote = useCallback(
    (battleId: string, side: "A" | "B"): { ok: boolean; message: string } => {
      if (data.battleVotesCast[battleId]) {
        return { ok: false, message: "You already voted in this battle." };
      }
      update((prev) => ({
        ...prev,
        battleVotesCast: { ...prev.battleVotesCast, [battleId]: side },
        battles: prev.battles.map((b) =>
          b.id === battleId
            ? {
                ...b,
                votesA: side === "A" ? b.votesA + 1 : b.votesA,
                votesB: side === "B" ? b.votesB + 1 : b.votesB,
              }
            : b
        ),
      }));
      return { ok: true, message: "Battle vote counted!" };
    },
    [data.battleVotesCast, update]
  );

  const toggleFollow = useCallback(
    (listingId: string) => {
      update((prev) => {
        const exists = prev.followedListingIds.includes(listingId);
        return {
          ...prev,
          followedListingIds: exists
            ? prev.followedListingIds.filter((id) => id !== listingId)
            : [...prev.followedListingIds, listingId],
        };
      });
    },
    [update]
  );

  const updateBattle = useCallback(
    (battleId: string, patch: Partial<DemoBattle>) => {
      update((prev) => ({
        ...prev,
        battles: prev.battles.map((b) => (b.id === battleId ? { ...b, ...patch } : b)),
      }));
    },
    [update]
  );

  const addBattle = useCallback(
    (input: {
      title: string;
      typeLabel: string;
      creatorAName: string;
      creatorBName: string;
      arenaSection?: DemoBattle["arenaSection"];
      status?: DemoBattle["status"];
      bannerUrl?: string;
    }) => {
      const initials = (name: string) =>
        name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "CR";
      const id = `btl-${Date.now()}`;
      const newBattle: DemoBattle = {
        id,
        slug: `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36).slice(-3)}`,
        title: input.title,
        typeLabel: input.typeLabel || "24-Hour Battle",
        endsAtIso: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        creatorAId: `lst-${id}-a`,
        creatorAName: input.creatorAName,
        creatorAPlatform: "YouTube",
        creatorABio: "Featured Degepe creator matchup.",
        creatorAInitials: initials(input.creatorAName),
        creatorAGradient: "from-blue-600 to-indigo-600",
        votesA: 0,
        creatorBId: `lst-${id}-b`,
        creatorBName: input.creatorBName,
        creatorBPlatform: "Instagram",
        creatorBBio: "Featured Degepe creator matchup.",
        creatorBInitials: initials(input.creatorBName),
        creatorBGradient: "from-rose-500 to-orange-500",
        votesB: 0,
        status: input.status ?? "LIVE",
        arenaSection: input.arenaSection ?? "LIVE",
        bannerUrl: input.bannerUrl,
      };
      update((prev) => ({ ...prev, battles: [newBattle, ...prev.battles] }));
      return newBattle;
    },
    [update]
  );

  const deleteBattle = useCallback(
    (battleId: string) => {
      update((prev) => ({ ...prev, battles: prev.battles.filter((b) => b.id !== battleId) }));
    },
    [update]
  );

  const addNomination = useCallback(
    (matchup: string, category: string) => {
      update((prev) => {
        const list = prev.nominations ?? [
          { id: "nom-1", matchup: "ByteSizedTech vs AlgoSprint", category: "Technology & Developers", supports: 8, threshold: 10, status: "OPEN" },
          { id: "nom-2", matchup: "NovaPulse AI vs PromptVault", category: "AI Tools & Creators", supports: 9, threshold: 10, status: "OPEN" },
          { id: "nom-3", matchup: "LensCraft Co vs UrbanFrame", category: "Photography", supports: 6, threshold: 10, status: "OPEN" },
        ];
        return {
          ...prev,
          nominations: [
            { id: `nom-${Date.now()}`, matchup, category, supports: 1, threshold: 10, supported: true, status: "OPEN" },
            ...list,
          ],
        };
      });
    },
    [update]
  );

  const supportNomination = useCallback(
    (id: string) => {
      update((prev) => {
        const list = prev.nominations ?? [
          { id: "nom-1", matchup: "ByteSizedTech vs AlgoSprint", category: "Technology & Developers", supports: 8, threshold: 10, status: "OPEN" },
          { id: "nom-2", matchup: "NovaPulse AI vs PromptVault", category: "AI Tools & Creators", supports: 9, threshold: 10, status: "OPEN" },
          { id: "nom-3", matchup: "LensCraft Co vs UrbanFrame", category: "Photography", supports: 6, threshold: 10, status: "OPEN" },
        ];
        return {
          ...prev,
          nominations: list.map((n) => (n.id === id && !n.supported ? { ...n, supports: n.supports + 1, supported: true } : n)),
        };
      });
    },
    [update]
  );

  const updateNominationStatus = useCallback(
    (id: string, status: BattleNomination["status"]) => {
      update((prev) => {
        const list = prev.nominations ?? [
          { id: "nom-1", matchup: "ByteSizedTech vs AlgoSprint", category: "Technology & Developers", supports: 8, threshold: 10, status: "OPEN" },
          { id: "nom-2", matchup: "NovaPulse AI vs PromptVault", category: "AI Tools & Creators", supports: 9, threshold: 10, status: "OPEN" },
          { id: "nom-3", matchup: "LensCraft Co vs UrbanFrame", category: "Photography", supports: 6, threshold: 10, status: "OPEN" },
        ];
        return { ...prev, nominations: list.map((n) => (n.id === id ? { ...n, status } : n)) };
      });
    },
    [update]
  );

  const addChallenge = useCallback(
    (input: { challengerName: string; opponentId: string; opponentName: string; duration: string }) => {
      update((prev) => ({
        ...prev,
        challenges: [
          {
            id: `ch-${Date.now()}`,
            challengerName: input.challengerName,
            opponentId: input.opponentId,
            opponentName: input.opponentName,
            duration: input.duration,
            status: "PENDING",
            createdAtIso: new Date().toISOString(),
          },
          ...(prev.challenges ?? []),
        ],
      }));
    },
    [update]
  );

  const updateChallengeStatus = useCallback(
    (id: string, status: BattleChallenge["status"]) => {
      update((prev) => ({
        ...prev,
        challenges: (prev.challenges ?? []).map((c) => (c.id === id ? { ...c, status } : c)),
      }));
    },
    [update]
  );

  const removeEngagementForListings = useCallback(
    (listingIds: string[]) => {
      const idSet = new Set(listingIds);
      update((prev) => {
        const nextVotes = { ...prev.listingVotes };
        for (const id of listingIds) {
          delete nextVotes[id];
        }
        return {
          ...prev,
          followedListingIds: prev.followedListingIds.filter((id) => !idSet.has(id)),
          listingVotes: nextVotes,
        };
      });
    },
    [update]
  );

  return {
    engagement: data,
    hasVotedCategoryToday,
    castDailyVote,
    castBattleVote,
    toggleFollow,
    updateBattle,
    addBattle,
    deleteBattle,
    addNomination,
    supportNomination,
    updateNominationStatus,
    addChallenge,
    updateChallengeStatus,
    removeEngagementForListings,
  };
}
