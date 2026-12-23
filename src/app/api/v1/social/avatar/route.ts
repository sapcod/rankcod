import { NextRequest, NextResponse } from "next/server";
import { validateExternalLinkSafety } from "@/services/trust-safety";

function buildUnavatarFallback(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    const handle = (parts[0] ?? "").replace(/^@/, "");

    if (host.includes("instagram.com") && handle) {
      return `https://unavatar.io/instagram/${encodeURIComponent(handle)}`;
    }
    if ((host.includes("x.com") || host.includes("twitter.com")) && handle) {
      return `https://unavatar.io/twitter/${encodeURIComponent(handle)}`;
    }
    if (host.includes("github.com") && handle) {
      return `https://unavatar.io/github/${encodeURIComponent(handle)}`;
    }
    if (host.includes("youtube.com") && handle) {
      return `https://unavatar.io/youtube/${encodeURIComponent(handle)}`;
    }
    if (host.includes("tiktok.com") && handle) {
      return `https://unavatar.io/tiktok/${encodeURIComponent(handle)}`;
    }
    if (host) {
      return `https://unavatar.io/${encodeURIComponent(host)}`;
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") ?? "";
  const safety = validateExternalLinkSafety(rawUrl);
  if (!safety.safe || !safety.normalizedUrl) {
    return NextResponse.json({ ok: false, error: safety.reason }, { status: 400 });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(safety.normalizedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "DegepeBot/1.0 (+https://www.degepe.com)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    clearTimeout(timer);

    if (res.ok) {
      const html = (await res.text()).slice(0, 120_000);
      const ogMatch =
        html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ??
        html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);

      const imageUrl = ogMatch?.[1]?.trim().replaceAll("&amp;", "&");
      if (imageUrl && /^https?:\/\//i.test(imageUrl) && !imageUrl.includes("static.cdninstagram.com/rsrc.php")) {
        return NextResponse.json(
          { ok: true, avatarUrl: imageUrl, source: "og:image" },
          { headers: { "Cache-Control": "public, max-age=3600" } }
        );
      }
    }
  } catch {
    // Fall through to unavatar fallback
  }

  const fallback = buildUnavatarFallback(safety.normalizedUrl);
  if (fallback && !fallback.includes("example.com")) {
    try {
      const checkCtrl = new AbortController();
      const checkTimer = setTimeout(() => checkCtrl.abort(), 2500);
      const checkRes = await fetch(fallback, {
        method: "HEAD",
        signal: checkCtrl.signal,
        redirect: "follow",
      });
      clearTimeout(checkTimer);
      const ct = checkRes.headers.get("content-type") ?? "";
      if (checkRes.ok && ct.startsWith("image/")) {
        return NextResponse.json(
          { ok: true, avatarUrl: fallback, source: "unavatar" },
          { headers: { "Cache-Control": "public, max-age=3600" } }
        );
      }
    } catch {
      // Skip blocked/unreachable fallback URLs to avoid browser CORB/ORB warnings
    }
  }

  return NextResponse.json({ ok: false });
}
