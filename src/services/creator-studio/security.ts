import { RESERVED_USERNAMES, normalizeUsername } from "@/services/username";

const STUDIO_EXTRA_RESERVED = new Set([
  "studio",
  "me",
  "purchases",
  "bio",
  "store",
  "shop",
  "order",
  "orders",
  "downloads",
  "webhooks",
  "billing",
  "onboarding",
  "preview",
]);

export function normalizeStudioHandle(raw: string): string {
  return normalizeUsername(raw);
}

export function validateStudioHandle(
  raw: string,
  takenHandles: Set<string>,
  currentHandle?: string
): { valid: boolean; normalized: string; reason?: string } {
  const normalized = normalizeStudioHandle(raw);
  if (normalized.length < 3) {
    return {
      valid: false,
      normalized,
      reason: "Handle must be at least 3 characters (letters, numbers, -, _, .).",
    };
  }
  if (normalized.length > 30) {
    return {
      valid: false,
      normalized,
      reason: "Handle cannot exceed 30 characters.",
    };
  }
  if (RESERVED_USERNAMES.has(normalized) || STUDIO_EXTRA_RESERVED.has(normalized)) {
    return {
      valid: false,
      normalized,
      reason: `"${normalized}" is reserved. Please pick another link name.`,
    };
  }
  const currentNorm = currentHandle ? normalizeStudioHandle(currentHandle) : "";
  if (normalized !== currentNorm && takenHandles.has(normalized)) {
    return {
      valid: false,
      normalized,
      reason: `"degepe.com/bio/${normalized}" is already taken.`,
    };
  }
  return { valid: true, normalized };
}

/**
 * Validates outbound destination URLs safely (blocks javascript:, data:, file:, internal hosts).
 */
export function sanitizeSafeExternalUrl(raw: string): { valid: boolean; url?: string; reason?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, reason: "Enter a valid URL." };
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
    return { valid: true, url: trimmed };
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { valid: false, reason: "URL format is invalid." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, reason: "Only http(s) and mailto links are allowed." };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    host === "::1" ||
    host === "[::1]"
  ) {
    return { valid: false, reason: "Internal or private network URLs are blocked." };
  }
  return { valid: true, url: parsed.toString() };
}

/**
 * Validates creator-pasted payment links so they can accept money with just a link.
 * Supports https:// payment pages (Razorpay, Stripe, PayPal.me, PhonePe, Gumroad, etc.)
 * and upi://pay?... deep links. Blocks javascript:, data:, file:, and internal hosts.
 */
export function sanitizePaymentLinkUrl(raw: string): {
  valid: boolean;
  url?: string;
  kind?: "UPI" | "HTTPS";
  reason?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, reason: "Paste a payment link or UPI URI." };
  if (/^upi:\/\/pay\?/i.test(trimmed)) {
    if (!/[?&]pa=[^&]+/i.test(trimmed)) {
      return { valid: false, reason: "UPI link must include a payee address (pa=name@bank)." };
    }
    return { valid: true, url: trimmed, kind: "UPI" };
  }
  const res = sanitizeSafeExternalUrl(trimmed);
  if (!res.valid || !res.url) return { valid: false, reason: res.reason };
  if (!res.url.startsWith("https://")) {
    return { valid: false, reason: "Payment links must use https:// or upi://pay? for buyer safety." };
  }
  return { valid: true, url: res.url, kind: "HTTPS" };
}

/**
 * Validates file signatures (magic bytes) for digital downloads & media uploads.
 */
export function detectStudioFileSignature(bytes: Uint8Array): {
  type: "pdf" | "zip" | "png" | "jpeg" | "webp" | "mp3" | "mp4" | "svg" | "unknown";
  safe: boolean;
} {
  if (bytes.length < 4) return { type: "unknown", safe: false };
  // PDF: %PDF-
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { type: "pdf", safe: true };
  }
  // ZIP: PK\x03\x04
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return { type: "zip", safe: true };
  }
  // PNG
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { type: "png", safe: true };
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { type: "jpeg", safe: true };
  }
  // WebP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { type: "webp", safe: true };
  }
  // MP3 (ID3 or MPEG frame sync)
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
  ) {
    return { type: "mp3", safe: true };
  }
  // MP4 (ftyp at offset 4)
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return { type: "mp4", safe: true };
  }
  // Block SVG explicitly
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(0, 64)).trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) {
    return { type: "svg", safe: false };
  }
  return { type: "unknown", safe: false };
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, \t, \r) in CSV cells.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  const trimmed = str.replace(/\r?\n/g, " ");
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildSafeContactsCsv(
  rows: Array<{
    name: string;
    email: string;
    source: string;
    tags: string[];
    totalSpent: string;
    ordersCount: number;
    marketingConsent: boolean;
    unsubscribed: boolean;
    createdAt: string;
  }>
): string {
  const header = [
    "Name",
    "Email",
    "Source",
    "Tags",
    "Total Spent",
    "Orders",
    "Marketing Consent",
    "Unsubscribed",
    "Joined",
  ].map(escapeCsvCell).join(",");
  const body = rows.map((r) =>
    [
      r.name,
      r.email,
      r.source,
      r.tags.join("; "),
      r.totalSpent,
      r.ordersCount,
      r.marketingConsent ? "Yes" : "No",
      r.unsubscribed ? "Yes" : "No",
      r.createdAt,
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  return [header, ...body].join("\n");
}
