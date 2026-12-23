import { describe, it, expect } from "vitest";
import {
  canTransitionBattleState,
  findBestMatchup,
  resolveBattleOutcome,
  generateKnockoutBracket,
  resolveCrownTransfer,
  type MatchmakingCandidate,
} from "@/services/battles";

function makeCandidate(overrides: Partial<MatchmakingCandidate>): MatchmakingCandidate {
  return {
    listingId: "l-1",
    ownerUserId: "u-1",
    categorySlug: "technology-developers",
    platformSlug: "youtube",
    countryCode: "IN",
    optedIn: true,
    emailVerified: true,
    isSuspended: false,
    activeBattlesCount: 0,
    maxSimultaneous: 2,
    recentOpponents: [],
    peoplesChoiceVotes: 100,
    battleWins: 2,
    ...overrides,
  };
}

describe("Battle Arena Engine", () => {
  it("prevents common-owner matchups even when profiles are otherwise identical", () => {
    const res = findBestMatchup([
      makeCandidate({ listingId: "l-1", ownerUserId: "same-owner" }),
      makeCandidate({ listingId: "l-2", ownerUserId: "same-owner" }),
    ]);
    expect(res.matched).toBe(false);
  });

  it("matches eligible opted-in creators from different owners and excludes suspended/opted-out", () => {
    const res = findBestMatchup([
      makeCandidate({ listingId: "l-1", ownerUserId: "u-1", optedIn: true }),
      makeCandidate({ listingId: "l-2", ownerUserId: "u-2", optedIn: false }),
      makeCandidate({ listingId: "l-3", ownerUserId: "u-3", isSuspended: true }),
      makeCandidate({ listingId: "l-4", ownerUserId: "u-4", optedIn: true }),
    ]);
    expect(res.matched).toBe(true);
    expect(res.pair?.map((p) => p.listingId).sort()).toEqual(["l-1", "l-4"]);
  });

  it("enforces valid battle state machine transitions", () => {
    expect(canTransitionBattleState("DRAFT", "AWAITING_CONSENT")).toBe(true);
    expect(canTransitionBattleState("LIVE", "VOTING_CLOSED")).toBe(true);
    expect(canTransitionBattleState("COMPLETED", "LIVE")).toBe(false);
  });

  it("resolves winner, draw, and zero-vote no-result deterministically", () => {
    expect(
      resolveBattleOutcome([
        { listingId: "a", validVotes: 0 },
        { listingId: "b", validVotes: 0 },
      ])
    ).toEqual({ outcome: "NO_RESULT", winnerListingId: null, totalValidVotes: 0 });

    expect(
      resolveBattleOutcome([
        { listingId: "a", validVotes: 15 },
        { listingId: "b", validVotes: 15 },
      ])
    ).toEqual({ outcome: "DRAW", winnerListingId: null, totalValidVotes: 30 });

    expect(
      resolveBattleOutcome([
        { listingId: "a", validVotes: 25 },
        { listingId: "b", validVotes: 18 },
      ])
    ).toEqual({ outcome: "COMPLETED", winnerListingId: "a", totalValidVotes: 43 });
  });

  it("generates knockout brackets and handles Defend the Crown transfers", () => {
    const bracket = generateKnockoutBracket(["1", "2", "3", "4", "5", "6", "7", "8"]);
    expect(bracket).toHaveLength(4);
    expect(bracket[0]).toEqual({ round: 1, matchNumber: 1, participantA: "1", participantB: "2" });

    const defended = resolveCrownTransfer("holder-1", 2, 3, "holder-1");
    expect(defended.defensesCount).toBe(3);
    expect(defended.transferred).toBe(false);

    const dethroned = resolveCrownTransfer("holder-1", 3, 3, "challenger-2");
    expect(dethroned.newHolderId).toBe("challenger-2");
    expect(dethroned.defensesCount).toBe(0);
    expect(dethroned.longestStreak).toBe(3);
    expect(dethroned.transferred).toBe(true);
  });
});
