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

  it("maps legacy ALL_TIME to YEARLY (12-month bounded cycle, never permanent)", () => {
    const b = getUtcPeriodBounds("ALL_TIME", new Date("2026-06-15T12:00:00.000Z"));
    expect(b.type).toBe("YEARLY");
    expect(b.periodKey).toBe("Y-2026");
    expect(b.endsAt).not.toBeNull();
  });

  it("calculates Half-Yearly UTC bounds (H1 and H2)", () => {
    const h1 = getUtcPeriodBounds("HALF_YEARLY", new Date("2026-03-10T00:00:00.000Z"));
    expect(h1.periodKey).toBe("2026-H1");
    expect(h1.startsAt.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    const h2 = getUtcPeriodBounds("HALF_YEARLY", new Date("2026-09-10T00:00:00.000Z"));
    expect(h2.periodKey).toBe("2026-H2");
    expect(h2.startsAt.toISOString()).toBe("2026-07-01T00:00:00.000Z");
  });

  it("normalizes competition slugs safely", () => {
    expect(normalizeCompetitionTypeSlug("all-time")).toBe("YEARLY");
    expect(normalizeCompetitionTypeSlug("ALL_TIME")).toBe("YEARLY");
    expect(normalizeCompetitionTypeSlug("yearly")).toBe("YEARLY");
    expect(normalizeCompetitionTypeSlug("half-yearly")).toBe("HALF_YEARLY");
    expect(normalizeCompetitionTypeSlug("daily")).toBe("DAILY");
    expect(normalizeCompetitionTypeSlug("invalid")).toBeNull();
  });
});
