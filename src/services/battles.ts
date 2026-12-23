export type BattleState =
  | "DRAFT"
  | "PROPOSED"
  | "AWAITING_CONSENT"
  | "MATCHMAKING_PENDING"
  | "SCHEDULED"
  | "UPCOMING"
  | "LIVE"
  | "VOTING_CLOSED"
  | "UNDER_REVIEW"
  | "RESULT_VERIFIED"
  | "COMPLETED"
  | "DRAW"
  | "NO_RESULT"
  | "DISPUTED"
  | "RESCHEDULED"
  | "CANCELLED"
  | "FORFEITED"
  | "ARCHIVED";

const ALLOWED_TRANSITIONS: Record<BattleState, BattleState[]> = {
  DRAFT: ["PROPOSED", "AWAITING_CONSENT", "SCHEDULED", "CANCELLED"],
  PROPOSED: ["AWAITING_CONSENT", "CANCELLED"],
  AWAITING_CONSENT: ["SCHEDULED", "CANCELLED", "RESCHEDULED"],
  MATCHMAKING_PENDING: ["AWAITING_CONSENT", "SCHEDULED", "CANCELLED"],
  SCHEDULED: ["UPCOMING", "LIVE", "RESCHEDULED", "CANCELLED"],
  UPCOMING: ["LIVE", "RESCHEDULED", "CANCELLED"],
  LIVE: ["VOTING_CLOSED", "CANCELLED", "FORFEITED"],
  VOTING_CLOSED: ["UNDER_REVIEW", "RESULT_VERIFIED", "DRAW", "NO_RESULT"],
  UNDER_REVIEW: ["RESULT_VERIFIED", "DRAW", "NO_RESULT", "DISPUTED"],
  RESULT_VERIFIED: ["COMPLETED", "DISPUTED"],
  COMPLETED: ["ARCHIVED"],
  DRAW: ["ARCHIVED"],
  NO_RESULT: ["ARCHIVED"],
  DISPUTED: ["RESULT_VERIFIED", "DRAW", "NO_RESULT", "CANCELLED"],
  RESCHEDULED: ["UPCOMING", "LIVE", "CANCELLED"],
  CANCELLED: ["ARCHIVED"],
  FORFEITED: ["COMPLETED", "ARCHIVED"],
  ARCHIVED: [],
};

export function canTransitionBattleState(from: BattleState, to: BattleState): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface MatchmakingCandidate {
  listingId: string;
  ownerUserId: string;
  categorySlug: string;
  platformSlug: string;
  countryCode: string;
  optedIn: boolean;
  emailVerified: boolean;
  isSuspended: boolean;
  activeBattlesCount: number;
  maxSimultaneous: number;
  recentOpponents: string[];
  peoplesChoiceVotes: number;
  battleWins: number;
}

export interface MatchmakingResult {
  matched: boolean;
  reason: string;
  score?: number;
  pair?: [MatchmakingCandidate, MatchmakingCandidate];
}

/**
 * Explainable automatic matchmaking engine.
 * Never uses paid promotional spending as a matchmaking advantage.
 * Enforces opt-in consent, email verification, non-suspended status,
 * common-owner exclusion, max simultaneous battles, and opponent cooldown.
 */
export function findBestMatchup(
  candidates: MatchmakingCandidate[]
): MatchmakingResult {
  const eligible = candidates.filter(
    (c) =>
      c.optedIn &&
      c.emailVerified &&
      !c.isSuspended &&
      c.activeBattlesCount < c.maxSimultaneous
  );

  if (eligible.length < 2) {
    return {
      matched: false,
      reason: "Insufficient eligible opted-in creators for automatic matchmaking.",
    };
  }

  let bestScore = -1;
  let bestPair: [MatchmakingCandidate, MatchmakingCandidate] | null = null;
  let bestReason = "";

  for (let i = 0; i < eligible.length; i++) {
    for (let j = i + 1; j < eligible.length; j++) {
      const a = eligible[i];
      const b = eligible[j];

      // Common-owner exclusion
      if (a.ownerUserId === b.ownerUserId) continue;

      // Rematch cooldown check
      if (a.recentOpponents.includes(b.listingId) || b.recentOpponents.includes(a.listingId)) {
        continue;
      }

      let score = 0;
      const reasons: string[] = [];

      if (a.categorySlug === b.categorySlug) {
        score += 25;
        reasons.push("same category (+25)");
      }
      if (a.platformSlug === b.platformSlug) {
        score += 10;
        reasons.push("same platform (+10)");
      }
      if (a.countryCode === b.countryCode) {
        score += 5;
        reasons.push("same country (+5)");
      }

      // Similarity in People's Choice votes (up to 20 pts)
      const maxVotes = Math.max(1, a.peoplesChoiceVotes, b.peoplesChoiceVotes);
      const voteDiffRatio = Math.abs(a.peoplesChoiceVotes - b.peoplesChoiceVotes) / maxVotes;
      const voteScore = Math.round((1 - voteDiffRatio) * 20);
      score += voteScore;

      // Similarity in battle wins (up to 15 pts)
      const maxWins = Math.max(1, a.battleWins, b.battleWins);
      const winDiffRatio = Math.abs(a.battleWins - b.battleWins) / maxWins;
      score += Math.round((1 - winDiffRatio) * 15);

      if (score > bestScore) {
        bestScore = score;
        bestPair = [a, b];
        bestReason = reasons.length > 0 ? reasons.join(", ") : "fair exposure pairing";
      }
    }
  }

  if (!bestPair) {
    return {
      matched: false,
      reason: "No valid non-duplicate, different-owner matchup available.",
    };
  }

  return {
    matched: true,
    score: bestScore,
    reason: bestReason,
    pair: bestPair,
  };
}

export interface BattleResultSummary {
  outcome: "COMPLETED" | "DRAW" | "NO_RESULT";
  winnerListingId: string | null;
  totalValidVotes: number;
}

/**
 * Deterministic result resolution from valid votes only.
 */
export function resolveBattleOutcome(
  tallies: Array<{ listingId: string; validVotes: number }>
): BattleResultSummary {
  const totalValidVotes = tallies.reduce((sum, t) => sum + t.validVotes, 0);
  if (totalValidVotes === 0 || tallies.length === 0) {
    return { outcome: "NO_RESULT", winnerListingId: null, totalValidVotes: 0 };
  }

  const sorted = [...tallies].sort((a, b) => b.validVotes - a.validVotes);
  if (sorted.length >= 2 && sorted[0].validVotes === sorted[1].validVotes) {
    return { outcome: "DRAW", winnerListingId: null, totalValidVotes };
  }

  return {
    outcome: "COMPLETED",
    winnerListingId: sorted[0].listingId,
    totalValidVotes,
  };
}

export interface BracketMatch {
  round: number;
  matchNumber: number;
  participantA: string | null;
  participantB: string | null;
}

/**
 * Generates first-round knockout bracket pairs for 4, 8, 16, 32, or 64 creators.
 */
export function generateKnockoutBracket(participantIds: string[]): BracketMatch[] {
  const count = participantIds.length;
  if (count < 2) return [];
  const matches: BracketMatch[] = [];
  for (let i = 0; i < count; i += 2) {
    matches.push({
      round: 1,
      matchNumber: i / 2 + 1,
      participantA: participantIds[i] ?? null,
      participantB: participantIds[i + 1] ?? null,
    });
  }
  return matches;
}

/**
 * Updates Defend the Crown state after a verified result.
 */
export function resolveCrownTransfer(
  currentHolderId: string,
  currentDefenses: number,
  currentLongestStreak: number,
  winnerListingId: string | null
): {
  newHolderId: string;
  defensesCount: number;
  longestStreak: number;
  transferred: boolean;
} {
  if (!winnerListingId) {
    return {
      newHolderId: currentHolderId,
      defensesCount: currentDefenses,
      longestStreak: currentLongestStreak,
      transferred: false,
    };
  }
  if (winnerListingId === currentHolderId) {
    const nextDefenses = currentDefenses + 1;
    return {
      newHolderId: currentHolderId,
      defensesCount: nextDefenses,
      longestStreak: Math.max(currentLongestStreak, nextDefenses),
      transferred: false,
    };
  }
  return {
    newHolderId: winnerListingId,
    defensesCount: 0,
    longestStreak: Math.max(currentLongestStreak, currentDefenses),
    transferred: true,
  };
}
