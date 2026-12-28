import crypto from "crypto";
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
 * - Whole-dollar user bids (integer multiples of 100 cents when desired)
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
 * holding a given bid amount (e.g., leader at $1,250, own $980 -> target $1,251, charge $271).
 */
export function calculateOvertakeRequirement(
  currentOwnBidUsdCents: number,
  targetCompetitorBidUsdCents: number
): {
  requiredTotalUsdCents: number;
  additionalPayableUsdCents: number;
} {
  const requiredTotalUsdCents = Math.max(
    MIN_INITIAL_BID_USD_CENTS,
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
 * 1. Confirmed net USD cents DESC
 * 2. Earliest UTC time current balance was achieved ASC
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

// ============================================================
// AUTHORITATIVE RANK QUOTE ENGINE (Section 06)
// ============================================================

export interface RankQuoteInput {
  listingId: string;
  rankedBoard: Array<RankableEntry & { listingId?: string }>;
  targetMode: "FIRST" | "TARGET_RANK" | "CUSTOM";
  targetRank?: number;
  customTotalUsdCents?: number;
  wholeDollarsOnly?: boolean;
}

export interface RankQuoteResult {
  allowed: boolean;
  error?: string;
  alreadyFirst: boolean;
  alreadyOutranksTarget: boolean;
  currentBalanceCents: number;
  leaderBalanceCents: number;
  currentRank: number | null;
  targetTotalCents: number;
  amountDueCents: number;
  estimatedPosition: number;
  promisesFirst: boolean;
  minimumNextTotalCents: number;
  disclaimer: string;
}

export function buildRankQuote(input: RankQuoteInput): RankQuoteResult {
  const ranked = rankCompetitionEntries(
    input.rankedBoard.filter((e) => e.currentBidUsdCents > 0)
  );
  const own = ranked.find((e) => e.id === input.listingId || e.listingId === input.listingId);
  const currentBalanceCents = own?.currentBidUsdCents ?? 0;
  const currentRank = own?.rank ?? null;
  const leaderBalanceCents = ranked[0]?.currentBidUsdCents ?? 0;
  const alreadyFirst = Boolean(own && own.rank === 1);
  const minimumNextTotalCents =
    currentBalanceCents === 0 ? MIN_INITIAL_BID_USD_CENTS : currentBalanceCents + MIN_BID_INCREMENT_USD_CENTS;

  const disclaimer =
    "Rank can change while payment settles. Traffic, followers, earnings, and rank duration are never guaranteed.";

  if (input.targetMode === "FIRST") {
    if (alreadyFirst) {
      const voluntaryTarget =
        typeof input.customTotalUsdCents === "number"
          ? Math.trunc(input.customTotalUsdCents)
          : minimumNextTotalCents;
      if (voluntaryTarget < minimumNextTotalCents) {
        return {
          allowed: false,
          error: `Optional voluntary raise must add at least $1.00 (minimum $${(minimumNextTotalCents / 100).toFixed(2)}).`,
          alreadyFirst: true,
          alreadyOutranksTarget: true,
          currentBalanceCents,
          leaderBalanceCents,
          currentRank,
          targetTotalCents: voluntaryTarget,
          amountDueCents: 0,
          estimatedPosition: 1,
          promisesFirst: false,
          minimumNextTotalCents,
          disclaimer,
        };
      }
      return {
        allowed: true,
        alreadyFirst: true,
        alreadyOutranksTarget: true,
        currentBalanceCents,
        leaderBalanceCents,
        currentRank: 1,
        targetTotalCents: voluntaryTarget,
        amountDueCents: voluntaryTarget - currentBalanceCents,
        estimatedPosition: 1,
        promisesFirst: false,
        minimumNextTotalCents,
        disclaimer,
      };
    }

    const targetTotalCents = Math.max(
      MIN_INITIAL_BID_USD_CENTS,
      leaderBalanceCents + MIN_BID_INCREMENT_USD_CENTS,
      currentBalanceCents + MIN_BID_INCREMENT_USD_CENTS
    );

    return {
      allowed: true,
      alreadyFirst: false,
      alreadyOutranksTarget: false,
      currentBalanceCents,
      leaderBalanceCents,
      currentRank,
      targetTotalCents,
      amountDueCents: targetTotalCents - currentBalanceCents,
      estimatedPosition: 1,
      promisesFirst: false,
      minimumNextTotalCents,
      disclaimer,
    };
  }

  if (input.targetMode === "TARGET_RANK") {
    const desiredRank = Math.max(1, Math.trunc(input.targetRank ?? 1));
    const occupant = ranked[desiredRank - 1];
    if (!occupant) {
      return {
        allowed: true,
        alreadyFirst,
        alreadyOutranksTarget: currentRank !== null && currentRank <= desiredRank,
        currentBalanceCents,
        leaderBalanceCents,
        currentRank,
        targetTotalCents: minimumNextTotalCents,
        amountDueCents: minimumNextTotalCents - currentBalanceCents,
        estimatedPosition: Math.min(desiredRank, ranked.length + 1),
        promisesFirst: false,
        minimumNextTotalCents,
        disclaimer,
      };
    }
    const alreadyOutranksTarget = currentRank !== null && currentRank < desiredRank;
    if (alreadyOutranksTarget) {
      return {
        allowed: true,
        alreadyFirst,
        alreadyOutranksTarget: true,
        currentBalanceCents,
        leaderBalanceCents,
        currentRank,
        targetTotalCents: currentBalanceCents,
        amountDueCents: 0,
        estimatedPosition: currentRank!,
        promisesFirst: false,
        minimumNextTotalCents,
        disclaimer,
      };
    }
    const targetTotalCents = Math.max(minimumNextTotalCents, occupant.currentBidUsdCents + MIN_BID_INCREMENT_USD_CENTS);
    const simulated = rankCompetitionEntries([
      ...ranked.filter((e) => e.id !== input.listingId && e.listingId !== input.listingId),
      { id: input.listingId, currentBidUsdCents: targetTotalCents, firstConfirmedPaymentAt: new Date() },
    ]);
    const est = simulated.findIndex((e) => e.id === input.listingId) + 1;
    return {
      allowed: true,
      alreadyFirst,
      alreadyOutranksTarget: false,
      currentBalanceCents,
      leaderBalanceCents,
      currentRank,
      targetTotalCents,
      amountDueCents: targetTotalCents - currentBalanceCents,
      estimatedPosition: est,
      promisesFirst: false,
      minimumNextTotalCents,
      disclaimer,
    };
  }

  // CUSTOM bid mode
  const customTotal = Math.trunc(input.customTotalUsdCents ?? 0);
  if (input.wholeDollarsOnly && customTotal % 100 !== 0) {
    return {
      allowed: false,
      error: "Bids must be whole-dollar amounts.",
      alreadyFirst,
      alreadyOutranksTarget: false,
      currentBalanceCents,
      leaderBalanceCents,
      currentRank,
      targetTotalCents: customTotal,
      amountDueCents: 0,
      estimatedPosition: currentRank ?? ranked.length + 1,
      promisesFirst: false,
      minimumNextTotalCents,
      disclaimer,
    };
  }
  const calc = calculateBidIncrement({
    currentBidUsdCents: currentBalanceCents,
    desiredTotalUsdCents: customTotal,
  });
  if (!calc.allowed) {
    return {
      allowed: false,
      error: calc.error,
      alreadyFirst,
      alreadyOutranksTarget: false,
      currentBalanceCents,
      leaderBalanceCents,
      currentRank,
      targetTotalCents: customTotal,
      amountDueCents: 0,
      estimatedPosition: currentRank ?? ranked.length + 1,
      promisesFirst: false,
      minimumNextTotalCents,
      disclaimer,
    };
  }
  const simulated = rankCompetitionEntries([
    ...ranked.filter((e) => e.id !== input.listingId && e.listingId !== input.listingId),
    { id: input.listingId, currentBidUsdCents: customTotal, firstConfirmedPaymentAt: new Date() },
  ]);
  const estimatedPosition = simulated.findIndex((e) => e.id === input.listingId) + 1;

  return {
    allowed: true,
    alreadyFirst,
    alreadyOutranksTarget: false,
    currentBalanceCents,
    leaderBalanceCents,
    currentRank,
    targetTotalCents: customTotal,
    amountDueCents: calc.additionalPayableUsdCents,
    estimatedPosition,
    promisesFirst: false,
    minimumNextTotalCents,
    disclaimer,
  };
}

// ============================================================
// BOUND QUOTE + ATOMIC LEDGER SIMULATOR (Concurrency & Audit Proof)
// ============================================================

export interface BoundCheckoutQuote {
  id: string;
  actorId: string;
  listingId: string;
  listingVersion: string;
  competition: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY" | "ALL_TIME";
  periodKey: string;
  periodEndsAt: string | null;
  balanceVersion: number;
  amountDueCents: number;
  currency: string;
  idempotencyKey: string;
  expiresAt: string;
  status: "OPEN" | "LOCKED" | "CONSUMED" | "EXPIRED" | "VOID";
}

export interface LedgerRecord {
  id: string;
  orderId: string;
  listingId: string;
  competition: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY" | "ALL_TIME";
  periodKey: string;
  entryType: "BID_CREDIT" | "PARTIAL_REFUND_DEBIT" | "REFUND_DEBIT" | "CHARGEBACK_DEBIT";
  deltaCents: number;
  createdAt: string;
}

export interface SimulatedOrder {
  id: string;
  quoteId: string;
  actorId: string;
  listingId: string;
  competition: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY" | "ALL_TIME";
  periodKey: string;
  amountDueCents: number;
  idempotencyKey: string;
  status: "PENDING" | "SUCCEEDED" | "FAILED" | "ABANDONED" | "REFUND_REQUIRED" | "PARTIALLY_REFUNDED" | "REFUNDED" | "CHARGEBACK";
  createdAt: string;
  settledAt?: string;
  refundReason?: string;
}

/**
 * Deterministic in-memory atomic ledger used for automated concurrency,
 * period isolation, idempotency, webhook replay, late payment, partial refund,
 * and chargeback tests (and as a reference specification for the MySQL transaction).
 */
export class CompetitionLedgerEngine {
  private balances = new Map<string, { cents: number; version: number; achievedAt: Date }>();
  private quotes = new Map<string, BoundCheckoutQuote>();
  private orders = new Map<string, SimulatedOrder>();
  private idempotencyIndex = new Map<string, string>(); // idempotencyKey -> orderId
  private processedEvents = new Set<string>(); // `${provider}:${eventId}`
  public ledger: LedgerRecord[] = [];

  private key(competition: string, periodKey: string, listingId: string) {
    return `${competition}:${periodKey}:${listingId}`;
  }

  getBalance(competition: string, periodKey: string, listingId: string) {
    return this.balances.get(this.key(competition, periodKey, listingId)) ?? {
      cents: 0,
      version: 0,
      achievedAt: new Date(0),
    };
  }

  createQuote(input: {
    actorId: string;
    listingId: string;
    listingVersion: string;
    competition: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "HALF_YEARLY" | "YEARLY" | "ALL_TIME";
    periodKey: string;
    periodEndsAt: Date | null;
    amountDueCents: number;
    currency: string;
    idempotencyKey: string;
    now?: Date;
    ttlSeconds?: number;
  }): BoundCheckoutQuote {
    if (!Number.isInteger(input.amountDueCents) || input.amountDueCents < 100 || input.amountDueCents % 100 !== 0) {
      throw new Error("Quote amount must be a whole-dollar integer >= 100 USD cents.");
    }
    const now = input.now ?? new Date();
    const rawExpiry = new Date(now.getTime() + (input.ttlSeconds ?? 900) * 1000);
    // Expire quotes strictly at period close
    const expiresAt =
      input.periodEndsAt && input.periodEndsAt.getTime() < rawExpiry.getTime()
        ? input.periodEndsAt
        : rawExpiry;

    const current = this.getBalance(input.competition, input.periodKey, input.listingId);
    const quote: BoundCheckoutQuote = {
      id: `q_${crypto.randomUUID()}`,
      actorId: input.actorId,
      listingId: input.listingId,
      listingVersion: input.listingVersion,
      competition: input.competition,
      periodKey: input.periodKey,
      periodEndsAt: input.periodEndsAt ? input.periodEndsAt.toISOString() : null,
      balanceVersion: current.version,
      amountDueCents: input.amountDueCents,
      currency: input.currency.toUpperCase(),
      idempotencyKey: input.idempotencyKey,
      expiresAt: expiresAt.toISOString(),
      status: "OPEN",
    };
    this.quotes.set(quote.id, quote);
    return quote;
  }

  createOrder(quoteId: string, actorId: string, now: Date = new Date()): { ok: boolean; order?: SimulatedOrder; error?: string; replayed?: boolean } {
    const quote = this.quotes.get(quoteId);
    if (!quote) return { ok: false, error: "Quote not found." };
    if (quote.actorId !== actorId) return { ok: false, error: "Quote actor mismatch." };

    const existingOrderId = this.idempotencyIndex.get(quote.idempotencyKey);
    if (existingOrderId) {
      return { ok: true, order: this.orders.get(existingOrderId), replayed: true };
    }

    if (new Date(quote.expiresAt).getTime() <= now.getTime()) {
      quote.status = "EXPIRED";
      return { ok: false, error: "Quote has expired (or period closed)." };
    }

    // Enforce ONE pending checkout per listing + competition + period
    for (const o of this.orders.values()) {
      if (
        o.listingId === quote.listingId &&
        o.competition === quote.competition &&
        o.periodKey === quote.periodKey &&
        o.status === "PENDING"
      ) {
        return { ok: false, error: "A pending checkout already exists for this listing and period." };
      }
    }

    const current = this.getBalance(quote.competition, quote.periodKey, quote.listingId);
    if (current.version !== quote.balanceVersion) {
      return { ok: false, error: "Listing balance changed since quote; request a fresh quote." };
    }

    const order: SimulatedOrder = {
      id: `ord_${crypto.randomUUID()}`,
      quoteId: quote.id,
      actorId,
      listingId: quote.listingId,
      competition: quote.competition,
      periodKey: quote.periodKey,
      amountDueCents: quote.amountDueCents,
      idempotencyKey: quote.idempotencyKey,
      status: "PENDING",
      createdAt: now.toISOString(),
    };
    quote.status = "LOCKED";
    this.orders.set(order.id, order);
    this.idempotencyIndex.set(quote.idempotencyKey, order.id);
    return { ok: true, order };
  }

  abandonOrder(orderId: string) {
    const order = this.orders.get(orderId);
    if (!order || order.status !== "PENDING") return false;
    order.status = "ABANDONED";
    const quote = this.quotes.get(order.quoteId);
    if (quote) quote.status = "VOID";
    return true;
  }

  processWebhook(event: {
    provider: string;
    eventId: string;
    eventType: "payment.succeeded" | "payment.refunded" | "payment.partial_refund" | "payment.chargeback";
    orderId: string;
    settledAmountCents: number;
    listingEligible?: boolean;
    now?: Date;
  }): { ok: boolean; duplicate?: boolean; status?: string; error?: string } {
    const dedupKey = `${event.provider}:${event.eventId}`;
    if (this.processedEvents.has(dedupKey)) {
      return { ok: true, duplicate: true };
    }
    const order = this.orders.get(event.orderId);
    if (!order) return { ok: false, error: "Order not found." };

    const now = event.now ?? new Date();
    const quote = this.quotes.get(order.quoteId);

    this.processedEvents.add(dedupKey);

    if (event.eventType === "payment.succeeded") {
      if (order.status === "SUCCEEDED") return { ok: true, duplicate: true, status: "SUCCEEDED" };
      if (!Number.isInteger(event.settledAmountCents) || event.settledAmountCents !== order.amountDueCents) {
        return { ok: false, error: "Settled amount mismatch; order not credited." };
      }
      // Late settlement after period close OR loss of eligibility -> mark refund required, NEVER credit a new period
      const periodClosed = Boolean(quote?.periodEndsAt && now.getTime() >= new Date(quote.periodEndsAt).getTime());
      if (periodClosed || event.listingEligible === false) {
        order.status = "REFUND_REQUIRED";
        order.refundReason = periodClosed ? "LATE_SETTLEMENT_AFTER_PERIOD_CLOSE" : "ELIGIBILITY_LOST";
        return { ok: true, status: "REFUND_REQUIRED" };
      }

      const k = this.key(order.competition, order.periodKey, order.listingId);
      const prev = this.getBalance(order.competition, order.periodKey, order.listingId);
      this.balances.set(k, {
        cents: prev.cents + order.amountDueCents,
        version: prev.version + 1,
        achievedAt: now,
      });
      this.ledger.push({
        id: `led_${crypto.randomUUID()}`,
        orderId: order.id,
        listingId: order.listingId,
        competition: order.competition,
        periodKey: order.periodKey,
        entryType: "BID_CREDIT",
        deltaCents: order.amountDueCents,
        createdAt: now.toISOString(),
      });
      order.status = "SUCCEEDED";
      order.settledAt = now.toISOString();
      if (quote) quote.status = "CONSUMED";
      return { ok: true, status: "SUCCEEDED" };
    }

    // Compensating entries for partial refund, full refund, or chargeback
    if (event.eventType === "payment.partial_refund" || event.eventType === "payment.refunded" || event.eventType === "payment.chargeback") {
      const debit = Math.trunc(event.settledAmountCents);
      if (debit <= 0 || debit > order.amountDueCents) {
        return { ok: false, error: "Invalid reversal amount." };
      }
      const k = this.key(order.competition, order.periodKey, order.listingId);
      const prev = this.getBalance(order.competition, order.periodKey, order.listingId);
      const nextCents = Math.max(0, prev.cents - debit);
      const appliedDebit = prev.cents - nextCents;
      this.balances.set(k, {
        cents: nextCents,
        version: prev.version + 1,
        achievedAt: prev.achievedAt,
      });
      const entryType =
        event.eventType === "payment.partial_refund"
          ? "PARTIAL_REFUND_DEBIT"
          : event.eventType === "payment.chargeback"
            ? "CHARGEBACK_DEBIT"
            : "REFUND_DEBIT";
      this.ledger.push({
        id: `led_${crypto.randomUUID()}`,
        orderId: order.id,
        listingId: order.listingId,
        competition: order.competition,
        periodKey: order.periodKey,
        entryType,
        deltaCents: -appliedDebit,
        createdAt: now.toISOString(),
      });
      order.status =
        event.eventType === "payment.partial_refund"
          ? "PARTIALLY_REFUNDED"
          : event.eventType === "payment.chargeback"
            ? "CHARGEBACK"
            : "REFUNDED";
      return { ok: true, status: order.status };
    }

    return { ok: false, error: "Unsupported event type." };
  }

  getRankedBoard(competition: string, periodKey: string) {
    const prefix = `${competition}:${periodKey}:`;
    const entries: RankableEntry[] = [];
    for (const [k, v] of this.balances.entries()) {
      if (k.startsWith(prefix) && v.cents > 0) {
        entries.push({
          id: k.slice(prefix.length),
          currentBidUsdCents: v.cents,
          firstConfirmedPaymentAt: v.achievedAt,
        });
      }
    }
    return rankCompetitionEntries(entries);
  }

  verifyLedgerConservation(): { balanced: boolean; ledgerSum: number; balancesSum: number } {
    const ledgerSum = this.ledger.reduce((acc, r) => acc + r.deltaCents, 0);
    let balancesSum = 0;
    for (const v of this.balances.values()) {
      balancesSum += v.cents;
    }
    return { balanced: ledgerSum === balancesSum, ledgerSum, balancesSum };
  }
}
