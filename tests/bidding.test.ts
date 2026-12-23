import { describe, it, expect } from "vitest";
import {
  calculateBidIncrement,
  calculateOvertakeRequirement,
  rankCompetitionEntries,
} from "@/services/bidding";

describe("Bidding Engine", () => {
  it("allows new listing $1.00 (100 cents) initial entry", () => {
    const res = calculateBidIncrement({
      currentBidUsdCents: 0,
      desiredTotalUsdCents: 100,
    });
    expect(res.allowed).toBe(true);
    expect(res.additionalPayableUsdCents).toBe(100);
    expect(res.minimumRequiredTotalUsdCents).toBe(100);
  });

  it("rejects initial entry below $1.00", () => {
    const res = calculateBidIncrement({
      currentBidUsdCents: 0,
      desiredTotalUsdCents: 99,
    });
    expect(res.allowed).toBe(false);
  });

  it("enforces $1.00 minimum increment over own existing bid", () => {
    const bad = calculateBidIncrement({
      currentBidUsdCents: 5000,
      desiredTotalUsdCents: 5050,
    });
    expect(bad.allowed).toBe(false);
    expect(bad.minimumRequiredTotalUsdCents).toBe(5100);

    const good = calculateBidIncrement({
      currentBidUsdCents: 5000,
      desiredTotalUsdCents: 5100,
    });
    expect(good.allowed).toBe(true);
    expect(good.additionalPayableUsdCents).toBe(100);
  });

  it("calculates exact overtake difference (Creator A $100, Creator B $75 -> pays $26)", () => {
    const overtake = calculateOvertakeRequirement(7500, 10000);
    expect(overtake.requiredTotalUsdCents).toBe(10100);
    expect(overtake.additionalPayableUsdCents).toBe(2600);
  });

  it("breaks equal bid ties deterministically by earliest confirmed payment then ID", () => {
    const t1 = new Date("2026-12-23T01:00:00Z");
    const t2 = new Date("2026-12-23T02:00:00Z");
    const ranked = rankCompetitionEntries([
      { id: "c", currentBidUsdCents: 5000, firstConfirmedPaymentAt: t1 },
      { id: "b", currentBidUsdCents: 10000, firstConfirmedPaymentAt: t2 },
      { id: "a", currentBidUsdCents: 10000, firstConfirmedPaymentAt: t1 },
      { id: "d", currentBidUsdCents: 10000, firstConfirmedPaymentAt: t1 },
    ]);

    expect(ranked.map((r) => r.id)).toEqual(["a", "d", "b", "c"]);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2, 3, 4]);
  });
});
