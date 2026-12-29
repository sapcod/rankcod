import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns/promises";
import { z } from "zod";
import { safePublicHttpsFetch, validateAndNormalizePublicUrl } from "@/lib/url-security";
import {
  detectOwnershipTarget,
  getVerificationMethodLabel,
  type VerificationMethodId,
} from "@/services/ownership";
import {
  destroyVerificationCode,
  isVerificationCodeDestroyed,
} from "@/lib/verification-store";
import { fetchSocialProfileAvatar } from "@/lib/social-avatar-fetcher";

const VerifySchema = z.object({
  url: z.string().min(4),
  code: z
    .string()
    .transform((s) => s.trim().replace(/[\u2010-\u2015\u2212]/g, "-").toUpperCase())
    .pipe(
      z.string().regex(
        /^(CR|DG)-[A-Z0-9!$%&*+~=?^_@-]{4,24}$/,
        "Invalid verification code format."
      )
    ),
  method: z
    .enum(["AUTO", "DNS_TXT", "META_TAG", "WELL_KNOWN_FILE", "GITHUB_BIO", "BIO_CODE"])
    .optional()
    .default("AUTO"),
});

function normalizeForTokenSearch(raw: string): string {
  return raw
    .replace(/^\uFEFF/, "")
    // Decode JSON unicode escapes commonly used inside <script> blobs (YouTube, IG, X, Next.js)
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    // Decode numeric HTML entities (hex & decimal)
    .replace(/&#x([0-9a-fA-F]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(parseInt(dec, 10)))
    // Normalize dashes
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/&minus;/gi, "-")
    // Decode common named HTML entities
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&plus;/gi, "+")
    .replace(/&equals;/gi, "=")
    .replace(/&quest;/gi, "?")
    .replace(/&excl;/gi, "!")
    .replace(/&percnt;/gi, "%")
    .replace(/&dollar;/gi, "$")
    .replace(/&ast;/gi, "*")
    .replace(/&amp;/gi, "&");
}

function containsExactToken(haystack: string, token: string): boolean {
  const cleanHaystack = normalizeForTokenSearch(haystack);
  const cleanToken = normalizeForTokenSearch(token).trim();
  if (!cleanToken) return false;

  // Strong DG- tokens (3 letters + 3 digits + 3 special chars) have >15B combinations,
  // so exact case-insensitive match is safe even when pasted next to emojis/text without spaces.
  if (/^DG-/i.test(cleanToken) && cleanToken.length >= 10) {
    if (cleanHaystack.toUpperCase().includes(cleanToken.toUpperCase())) {
      return true;
    }
  }

  const escaped = cleanToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(^|[^A-Z0-9])${escaped}([^A-Z0-9]|$)`, "i");
  return re.test(cleanHaystack);
}

function matchesMetaVerificationTag(html: string, code: string): boolean {
  const cleanHtml = normalizeForTokenSearch(html);
  const escaped = normalizeForTokenSearch(code).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const namePattern = `(degepe-site-verification|degepe-verify|crestrank-verify)`;
  const contentPattern = `(?:degepe-site-verification\\s*=\\s*)?${escaped}`;
  const r1 = new RegExp(
    `<meta\\b[^>]*\\b(?:name|property)=["']?${namePattern}["']?[^>]*\\bcontent=["']?\\s*${contentPattern}\\s*["']?[^>]*>`,
    "is"
  );
  const r2 = new RegExp(
    `<meta\\b[^>]*\\bcontent=["']?\\s*${contentPattern}\\s*["']?[^>]*\\b(?:name|property)=["']?${namePattern}["']?[^>]*>`,
    "is"
  );
  if (r1.test(cleanHtml) || r2.test(cleanHtml)) return true;

  // Also match explicit `degepe-site-verification=CODE` embedded in HTML comments/meta/text
  const explicitValueRe = new RegExp(`degepe-site-verification\\s*=\\s*${escaped}`, "i");
  return explicitValueRe.test(cleanHtml);
}

async function resolveTxtViaDoh(name: string): Promise<string[]> {
  const results: string[] = [];
  const endpoints = [
    `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=TXT`,
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=TXT`,
  ];

  for (const endpoint of endpoints) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(endpoint, {
        signal: ctrl.signal,
        headers: { Accept: "application/dns-json" },
        cache: "no-store",
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = (await res.json()) as {
        Answer?: Array<{ type?: number; data?: string }>;
      };
      for (const ans of data.Answer ?? []) {
        if (ans.type === 16 && typeof ans.data === "string") {
          // Strip surrounding quotes and join split TXT chunks like `"part1" "part2"`
          const unquoted = ans.data.replace(/"\s+"/g, "").replace(/^"|"$/g, "").trim();
          if (unquoted) results.push(unquoted);
        }
      }
      if (results.length > 0) return results;
    } catch {
      // Try next DoH resolver
    }
  }
  return results;
}

async function checkDnsTxt(host: string, code: string): Promise<{ ok: boolean; location?: string }> {
  const rootHost = host.replace(/^www\./i, "");
  const uniqueNames = Array.from(
    new Set([
      `_degepe-verify.${rootHost}`,
      rootHost,
      `_degepe-verify.${host}`,
      host,
      `www.${rootHost}`,
    ])
  );
  const codeLower = code.toLowerCase();
  const expectedVariants = [`degepe-site-verification=${codeLower}`, codeLower];

  const matchesValue = (raw: string): boolean => {
    const joined = normalizeForTokenSearch(raw).trim().toLowerCase();
    return (
      expectedVariants.some((v) => joined === v || joined.includes(`degepe-site-verification=${codeLower}`)) ||
      containsExactToken(joined, code)
    );
  };

  for (const name of uniqueNames) {
    // 1. Native Node DNS resolver
    try {
      const records = await dns.resolveTxt(name);
      for (const chunks of records) {
        if (matchesValue(chunks.join(""))) {
          return { ok: true, location: name };
        }
      }
    } catch {
      // NXDOMAIN / no TXT records in local resolver — fall through to DoH
    }

    // 2. Authoritative DNS-over-HTTPS fallback (bypasses stale server/ISP resolver cache)
    const dohRecords = await resolveTxtViaDoh(name);
    for (const val of dohRecords) {
      if (matchesValue(val)) {
        return { ok: true, location: name };
      }
    }
  }
  return { ok: false };
}

async function checkGitHubApi(urlStr: string, code: string): Promise<{ ok: boolean; location?: string; error?: string }> {
  try {
    const u = new URL(urlStr);
    const parts = u.pathname.split("/").filter(Boolean);
    const username = (parts[0] ?? "").replace(/^@/, "");
    if (!username || ["orgs", "topics", "explore", "settings"].includes(username.toLowerCase())) {
      return { ok: false, error: "Could not extract a valid GitHub username from URL." };
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      signal: ctrl.signal,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
      },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false, error: `GitHub API returned HTTP ${res.status}.` };
    }
    const profile = (await res.json()) as { bio?: string | null; blog?: string | null; name?: string | null };
    const haystack = `${profile.bio ?? ""} ${profile.blog ?? ""} ${profile.name ?? ""}`;
    if (containsExactToken(haystack, code)) {
      return { ok: true, location: `github.com/${username} (Official API bio)` };
    }
    return { ok: false };
  } catch {
    return { ok: false, error: "Could not reach GitHub public API." };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { verified: false, error: "Please provide a valid public HTTPS URL and verification code." },
        { status: 400 }
      );
    }

    const rawCandidate = parsed.data.url.trim();
    const candidateUrl = !/^https?:\/\//i.test(rawCandidate) ? `https://${rawCandidate}` : rawCandidate;
    const urlCheck = validateAndNormalizePublicUrl(candidateUrl, {
      requireHttps: true,
      preserveWww: true,
    });
    if (!urlCheck.valid || !urlCheck.normalizedUrl || !urlCheck.hostname) {
      return NextResponse.json(
        { verified: false, error: urlCheck.error ?? "Invalid public HTTPS URL." },
        { status: 400 }
      );
    }

    const detected = detectOwnershipTarget(urlCheck.normalizedUrl);
    const code = parsed.data.code;
    const host = urlCheck.hostname;
    const rootHost = host.replace(/^www\./i, "");
    const requested = parsed.data.method;
    const checkedMethods: VerificationMethodId[] = [];
    const errors: string[] = [];

    // Enforce single-use security: block codes that were already verified and destroyed
    const destroyed = await isVerificationCodeDestroyed(code);
    if (destroyed) {
      return NextResponse.json(
        {
          verified: false,
          codeDestroyed: true,
          targetType: detected.targetType,
          platform: detected.platform,
          host: rootHost,
          reason:
            "This verification code has already been used and permanently destroyed. Click 'New Code' to generate a fresh single-use code.",
        },
        { status: 409 }
      );
    }

    const respondVerified = async (
      method: VerificationMethodId,
      checkedLocation: string,
      finalUrl?: string
    ) => {
      // Immediately destroy the code once verified so it can never be reused
      await destroyVerificationCode({ code, verifiedVia: `${method}:${checkedLocation}` }).catch(() => {});

      // Best-effort: fetch & cache the verified account's profile image right away
      let avatarUrl: string | undefined;
      let avatarKind: string | undefined;
      if (detected.targetType === "SOCIAL") {
        try {
          const av = await Promise.race([
            fetchSocialProfileAvatar(finalUrl ?? urlCheck.normalizedUrl!),
            new Promise<{ ok: false }>((resolve) => setTimeout(() => resolve({ ok: false }), 7000)),
          ]);
          if (av.ok && "avatarUrl" in av && av.avatarUrl) {
            avatarUrl = av.avatarUrl;
            avatarKind = av.kind ?? "avatar";
          }
        } catch {
          // Non-fatal: client will retry via /api/v1/social/avatar
        }
      }

      return NextResponse.json({
        verified: true,
        codeDestroyed: true,
        targetType: detected.targetType,
        platform: detected.platform,
        host: rootHost,
        method,
        methodLabel: getVerificationMethodLabel(method),
        trustLevel: method === "BIO_CODE" ? "MEDIUM" : "HIGH",
        checkedLocation,
        checkedMethods,
        finalUrl: finalUrl ?? urlCheck.normalizedUrl,
        verifiedAt: new Date().toISOString(),
        avatarUrl,
        avatarKind,
        message: `Ownership verified via ${getVerificationMethodLabel(method)}! Your single-use code has been destroyed — you may safely remove it from your bio/site.`,
      });
    };

    // === WEBSITE VERIFICATION (DNS TXT, Meta Tag, Well-Known File) ===
    if (detected.targetType === "WEBSITE" || ["DNS_TXT", "META_TAG", "WELL_KNOWN_FILE"].includes(requested)) {
      if (requested === "AUTO" || requested === "DNS_TXT") {
        checkedMethods.push("DNS_TXT");
        const dnsRes = await checkDnsTxt(host, code);
        if (dnsRes.ok) {
          return respondVerified("DNS_TXT", dnsRes.location ?? `_degepe-verify.${rootHost}`);
        }
      }

      if (requested === "AUTO" || requested === "META_TAG") {
        checkedMethods.push("META_TAG");
        const metaUrls = Array.from(
          new Set([
            urlCheck.normalizedUrl,
            `https://${rootHost}/`,
            `https://www.${rootHost}/`,
          ])
        );
        for (const targetUrl of metaUrls) {
          const pageRes = await safePublicHttpsFetch(targetUrl, {
            maxRedirects: 5,
            timeoutMs: 8000,
            maxBytes: 1_200_000,
            userAgent: "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
          });
          if (pageRes.ok && pageRes.text && matchesMetaVerificationTag(pageRes.text, code)) {
            return respondVerified("META_TAG", `Homepage <head> meta tag on ${rootHost}`, pageRes.finalUrl);
          }
          // Fallback: if site pasted the code directly inside homepage meta description or og:description
          if (
            pageRes.ok &&
            pageRes.text &&
            containsExactToken(pageRes.text, code) &&
            /degepe|crestrank/i.test(pageRes.text)
          ) {
            return respondVerified("META_TAG", `Verified token found on ${targetUrl}`, pageRes.finalUrl);
          }
          if (!pageRes.ok && pageRes.error && targetUrl === metaUrls[0]) {
            errors.push(`Meta check: ${pageRes.error}`);
          }
        }
      }

      if (requested === "AUTO" || requested === "WELL_KNOWN_FILE") {
        checkedMethods.push("WELL_KNOWN_FILE");
        const fileUrls = Array.from(
          new Set([
            `https://${rootHost}/.well-known/degepe-verify.txt`,
            `https://www.${rootHost}/.well-known/degepe-verify.txt`,
            `https://${rootHost}/.well-known/crestrank-verify.txt`,
            `https://${rootHost}/degepe-verify.txt`,
          ])
        );
        for (const fileUrl of fileUrls) {
          const fileRes = await safePublicHttpsFetch(fileUrl, {
            maxRedirects: 4,
            timeoutMs: 6000,
            maxBytes: 8192,
            userAgent: "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
          });
          if (fileRes.ok && fileRes.text && containsExactToken(fileRes.text, code)) {
            return respondVerified("WELL_KNOWN_FILE", fileUrl, fileRes.finalUrl);
          }
        }
      }

      return NextResponse.json({
        verified: false,
        targetType: "WEBSITE",
        platform: "Website",
        host: rootHost,
        checkedMethods,
        reason: `Token ${code} was not detected on ${rootHost} yet (${checkedMethods.join(", ")}).`,
        hints: [
          `For DNS TXT: wait 1–5 minutes for propagation and ensure record name is _degepe-verify (or @) with value degepe-site-verification=${code}.`,
          `For Meta Tag: confirm <meta name="degepe-site-verification" content="${code}" /> is live in <head> (clear CDN/Hostinger cache if enabled).`,
          `For File Upload: check https://${rootHost}/.well-known/degepe-verify.txt opens publicly with HTTP 200 and contains ${code}.`,
          ...errors.slice(0, 1),
        ],
      });
    }

    // === GITHUB OFFICIAL PUBLIC API VERIFICATION ===
    if (detected.platform === "GitHub" || requested === "GITHUB_BIO") {
      checkedMethods.push("GITHUB_BIO");
      const gh = await checkGitHubApi(urlCheck.normalizedUrl, code);
      if (gh.ok) {
        return respondVerified("GITHUB_BIO", gh.location ?? urlCheck.normalizedUrl);
      }
      if (gh.error) errors.push(gh.error);
    }

    // === X / TWITTER PUBLIC BIO CHECK (via public preview JSON + HTML fallback) ===
    if (detected.platform === "X") {
      checkedMethods.push("BIO_CODE");
      const xPathParts = new URL(urlCheck.normalizedUrl).pathname.split("/").filter(Boolean);
      const xHandle = (xPathParts[0] ?? "").replace(/^@/, "");
      if (xHandle && !["home", "explore", "i", "search", "settings"].includes(xHandle.toLowerCase())) {
        const xJsonEndpoints = [
          `https://api.fxtwitter.com/${encodeURIComponent(xHandle)}`,
          `https://api.vxtwitter.com/${encodeURIComponent(xHandle)}`,
        ];
        for (const endpoint of xJsonEndpoints) {
          try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 5000);
            const res = await fetch(endpoint, {
              signal: ctrl.signal,
              headers: {
                Accept: "application/json",
                "User-Agent": "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
              },
              cache: "no-store",
            });
            clearTimeout(timer);
            if (res.status === 404) {
              errors.push(`X handle @${xHandle} returned 404 (not found publicly — verify exact username).`);
              continue;
            }
            if (!res.ok) continue;
            const rawText = await res.text();
            if (containsExactToken(rawText, code)) {
              return await respondVerified("BIO_CODE", `x.com/${xHandle} (public bio)`);
            }
          } catch {
            // Try next public endpoint
          }
        }
      }
    }

    // === INSTAGRAM MULTI-SOURCE PUBLIC CHECK (profile HTML + crawler UA + public /embed/) ===
    if (detected.platform === "Instagram") {
      checkedMethods.push("BIO_CODE");
      const igPathParts = new URL(urlCheck.normalizedUrl).pathname.split("/").filter(Boolean);
      const igHandle = (igPathParts[0] ?? "").replace(/^@/, "");
      const igTargets: Array<{ url: string; ua: string; label: string }> = [
        {
          url: `https://www.instagram.com/${encodeURIComponent(igHandle)}/`,
          ua: "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
          label: `instagram.com/${igHandle}`,
        },
        {
          url: `https://www.instagram.com/${encodeURIComponent(igHandle)}/`,
          ua: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
          label: `instagram.com/${igHandle} (meta preview)`,
        },
        {
          url: `https://www.instagram.com/${encodeURIComponent(igHandle)}/embed/`,
          ua: "Mozilla/5.0 (compatible; DegepeVerifyBot/1.0; +https://www.degepe.com)",
          label: `instagram.com/${igHandle}/embed (public caption/bio)`,
        },
      ];

      let sawRateLimit = false;
      for (const target of igTargets) {
        if (!igHandle) break;
        const igRes = await safePublicHttpsFetch(target.url, {
          maxRedirects: 4,
          timeoutMs: 8000,
          maxBytes: 1_200_000,
          userAgent: target.ua,
        });
        if (igRes.ok && igRes.text && containsExactToken(igRes.text, code)) {
          return respondVerified("BIO_CODE", target.label, igRes.finalUrl);
        }
        if (igRes.status === 429 || igRes.status === 403 || igRes.status === 401) {
          sawRateLimit = true;
        }
        if (!igRes.ok && igRes.error) {
          errors.push(igRes.error);
        }
      }

      if (sawRateLimit) {
        return NextResponse.json({
          verified: false,
          blocked: true,
          targetType: "SOCIAL",
          platform: "Instagram",
          host: rootHost,
          checkedMethods,
          reason: `Instagram is temporarily blocking automated server checks (HTTP 429 rate limit) on @${igHandle}. Your code ${code} may already be in your bio!`,
          hints: [
            `Option 1: Temporarily add ${code} to the caption of any recent public post on @${igHandle} and click Auto-Verify Now (Instagram's public embed shows post captions even when bios are rate-limited).`,
            `Option 2: Keep ${code} in your bio and request Manual Review — our admin team will approve it from a normal browser in seconds.`,
          ],
        });
      }
    }

    // === STANDARD SOCIAL PUBLIC BIO / DESCRIPTION VERIFICATION ===
    if (!checkedMethods.includes("BIO_CODE")) {
      checkedMethods.push("BIO_CODE");
    }
    const fetchResult = await safePublicHttpsFetch(urlCheck.normalizedUrl, {
      maxRedirects: 5,
      timeoutMs: 8000,
      maxBytes: 1_200_000,
      userAgent: "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
    });

    if (fetchResult.ok && fetchResult.text) {
      if (matchesMetaVerificationTag(fetchResult.text, code)) {
        return respondVerified("META_TAG", fetchResult.finalUrl ?? urlCheck.normalizedUrl, fetchResult.finalUrl);
      }
      if (containsExactToken(fetchResult.text, code)) {
        return respondVerified("BIO_CODE", fetchResult.finalUrl ?? urlCheck.normalizedUrl, fetchResult.finalUrl);
      }
    } else if (fetchResult.error) {
      errors.push(fetchResult.error);
    }

    return NextResponse.json({
      verified: false,
      targetType: "SOCIAL",
      platform: detected.platform,
      host: rootHost,
      checkedMethods,
      reason: `Code ${code} was not found on your public ${detected.platform} page yet.`,
      hints: [
        `Ensure your ${detected.platform} profile is Public (not Private).`,
        `Paste ${code} into: ${detected.methods[0]?.whereToPlace ?? "your public bio"}.`,
        errors[0]
          ? `${detected.platform} may restrict automated checks (${errors[0]}). You can request Manual Review anytime.`
          : "Wait 30–60 seconds after saving for the public cache to refresh, then retry.",
      ],
    });
  } catch {
    return NextResponse.json({
      verified: false,
      reason:
        "Could not complete automatic verification right now. Please try again shortly or request Manual Review.",
    });
  }
}
