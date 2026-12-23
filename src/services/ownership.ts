/**
 * Zero-password Social Profile Ownership Verification & Duplicate URL Lock
 * - Normalizes URLs canonically so tracking params / www. / trailing slashes cannot bypass locks.
 * - Generates short readable Bio Verification Codes (e.g., CR-48291).
 */

const TRACKING_QUERY_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "ref",
  "igsh",
  "igshid",
  "si",
  "feature",
  "fbclid",
  "gclid",
];

export function normalizeSocialUrlForLock(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  for (const param of TRACKING_QUERY_PARAMS) {
    parsed.searchParams.delete(param);
  }
  const pathname = parsed.pathname.replace(/\/+$/, "").toLowerCase();
  const search = parsed.searchParams.toString();

  return `${host}${pathname}${search ? `?${search}` : ""}`;
}

export function generateBioVerificationCode(seed: string): string {
  let h = 2166136261 >>> 0;
  const input = seed.trim().toLowerCase() || "crestrank";
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const num = 10000 + (h % 90000);
  return `CR-${num}`;
}

export function findDuplicateListingByUrl<
  T extends { id: string; displayName: string; publicUrl: string }
>(listings: T[], rawUrl: string, excludeListingId?: string): T | null {
  const lockKey = normalizeSocialUrlForLock(rawUrl);
  if (!lockKey) return null;

  for (const item of listings) {
    if (excludeListingId && item.id === excludeListingId) continue;
    const existingKey = normalizeSocialUrlForLock(item.publicUrl);
    if (existingKey && existingKey === lockKey) {
      return item;
    }
  }
  return null;
}
