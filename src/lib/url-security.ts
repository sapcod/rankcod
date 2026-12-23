const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^\[::1\]$/,
  /\.local$/i,
  /\.internal$/i,
];

const DEFAULT_BLOCKED_DOMAINS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
];

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  error?: string;
}

/**
 * Validates and normalizes a public listing URL with SSRF, protocol,
 * shortener, and platform official-domain safety checks.
 */
export function validateAndNormalizePublicUrl(
  rawUrl: string,
  options?: {
    expectedDomain?: string | null;
    blockedDomains?: string[];
  }
): UrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: "Invalid URL format." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, error: "Only HTTP and HTTPS URLs are permitted." };
  }

  // Upgrade http to https for normalization when comparing duplicates
  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");

  if (PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname))) {
    return { valid: false, error: "Private or local network URLs are not allowed." };
  }

  const blocked = [...DEFAULT_BLOCKED_DOMAINS, ...(options?.blockedDomains ?? [])].map((d) =>
    d.toLowerCase().replace(/^www\./, "")
  );
  if (blocked.some((d) => hostname === d || hostname.endsWith(`.${d}`))) {
    return { valid: false, error: "Shortened or blocked domains are not permitted." };
  }

  if (options?.expectedDomain && options.expectedDomain.trim().length > 0) {
    const expected = options.expectedDomain.toLowerCase().replace(/^www\./, "");
    const matches = hostname === expected || hostname.endsWith(`.${expected}`);
    if (!matches) {
      return {
        valid: false,
        error: `URL must belong to the official domain (${expected}).`,
      };
    }
  }

  // Strip tracking params and fragments for canonical duplicate detection
  const trackingParams = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "ref"];
  for (const param of trackingParams) {
    parsed.searchParams.delete(param);
  }
  parsed.hash = "";
  const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
  const search = parsed.searchParams.toString();
  const normalizedUrl = `https://${hostname}${pathname}${search ? `?${search}` : ""}`;

  return {
    valid: true,
    normalizedUrl,
    hostname,
  };
}
