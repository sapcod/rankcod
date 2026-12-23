import { BRAND } from "@/config/brand";

export const MIN_INITIAL_BID_USD_CENTS = BRAND.minInitialBidUsdCents; // 100 ($1.00)
export const MIN_BID_INCREMENT_USD_CENTS = BRAND.minBidIncrementUsdCents; // 100 ($1.00)

export interface BidCalculationInput {
  currentBidUsdCents: number;
  desiredTotalUsdCents: number;
}

export interface BidCalculationResult {
  allowed: boolean;
  error?: string;
  currentBidUsdCents: number;
  desiredTotalUsdCents: number;
  additionalPayableUsdCents: number;
  minimumRequiredTotalUsdCents: number;
}

/**
 * Pure server-side incremental bidding calculation.
 * Enforces:
 * - Minimum initial bid: $1.00 (100 cents)
 * - Minimum increment over own current bid: $1.00 (100 cents)
 * - Pay only the additional delta required to reach the desired total.
 */
export function calculateBidIncrement(input: BidCalculationInput): BidCalculationResult {
  const current = Math.trunc(input.currentBidUsdCents);
  const desired = Math.trunc(input.desiredTotalUsdCents);

  if (!Number.isInteger(current) || current < 0) {
    return {
      allowed: false,
      error: "Current bid must be a non-negative integer in USD cents.",
      currentBidUsdCents: current,
      desiredTotalUsdCents: desired,
      additionalPayableUsdCents: 0,
      minimumRequiredTotalUsdCents: MIN_INITIAL_BID_USD_CENTS,
    };
  }

  const minimumRequiredTotalUsdCents =
    current === 0 ? MIN_INITIAL_BID_USD_CENTS : current + MIN_BID_INCREMENT_USD_CENTS;

  if (!Number.isInteger(desired) || desired < minimumRequiredTotalUsdCents) {
    return {
      allowed: false,
      error:
        current === 0
          ? "Minimum initial entry bid is $1.00 (100 cents)."
          : `Minimum bid increment is $1.00. Your new total must be at least $${(
              minimumRequiredTotalUsdCents / 100
            ).toFixed(2)}.`,
      currentBidUsdCents: current,
      desiredTotalUsdCents: desired,
      additionalPayableUsdCents: 0,
      minimumRequiredTotalUsdCents,
    };
  }

  const additionalPayableUsdCents = desired - current;

  return {
    allowed: true,
    currentBidUsdCents: current,
    desiredTotalUsdCents: desired,
    additionalPayableUsdCents,
    minimumRequiredTotalUsdCents,
  };
}

/**
 * Calculates the exact amount required for a listing to overtake a competitor
 * holding a given bid amount (e.g., leader at $100 -> requires $101 total).
 */
export function calculateOvertakeRequirement(
  currentOwnBidUsdCents: number,
  targetCompetitorBidUsdCents: number
): {
  requiredTotalUsdCents: number;
  additionalPayableUsdCents: number;
} {
  const requiredTotalUsdCents = Math.max(
    currentOwnBidUsdCents === 0
      ? MIN_INITIAL_BID_USD_CENTS
      : currentOwnBidUsdCents + MIN_BID_INCREMENT_USD_CENTS,
    targetCompetitorBidUsdCents + MIN_BID_INCREMENT_USD_CENTS
  );
  return {
    requiredTotalUsdCents,
    additionalPayableUsdCents: requiredTotalUsdCents - currentOwnBidUsdCents,
  };
}

export interface RankableEntry {
  id: string;
  currentBidUsdCents: number;
  firstConfirmedPaymentAt: Date | null;
}

/**
 * Deterministic ranking sort:
 * 1. Confirmed bid amount DESC
 * 2. First successful payment confirmation ASC
 * 3. Stable entry ID ASC
 */
export function sortCompetitionEntries<T extends RankableEntry>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    if (b.currentBidUsdCents !== a.currentBidUsdCents) {
      return b.currentBidUsdCents - a.currentBidUsdCents;
    }
    const aTime = a.firstConfirmedPaymentAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const bTime = b.firstConfirmedPaymentAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
    if (aTime !== bTime) {
      return aTime - bTime;
    }
    return a.id.localeCompare(b.id);
  });
}

/**
 * Assigns 1-indexed ranks using deterministic tie-breaking.
 */
export function rankCompetitionEntries<T extends RankableEntry>(
  entries: T[]
): Array<T & { rank: number }> {
  return sortCompetitionEntries(entries).map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
