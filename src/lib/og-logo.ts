import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

export interface OgFontDef {
  name: string;
  data: Buffer;
  weight: 500 | 700 | 800;
  style: "normal";
}

interface CachedOgAssets {
  wordmarkWhite: { dataUrl: string; width: number; height: number } | null;
  wordmarkOrange: { dataUrl: string; width: number; height: number } | null;
  iconDataUrl: string | null;
  fonts: OgFontDef[];
}

let cachedAssets: CachedOgAssets | null = null;
let cachedRawLogoBuf: Buffer | null = null;
const tintedWordmarkCache = new Map<
  string,
  { dataUrl: string; width: number; height: number }
>();

/**
 * Dynamically tints the Degepe wordmark PNG to any RGB color (cached per color+height).
 */
export async function getTintedWordmark(
  rgb: [number, number, number],
  targetHeight = 44
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const key = `${rgb[0]},${rgb[1]},${rgb[2]}_${targetHeight}`;
  const hit = tintedWordmarkCache.get(key);
  if (hit) return hit;

  try {
    if (!cachedRawLogoBuf) {
      const logoPath = path.join(process.cwd(), "public", "degepe-logo-uploaded.png");
      if (!fs.existsSync(logoPath)) return null;
      cachedRawLogoBuf = fs.readFileSync(logoPath);
    }
    const tinted = await tintWordmark(cachedRawLogoBuf, rgb, targetHeight);
    if (tintedWordmarkCache.size > 48) {
      const firstKey = tintedWordmarkCache.keys().next().value;
      if (firstKey) tintedWordmarkCache.delete(firstKey);
    }
    tintedWordmarkCache.set(key, tinted);
    return tinted;
  } catch {
    return null;
  }
}

async function tintWordmark(
  rawBuf: Buffer,
  rgb: [number, number, number],
  targetHeight = 46
): Promise<{ dataUrl: string; width: number; height: number }> {
  // Resize at 2x for crisp rendering, then preserve alpha mask with solid target RGB
  const meta = await sharp(rawBuf).metadata();
  const srcW = meta.width ?? 2000;
  const srcH = meta.height ?? 598;
  const renderH = targetHeight;
  const renderW = Math.max(1, Math.round((renderH * srcW) / srcH));

  const resized = sharp(rawBuf).resize(renderW * 2, renderH * 2, { fit: "contain" });
  const { data, info } = await resized.raw().ensureAlpha().toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] > 0) {
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
    }
  }

  const outPng = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: info.channels },
  })
    .png({ compressionLevel: 8 })
    .toBuffer();

  return {
    dataUrl: `data:image/png;base64,${outPng.toString("base64")}`,
    width: renderW,
    height: renderH,
  };
}

function loadFontFile(filename: string, weight: 500 | 700 | 800): OgFontDef | null {
  try {
    const fp = path.join(process.cwd(), "src", "lib", "og-fonts", filename);
    if (!fs.existsSync(fp)) return null;
    return {
      name: "Inter",
      data: fs.readFileSync(fp),
      weight,
      style: "normal",
    };
  } catch {
    return null;
  }
}

/**
 * Loads & caches the full Degepe wordmark (white + signature #EB5000 orange),
 * icon mark, and bundled Inter 500/700/800 fonts for Satori ImageResponse.
 */
export async function getOgAssets(): Promise<CachedOgAssets> {
  if (cachedAssets) return cachedAssets;

  const publicDir = path.join(process.cwd(), "public");
  let wordmarkWhite: CachedOgAssets["wordmarkWhite"] = null;
  let wordmarkOrange: CachedOgAssets["wordmarkOrange"] = null;
  let iconDataUrl: string | null = null;

  try {
    const logoPath = path.join(publicDir, "degepe-logo-uploaded.png");
    if (fs.existsSync(logoPath)) {
      const rawBuf = fs.readFileSync(logoPath);
      [wordmarkWhite, wordmarkOrange] = await Promise.all([
        tintWordmark(rawBuf, [255, 255, 255], 44),
        tintWordmark(rawBuf, [235, 80, 0], 44),
      ]);
    }
  } catch {
    wordmarkWhite = null;
    wordmarkOrange = null;
  }

  try {
    const iconPath = path.join(publicDir, "icon-192.png");
    if (fs.existsSync(iconPath)) {
      const iconBuf = await sharp(fs.readFileSync(iconPath))
        .resize(96, 96, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png({ compressionLevel: 8 })
        .toBuffer();
      iconDataUrl = `data:image/png;base64,${iconBuf.toString("base64")}`;
    }
  } catch {
    iconDataUrl = null;
  }

  const fonts: OgFontDef[] = [
    loadFontFile("inter-medium.woff", 500),
    loadFontFile("inter-bold.woff", 700),
    loadFontFile("inter-extrabold.woff", 800),
  ].filter((f): f is OgFontDef => f !== null);

  cachedAssets = { wordmarkWhite, wordmarkOrange, iconDataUrl, fonts };
  return cachedAssets;
}

async function loadSafeImageBuffer(rawUrl?: string | null): Promise<Buffer | null> {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    let buf: Buffer | null = null;

    if (trimmed.startsWith("data:image/")) {
      const base64 = trimmed.split(",")[1];
      if (!base64) return null;
      buf = Buffer.from(base64, "base64");
    } else if (trimmed.startsWith("/")) {
      const safeRel = path.normalize(trimmed).replace(/^(\.\.(\/|\\|$))+/, "");
      const localPath = path.join(process.cwd(), "public", safeRel);
      if (fs.existsSync(localPath)) {
        buf = fs.readFileSync(localPath);
      }
    } else if (/^https?:\/\//i.test(trimmed)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(trimmed, {
          signal: controller.signal,
          headers: { "User-Agent": "DegepeOGBot/1.0" },
        });
        if (res.ok) {
          const ct = res.headers.get("content-type") || "";
          if (ct.startsWith("image/") && !ct.includes("svg")) {
            buf = Buffer.from(await res.arrayBuffer());
          }
        }
      } finally {
        clearTimeout(timer);
      }
    }

    if (!buf || buf.length === 0 || buf.length > 8 * 1024 * 1024) return null;
    return buf;
  } catch {
    return null;
  }
}

/**
 * Safely resolves an avatar/image URL (data URL, local /public path, or https:// remote URL)
 * and normalizes it with sharp into a Satori-safe square PNG data URL.
 */
export async function resolveOgImageToDataUrl(
  rawUrl?: string | null,
  sizePx = 196
): Promise<string | null> {
  const buf = await loadSafeImageBuffer(rawUrl);
  if (!buf) return null;
  try {
    const png = await sharp(buf)
      .resize(sizePx, sizePx, { fit: "cover", position: "center" })
      .png({ compressionLevel: 8 })
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Safely resolves a rectangular banner/cover image into a Satori-safe PNG data URL.
 */
export async function resolveOgBannerToDataUrl(
  rawUrl?: string | null,
  width = 1200,
  height = 240,
  blurSigma = 0
): Promise<string | null> {
  const buf = await loadSafeImageBuffer(rawUrl);
  if (!buf) return null;
  try {
    let pipeline = sharp(buf).resize(width, height, { fit: "cover", position: "center" });
    if (blurSigma > 0) {
      pipeline = pipeline.blur(blurSigma);
    }
    const png = await pipeline.png({ compressionLevel: 8 }).toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}
