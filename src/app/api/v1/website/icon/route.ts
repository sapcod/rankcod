import { NextRequest, NextResponse } from "next/server";
import { safePublicHttpsFetch, validateAndNormalizePublicUrl } from "@/lib/url-security";

export const dynamic = "force-dynamic";

function resolveAbsoluteUrl(candidate: string | undefined, baseUrl: string): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim().replaceAll("&amp;", "&");
  if (!trimmed || /^data:/i.test(trimmed) || /^javascript:/i.test(trimmed)) return null;
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== "https:" && resolved.protocol !== "http:") return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

function parseLinkIcons(html: string, baseUrl: string): Array<{ url: string; score: number; rel: string }> {
  const icons: Array<{ url: string; score: number; rel: string }> = [];
  const linkRegex = /<link\b[^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(html)) !== null) {
    const tag = match[0];
    const relMatch = tag.match(/\brel=["']([^"']+)["']/i);
    if (!relMatch) continue;
    const rel = relMatch[1].toLowerCase();
    if (
      !rel.includes("icon") &&
      !rel.includes("apple-touch-icon") &&
      !rel.includes("mask-icon")
    ) {
      continue;
    }

    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    const resolved = resolveAbsoluteUrl(hrefMatch?.[1], baseUrl);
    if (!resolved) continue;

    let score = 10;
    if (rel.includes("apple-touch-icon")) score += 30;
    if (rel === "icon" || rel.includes("shortcut icon")) score += 20;
    if (/\.svg(\?|$)/i.test(resolved)) score += 25;
    if (/\.png(\?|$)/i.test(resolved)) score += 15;

    const sizesMatch = tag.match(/\bsizes=["'](\d+)x(\d+)["']/i);
    if (sizesMatch) {
      const size = Math.min(Number(sizesMatch[1]), 512);
      if (size >= 180) score += 28;
      else if (size >= 96) score += 20;
      else if (size >= 48) score += 12;
    }

    icons.push({ url: resolved, score, rel });
  }

  return icons.sort((a, b) => b.score - a.score);
}

function extractLogoFromHtml(html: string, baseUrl: string): string | null {
  // 1. JSON-LD Organization / Brand / WebSite logo
  const jsonLdRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = jsonLdRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(ldMatch[1].trim()) as unknown;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const rec = item as Record<string, unknown>;
        const rawLogo = rec.logo;
        const logoCandidate =
          typeof rawLogo === "string"
            ? rawLogo
            : rawLogo && typeof rawLogo === "object"
              ? String((rawLogo as Record<string, unknown>).url ?? "")
              : "";
        const resolved = resolveAbsoluteUrl(logoCandidate, baseUrl);
        if (resolved) return resolved;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // 2. Header / nav <img> containing "logo" or "brand" in src/alt/class/id
  const imgRegex = /<img\b[^>]*>/gi;
  let imgMatch: RegExpExecArray | null;
  while ((imgMatch = imgRegex.exec(html)) !== null) {
    const tag = imgMatch[0];
    if (!/\b(logo|brand|site-icon)\b/i.test(tag)) continue;
    const srcMatch =
      tag.match(/\bsrc=["']([^"']+)["']/i) ?? tag.match(/\bdata-src=["']([^"']+)["']/i);
    const resolved = resolveAbsoluteUrl(srcMatch?.[1], baseUrl);
    if (resolved) return resolved;
  }

  // 3. OpenGraph / Twitter image fallback
  const ogMatch =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ??
    html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);

  return resolveAbsoluteUrl(ogMatch?.[1], baseUrl);
}

function extractTitle(html: string): string | undefined {
  const titleMatch = html.match(/<title[^>]*>([^<]{1,120})<\/title>/i);
  const title = titleMatch?.[1]?.replace(/\s+/g, " ").trim();
  return title || undefined;
}

async function isReachableImage(url: string): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(url, {
      method: "HEAD",
      signal: ctrl.signal,
      redirect: "follow",
    });
    clearTimeout(timer);
    if (res.status === 405) {
      const ctrl2 = new AbortController();
      const timer2 = setTimeout(() => ctrl2.abort(), 2500);
      const getRes = await fetch(url, {
        method: "GET",
        signal: ctrl2.signal,
        redirect: "follow",
        headers: { Range: "bytes=0-512" },
      });
      clearTimeout(timer2);
      const ct2 = (getRes.headers.get("content-type") ?? "").toLowerCase();
      return getRes.ok && (ct2.startsWith("image/") || ct2.includes("icon"));
    }
    const ct = (res.headers.get("content-type") ?? "").toLowerCase();
    return res.ok && (ct.startsWith("image/") || ct.includes("icon"));
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") ?? "";
  const candidate = rawUrl.trim() && !/^https?:\/\//i.test(rawUrl.trim())
    ? `https://${rawUrl.trim()}`
    : rawUrl.trim();

  const check = validateAndNormalizePublicUrl(candidate, { requireHttps: true });
  if (!check.valid || !check.normalizedUrl || !check.hostname) {
    return NextResponse.json(
      { ok: false, error: check.error ?? "Invalid public website URL." },
      { status: 400 }
    );
  }

  const origin = `https://${check.hostname}`;
  let faviconUrl: string | null = null;
  let logoUrl: string | null = null;
  let siteTitle: string | undefined;
  let source = "none";

  // 1. Fetch HTML safely to discover <link rel="icon"> and site logo
  const page = await safePublicHttpsFetch(check.normalizedUrl, {
    maxRedirects: 3,
    timeoutMs: 4000,
    maxBytes: 250_000,
    userAgent: "DegepeSiteIconBot/1.0 (+https://www.degepe.com)",
  });

  const baseForResolve = page.finalUrl ?? check.normalizedUrl;

  if (page.ok && page.text) {
    siteTitle = extractTitle(page.text);
    const icons = parseLinkIcons(page.text, baseForResolve);
    for (const icon of icons.slice(0, 3)) {
      if (await isReachableImage(icon.url)) {
        faviconUrl = icon.url;
        source = `html:${icon.rel}`;
        break;
      }
    }

    logoUrl = extractLogoFromHtml(page.text, baseForResolve);
    if (logoUrl && !(await isReachableImage(logoUrl))) {
      logoUrl = null;
    }
  }

  // 2. Standard /favicon.ico probe on website origin
  if (!faviconUrl) {
    const icoUrl = `${origin}/favicon.ico`;
    if (await isReachableImage(icoUrl)) {
      faviconUrl = icoUrl;
      source = "origin:/favicon.ico";
    }
  }

  // 3. If no favicon found, prefer site logo automatically!
  if (!faviconUrl && logoUrl) {
    return NextResponse.json(
      {
        ok: true,
        iconUrl: logoUrl,
        faviconUrl: null,
        logoUrl,
        kind: "logo",
        source: "html:logo",
        siteTitle,
        domain: check.hostname,
      },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  }

  // 4. Google S2 / DuckDuckGo favicon fallback when direct HTML fetch is blocked
  if (!faviconUrl) {
    const googleFav = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(check.hostname)}&sz=128`;
    if (await isReachableImage(googleFav)) {
      faviconUrl = googleFav;
      source = "google-s2";
    } else {
      const ddgFav = `https://icons.duckduckgo.com/ip3/${encodeURIComponent(check.hostname)}.ico`;
      if (await isReachableImage(ddgFav)) {
        faviconUrl = ddgFav;
        source = "duckduckgo";
      }
    }
  }

  const chosenUrl = faviconUrl ?? logoUrl;
  if (!chosenUrl) {
    return NextResponse.json({
      ok: false,
      domain: check.hostname,
      siteTitle,
      error: "No favicon or logo could be discovered for this website.",
    });
  }

  return NextResponse.json(
    {
      ok: true,
      iconUrl: chosenUrl,
      faviconUrl,
      logoUrl,
      kind: faviconUrl ? "favicon" : "logo",
      source,
      siteTitle,
      domain: check.hostname,
    },
    { headers: { "Cache-Control": "public, max-age=3600" } }
  );
}
