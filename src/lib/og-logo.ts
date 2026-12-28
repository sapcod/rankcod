import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

interface CachedOgLogos {
  wordmarkWhiteDataUrl: string | null;
  iconDataUrl: string | null;
}

let cached: CachedOgLogos | null = null;

/**
 * Loads and caches the real Degepe company wordmark (tinted crisp white for dark OG cards)
 * and icon mark from /public as base64 Data URLs for zero-latency ImageResponse rendering.
 */
export async function getOgBrandLogos(): Promise<CachedOgLogos> {
  if (cached) return cached;

  const publicDir = path.join(process.cwd(), "public");
  let wordmarkWhiteDataUrl: string | null = null;
  let iconDataUrl: string | null = null;

  try {
    const logoPath = path.join(publicDir, "degepe-logo-uploaded.png");
    if (fs.existsSync(logoPath)) {
      const buf = fs.readFileSync(logoPath);
      const resized = sharp(buf).resize({ width: 320, withoutEnlargement: true });
      const { data, info } = await resized.raw().ensureAlpha().toBuffer({ resolveWithObject: true });

      // Turn non-transparent pixels crisp pure white while preserving alpha silhouette
      for (let i = 0; i < data.length; i += info.channels) {
        if (data[i + 3] > 0) {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
        }
      }

      const whitePng = await sharp(data, {
        raw: { width: info.width, height: info.height, channels: info.channels },
      })
        .png({ compressionLevel: 8 })
        .toBuffer();

      wordmarkWhiteDataUrl = `data:image/png;base64,${whitePng.toString("base64")}`;
    }
  } catch {
    wordmarkWhiteDataUrl = null;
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

  cached = { wordmarkWhiteDataUrl, iconDataUrl };
  return cached;
}
