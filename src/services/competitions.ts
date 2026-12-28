import type { CompetitionType } from "@prisma/client";

export type ArenaCompetitionType = "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY";

export interface CompetitionPeriodBounds {
  type: ArenaCompetitionType;
  periodKey: string;
  startsAt: Date;
  endsAt: Date | null;
  /** Half-open exclusive boundary: active iff startsAt <= now < endsAtExclusive */
  endsAtExclusive: Date | null;
}

/**
 * Calculates authoritative half-open UTC boundaries [startsAt, endsAtExclusive)
 * for each of the four independent competitions.
 * Note: Legacy ALL_TIME / YEARLY / HALF_YEARLY map cleanly to QUARTERLY (3 Months).
 */
export function getUtcPeriodBounds(
  type: CompetitionType | ArenaCompetitionType,
  now = new Date()
): CompetitionPeriodBounds {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();
  const resolved: ArenaCompetitionType =
    type === "ALL_TIME" || type === "YEARLY" || type === "HALF_YEARLY" ? "QUARTERLY" : type;

  switch (resolved) {
    case "DAILY": {
      const startsAt = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
      const endsAtExclusive = new Date(Date.UTC(year, month, day + 1, 0, 0, 0, 0));
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type: "DAILY",
        periodKey: startsAt.toISOString().slice(0, 10),
        startsAt,
        endsAt,
        endsAtExclusive,
      };
    }
    case "WEEKLY": {
      const base = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
      const weekday = base.getUTCDay(); // 0 = Sun, 1 = Mon, ...
      const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
      const startsAt = new Date(base);
      startsAt.setUTCDate(base.getUTCDate() + diffToMonday);
      const endsAtExclusive = new Date(startsAt);
      endsAtExclusive.setUTCDate(startsAt.getUTCDate() + 7);
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type: "WEEKLY",
        periodKey: `W-${startsAt.toISOString().slice(0, 10)}`,
        startsAt,
        endsAt,
        endsAtExclusive,
      };
    }
    case "MONTHLY": {
      const startsAt = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
      const endsAtExclusive = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0));
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type: "MONTHLY",
        periodKey: startsAt.toISOString().slice(0, 7),
        startsAt,
        endsAt,
        endsAtExclusive,
      };
    }
    case "QUARTERLY": {
      const quarterIndex = Math.floor(month / 3); // 0..3
      const startMonth = quarterIndex * 3;
      const endMonth = startMonth + 3;
      const startsAt = new Date(Date.UTC(year, startMonth, 1, 0, 0, 0, 0));
      const endsAtExclusive = new Date(
        Date.UTC(endMonth >= 12 ? year + 1 : year, endMonth % 12, 1, 0, 0, 0, 0)
      );
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type: "QUARTERLY",
        periodKey: `${year}-Q${quarterIndex + 1}`,
        startsAt,
        endsAt,
        endsAtExclusive,
      };
    }
  }
}

export function isTimestampInPeriod(bounds: CompetitionPeriodBounds, ts: Date): boolean {
  const t = ts.getTime();
  if (t < bounds.startsAt.getTime()) return false;
  if (bounds.endsAtExclusive && t >= bounds.endsAtExclusive.getTime()) return false;
  return true;
}

export function normalizeCompetitionTypeSlug(slug: string): ArenaCompetitionType | null {
  const normalized = slug.toLowerCase().trim();
  if (normalized === "daily") return "DAILY";
  if (normalized === "weekly") return "WEEKLY";
  if (normalized === "monthly") return "MONTHLY";
  if (
    normalized === "3-months" ||
    normalized === "3_months" ||
    normalized === "3months" ||
    normalized === "quarterly" ||
    normalized === "quarter" ||
    normalized === "half-yearly" ||
    normalized === "half_yearly" ||
    normalized === "halfyearly" ||
    normalized === "6-months" ||
    normalized === "6months" ||
    normalized === "yearly" ||
    normalized === "annual" ||
    normalized === "1-year" ||
    normalized === "all-time" ||
    normalized === "all_time" ||
    normalized === "alltime"
  ) {
    return "QUARTERLY";
  }
  return null;
}

export function competitionTypeToSlug(type: CompetitionType | ArenaCompetitionType): string {
  switch (type) {
    case "DAILY":
      return "daily";
    case "WEEKLY":
      return "weekly";
    case "MONTHLY":
      return "monthly";
    case "QUARTERLY":
    case "HALF_YEARLY":
    case "YEARLY":
    case "ALL_TIME":
      return "3-months";
  }
}
