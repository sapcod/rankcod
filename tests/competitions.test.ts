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

  it("keeps All-Time open-ended with no reset", () => {
    const b = getUtcPeriodBounds("ALL_TIME");
    expect(b.periodKey).toBe("all-time");
    expect(b.endsAt).toBeNull();
  });

  it("normalizes competition slugs safely", () => {
    expect(normalizeCompetitionTypeSlug("all-time")).toBe("ALL_TIME");
    expect(normalizeCompetitionTypeSlug("ALL_TIME")).toBe("ALL_TIME");
    expect(normalizeCompetitionTypeSlug("daily")).toBe("DAILY");
    expect(normalizeCompetitionTypeSlug("invalid")).toBeNull();
  });
});
