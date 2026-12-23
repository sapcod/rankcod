export type CreatorImageType = "PHOTO" | "LOGO" | "SOCIAL_IMAGE" | "INITIALS";
export type BannerFitMode = "SMART_FIT" | "FILL" | "CUSTOM_CROP";
export type MediaPurpose =
  | "AVATAR"
  | "LOGO"
  | "COVER"
  | "BANNER"
  | "BATTLE_ART"
  | "SHARE_OG"
  | "THUMBNAIL";

export interface MediaSizeSpec {
  maxWidth: number;
  maxHeight: number;
  quality: number;
  lossless?: boolean;
  maxInputBytes: number;
}

export const MEDIA_PURPOSE_SPECS: Record<MediaPurpose, MediaSizeSpec> = {
  AVATAR: { maxWidth: 512, maxHeight: 512, quality: 82, maxInputBytes: 5 * 1024 * 1024 },
  LOGO: { maxWidth: 512, maxHeight: 512, quality: 90, maxInputBytes: 5 * 1024 * 1024 },
  COVER: { maxWidth: 1600, maxHeight: 600, quality: 80, maxInputBytes: 10 * 1024 * 1024 },
  BANNER: { maxWidth: 1600, maxHeight: 900, quality: 82, maxInputBytes: 10 * 1024 * 1024 },
  BATTLE_ART: { maxWidth: 1200, maxHeight: 675, quality: 80, maxInputBytes: 10 * 1024 * 1024 },
  SHARE_OG: { maxWidth: 1200, maxHeight: 630, quality: 82, maxInputBytes: 10 * 1024 * 1024 },
  THUMBNAIL: { maxWidth: 320, maxHeight: 320, quality: 75, maxInputBytes: 5 * 1024 * 1024 },
};

export const AVATAR_DISPLAY_SIZES = {
  nav: 40,
  top6: 44,
  category: 48,
  dashboard: 48,
  leaderboard: 56,
  discovery: 88,
  battle: 100,
  bio: 116,
  profile: 136,
} as const;

export const BANNER_RATIO_PRESETS = [
  { id: "2:1", label: "2:1 Wide Card", aspect: "aspect-[2/1]", rec: "1200 × 600 px" },
  { id: "3:1", label: "3:1 Ribbon", aspect: "aspect-[3/1]", rec: "1500 × 500 px" },
  { id: "16:9", label: "16:9 Showcase", aspect: "aspect-video", rec: "1600 × 900 px" },
  { id: "728:90", label: "728×90 Leaderboard", aspect: "aspect-[728/90]", rec: "1456 × 180 px" },
  { id: "970:250", label: "970×250 Billboard", aspect: "aspect-[970/250]", rec: "1940 × 500 px" },
] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export type DetectedImageFormat = "jpeg" | "png" | "webp" | "avif" | "svg" | "unknown";

/**
 * Inspects raw magic bytes (file signature) so spoofed extensions or MIME headers
 * (e.g., an SVG or script renamed to .png) are rejected immediately.
 */
export function detectImageFormatFromBytes(buf: Uint8Array): DetectedImageFormat {
  if (buf.length < 12) return "unknown";

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "png";
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "webp";
  }
  // AVIF / ISO BMFF: ....ftypavif or ....ftypavis
  if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) {
    const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "avif";
    }
  }
  // Detect SVG / XML text payloads so we explicitly reject them
  const head = new TextDecoder("utf-8", { fatal: false })
    .decode(buf.slice(0, Math.min(256, buf.length)))
    .trimStart()
    .toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) {
    return "svg";
  }

  return "unknown";
}

export function getDeterministicInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getDeterministicGradient(seed: string): string {
  const palette = [
    "from-sky-500 to-indigo-600",
    "from-emerald-500 to-teal-600",
    "from-violet-500 to-purple-600",
    "from-rose-500 to-pink-600",
    "from-amber-500 to-orange-600",
    "from-cyan-500 to-blue-600",
    "from-fuchsia-500 to-rose-600",
    "from-slate-600 to-slate-800",
  ];
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return palette[h % palette.length];
}

export function sanitizeUploadFilename(purpose: MediaPurpose, hashHex: string): string {
  const safeHash = hashHex.replace(/[^a-f0-9]/gi, "").slice(0, 16) || "asset";
  return `${purpose.toLowerCase()}-${safeHash}.webp`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
