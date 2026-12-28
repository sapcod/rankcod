import type { CompetitionType } from "@prisma/client";

export type ArenaCompetitionType = "DAILY" | "WEEKLY" | "MONTHLY" | "HALF_YEARLY" | "YEARLY";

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
 * for each of the five independent competitions.
 * Note: Legacy ALL_TIME maps cleanly to YEARLY (no permanent #1 leaderboard).
 */
export function getUtcPeriodBounds(
  type: CompetitionType | ArenaCompetitionType,
  now = new Date()
): CompetitionPeriodBounds {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();
  const resolved: ArenaCompetitionType = type === "ALL_TIME" ? "YEARLY" : type;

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
    case "HALF_YEARLY": {
      const isSecondHalf = month >= 6;
      const startsAt = new Date(Date.UTC(year, isSecondHalf ? 6 : 0, 1, 0, 0, 0, 0));
      const endsAtExclusive = new Date(Date.UTC(isSecondHalf ? year + 1 : year, isSecondHalf ? 0 : 6, 1, 0, 0, 0, 0));
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type: "HALF_YEARLY",
        periodKey: `${year}-H${isSecondHalf ? 2 : 1}`,
        startsAt,
        endsAt,
        endsAtExclusive,
      };
    }
    case "YEARLY": {
      const startsAt = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
      const endsAtExclusive = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0, 0));
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type: "YEARLY",
        periodKey: `Y-${year}`,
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
    normalized === "half-yearly" ||
    normalized === "half_yearly" ||
    normalized === "halfyearly" ||
    normalized === "6-months" ||
    normalized === "6months"
  ) {
    return "HALF_YEARLY";
  }
  if (
    normalized === "yearly" ||
    normalized === "annual" ||
    normalized === "1-year" ||
    normalized === "all-time" ||
    normalized === "all_time" ||
    normalized === "alltime"
  ) {
    return "YEARLY";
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
    case "HALF_YEARLY":
      return "half-yearly";
    case "YEARLY":
    case "ALL_TIME":
      return "yearly";
  }
}
