/**
 * Degepe Trust & Safety + Anti-Spam Risk Scoring Engine
 * Layered protection: rate limits, disposable email risk checks,
 * URL obfuscation/credential/SSRF screening, duplicate detection,
 * and proportionate risk actions with human review for severe penalties.
 */

export interface RateLimitRule {
  action: string;
  limit: number;
  windowLabel: string;
  windowSeconds: number;
}

export const DEFAULT_RATE_LIMITS: RateLimitRule[] = [
  { action: "Login attempts", limit: 5, windowLabel: "15 minutes", windowSeconds: 900 },
  { action: "Registration attempts", limit: 3, windowLabel: "1 hour", windowSeconds: 3600 },
  { action: "Verification resend", limit: 3, windowLabel: "1 hour", windowSeconds: 3600 },
  { action: "Password reset requests", limit: 3, windowLabel: "1 hour", windowSeconds: 3600 },
  { action: "Creator submissions", limit: 5, windowLabel: "24 hours", windowSeconds: 86400 },
  { action: "Battle challenges", limit: 10, windowLabel: "24 hours", windowSeconds: 86400 },
  { action: "Public nominations", limit: 5, windowLabel: "24 hours", windowSeconds: 86400 },
  { action: "Follow actions", limit: 30, windowLabel: "1 hour", windowSeconds: 3600 },
  { action: "Profile reports", limit: 10, windowLabel: "24 hours", windowSeconds: 86400 },
  { action: "Image uploads", limit: 20, windowLabel: "1 hour", windowSeconds: 3600 },
];

export const DISPOSABLE_EMAIL_DOMAINS = [
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "10minutemail.com",
  "yopmail.com",
  "trashmail.com",
  "throwaway.email",
  "sharklasers.com",
  "getnada.com",
];

export const DEFAULT_BLOCKED_URL_DOMAINS = [
  "bit.ly",
  "tinyurl.com",
  "goo.gl",
  "rb.gy",
  "is.gd",
  "grabify.link",
  "iplogger.org",
];

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RiskAction =
  | "ALLOW"
  | "REQUEST_VERIFICATION"
  | "RATE_LIMIT"
  | "HOLD_FOR_REVIEW"
  | "RESTRICT_ACTIONS"
  | "SUSPEND_PENDING_REVIEW";

export interface RiskEvaluationInput {
  accountAgeHours: number;
  emailVerified: boolean;
  isDisposableEmail?: boolean;
  recentSubmissions24h: number;
  hasSuspiciousUrl?: boolean;
  isDuplicateListing?: boolean;
  priorConfirmedViolations: number;
  abnormalClickOrVoteRate?: boolean;
  failedVerificationAttempts?: number;
}

export interface RiskEvaluationResult {
  score: number; // 0-100
  level: RiskLevel;
  action: RiskAction;
  reasons: string[];
}

export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return DISPOSABLE_EMAIL_DOMAINS.includes(domain);
}

/**
 * Validates external URL safety for creator profiles, Bio links, and ad banners.
 * Rejects javascript:, data:, embedded credentials, private IPs, and blocklisted domains.
 */
export function validateExternalLinkSafety(
  rawUrl: string,
  extraBlockedDomains: string[] = []
): { safe: boolean; reason?: string; normalizedUrl?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { safe: false, reason: "URL is required." };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { safe: false, reason: "Enter a valid full URL including https://" };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { safe: false, reason: "Only http:// and https:// links are allowed." };
  }
  if (parsed.username || parsed.password) {
    return { safe: false, reason: "URLs containing embedded credentials are blocked." };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (
    host === "localhost" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return { safe: false, reason: "Private or local network URLs are forbidden." };
  }

  const allBlocked = [...DEFAULT_BLOCKED_URL_DOMAINS, ...extraBlockedDomains].map((d) =>
    d.toLowerCase().trim().replace(/^www\./, "")
  );
  if (allBlocked.some((b) => b && (host === b || host.endsWith(`.${b}`)))) {
    return { safe: false, reason: `Domain "${host}" is blocked by Trust & Safety policy.` };
  }

  return { safe: true, normalizedUrl: parsed.toString() };
}

/**
 * Proportionate spam risk scorer (0–100).
 * Never issues opaque permanent bans automatically — severe scores hold for human review.
 */
export function evaluateSpamRisk(input: RiskEvaluationInput): RiskEvaluationResult {
  let score = 0;
  const reasons: string[] = [];

  if (!input.emailVerified) {
    score += 18;
    reasons.push("Email address not yet verified");
  }
  if (input.isDisposableEmail) {
    score += 22;
    reasons.push("Disposable email provider detected");
  }
  if (input.accountAgeHours < 24 && input.recentSubmissions24h >= 3) {
    score += 20;
    reasons.push("High submission velocity on a brand-new account");
  }
  if (input.recentSubmissions24h >= 8) {
    score += 18;
    reasons.push("Exceeded normal daily submission rate");
  }
  if (input.hasSuspiciousUrl) {
    score += 35;
    reasons.push("Flagged or obfuscated external URL");
  }
  if (input.isDuplicateListing) {
    score += 25;
    reasons.push("Duplicate profile URL detected");
  }
  if (input.priorConfirmedViolations > 0) {
    const penalty = Math.min(35, input.priorConfirmedViolations * 15);
    score += penalty;
    reasons.push(`${input.priorConfirmedViolations} prior confirmed policy violation(s)`);
  }
  if (input.abnormalClickOrVoteRate) {
    score += 28;
    reasons.push("Abnormal automated voting or click pattern");
  }
  if ((input.failedVerificationAttempts ?? 0) >= 4) {
    score += 15;
    reasons.push("Repeated failed verification attempts");
  }

  const clamped = Math.min(100, score);
  let level: RiskLevel = "LOW";
  let action: RiskAction = "ALLOW";

  if (clamped >= 75) {
    level = "CRITICAL";
    action = "SUSPEND_PENDING_REVIEW";
  } else if (clamped >= 50) {
    level = "HIGH";
    action = "HOLD_FOR_REVIEW";
  } else if (clamped >= 25) {
    level = "MEDIUM";
    action = input.emailVerified ? "RATE_LIMIT" : "REQUEST_VERIFICATION";
  }

  return { score: clamped, level, action, reasons };
}
