import { NextRequest, NextResponse } from "next/server";
import { validateExternalLinkSafety } from "@/services/trust-safety";
import { detectOwnershipTarget } from "@/services/ownership";
import { validateAndNormalizePublicUrl } from "@/lib/url-security";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { GET as getWebsiteIcon } from "@/app/api/v1/website/icon/route";

async function cacheRemoteAvatarInMysql(
  remoteUrl: string,
  safePrefix: string
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  const check = validateAndNormalizePublicUrl(remoteUrl, { requireHttps: true });
  if (!check.valid) return null;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(remoteUrl, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "User-Agent": "DegepeBot/1.0 (+https://www.degepe.com)" },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const rawMime = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const mime =
      rawMime === "image/png"
        ? "image/png"
        : rawMime === "image/webp"
          ? "image/webp"
          : rawMime === "image/jpeg" || rawMime === "image/jpg"
            ? "image/jpeg"
            : null;
    if (!mime) return null;

    const ext = mime === "image/png" ? ".png" : mime === "image/webp" ? ".webp" : ".jpg";
    const arr = await res.arrayBuffer();
    if (arr.byteLength === 0 || arr.byteLength > 512 * 1024) return null;
    const base64 = Buffer.from(arr).toString("base64");

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_media_assets\` (
        \`name\` VARCHAR(160) NOT NULL,
        \`mime_type\` VARCHAR(64) NOT NULL,
        \`data_base64\` LONGTEXT NOT NULL,
        \`size_bytes\` INTEGER NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`name\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    const fileName = `${safePrefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)}${ext}`;
    await prisma.$executeRawUnsafe(
      `INSERT INTO \`degepe_media_assets\` (name, mime_type, data_base64, size_bytes)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         mime_type = VALUES(mime_type),
         data_base64 = VALUES(data_base64),
         size_bytes = VALUES(size_bytes)`,
      fileName,
      mime,
      base64,
      arr.byteLength
    );

    return `/api/v1/media/banner?name=${encodeURIComponent(fileName)}`;
  } catch {
    return null;
  }
}

async function fetchInstagramAvatarUrl(rawUrl: string): Promise<{ url: string; handle: string } | null> {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const handle = (parts[0] ?? "").replace(/^@/, "");
    if (!handle || ["p", "reel", "reels", "stories", "explore", "accounts"].includes(handle.toLowerCase())) {
      return null;
    }

    const targets: Array<{ url: string; ua: string }> = [
      {
        url: `https://www.instagram.com/${encodeURIComponent(handle)}/embed/`,
        ua: "Mozilla/5.0 (compatible; DegepeBot/1.0; +https://www.degepe.com)",
      },
      {
        url: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
        ua: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      },
      {
        url: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
        ua: "Twitterbot/1.0",
      },
    ];

    for (const target of targets) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6000);
        const res = await fetch(target.url, {
          signal: ctrl.signal,
          redirect: "follow",
          headers: {
            "User-Agent": target.ua,
            Accept: "text/html,application/xhtml+xml",
            "Accept-Language": "en-US,en;q=0.9",
          },
          cache: "no-store",
        });
        clearTimeout(timer);
        if (!res.ok) continue;

        const html = (await res.text()).slice(0, 600_000);

        // 1. JSON profile_pic_url from /embed/
        const picMatch = html.match(/profile_pic_url\\?":\\?"(https:[^"\\]*(?:\\.[^"\\]*)*)/i);
        if (picMatch?.[1]) {
          const decoded = picMatch[1]
            .replace(/\\\\\//g, "/")
            .replace(/\\\//g, "/")
            .replace(/\\u0025/gi, "%")
            .replace(/\\u0026/gi, "&")
            .replace(/&amp;/gi, "&")
            .trim();
          if (/^https:\/\//i.test(decoded) && !isGenericOgImage(decoded)) {
            return { url: decoded, handle };
          }
        }

        // 2. og:image meta tag
        const ogMatch =
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
        if (ogMatch?.[1]) {
          const decoded = ogMatch[1].trim().replaceAll("&amp;", "&");
          if (/^https:\/\//i.test(decoded) && !isGenericOgImage(decoded)) {
            return { url: decoded, handle };
          }
        }
      } catch {
        // try next target
      }
    }
  } catch {
    return null;
  }
  return null;
}

function buildDirectAvatarUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    const first = (parts[0] ?? "").replace(/^@/, "");

    if (
      host === "github.com" &&
      first &&
      !["orgs", "topics", "explore", "features", "settings"].includes(first.toLowerCase())
    ) {
      return `https://github.com/${encodeURIComponent(first)}.png?size=160`;
    }
  } catch {
    return null;
  }
  return null;
}

function buildUnavatarFallback(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    const first = (parts[0] ?? "").replace(/^@/, "");
    const second = (parts[1] ?? "").replace(/^@/, "");

    if (host.includes("instagram.com") && first) {
      return `https://unavatar.io/instagram/${encodeURIComponent(first)}`;
    }
    if ((host.includes("x.com") || host.includes("twitter.com")) && first) {
      return `https://unavatar.io/twitter/${encodeURIComponent(first)}`;
    }
    if (host.includes("github.com") && first) {
      return `https://unavatar.io/github/${encodeURIComponent(first)}`;
    }
    if (host.includes("youtube.com")) {
      const ytHandle =
        ["c", "channel", "user"].includes(first.toLowerCase()) && second ? second : first;
      if (ytHandle) return `https://unavatar.io/youtube/${encodeURIComponent(ytHandle)}`;
    }
    if (host.includes("tiktok.com") && first) {
      return `https://unavatar.io/tiktok/${encodeURIComponent(first)}`;
    }
    if (host.includes("twitch.tv") && first) {
      return `https://unavatar.io/twitch/${encodeURIComponent(first)}`;
    }
    if (host === "t.me" && first) {
      return `https://unavatar.io/telegram/${encodeURIComponent(first)}`;
    }
    if (host.includes("reddit.com") && ["u", "user"].includes(first.toLowerCase()) && second) {
      return `https://unavatar.io/reddit/${encodeURIComponent(second)}`;
    }
    if (host.includes("linkedin.com") && first.toLowerCase() === "in" && second) {
      return `https://unavatar.io/linkedin/${encodeURIComponent(second)}`;
    }
    if (host.includes("substack.com") && host !== "substack.com") {
      return `https://unavatar.io/${encodeURIComponent(host)}`;
    }
    if (host) {
      return `https://unavatar.io/${encodeURIComponent(host)}`;
    }
  } catch {
    return null;
  }
  return null;
}

function isGenericOgImage(imageUrl: string): boolean {
  const lower = imageUrl.toLowerCase();
  return (
    lower.includes("static.cdninstagram.com/rsrc.php") ||
    lower.includes("abs.twimg.com/responsive-web") ||
    lower.includes("opengraph.githubassets.com") ||
    lower.includes("abs.twimg.com/favicons") ||
    lower.includes("youtube.com/img/desktop/yt_1200")
  );
}

async function verifyImageUrl(imageUrl: string): Promise<boolean> {
  if (!imageUrl || imageUrl.includes("example.com")) return false;
  const check = validateAndNormalizePublicUrl(imageUrl, { requireHttps: true });
  if (!check.valid) return false;

  for (const method of ["HEAD", "GET"] as const) {
    try {
      const checkCtrl = new AbortController();
      const checkTimer = setTimeout(() => checkCtrl.abort(), 5000);
      const checkRes = await fetch(imageUrl, {
        method,
        signal: checkCtrl.signal,
        redirect: "follow",
        headers: method === "GET" ? { Range: "bytes=0-1024" } : undefined,
      });
      clearTimeout(checkTimer);
      if (checkRes.status === 405 && method === "HEAD") continue;
      const ct = checkRes.headers.get("content-type") ?? "";
      return checkRes.ok && ct.startsWith("image/");
    } catch {
      return false;
    }
  }
  return false;
}

async function fetchXAvatarUrl(rawUrl: string): Promise<string | null> {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const handle = (parts[0] ?? "").replace(/^@/, "");
    if (!handle || ["home", "explore", "i", "search", "settings"].includes(handle.toLowerCase())) {
      return null;
    }
    for (const endpoint of [
      `https://api.fxtwitter.com/${encodeURIComponent(handle)}`,
      `https://api.vxtwitter.com/${encodeURIComponent(handle)}`,
    ]) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4500);
        const res = await fetch(endpoint, {
          signal: ctrl.signal,
          headers: { Accept: "application/json", "User-Agent": "DegepeBot/1.0 (+https://www.degepe.com)" },
          cache: "no-store",
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const json = (await res.json()) as {
          user?: { avatar_url?: string };
          profile_image_url?: string;
        };
        const avatar = json?.user?.avatar_url || json?.profile_image_url;
        if (avatar && /^https:\/\//i.test(avatar) && !isGenericOgImage(avatar)) {
          return avatar.replace("_normal.", "_400x400.");
        }
      } catch {
        // try next
      }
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

  // For custom websites, automatically fetch favicon first and fall back to logo
  const detected = detectOwnershipTarget(safety.normalizedUrl);
  if (detected.targetType === "WEBSITE") {
    const iconReq = new NextRequest(
      `${req.nextUrl.origin}/api/v1/website/icon?url=${encodeURIComponent(safety.normalizedUrl)}`
    );
    const iconRes = await getWebsiteIcon(iconReq);
    if (iconRes.ok) {
      const iconData = (await iconRes.json()) as {
        ok?: boolean;
        iconUrl?: string;
        kind?: "favicon" | "logo";
        source?: string;
      };
      if (iconData?.ok && iconData.iconUrl) {
        return NextResponse.json(
          {
            ok: true,
            avatarUrl: iconData.iconUrl,
            kind: iconData.kind ?? "favicon",
            source: iconData.source ?? "website-icon",
          },
          { headers: { "Cache-Control": "public, max-age=3600" } }
        );
      }
    }
    return NextResponse.json({ ok: false });
  }

  // 1. Official fast direct avatar endpoint (e.g. GitHub .png)
  const direct = buildDirectAvatarUrl(safety.normalizedUrl);
  if (direct && (await verifyImageUrl(direct))) {
    return NextResponse.json(
      { ok: true, avatarUrl: direct, source: "direct" },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  }

  // 1b. X / Twitter public preview JSON avatar
  if (detected.platform === "X") {
    const xAvatar = await fetchXAvatarUrl(safety.normalizedUrl);
    if (xAvatar && (await verifyImageUrl(xAvatar))) {
      return NextResponse.json(
        { ok: true, avatarUrl: xAvatar, source: "x-public" },
        { headers: { "Cache-Control": "public, max-age=3600" } }
      );
    }
  }

  // 1c. Instagram multi-source avatar (embed profile_pic_url + crawler og:image) cached in MySQL
  if (detected.platform === "Instagram") {
    const ig = await fetchInstagramAvatarUrl(safety.normalizedUrl);
    if (ig?.url) {
      const cachedUrl = await cacheRemoteAvatarInMysql(ig.url, `ig-${ig.handle.toLowerCase()}`);
      return NextResponse.json(
        {
          ok: true,
          avatarUrl: cachedUrl ?? ig.url,
          source: cachedUrl ? "instagram-cached" : "instagram-public",
        },
        { headers: { "Cache-Control": "public, max-age=3600" } }
      );
    }
  }

  // 2. OpenGraph / Twitter image from the profile page (SSRF-safe check)
  const urlCheck = validateAndNormalizePublicUrl(safety.normalizedUrl, {
    requireHttps: true,
    preserveWww: true,
  });
  if (urlCheck.valid && urlCheck.normalizedUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(urlCheck.normalizedUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            detected.platform === "Instagram"
              ? "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"
              : "DegepeBot/1.0 (+https://www.degepe.com)",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "follow",
      });
      clearTimeout(timer);

      if (res.ok) {
        const html = (await res.text()).slice(0, 180_000);
        const ogMatch =
          html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
          html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ??
          html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);

        const imageUrl = ogMatch?.[1]?.trim().replaceAll("&amp;", "&");
        if (imageUrl && /^https:\/\//i.test(imageUrl) && !isGenericOgImage(imageUrl)) {
          return NextResponse.json(
            { ok: true, avatarUrl: imageUrl, source: "og:image" },
            { headers: { "Cache-Control": "public, max-age=3600" } }
          );
        }
      }
    } catch {
      // Fall through to unavatar fallback
    }
  }

  // 3. Unavatar fallback verified as real image/*
  const fallback = buildUnavatarFallback(safety.normalizedUrl);
  if (fallback && (await verifyImageUrl(fallback))) {
    return NextResponse.json(
      { ok: true, avatarUrl: fallback, source: "unavatar" },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  }

  return NextResponse.json({ ok: false });
}
