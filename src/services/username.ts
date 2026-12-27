export const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "login",
  "logout",
  "register",
  "signup",
  "signin",
  "dashboard",
  "account",
  "settings",
  "profile",
  "bio",
  "creator",
  "creators",
  "brand",
  "brands",
  "agency",
  "agencies",
  "pricing",
  "plans",
  "promote",
  "checkout",
  "payment",
  "payments",
  "battles",
  "leaderboard",
  "categories",
  "platforms",
  "marketplace",
  "collaborations",
  "trending",
  "winners",
  "awards",
  "support",
  "contact",
  "help",
  "faq",
  "terms",
  "privacy",
  "security",
  "status",
  "staff",
  "degepe",
  "crestrank",
  "official",
  "root",
  "system",
  "www",
]);

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/[-_.]{2,}/g, "-")
    .replace(/^[-_.]+|[-_.]+$/g, "")
    .slice(0, 30);
}

export function validateUsernameFormat(raw: string): {
  valid: boolean;
  normalized: string;
  reason?: string;
} {
  const normalized = normalizeUsername(raw);
  if (!normalized || normalized.length < 3) {
    return {
      valid: false,
      normalized,
      reason: "Username must be at least 3 characters (letters, numbers, -, _, .).",
    };
  }
  if (normalized.length > 30) {
    return {
      valid: false,
      normalized,
      reason: "Username cannot exceed 30 characters.",
    };
  }
  if (!/^[a-z0-9][a-z0-9._-]*[a-z0-9]$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: "Username must start and end with a letter or number.",
    };
  }
  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      reason: `"${normalized}" is a reserved system username.`,
    };
  }
  return { valid: true, normalized };
}

/**
 * Generates deterministic, readable, guaranteed-unique username suggestions
 * that are not present in `taken` and not reserved.
 */
export function generateUniqueUsernameSuggestions(
  rawBase: string,
  taken: Set<string>,
  count = 3
): string[] {
  const baseClean = normalizeUsername(rawBase) || "creator";
  const base = baseClean.slice(0, 20).replace(/[-_.]+$/g, "") || "creator";
  const lowerTaken = new Set(Array.from(taken, (t) => t.toLowerCase()));

  const candidates = [
    `${base}-hq`,
    `${base}-official`,
    `${base}-live`,
    `${base}-hub`,
    `${base}-pro`,
    `${base}-co`,
    `${base}-media`,
    `${base}-studio`,
    `${base}-1`,
    `${base}-2`,
    `${base}-26`,
    `${base}-99`,
  ];

  const results: string[] = [];
  for (const cand of candidates) {
    if (results.length >= count) break;
    const norm = normalizeUsername(cand);
    if (
      norm.length >= 3 &&
      !RESERVED_USERNAMES.has(norm) &&
      !lowerTaken.has(norm) &&
      !results.includes(norm)
    ) {
      results.push(norm);
    }
  }

  // Fallback with numeric suffixes if all semantic candidates are taken
  let suffix = 101;
  while (results.length < count && suffix < 9999) {
    const norm = normalizeUsername(`${base.slice(0, 22)}-${suffix}`);
    if (!RESERVED_USERNAMES.has(norm) && !lowerTaken.has(norm) && !results.includes(norm)) {
      results.push(norm);
    }
    suffix += 7;
  }

  return results;
}
