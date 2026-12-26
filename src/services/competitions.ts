import type { CompetitionType } from "@prisma/client";

export interface CompetitionPeriodBounds {
  type: CompetitionType;
  periodKey: string;
  startsAt: Date;
  endsAt: Date | null;
  /** Half-open exclusive boundary: active iff startsAt <= now < endsAtExclusive */
  endsAtExclusive: Date | null;
}

/**
 * Calculates authoritative half-open UTC boundaries [startsAt, endsAtExclusive)
 * for each of the four independent competitions.
 */
export function getUtcPeriodBounds(type: CompetitionType, now = new Date()): CompetitionPeriodBounds {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();

  switch (type) {
    case "DAILY": {
      const startsAt = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
      const endsAtExclusive = new Date(Date.UTC(year, month, day + 1, 0, 0, 0, 0));
      const endsAt = new Date(endsAtExclusive.getTime() - 1);
      return {
        type,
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
        type,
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
        type,
        periodKey: startsAt.toISOString().slice(0, 7),
        startsAt,
        endsAt,
        endsAtExclusive,
      };
    }
    case "ALL_TIME": {
      return {
        type,
        periodKey: "all-time",
        startsAt: new Date(Date.UTC(2026, 0, 1, 0, 0, 0, 0)),
        endsAt: null,
        endsAtExclusive: null,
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

export function normalizeCompetitionTypeSlug(slug: string): CompetitionType | null {
  const normalized = slug.toLowerCase().trim();
  if (normalized === "daily") return "DAILY";
  if (normalized === "weekly") return "WEEKLY";
  if (normalized === "monthly") return "MONTHLY";
  if (normalized === "all-time" || normalized === "all_time" || normalized === "alltime") {
    return "ALL_TIME";
  }
  return null;
}

export function competitionTypeToSlug(type: CompetitionType): string {
  switch (type) {
    case "DAILY":
      return "daily";
    case "WEEKLY":
      return "weekly";
    case "MONTHLY":
      return "monthly";
    case "ALL_TIME":
      return "all-time";
  }
}
