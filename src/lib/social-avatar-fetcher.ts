import crypto from "crypto";
import { validateExternalLinkSafety } from "@/services/trust-safety";
import { detectOwnershipTarget } from "@/services/ownership";
import { validateAndNormalizePublicUrl } from "@/lib/url-security";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const BOT_UA = "DegepeBot/1.0 (+https://www.degepe.com)";

export interface SocialAvatarFetchResult {
  ok: boolean;
  avatarUrl?: string;
  kind?: "avatar" | "favicon" | "logo";
  source?: string;
  error?: string;
}

function decodeHtmlAndJsonUrl(raw: string): string {
  return raw
    .replace(/\\\\\//g, "/")
    .replace(/\\\//g, "/")
    .replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#x([0-9a-fA-F]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&amp;/gi, "&")
    .trim();
}

function isGenericOgImage(imageUrl: string): boolean {
  const lower = imageUrl.toLowerCase();
  return (
    lower.includes("static.cdninstagram.com/rsrc.php") ||
    lower.includes("abs.twimg.com/responsive-web") ||
    lower.includes("abs.twimg.com/favicons") ||
    lower.includes("opengraph.githubassets.com") ||
    lower.includes("youtube.com/img/desktop/yt_1200") ||
    lower.includes("telegram.org/img/t_logo") ||
    lower.includes("telegram.org/img/t_me") ||
    lower.includes("tiktok.com/favicon") ||
    lower.includes("static.licdn.com/") ||
    lower.includes("redditstatic.com/shreddit/assets/favicon") ||
    lower.includes("ssl.gstatic.com/accounts") ||
    lower.includes("unavatar.io/fallback") ||
    lower.includes("example.com")
  );
}

function extractMetaImage(html: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image:secure_url["']/i,
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+property=["']og:image:url["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']twitter:image:src["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
    /<meta[^>]+itemprop=["']image["'][^>]+content=["']([^"']+)["']/i,
    /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      const decoded = decodeHtmlAndJsonUrl(match[1]);
      if (/^https:\/\//i.test(decoded) && !isGenericOgImage(decoded)) {
        return decoded;
      }
    }
  }
  return null;
}

function makeAvatarPrefix(platform: string, handle: string, fallbackUrl: string): string {
  const p = platform.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "av";
  const h = handle.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 22);
  if (h) return `${p}-${h}`;
  const hash = crypto.createHash("sha256").update(fallbackUrl).digest("hex").slice(0, 12);
  return `${p}-${hash}`;
}

export async function cacheRemoteAvatarInMysql(
  remoteUrl: string,
  safePrefix: string
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  const check = validateAndNormalizePublicUrl(remoteUrl, { requireHttps: true });
  if (!check.valid) return null;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(remoteUrl, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: {
        "User-Agent": BROWSER_UA,
        Accept: "image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5",
      },
      cache: "no-store",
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

    const fileName = `av-${safePrefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36)}${ext}`;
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

async function verifyImageUrl(imageUrl: string): Promise<boolean> {
  if (!imageUrl || isGenericOgImage(imageUrl)) return false;
  const check = validateAndNormalizePublicUrl(imageUrl, { requireHttps: true });
  if (!check.valid) return false;

  // Try HEAD first, then always fall back to ranged GET if HEAD fails, is forbidden, or omits image/* content-type
  for (const method of ["HEAD", "GET"] as const) {
    try {
      const checkCtrl = new AbortController();
      const checkTimer = setTimeout(() => checkCtrl.abort(), 5000);
      const checkRes = await fetch(imageUrl, {
        method,
        signal: checkCtrl.signal,
        redirect: "follow",
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5",
          ...(method === "GET" ? { Range: "bytes=0-2048" } : {}),
        },
        cache: "no-store",
      });
      clearTimeout(checkTimer);
      const ct = (checkRes.headers.get("content-type") ?? "").toLowerCase();
      if ((checkRes.ok || checkRes.status === 206) && ct.startsWith("image/")) {
        return true;
      }
      // If HEAD failed for any reason, retry with GET
      if (method === "HEAD") continue;
      return false;
    } catch {
      if (method === "HEAD") continue;
      return false;
    }
  }
  return false;
}

async function fetchAndCacheOrReturn(
  remoteUrl: string,
  prefix: string,
  source: string,
  preferCache = true
): Promise<SocialAvatarFetchResult | null> {
  if (!remoteUrl || !/^https:\/\//i.test(remoteUrl) || isGenericOgImage(remoteUrl)) {
    return null;
  }
  if (preferCache) {
    const cached = await cacheRemoteAvatarInMysql(remoteUrl, prefix);
    if (cached) {
      return { ok: true, avatarUrl: cached, kind: "avatar", source: `${source}-cached` };
    }
  }
  if (await verifyImageUrl(remoteUrl)) {
    return { ok: true, avatarUrl: remoteUrl, kind: "avatar", source };
  }
  return null;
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
        ua: `Mozilla/5.0 (compatible; ${BOT_UA})`,
      },
      {
        url: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
        ua: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      },
      {
        url: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
        ua: "Twitterbot/1.0",
      },
      {
        url: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
        ua: "WhatsApp/2.23.20.0 A",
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

        const html = (await res.text()).slice(0, 700_000);

        const picMatch =
          html.match(/profile_pic_url_hd\\?":\\?"(https:[^"\\]*(?:\\.[^"\\]*)*)/i) ??
          html.match(/profile_pic_url\\?":\\?"(https:[^"\\]*(?:\\.[^"\\]*)*)/i);
        if (picMatch?.[1]) {
          const decoded = decodeHtmlAndJsonUrl(picMatch[1]);
          if (/^https:\/\//i.test(decoded) && !isGenericOgImage(decoded)) {
            return { url: decoded, handle };
          }
        }

        const metaUrl = extractMetaImage(html);
        if (metaUrl) {
          return { url: metaUrl, handle };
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

async function fetchXAvatarUrl(rawUrl: string): Promise<{ url: string; handle: string } | null> {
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
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const res = await fetch(endpoint, {
          signal: ctrl.signal,
          headers: { Accept: "application/json", "User-Agent": BOT_UA },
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
          return { url: avatar.replace("_normal.", "_400x400."), handle };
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

async function fetchYouTubeAvatarUrl(rawUrl: string): Promise<{ url: string; handle: string } | null> {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const first = (parts[0] ?? "").replace(/^@/, "");
    const second = (parts[1] ?? "").replace(/^@/, "");
    const handle =
      ["c", "channel", "user"].includes(first.toLowerCase()) && second ? second : first;

    for (const ua of [BROWSER_UA, "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"]) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6500);
        const res = await fetch(rawUrl, {
          signal: ctrl.signal,
          redirect: "follow",
          headers: {
            "User-Agent": ua,
            Accept: "text/html,application/xhtml+xml",
            "Accept-Language": "en-US,en;q=0.9",
            Cookie: "CONSENT=YES+1",
          },
          cache: "no-store",
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const html = (await res.text()).slice(0, 750_000);

        const metaUrl = extractMetaImage(html);
        if (metaUrl) {
          return { url: metaUrl, handle: handle || "yt" };
        }

        const thumbMatch = html.match(
          /"avatar"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{\s*"url"\s*:\s*"(https:\/\/[^"]+)"/i
        );
        if (thumbMatch?.[1]) {
          const decoded = decodeHtmlAndJsonUrl(thumbMatch[1]);
          if (/^https:\/\//i.test(decoded) && !isGenericOgImage(decoded)) {
            return { url: decoded, handle: handle || "yt" };
          }
        }
      } catch {
        // try next UA
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchTelegramAvatarUrl(rawUrl: string): Promise<{ url: string; handle: string } | null> {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const handle = (parts[0] ?? "").replace(/^@/, "");
    if (!handle) return null;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`https://t.me/${encodeURIComponent(handle)}`, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: {
        "User-Agent": BROWSER_UA,
        Accept: "text/html,application/xhtml+xml",
      },
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const html = (await res.text()).slice(0, 200_000);
    const photoMatch = html.match(
      /<img[^>]+class=["'][^"']*tgme_page_photo_image[^"']*["'][^>]+src=["']([^"']+)["']/i
    );
    if (photoMatch?.[1]) {
      const decoded = decodeHtmlAndJsonUrl(photoMatch[1]);
      if (/^https:\/\//i.test(decoded) && !isGenericOgImage(decoded)) {
        return { url: decoded, handle };
      }
    }
    const metaUrl = extractMetaImage(html);
    if (metaUrl) return { url: metaUrl, handle };
  } catch {
    return null;
  }
  return null;
}

function buildDirectAvatarUrl(rawUrl: string): { url: string; handle: string } | null {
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
      return { url: `https://github.com/${encodeURIComponent(first)}.png?size=240`, handle: first };
    }
  } catch {
    return null;
  }
  return null;
}

function buildUnavatarFallback(rawUrl: string): { url: string; handle: string; platform: string } | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    const first = (parts[0] ?? "").replace(/^@/, "");
    const second = (parts[1] ?? "").replace(/^@/, "");

    if (host.includes("instagram.com") && first) {
      return {
        url: `https://unavatar.io/instagram/${encodeURIComponent(first)}?fallback=false`,
        handle: first,
        platform: "ig",
      };
    }
    if ((host.includes("x.com") || host.includes("twitter.com")) && first) {
      return {
        url: `https://unavatar.io/twitter/${encodeURIComponent(first)}?fallback=false`,
        handle: first,
        platform: "x",
      };
    }
    if (host.includes("github.com") && first) {
      return {
        url: `https://unavatar.io/github/${encodeURIComponent(first)}?fallback=false`,
        handle: first,
        platform: "gh",
      };
    }
    if (host.includes("youtube.com")) {
      const ytHandle =
        ["c", "channel", "user"].includes(first.toLowerCase()) && second ? second : first;
      if (ytHandle) {
        return {
          url: `https://unavatar.io/youtube/${encodeURIComponent(ytHandle)}?fallback=false`,
          handle: ytHandle,
          platform: "yt",
        };
      }
    }
    if (host.includes("tiktok.com") && first) {
      return {
        url: `https://unavatar.io/tiktok/${encodeURIComponent(first)}?fallback=false`,
        handle: first,
        platform: "tt",
      };
    }
    if (host.includes("twitch.tv") && first) {
      return {
        url: `https://unavatar.io/twitch/${encodeURIComponent(first)}?fallback=false`,
        handle: first,
        platform: "tw",
      };
    }
    if (host === "t.me" && first) {
      return {
        url: `https://unavatar.io/telegram/${encodeURIComponent(first)}?fallback=false`,
        handle: first,
        platform: "tg",
      };
    }
    if (host.includes("reddit.com") && ["u", "user"].includes(first.toLowerCase()) && second) {
      return {
        url: `https://unavatar.io/reddit/${encodeURIComponent(second)}?fallback=false`,
        handle: second,
        platform: "rd",
      };
    }
    if (host.includes("linkedin.com") && first.toLowerCase() === "in" && second) {
      return {
        url: `https://unavatar.io/linkedin/${encodeURIComponent(second)}?fallback=false`,
        handle: second,
        platform: "li",
      };
    }
    if (host.includes("substack.com") && host !== "substack.com") {
      return {
        url: `https://unavatar.io/${encodeURIComponent(host)}?fallback=false`,
        handle: host,
        platform: "ss",
      };
    }
    if (host) {
      return {
        url: `https://unavatar.io/${encodeURIComponent(host)}?fallback=false`,
        handle: host,
        platform: "web",
      };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Fetches and verifies a public social media profile picture.
 * Prefers caching verified images in MySQL so CDN tokens never expire and CORS/CORP never block rendering.
 */
export async function fetchSocialProfileAvatar(rawUrl: string): Promise<SocialAvatarFetchResult> {
  const safety = validateExternalLinkSafety(rawUrl);
  if (!safety.safe || !safety.normalizedUrl) {
    return { ok: false, error: safety.reason ?? "Invalid URL" };
  }

  const normalizedUrl = safety.normalizedUrl;
  const detected = detectOwnershipTarget(normalizedUrl);
  const handleFallback = (detected.handle ?? "").replace(/^@/, "");

  // 1. Official fast direct avatar endpoint (GitHub .png)
  const direct = buildDirectAvatarUrl(normalizedUrl);
  if (direct) {
    const res = await fetchAndCacheOrReturn(
      direct.url,
      makeAvatarPrefix("gh", direct.handle, normalizedUrl),
      "direct",
      false // GitHub avatar URLs are stable and fast without extra DB storage
    );
    if (res) return res;
  }

  // 1b. X / Twitter public preview JSON avatar
  if (detected.platform === "X") {
    const xAv = await fetchXAvatarUrl(normalizedUrl);
    if (xAv) {
      const res = await fetchAndCacheOrReturn(
        xAv.url,
        makeAvatarPrefix("x", xAv.handle, normalizedUrl),
        "x-public",
        true
      );
      if (res) return res;
    }
  }

  // 1c. Instagram multi-source avatar (embed profile_pic_url + crawler og:image) cached in MySQL
  if (detected.platform === "Instagram") {
    const ig = await fetchInstagramAvatarUrl(normalizedUrl);
    if (ig?.url) {
      const cachedUrl = await cacheRemoteAvatarInMysql(
        ig.url,
        makeAvatarPrefix("ig", ig.handle, normalizedUrl)
      );
      return {
        ok: true,
        avatarUrl: cachedUrl ?? ig.url,
        kind: "avatar",
        source: cachedUrl ? "instagram-cached" : "instagram-public",
      };
    }
  }

  // 1d. YouTube channel avatar
  if (detected.platform === "YouTube") {
    const yt = await fetchYouTubeAvatarUrl(normalizedUrl);
    if (yt?.url) {
      const res = await fetchAndCacheOrReturn(
        yt.url,
        makeAvatarPrefix("yt", yt.handle, normalizedUrl),
        "youtube-public",
        true
      );
      if (res) return res;
    }
  }

  // 1e. Telegram channel/user avatar
  if (detected.platform === "Telegram") {
    const tg = await fetchTelegramAvatarUrl(normalizedUrl);
    if (tg?.url) {
      const res = await fetchAndCacheOrReturn(
        tg.url,
        makeAvatarPrefix("tg", tg.handle, normalizedUrl),
        "telegram-public",
        true
      );
      if (res) return res;
    }
  }

  // 2. OpenGraph / Twitter image from the profile page (SSRF-safe check)
  const urlCheck = validateAndNormalizePublicUrl(normalizedUrl, {
    requireHttps: true,
    preserveWww: true,
  });
  if (urlCheck.valid && urlCheck.normalizedUrl) {
    for (const ua of [
      BROWSER_UA,
      "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    ]) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5500);
        const res = await fetch(urlCheck.normalizedUrl, {
          signal: controller.signal,
          headers: {
            "User-Agent": ua,
            Accept: "text/html,application/xhtml+xml",
            "Accept-Language": "en-US,en;q=0.9",
          },
          redirect: "follow",
          cache: "no-store",
        });
        clearTimeout(timer);

        if (res.ok) {
          const html = (await res.text()).slice(0, 600_000);
          const imageUrl = extractMetaImage(html);
          if (imageUrl) {
            const checked = await fetchAndCacheOrReturn(
              imageUrl,
              makeAvatarPrefix(detected.platform, handleFallback, normalizedUrl),
              "og:image",
              true
            );
            if (checked) return checked;
          }
        }
      } catch {
        // try next UA or fall through
      }
    }
  }

  // 3. Unavatar fallback with fallback=false so generic silhouettes are rejected
  const fallback = buildUnavatarFallback(normalizedUrl);
  if (fallback) {
    const res = await fetchAndCacheOrReturn(
      fallback.url,
      makeAvatarPrefix(fallback.platform, fallback.handle, normalizedUrl),
      "unavatar",
      true
    );
    if (res) return res;
  }

  return { ok: false };
}
