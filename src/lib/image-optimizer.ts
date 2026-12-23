import crypto from "node:crypto";
import sharp, { type Metadata } from "sharp";
import {
  MEDIA_PURPOSE_SPECS,
  detectImageFormatFromBytes,
  sanitizeUploadFilename,
  type MediaPurpose,
} from "@/services/media";

export const MAX_DECODED_PIXELS = 40_000_000; // 40 MP decompression-bomb guard

export interface OptimizedImageResult {
  filename: string;
  originalBytes: number;
  optimizedBytes: number;
  savedPercent: number;
  originalFormat: string;
  outputFormat: "webp";
  width: number;
  height: number;
  aspectRatio: number;
  orientation: "square" | "horizontal" | "vertical";
  hasAlpha: boolean;
  dataUrl: string; // dev/local preview safe optimized WebP data URL (prod uploads to R2/S3)
  thumbnailDataUrl: string;
  sha256: string;
}

export class ImageValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Server-side automatic image optimization pipeline using Sharp/libvips:
 * - Magic-byte validation (blocks SVG scripts & spoofed extensions)
 * - File size & decompression-bomb pixel limits
 * - Auto EXIF orientation & full EXIF/GPS metadata stripping
 * - Aspect-ratio-preserving resize & transparency preservation for logos
 * - Adaptive WebP encoding + lightweight thumbnail variant
 */
export async function optimizeUploadedImage(
  inputBuffer: Buffer,
  purpose: MediaPurpose
): Promise<OptimizedImageResult> {
  const spec = MEDIA_PURPOSE_SPECS[purpose];

  if (!inputBuffer || inputBuffer.length === 0) {
    throw new ImageValidationError("Uploaded file is empty.");
  }
  if (inputBuffer.length > spec.maxInputBytes) {
    const maxMb = Math.round(spec.maxInputBytes / (1024 * 1024));
    throw new ImageValidationError(
      `File exceeds maximum ${maxMb} MB limit for ${purpose.toLowerCase()} uploads.`,
      413
    );
  }

  const detected = detectImageFormatFromBytes(inputBuffer);
  if (detected === "svg") {
    throw new ImageValidationError(
      "SVG uploads are blocked for security. Upload PNG, WebP, AVIF, or JPEG instead.",
      415
    );
  }
  if (detected === "unknown") {
    throw new ImageValidationError(
      "Unsupported or invalid image format. Allowed formats: JPEG, PNG, WebP, AVIF.",
      415
    );
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(inputBuffer, { limitInputPixels: MAX_DECODED_PIXELS }).metadata();
  } catch {
    throw new ImageValidationError(
      "Malformed or unsafe image file (pixel limit exceeded or corrupted).",
      400
    );
  }

  if (!metadata.width || !metadata.height) {
    throw new ImageValidationError("Unable to read valid image dimensions.", 400);
  }

  // Strip ALL EXIF/GPS/IPTC metadata (default Sharp behavior without .withMetadata())
  const mainPipeline = sharp(inputBuffer, { limitInputPixels: MAX_DECODED_PIXELS })
    .rotate() // apply EXIF orientation safely before stripping
    .resize({
      width: spec.maxWidth,
      height: spec.maxHeight,
      fit: "inside",
      withoutEnlargement: true,
    });

  const isLogo = purpose === "LOGO";
  const hasAlpha = Boolean(metadata.hasAlpha);

  const mainOutput = await mainPipeline
    .webp({
      quality: spec.quality,
      alphaQuality: hasAlpha ? 95 : 80,
      nearLossless: isLogo && hasAlpha,
      effort: 4,
    })
    .toBuffer({ resolveWithObject: true });

  const thumbOutput = await sharp(mainOutput.data)
    .resize({ width: 128, height: 128, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 72, effort: 3 })
    .toBuffer();

  const width = mainOutput.info.width;
  const height = mainOutput.info.height;
  const ratio = Number((width / Math.max(1, height)).toFixed(3));
  const orientation: "square" | "horizontal" | "vertical" =
    ratio > 1.15 ? "horizontal" : ratio < 0.85 ? "vertical" : "square";

  const sha256 = crypto.createHash("sha256").update(mainOutput.data).digest("hex");
  const filename = sanitizeUploadFilename(purpose, sha256);
  const savedPercent = Math.max(
    0,
    Math.round(((inputBuffer.length - mainOutput.data.length) / Math.max(1, inputBuffer.length)) * 100)
  );

  return {
    filename,
    originalBytes: inputBuffer.length,
    optimizedBytes: mainOutput.data.length,
    savedPercent,
    originalFormat: detected,
    outputFormat: "webp",
    width,
    height,
    aspectRatio: ratio,
    orientation,
    hasAlpha,
    dataUrl: `data:image/webp;base64,${mainOutput.data.toString("base64")}`,
    thumbnailDataUrl: `data:image/webp;base64,${thumbOutput.toString("base64")}`,
    sha256,
  };
}
