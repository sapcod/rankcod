import { describe, it, expect } from "vitest";
import sharp from "sharp";
import {
  BIO_MEDIA_SPECS,
  detectImageFormatFromBytes,
  getDeterministicInitials,
  resolveBioAvatar,
  resolveBioBanner,
  sanitizeUploadFilename,
} from "@/services/media";
import { optimizeUploadedImage, ImageValidationError } from "@/lib/image-optimizer";
import {
  isDisposableEmail,
  validateExternalLinkSafety,
  evaluateSpamRisk,
} from "@/services/trust-safety";

describe("Media Pipeline & Image Security", () => {
  it("detects valid image magic bytes and flags SVG payloads", () => {
    const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpgSig = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const svgPayload = new TextEncoder().encode('<svg onload="alert(1)"><rect/></svg>');
    const fakePng = new TextEncoder().encode("not actually an image file");

    expect(detectImageFormatFromBytes(pngSig)).toBe("png");
    expect(detectImageFormatFromBytes(jpgSig)).toBe("jpeg");
    expect(detectImageFormatFromBytes(svgPayload)).toBe("svg");
    expect(detectImageFormatFromBytes(fakePng)).toBe("unknown");
  });

  it("generates safe deterministic initials and sanitized filenames", () => {
    expect(getDeterministicInitials("Alex Rivera")).toBe("AR");
    expect(getDeterministicInitials("NovaPulse")).toBe("NO");
    expect(sanitizeUploadFilename("AVATAR", "../../evil$1234abcd")).toBe("avatar-e1234abcd.webp");
  });

  it("optimizes a real PNG via Sharp to WebP with resized bounds and thumbnail", async () => {
    const sourcePng = await sharp({
      create: {
        width: 1000,
        height: 400,
        channels: 4,
        background: { r: 37, g: 99, b: 235, alpha: 0.9 },
      },
    })
      .png()
      .toBuffer();

    const result = await optimizeUploadedImage(sourcePng, "LOGO");
    expect(result.outputFormat).toBe("webp");
    expect(result.width).toBeLessThanOrEqual(512);
    expect(result.height).toBeLessThanOrEqual(512);
    expect(result.orientation).toBe("horizontal");
    expect(result.hasAlpha).toBe(true);
    expect(result.dataUrl.startsWith("data:image/webp;base64,")).toBe(true);
    expect(result.thumbnailDataUrl.startsWith("data:image/webp;base64,")).toBe(true);
  });

  it("rejects SVG script uploads with 415", async () => {
    const svgBuf = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    await expect(optimizeUploadedImage(svgBuf, "AVATAR")).rejects.toThrow(ImageValidationError);
  });

  it("rejects empty or oversized files safely", async () => {
    await expect(optimizeUploadedImage(Buffer.alloc(0), "AVATAR")).rejects.toThrow(/empty/i);
    const huge = Buffer.alloc(6 * 1024 * 1024);
    await expect(optimizeUploadedImage(huge, "AVATAR")).rejects.toThrow(/5 MB/i);
  });

  it("defines bio media specs and resolves bio avatar priority cleanly", () => {
    expect(BIO_MEDIA_SPECS.avatar.recommendedWidth).toBe(512);
    expect(BIO_MEDIA_SPECS.avatar.recommendedHeight).toBe(512);
    expect(BIO_MEDIA_SPECS.banner.recommendedWidth).toBe(1500);
    expect(BIO_MEDIA_SPECS.banner.recommendedHeight).toBe(500);

    const media = {
      "creator-demo": { imageType: "PHOTO" as const, src: "/api/v1/media/banner?name=profile.webp" },
      "novapulse-ai": { imageType: "LOGO" as const, src: "/api/v1/media/banner?name=channel.webp" },
    };

    // Synced with profile image by default
    expect(
      resolveBioAvatar(
        { username: "novapulse-ai", useProfileAvatar: true, linkedProfileSlug: "creator-demo" },
        media
      )
    ).toMatchObject({ source: "profile", src: "/api/v1/media/banner?name=profile.webp" });

    // Custom bio pic overrides profile image when useProfileAvatar is false
    expect(
      resolveBioAvatar(
        {
          username: "novapulse-ai",
          avatarUrl: "/api/v1/media/banner?name=custom-bio.webp",
          avatarType: "LOGO",
          useProfileAvatar: false,
          linkedProfileSlug: "creator-demo",
        },
        media
      )
    ).toMatchObject({ source: "bio", imageType: "LOGO", src: "/api/v1/media/banner?name=custom-bio.webp" });

    // Explicit initials override disables profile fallback
    expect(
      resolveBioAvatar(
        {
          username: "novapulse-ai",
          avatarType: "INITIALS",
          useProfileAvatar: false,
          linkedProfileSlug: "creator-demo",
        },
        media
      )
    ).toMatchObject({ source: "initials", imageType: "INITIALS" });

    // Falls back to channel image when no profile image exists
    expect(
      resolveBioAvatar({ username: "novapulse-ai" }, { "novapulse-ai": media["novapulse-ai"] })
    ).toMatchObject({ source: "channel", src: "/api/v1/media/banner?name=channel.webp" });
  });

  it("resolves bio banner priority cleanly including default fallback and explicit clear", () => {
    expect(resolveBioBanner({ username: "novapulse-ai" })).toBe("/banners/novapulse-ai.webp");
    expect(resolveBioBanner({ username: "novapulse-ai", bannerUrl: "" })).toBeUndefined();
    expect(
      resolveBioBanner({ username: "novapulse-ai", bannerUrl: "/api/v1/media/banner?name=custom.webp" })
    ).toBe("/api/v1/media/banner?name=custom.webp");
    expect(
      resolveBioBanner(
        { username: "novapulse-ai", ownerEmail: "creator@degepe.com" },
        {
          "creator-demo": {
            username: "creator-demo",
            ownerEmail: "creator@degepe.com",
            bannerUrl: "/api/v1/media/banner?name=shared.webp",
          },
        }
      )
    ).toBe("/api/v1/media/banner?name=shared.webp");
  });
});

describe("Trust & Safety Anti-Spam Engine", () => {
  it("flags disposable email providers", () => {
    expect(isDisposableEmail("bot@mailinator.com")).toBe(true);
    expect(isDisposableEmail("creator@gmail.com")).toBe(false);
  });

  it("blocks unsafe protocols, credentials, private IPs, and shorteners", () => {
    expect(validateExternalLinkSafety("javascript:alert(1)").safe).toBe(false);
    expect(validateExternalLinkSafety("https://user:pass@example.com").safe).toBe(false);
    expect(validateExternalLinkSafety("http://127.0.0.1/admin").safe).toBe(false);
    expect(validateExternalLinkSafety("https://bit.ly/phish").safe).toBe(false);
    expect(validateExternalLinkSafety("https://youtube.com/@crestrank").safe).toBe(true);
  });

  it("scores spam risk proportionately without banning clean creators", () => {
    const clean = evaluateSpamRisk({
      accountAgeHours: 240,
      emailVerified: true,
      recentSubmissions24h: 1,
      priorConfirmedViolations: 0,
    });
    expect(clean.level).toBe("LOW");
    expect(clean.action).toBe("ALLOW");

    const critical = evaluateSpamRisk({
      accountAgeHours: 2,
      emailVerified: false,
      isDisposableEmail: true,
      recentSubmissions24h: 5,
      hasSuspiciousUrl: true,
      isDuplicateListing: true,
      priorConfirmedViolations: 1,
    });
    expect(critical.level).toBe("CRITICAL");
    expect(critical.action).toBe("SUSPEND_PENDING_REVIEW");
  });
});
