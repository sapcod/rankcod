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
  listingVotes: {
    "lst-1": 1480,
    "lst-2": 1220,
    "lst-3": 980,
    "lst-4": 860,
  },
  votedCategoriesToday: {},
  battleVotesCast: {},
  followedListingIds: [],
  battles: [
    {
      id: "btl-live-1",
      slug: "rohan-tech-vs-vikram-builds",
      title: "AI Workflow Showdown",
      typeLabel: "Daily 24-Hour Battle",
      endsAtIso: new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString(),
      creatorAId: "lst-1",
      creatorAName: "Rohan Tech",
      creatorAPlatform: "YouTube",
      creatorABio: "Deep-dive AI & SaaS workflow tutorials for builders.",
      creatorAInitials: "RT",
      creatorAGradient: "from-[#1818F5] to-[#2563EB]",
      votesA: 1284,
      creatorBId: "lst-2",
      creatorBName: "Vikram Builds",
      creatorBPlatform: "X",
      creatorBBio: "Indie founder threads, launch teardowns & product metrics.",
      creatorBInitials: "VB",
      creatorBGradient: "from-[#4C1D95] to-[#7C3AED]",
      votesB: 1142,
      status: "LIVE",
      arenaSection: "LIVE",
    },
    {
      id: "btl-live-2",
      slug: "ananya-glow-vs-meera-studio",
      title: "Reels Aesthetic Clash",
      typeLabel: "Daily 24-Hour Battle",
      endsAtIso: new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString(),
      creatorAId: "lst-3",
      creatorAName: "Ananya Glow",
      creatorAPlatform: "Instagram",
      creatorABio: "Studio-lit beauty routines & high-retention vertical storytelling.",
      creatorAInitials: "AG",
      creatorAGradient: "from-[#DB2777] to-[#F43F5E]",
      votesA: 964,
      creatorBId: "lst-4",
      creatorBName: "Meera Studio",
      creatorBPlatform: "Instagram",
      creatorBBio: "Minimalist visual branding, design systems & creator kits.",
      creatorBInitials: "MS",
      creatorBGradient: "from-[#065F46] to-[#10B981]",
      votesB: 889,
      status: "LIVE",
      arenaSection: "LIVE",
    },
    {
      id: "btl-crown-1",
      slug: "pixelcraft-vs-cloudkit-crown",
      title: "Defend the Crown — Title Match",
      typeLabel: "Monthly Championship",
      endsAtIso: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
      creatorAId: "lst-2",
      creatorAName: "PixelCraft Studio",
      creatorAPlatform: "YouTube",
      creatorABio: "Reigning Crown Holder · 3x verified defense streak.",
      creatorAInitials: "PC",
      creatorAGradient: "from-[#D97706] to-[#F59E0B]",
      votesA: 2410,
      creatorBId: "lst-5",
      creatorBName: "CloudKit CLI",
      creatorBPlatform: "YouTube",
      creatorBBio: "Developer tooling & cloud architecture challenger.",
      creatorBInitials: "CK",
      creatorBGradient: "from-[#0B1221] to-[#1D4ED8]",
      votesB: 2185,
      status: "LIVE",
      arenaSection: "CROWN",
    },
    {
      id: "btl-tourn-1",
      slug: "novapulse-vs-promptvault-qf",
      title: "Winter Knockout Cup — Semi-Final",
      typeLabel: "Weekly Championship",
      endsAtIso: new Date(Date.now() + 42 * 60 * 60 * 1000).toISOString(),
      creatorAId: "lst-1",
      creatorAName: "NovaPulse AI",
      creatorAPlatform: "YouTube",
      creatorABio: "Daily AI news, benchmarks & creator automation guides.",
      creatorAInitials: "NP",
      creatorAGradient: "from-[#172554] to-[#2563EB]",
      votesA: 1640,
      creatorBId: "lst-6",
      creatorBName: "PromptVault",
      creatorBPlatform: "X",
      creatorBBio: "Curated prompt engineering playbooks for modern teams.",
      creatorBInitials: "PV",
      creatorBGradient: "from-[#312E81] to-[#6366F1]",
      votesB: 1512,
      status: "LIVE",
      arenaSection: "TOURNAMENT",
    },
    {
      id: "btl-trend-1",
      slug: "aarav-runs-vs-voltfit-challenge",
      title: "Fitness Consistency Face-Off",
      typeLabel: "Weekly Championship",
      endsAtIso: new Date(Date.now() + 30 * 60 * 60 * 1000).toISOString(),
      creatorAId: "lst-7",
      creatorAName: "Aarav Runs",
      creatorAPlatform: "Instagram",
      creatorABio: "Half-marathon training, gear tests & daily 5K pace logs.",
      creatorAInitials: "AR",
      creatorAGradient: "from-[#047857] to-[#14B8A6]",
      votesA: 1120,
      creatorBId: "lst-8",
      creatorBName: "VoltFit Lab",
      creatorBPlatform: "TikTok",
      creatorBBio: "Short-form workout breakdowns & wearable accuracy reviews.",
      creatorBInitials: "VF",
      creatorBGradient: "from-[#0F172A] to-[#475569]",
      votesB: 1094,
      status: "LIVE",
      arenaSection: "TRENDING",
    },
    {
      id: "btl-up-1",
      slug: "lenscraft-vs-urbanframe-upcoming",
      title: "Visual Storytelling Showdown",
      typeLabel: "Special & Rising Star Events",
      endsAtIso: new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString(),
      creatorAId: "lst-4",
      creatorAName: "LensCraft Co",
      creatorAPlatform: "Instagram",
      creatorABio: "Color grading, cinema rigs & commercial photography breakdowns.",
      creatorAInitials: "LC",
      creatorAGradient: "from-[#7E22CE] to-[#A855F7]",
      votesA: 340,
      creatorBId: "lst-3",
      creatorBName: "UrbanFrame",
      creatorBPlatform: "YouTube",
      creatorBBio: "Street photography stories & visual essay documentaries.",
      creatorBInitials: "UF",
      creatorBGradient: "from-[#BE123C] to-[#FB7185]",
      votesB: 318,
      status: "LIVE",
      arenaSection: "UPCOMING",
    },
  ],
  nominations: [
    { id: "nom-1", matchup: "ByteSizedTech vs AlgoSprint", category: "Technology & Developers", supports: 8, threshold: 10, status: "OPEN" },
    { id: "nom-2", matchup: "NovaPulse AI vs PromptVault", category: "AI Tools & Creators", supports: 9, threshold: 10, status: "OPEN" },
    { id: "nom-3", matchup: "LensCraft Co vs UrbanFrame", category: "Photography", supports: 6, threshold: 10, status: "OPEN" },
  ],
  challenges: [
    {
      id: "chg-1",
      challengerName: "Rohan Tech",
      opponentId: "lst-2",
      opponentName: "Vikram Builds",
      duration: "24 Hours",
      status: "APPROVED",
      createdAtIso: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "chg-2",
      challengerName: "Ananya Glow",
      opponentId: "lst-4",
      opponentName: "Meera Studio",
      duration: "7 Days",
      status: "PENDING",
      createdAtIso: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

let lastInMemoryEngagement: EngagementState | null = null;
let engagementQuotaFailed = false;

function loadEngagement(): EngagementState {
  if (typeof window === "undefined") return INITIAL_ENGAGEMENT;
  if (engagementQuotaFailed && lastInMemoryEngagement) return lastInMemoryEngagement;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ENGAGEMENT;
    const parsed = JSON.parse(raw) as Partial<EngagementState>;
    return {
      ...INITIAL_ENGAGEMENT,
      ...parsed,
      battles:
        Array.isArray(parsed.battles) && parsed.battles.length > 0
          ? parsed.battles
          : INITIAL_ENGAGEMENT.battles,
      nominations:
        Array.isArray(parsed.nominations) && parsed.nominations.length > 0
          ? parsed.nominations
          : INITIAL_ENGAGEMENT.nominations,
      challenges:
        Array.isArray(parsed.challenges) && parsed.challenges.length > 0
          ? parsed.challenges
          : INITIAL_ENGAGEMENT.challenges,
    };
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
