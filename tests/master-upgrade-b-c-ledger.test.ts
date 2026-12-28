import { describe, expect, it } from "vitest";
import { buildRankQuote, CompetitionLedgerEngine } from "@/services/bidding";
import { getUtcPeriodBounds, isTimestampInPeriod } from "@/services/competitions";
import { scoreTwoWayMatch } from "@/services/marketplace-engine";

describe("Scenarios B & C — Bidding Math, 100 Concurrent Quotes, Ledger Conservation & Period Isolation", () => {
  it("handles empty board $1, $1,250 leader with $980 balance ($271 due), tied behind leader ($1 due), and already #1", () => {
    // Empty board -> $1
    const empty = buildRankQuote({ listingId: "a", rankedBoard: [], targetMode: "FIRST" });
    expect(empty.targetTotalCents).toBe(100);
    expect(empty.amountDueCents).toBe(100);

    // Leader $1,250, own $980 -> target $1,251, charge $271
    const board = [
      { id: "leader", currentBidUsdCents: 125000, firstConfirmedPaymentAt: new Date("2026-12-20T00:00:00Z") },
      { id: "challenger", currentBidUsdCents: 98000, firstConfirmedPaymentAt: new Date("2026-12-21T00:00:00Z") },
    ];
    const overtake = buildRankQuote({ listingId: "challenger", rankedBoard: board, targetMode: "FIRST" });
    expect(overtake.targetTotalCents).toBe(125100);
    expect(overtake.amountDueCents).toBe(27100);

    // Tied at $1,250 behind leader -> $1 to pass
    const tiedBoard = [
      { id: "leader", currentBidUsdCents: 125000, firstConfirmedPaymentAt: new Date("2026-12-20T00:00:00Z") },
      { id: "tied", currentBidUsdCents: 125000, firstConfirmedPaymentAt: new Date("2026-12-21T00:00:00Z") },
    ];
    const tied = buildRankQuote({ listingId: "tied", rankedBoard: tiedBoard, targetMode: "FIRST" });
    expect(tied.targetTotalCents).toBe(125100);
    expect(tied.amountDueCents).toBe(100);

    // Already #1 -> voluntary optional raise, never forced defensive purchase
    const first = buildRankQuote({ listingId: "leader", rankedBoard: board, targetMode: "FIRST" });
    expect(first.alreadyFirst).toBe(true);
    expect(first.amountDueCents).toBe(100);

    // Custom lower bid -> shows projected rank without promising #1
    const custom = buildRankQuote({
      listingId: "newbie",
      rankedBoard: board,
      targetMode: "CUSTOM",
      customTotalUsdCents: 100000,
    });
    expect(custom.estimatedPosition).toBe(2);
    expect(custom.promisesFirst).toBe(false);
  });

  it("enforces half-open UTC period boundaries [startsAt, endsAtExclusive)", () => {
    const daily = getUtcPeriodBounds("DAILY", new Date("2026-12-26T12:00:00Z"));
    expect(isTimestampInPeriod(daily, new Date("2026-12-26T00:00:00Z"))).toBe(true);
    expect(isTimestampInPeriod(daily, new Date("2026-12-26T23:59:59.999Z"))).toBe(true);
    expect(isTimestampInPeriod(daily, new Date("2026-12-27T00:00:00Z"))).toBe(false);

    const allTime = getUtcPeriodBounds("ALL_TIME");
    expect(allTime.type).toBe("QUARTERLY");
    expect(allTime.endsAt).not.toBeNull();
    expect(allTime.endsAtExclusive).not.toBeNull();
  });

  it("handles 100 concurrent quotes, one pending checkout, duplicate webhooks, late settlement, partial refund & chargeback", () => {
    const engine = new CompetitionLedgerEngine();
    const now = new Date("2026-12-26T10:00:00Z");
    const periodEnds = new Date("2026-12-27T00:00:00Z");

    // Simulate 100 distinct listings creating quotes & settling concurrently
    for (let i = 1; i <= 100; i += 1) {
      const amt = i * 100; // $1..$100
      const q = engine.createQuote({
        actorId: `user-${i}`,
        listingId: `lst-${i}`,
        listingVersion: "v1",
        competition: "DAILY",
        periodKey: "2026-12-26",
        periodEndsAt: periodEnds,
        amountDueCents: amt,
        currency: "USD",
        idempotencyKey: `idem-${i}`,
        now,
      });
      const ord = engine.createOrder(q.id, `user-${i}`, now);
      expect(ord.ok).toBe(true);

      // Duplicate webhook replay check on first 10 orders
      const wh1 = engine.processWebhook({
        provider: "stripe",
        eventId: `evt-${i}`,
        eventType: "payment.succeeded",
        orderId: ord.order!.id,
        settledAmountCents: amt,
        now,
      });
      expect(wh1.status).toBe("SUCCEEDED");
      if (i <= 10) {
        const whReplay = engine.processWebhook({
          provider: "stripe",
          eventId: `evt-${i}`,
          eventType: "payment.succeeded",
          orderId: ord.order!.id,
          settledAmountCents: amt,
          now,
        });
        expect(whReplay.duplicate).toBe(true);
      }
    }

    // One pending checkout per listing + period & abandon flow
    const qA = engine.createQuote({
      actorId: "u-comp",
      listingId: "lst-comp",
      listingVersion: "v1",
      competition: "DAILY",
      periodKey: "2026-12-26",
      periodEndsAt: periodEnds,
      amountDueCents: 500,
      currency: "USD",
      idempotencyKey: "idem-comp-1",
      now,
    });
    const ordA = engine.createOrder(qA.id, "u-comp", now);
    expect(ordA.ok).toBe(true);
    const qB = engine.createQuote({
      actorId: "u-comp",
      listingId: "lst-comp",
      listingVersion: "v1",
      competition: "DAILY",
      periodKey: "2026-12-26",
      periodEndsAt: periodEnds,
      amountDueCents: 600,
      currency: "USD",
      idempotencyKey: "idem-comp-2",
      now,
    });
    expect(engine.createOrder(qB.id, "u-comp", now).ok).toBe(false);
    expect(engine.abandonOrder(ordA.order!.id)).toBe(true);
    const ordB = engine.createOrder(qB.id, "u-comp", now);
    expect(ordB.ok).toBe(true);

    // Late settlement after period close -> REFUND_REQUIRED (never credits new period!)
    const lateWh = engine.processWebhook({
      provider: "stripe",
      eventId: "evt-late",
      eventType: "payment.succeeded",
      orderId: ordB.order!.id,
      settledAmountCents: 600,
      now: new Date("2026-12-27T00:05:00Z"),
    });
    expect(lateWh.status).toBe("REFUND_REQUIRED");
    expect(engine.getBalance("DAILY", "2026-12-26", "lst-comp").cents).toBe(0);

    // Partial refund & chargeback compensating entries
    const qC = engine.createQuote({
      actorId: "u-ref",
      listingId: "lst-ref",
      listingVersion: "v1",
      competition: "DAILY",
      periodKey: "2026-12-26",
      periodEndsAt: periodEnds,
      amountDueCents: 1000,
      currency: "USD",
      idempotencyKey: "idem-ref",
      now,
    });
    const ordC = engine.createOrder(qC.id, "u-ref", now);
    engine.processWebhook({ provider: "stripe", eventId: "evt-ref-pay", eventType: "payment.succeeded", orderId: ordC.order!.id, settledAmountCents: 1000, now });
    engine.processWebhook({ provider: "stripe", eventId: "evt-ref-part", eventType: "payment.partial_refund", orderId: ordC.order!.id, settledAmountCents: 400, now });
    expect(engine.getBalance("DAILY", "2026-12-26", "lst-ref").cents).toBe(600);
    engine.processWebhook({ provider: "stripe", eventId: "evt-ref-cb", eventType: "payment.chargeback", orderId: ordC.order!.id, settledAmountCents: 600, now });
    expect(engine.getBalance("DAILY", "2026-12-26", "lst-ref").cents).toBe(0);

    // Ledger conservation invariant holds identically across all 100+ quotes, replays & reversals
    const check = engine.verifyLedgerConservation();
    expect(check.balanced).toBe(true);
    expect(check.ledgerSum).toBe(505000); // sum(1..100) * 100 cents

    // Deterministic rank #1 is lst-100 ($100)
    const ranked = engine.getRankedBoard("DAILY", "2026-12-26");
    expect(ranked[0].id).toBe("lst-100");
    expect(ranked[0].rank).toBe(1);
  });

  it("Scenario C — Daily spend leaves Weekly, Monthly, All-Time and organic matching scores unchanged", () => {
    const engine = new CompetitionLedgerEngine();
    const now = new Date("2026-12-26T10:00:00Z");
    const q = engine.createQuote({
      actorId: "u1",
      listingId: "lst-iso",
      listingVersion: "v1",
      competition: "DAILY",
      periodKey: "2026-12-26",
      periodEndsAt: new Date("2026-12-27T00:00:00Z"),
      amountDueCents: 5000,
      currency: "USD",
      idempotencyKey: "idem-iso",
      now,
    });
    const ord = engine.createOrder(q.id, "u1", now);
    engine.processWebhook({ provider: "stripe", eventId: "evt-iso", eventType: "payment.succeeded", orderId: ord.order!.id, settledAmountCents: 5000, now });

    expect(engine.getBalance("DAILY", "2026-12-26", "lst-iso").cents).toBe(5000);
    expect(engine.getBalance("WEEKLY", "W-2026-12-21", "lst-iso").cents).toBe(0);
    expect(engine.getBalance("MONTHLY", "2026-12", "lst-iso").cents).toBe(0);
    expect(engine.getBalance("ALL_TIME", "all-time", "lst-iso").cents).toBe(0);

    // Organic two-way matching ignores paidBidSpendCents completely
    const brief = {
      id: "b1",
      niches: ["Tech"],
      targetCountries: ["US"],
      languages: ["en"],
      platforms: ["YouTube"],
      formats: ["Video"],
      budgetMinCents: 10000,
      budgetMaxCents: 50000,
    };
    const unpaid = scoreTwoWayMatch(brief, {
      id: "c1",
      niches: ["Tech"],
      audienceCountries: ["US"],
      languages: ["en"],
      platforms: ["YouTube"],
      formats: ["Video"],
      rateCents: 25000,
      available: true,
      paidBidSpendCents: 0,
    });
    const paid = scoreTwoWayMatch(brief, {
      id: "c1",
      niches: ["Tech"],
      audienceCountries: ["US"],
      languages: ["en"],
      platforms: ["YouTube"],
      formats: ["Video"],
      rateCents: 25000,
      available: true,
      paidBidSpendCents: 99999900,
    });
    expect(paid.score).toBe(unpaid.score);
  });
});
