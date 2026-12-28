import { describe, it, expect } from "vitest";
import { getUtcPeriodBounds, normalizeCompetitionTypeSlug } from "@/services/competitions";

describe("Independent UTC Competition Boundaries", () => {
  it("computes Daily UTC boundaries (00:00:00 to 23:59:59.999Z)", () => {
    const now = new Date("2026-12-23T14:35:00.000Z");
    const b = getUtcPeriodBounds("DAILY", now);
    expect(b.periodKey).toBe("2026-12-23");
    expect(b.startsAt.toISOString()).toBe("2026-12-23T00:00:00.000Z");
    expect(b.endsAt?.toISOString()).toBe("2026-12-23T23:59:59.999Z");
  });

  it("computes Weekly UTC boundaries (Monday to Sunday)", () => {
    // 2026-12-23 is a Wednesday
    const now = new Date("2026-12-23T12:00:00.000Z");
    const b = getUtcPeriodBounds("WEEKLY", now);
    expect(b.startsAt.toISOString()).toBe("2026-12-21T00:00:00.000Z");
    expect(b.endsAt?.toISOString()).toBe("2026-12-27T23:59:59.999Z");
    expect(b.periodKey).toBe("W-2026-12-21");
  });

  it("computes Weekly UTC boundaries correctly when today is Sunday", () => {
    const sunday = new Date("2026-12-27T23:00:00.000Z");
    const b = getUtcPeriodBounds("WEEKLY", sunday);
    expect(b.startsAt.toISOString()).toBe("2026-12-21T00:00:00.000Z");
    expect(b.endsAt?.toISOString()).toBe("2026-12-27T23:59:59.999Z");
  });

  it("computes Monthly UTC boundaries including leap-year February", () => {
    const feb2028 = new Date("2028-02-15T08:00:00.000Z");
    const b = getUtcPeriodBounds("MONTHLY", feb2028);
    expect(b.periodKey).toBe("2028-02");
    expect(b.startsAt.toISOString()).toBe("2028-02-01T00:00:00.000Z");
    expect(b.endsAt?.toISOString()).toBe("2028-02-29T23:59:59.999Z");
  });

  it("maps legacy ALL_TIME, YEARLY, and HALF_YEARLY to QUARTERLY (3 Months bounded cycle)", () => {
    const b = getUtcPeriodBounds("ALL_TIME", new Date("2026-06-15T12:00:00.000Z"));
    expect(b.type).toBe("QUARTERLY");
    expect(b.periodKey).toBe("2026-Q2");
    expect(b.endsAt).not.toBeNull();

    const y = getUtcPeriodBounds("YEARLY", new Date("2026-10-15T12:00:00.000Z"));
    expect(y.type).toBe("QUARTERLY");
    expect(y.periodKey).toBe("2026-Q4");
  });

  it("calculates 3 Months (QUARTERLY) UTC bounds (Q1..Q4)", () => {
    const q1 = getUtcPeriodBounds("QUARTERLY", new Date("2026-02-10T00:00:00.000Z"));
    expect(q1.periodKey).toBe("2026-Q1");
    expect(q1.startsAt.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(q1.endsAtExclusive?.toISOString()).toBe("2026-04-01T00:00:00.000Z");

    const q4 = getUtcPeriodBounds("QUARTERLY", new Date("2026-12-10T00:00:00.000Z"));
    expect(q4.periodKey).toBe("2026-Q4");
    expect(q4.startsAt.toISOString()).toBe("2026-10-01T00:00:00.000Z");
    expect(q4.endsAtExclusive?.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("normalizes competition slugs safely", () => {
    expect(normalizeCompetitionTypeSlug("3-months")).toBe("QUARTERLY");
    expect(normalizeCompetitionTypeSlug("quarterly")).toBe("QUARTERLY");
    expect(normalizeCompetitionTypeSlug("all-time")).toBe("QUARTERLY");
    expect(normalizeCompetitionTypeSlug("ALL_TIME")).toBe("QUARTERLY");
    expect(normalizeCompetitionTypeSlug("yearly")).toBe("QUARTERLY");
    expect(normalizeCompetitionTypeSlug("half-yearly")).toBe("QUARTERLY");
    expect(normalizeCompetitionTypeSlug("daily")).toBe("DAILY");
    expect(normalizeCompetitionTypeSlug("invalid")).toBeNull();
  });
});
