import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { requireAdmin } from "@/lib/push-admin-auth";

export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "push");
const SAFE_NAME = /^[a-zA-Z0-9._-]+$/;
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
};

const EXT_BY_MIME: Record<string, string> = {
  "image/webp": ".webp",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

let tableEnsured = false;

async function ensureMediaAssetsTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (tableEnsured) return true;
  try {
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
    tableEnsured = true;
    return true;
  } catch (err) {
    console.error("[PushMedia] Failed to ensure degepe_media_assets table:", err);
    return false;
  }
}

function sniffMime(buf: Buffer): string | null {
  if (buf.length < 4) return null;
  // PDF: %PDF
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
    return "application/pdf";
  }
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return "image/png";
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // GIF
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return "image/gif";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name") || "";
  if (!name || !SAFE_NAME.test(name)) {
    return NextResponse.json({ error: "Invalid file name." }, { status: 400 });
  }
  const ext = path.extname(name).toLowerCase();
  const fallbackMime = MIME_BY_EXT[ext];
  if (!fallbackMime) {
    return NextResponse.json({ error: "Unsupported file format." }, { status: 400 });
  }

  const buildHeaders = (mime: string) => {
    const headers: Record<string, string> = {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    };
    if (mime === "application/pdf") {
      headers["Content-Disposition"] = `inline; filename="${name}"`;
    }
    return headers;
  };

  if (isDatabaseConfigured()) {
    const ok = await ensureMediaAssetsTable();
    if (ok) {
      try {
        const rows = await prisma.$queryRawUnsafe<
          Array<{ mime_type: string; data_base64: string }>
        >(
          `SELECT mime_type, data_base64 FROM \`degepe_media_assets\` WHERE name = ? LIMIT 1`,
          name
        );
        if (rows?.[0]?.data_base64) {
          const data = Buffer.from(rows[0].data_base64, "base64");
          return new NextResponse(data, {
            status: 200,
            headers: buildHeaders(rows[0].mime_type || fallbackMime),
          });
        }
      } catch (err) {
        console.error("[PushMedia] MySQL read error:", err);
      }
    }
  }

  try {
    const data = await fs.readFile(path.join(UPLOAD_DIR, name));
    return new NextResponse(data, {
      status: 200,
      headers: buildHeaders(fallbackMime),
    });
  } catch {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: "Admin access required." }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Please choose an image or PDF file." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ ok: false, error: "Selected file is empty." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, error: "File exceeds maximum 10 MB limit." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedMime = sniffMime(buffer);
    if (!detectedMime || !EXT_BY_MIME[detectedMime]) {
      return NextResponse.json(
        {
          ok: false,
          error: "Only PNG, JPEG, WebP, GIF images and PDF documents are supported.",
        },
        { status: 400 }
      );
    }

    const ext = EXT_BY_MIME[detectedMime];
    const mediaType: "IMAGE" | "PDF" = detectedMime === "application/pdf" ? "PDF" : "IMAGE";
    const fileName = `push-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    const base64 = buffer.toString("base64");

    let savedInDb = false;
    if (isDatabaseConfigured()) {
      const ok = await ensureMediaAssetsTable();
      if (ok) {
        try {
          await prisma.$executeRawUnsafe(
            `INSERT INTO \`degepe_media_assets\` (name, mime_type, data_base64, size_bytes)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               mime_type = VALUES(mime_type),
               data_base64 = VALUES(data_base64),
               size_bytes = VALUES(size_bytes)`,
            fileName,
            detectedMime,
            base64,
            buffer.byteLength
          );
          savedInDb = true;
        } catch (err) {
          console.error("[PushMedia] MySQL write error:", err);
        }
      }
    }

    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
    } catch {
      if (!savedInDb) {
        throw new Error("Could not persist push media to database or disk.");
      }
    }

    return NextResponse.json({
      ok: true,
      url: `/api/v1/media/push?name=${encodeURIComponent(fileName)}`,
      mediaType,
      mimeType: detectedMime,
      fileName: file.name || fileName,
      sizeBytes: buffer.byteLength,
      storage: savedInDb ? "mysql" : "disk",
    });
  } catch (err) {
    console.error("[POST /api/v1/media/push] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to upload media file." },
      { status: 500 }
    );
  }
}
