import dns from "node:dns/promises";
import net from "node:net";

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^\[::1\]$/,
  /^metadata\.google\.internal$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.localhost$/i,
];

const DEFAULT_BLOCKED_DOMAINS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "is.gd",
  "ow.ly",
  "cutt.ly",
  "shorturl.at",
];

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  error?: string;
}

/**
 * Checks whether a resolved IPv4 or IPv6 address belongs to private,
 * loopback, link-local, carrier-grade NAT, multicast, or cloud-metadata ranges.
 */
export function isBlockedIpAddress(ip: string): boolean {
  const normalized = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const kind = net.isIP(normalized);
  if (kind === 0) return true; // Reject unparseable values defensively

  if (kind === 4) {
    const parts = normalized.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true; // current, RFC1918, loopback
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  // IPv6 checks
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fe80:") || normalized.startsWith("fec0:")) return true; // link-local / site-local
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA
  if (normalized.startsWith("ff")) return true; // multicast
  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    if (net.isIP(mapped) === 4) return isBlockedIpAddress(mapped);
    return true;
  }
  return false;
}

/**
 * Validates and normalizes a public listing URL with SSRF, protocol,
 * credential, port, shortener, and platform official-domain safety checks.
 */
export function validateAndNormalizePublicUrl(
  rawUrl: string,
  options?: {
    expectedDomain?: string | null;
    blockedDomains?: string[];
    requireHttps?: boolean;
    preserveWww?: boolean;
  }
): UrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: "Invalid URL format." };
  }

  if (options?.requireHttps ? parsed.protocol !== "https:" : parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      error: options?.requireHttps ? "Only public HTTPS URLs are permitted." : "Only HTTP and HTTPS URLs are permitted.",
    };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: "URLs containing embedded credentials are forbidden." };
  }

  if (parsed.port && parsed.port !== "443" && parsed.port !== "80") {
    return { valid: false, error: "Only standard HTTP/HTTPS ports are permitted." };
  }

  const rawHostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const hostname = options?.preserveWww ? rawHostname : rawHostname.replace(/^www\./, "");

  if (PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname))) {
    return { valid: false, error: "Private or local network URLs are not allowed." };
  }

  if (net.isIP(hostname) !== 0 && isBlockedIpAddress(hostname)) {
    return { valid: false, error: "Private or reserved IP address targets are not allowed." };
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
  const trackingParams = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "ref", "fbclid", "gclid", "igsh", "igshid", "si"];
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

/**
 * Resolves DNS and performs hop-by-hop SSRF-safe public HTTPS fetch.
 * - Rejects credentials, non-HTTPS, private/metadata IPv4/IPv6 targets on EVERY redirect hop.
 * - Sends zero cookies.
 * - Caps redirects, timeout, and response bytes.
 */
export async function safePublicHttpsFetch(
  initialUrl: string,
  options?: {
    maxRedirects?: number;
    timeoutMs?: number;
    maxBytes?: number;
    userAgent?: string;
    dnsLookup?: (hostname: string) => Promise<Array<{ address: string }>>;
  }
): Promise<{ ok: boolean; status?: number; finalUrl?: string; text?: string; error?: string; redirectCount: number }> {
  const maxRedirects = options?.maxRedirects ?? 3;
  const timeoutMs = options?.timeoutMs ?? 4500;
  const maxBytes = options?.maxBytes ?? 200_000;
  const lookup = options?.dnsLookup ?? ((host: string) => dns.lookup(host, { all: true }));

  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const check = validateAndNormalizePublicUrl(currentUrl, { requireHttps: true, preserveWww: true });
    if (!check.valid || !check.normalizedUrl || !check.hostname) {
      return { ok: false, error: check.error ?? "Unsafe URL.", redirectCount: hop };
    }

    try {
      const addresses = await lookup(check.hostname);
      if (!addresses || addresses.length === 0) {
        return { ok: false, error: "DNS resolution returned no addresses.", redirectCount: hop };
      }
      if (addresses.some((a) => isBlockedIpAddress(a.address))) {
        return { ok: false, error: "Destination resolved to a blocked private/reserved IP address.", redirectCount: hop };
      }
    } catch {
      return { ok: false, error: "DNS resolution failed.", redirectCount: hop };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res: Response;
    try {
      res = await fetch(check.normalizedUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": options?.userAgent ?? "DegepeSafetyWorker/1.0 (+https://www.degepe.com)",
          Accept: "text/html,text/plain,application/xhtml+xml,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
        cache: "no-store",
      });
    } catch {
      clearTimeout(timer);
      return { ok: false, error: "Network request failed or timed out.", redirectCount: hop };
    }
    clearTimeout(timer);

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) {
        return { ok: false, error: "Redirect missing Location header.", redirectCount: hop };
      }
      if (hop === maxRedirects) {
        return { ok: false, error: `Exceeded maximum redirect limit (${maxRedirects}).`, redirectCount: hop };
      }
      try {
        currentUrl = new URL(loc, check.normalizedUrl).toString();
      } catch {
        return { ok: false, error: "Invalid redirect target URL.", redirectCount: hop };
      }
      continue;
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        finalUrl: check.normalizedUrl,
        error: `Remote returned HTTP ${res.status}.`,
        redirectCount: hop,
      };
    }

    // Stream-limit response size safely
    const reader = res.body?.getReader();
    let total = 0;
    const chunks: Uint8Array[] = [];
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            chunks.push(value.subarray(0, value.byteLength - (total - maxBytes)));
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
    }
    const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    return {
      ok: true,
      status: res.status,
      finalUrl: check.normalizedUrl,
      text: merged.toString("utf-8"),
      redirectCount: hop,
    };
  }

  return { ok: false, error: "Redirect limit exceeded.", redirectCount: maxRedirects };
}
