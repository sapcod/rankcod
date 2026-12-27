"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import { EXTRA_DEMO_VOTES } from "@/data/demo-extra";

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

const tomorrowIso = new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString();
const nextWeekIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

const INITIAL_ENGAGEMENT: EngagementState = {
  listingVotes: {
    "lst-1": 342,
    "lst-2": 489,
    "lst-3": 215,
    "lst-4": 531,
    "lst-5": 278,
    "lst-6": 412,
    "lst-7": 164,
    "lst-8": 193,
    ...EXTRA_DEMO_VOTES,
  },
  votedCategoriesToday: {},
  battleVotesCast: {},
  followedListingIds: ["lst-2", "lst-4"],
  battles: [
    {
      id: "btl-1",
      slug: "creator-of-the-day-ui-vs-code",
      title: "Creator of the Day: Design vs Code",
      typeLabel: "24-Hour Battle",
      endsAtIso: tomorrowIso,
      creatorAId: "lst-2",
      creatorAName: "PixelCraft Studio",
      creatorAPlatform: "YouTube",
      creatorABio: "UI/UX breakdowns, Figma systems & Next.js design tutorials.",
      creatorAInitials: "PC",
      creatorAGradient: "from-rose-500 to-orange-500",
      votesA: 128,
      creatorBId: "lst-6",
      creatorBName: "CloudKit CLI",
      creatorBPlatform: "GitHub",
      creatorBBio: "Zero-config preview environments for Docker & monorepos.",
      creatorBInitials: "CK",
      creatorBGradient: "from-slate-700 to-slate-900",
      votesB: 109,
    },
    {
      id: "btl-2",
      slug: "weekly-growth-vs-seo",
      title: "Weekly Battle: Growth vs SEO",
      typeLabel: "Weekly Battle",
      endsAtIso: nextWeekIso,
      creatorAId: "lst-3",
      creatorAName: "RankForge Labs",
      creatorAPlatform: "Startup Website",
      creatorABio: "Technical SEO audits & content briefs for fast-growing startups.",
      creatorAInitials: "RF",
      creatorAGradient: "from-emerald-500 to-teal-600",
      votesA: 84,
      creatorBId: "lst-7",
      creatorBName: "GrowthNotes Daily",
      creatorBPlatform: "X",
      creatorBBio: "Actionable threads on SaaS pricing and distribution.",
      creatorBInitials: "GN",
      creatorBGradient: "from-sky-500 to-blue-700",
      votesB: 79,
    },
    {
      id: "btl-3",
      slug: "ai-vs-dev-tutorials",
      title: "Tech Battle: AI Builders vs Dev Educators",
      typeLabel: "24-Hour Battle",
      endsAtIso: tomorrowIso,
      creatorAId: "lst-1",
      creatorAName: "NovaPulse AI",
      creatorAPlatform: "SaaS Product",
      creatorABio: "AI workflow copilot for modern product teams and indie builders.",
      creatorAInitials: "NP",
      creatorAGradient: "from-blue-600 to-indigo-600",
      votesA: 156,
      creatorBId: "lst-12",
      creatorBName: "ByteSizedTech",
      creatorBPlatform: "YouTube",
      creatorBBio: "Fast 5-minute deep dives into AI systems & cloud infra.",
      creatorBInitials: "BT",
      creatorBGradient: "from-violet-600 to-fuchsia-500",
      votesB: 142,
    },
    {
      id: "btl-4",
      slug: "music-vs-podcasts",
      title: "Audio Battle: Synthwave FM vs VoiceCast",
      typeLabel: "Community Battle",
      endsAtIso: nextWeekIso,
      creatorAId: "lst-5",
      creatorAName: "Synthwave FM",
      creatorAPlatform: "Spotify",
      creatorABio: "Curated focus beats & late-night coding playlists.",
      creatorAInitials: "SF",
      creatorAGradient: "from-cyan-500 to-blue-600",
      votesA: 97,
      creatorBId: "lst-37",
      creatorBName: "VoiceCast Studio",
      creatorBPlatform: "Apple Podcasts",
      creatorBBio: "Conversations with indie founders & digital creators.",
      creatorBInitials: "VC",
      creatorBGradient: "from-amber-500 to-orange-600",
      votesB: 88,
    },
    {
      id: "btl-5",
      slug: "fitness-vs-travel",
      title: "Lifestyle Battle: AeroFit vs RoamJournal",
      typeLabel: "Rising Star Battle",
      endsAtIso: nextWeekIso,
      creatorAId: "lst-16",
      creatorAName: "AeroFit Club",
      creatorAPlatform: "Instagram",
      creatorABio: "Mobility flows, strength plans & daily runner tips.",
      creatorAInitials: "AF",
      creatorAGradient: "from-teal-500 to-emerald-600",
      votesA: 73,
      creatorBId: "lst-20",
      creatorBName: "RoamJournal",
      creatorBPlatform: "Instagram",
      creatorBBio: "Slow travel guides, café maps & hidden city gems.",
      creatorBInitials: "RJ",
      creatorBGradient: "from-rose-500 to-pink-600",
      votesB: 81,
    },
    {
      id: "btl-6",
      slug: "gaming-vs-food",
      title: "Creator Clash: PixelArena vs ChefAarav",
      typeLabel: "24-Hour Battle",
      endsAtIso: tomorrowIso,
      creatorAId: "lst-19",
      creatorAName: "PixelArena GG",
      creatorAPlatform: "Twitch",
      creatorABio: "Live indie game showcases & weekend speedrun cups.",
      creatorAInitials: "PA",
      creatorAGradient: "from-purple-600 to-indigo-600",
      votesA: 112,
      creatorBId: "lst-15",
      creatorBName: "ChefAarav",
      creatorBPlatform: "YouTube",
      creatorBBio: "Quick high-protein Indian recipes for busy creators.",
      creatorBInitials: "CA",
      creatorBGradient: "from-orange-500 to-red-500",
      votesB: 105,
    },
    {
      id: "btl-7",
      slug: "saas-vs-devtools",
      title: "Builder Battle: PulseMetrics vs VectorForge",
      typeLabel: "Weekly Battle",
      endsAtIso: nextWeekIso,
      creatorAId: "lst-11",
      creatorAName: "PulseMetrics",
      creatorAPlatform: "SaaS Product",
      creatorABio: "Privacy-first real-time SaaS revenue analytics.",
      creatorAInitials: "PM",
      creatorAGradient: "from-blue-600 to-cyan-500",
      votesA: 91,
      creatorBId: "lst-17",
      creatorBName: "VectorForge",
      creatorBPlatform: "GitHub",
      creatorBBio: "Open-source local embedding search & RAG toolkit.",
      creatorBInitials: "VF",
      creatorBGradient: "from-slate-700 to-slate-900",
      votesB: 96,
    },
    {
      id: "btl-8",
      slug: "brand-vs-photo",
      title: "Visual Battle: LunaLoom vs UrbanFrame",
      typeLabel: "Rising Star Battle",
      endsAtIso: nextWeekIso,
      creatorAId: "lst-13",
      creatorAName: "LunaLoom",
      creatorAPlatform: "Instagram",
      creatorABio: "Minimalist brand identity kits & typography.",
      creatorAInitials: "LL",
      creatorAGradient: "from-fuchsia-500 to-pink-600",
      votesA: 64,
      creatorBId: "lst-49",
      creatorBName: "UrbanFrame",
      creatorBPlatform: "Behance",
      creatorBBio: "Architectural minimalism & night neon studies.",
      creatorBInitials: "UF",
      creatorBGradient: "from-indigo-600 to-blue-700",
      votesB: 58,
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
    window.dispatchEvent(new CustomEvent("crestrank-engagement-updated"));
    scheduleDbSync(STORAGE_KEY, next);
  } catch {
    engagementQuotaFailed = true;
    window.dispatchEvent(new CustomEvent("crestrank-engagement-updated"));
    console.warn("localStorage quota reached; engagement state kept in memory.");
  }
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
