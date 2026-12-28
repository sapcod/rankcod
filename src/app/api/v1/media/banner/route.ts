import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "banners");
const SAFE_NAME = /^[a-zA-Z0-9._-]+$/;

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

const EXT_BY_MIME: Record<string, string> = {
  "image/webp": ".webp",
  "image/png": ".png",
  "image/jpeg": ".jpg",
};

let mediaTableEnsured = false;

async function ensureMediaAssetsTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (mediaTableEnsured) return true;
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
    mediaTableEnsured = true;
    return true;
  } catch (err) {
    console.error("[BannerMedia] Failed to ensure degepe_media_assets table:", err);
    return false;
  }
}

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name") || "";
  if (!name || !SAFE_NAME.test(name)) {
    return NextResponse.json({ error: "Invalid banner name" }, { status: 400 });
  }
  const ext = path.extname(name).toLowerCase();
  const fallbackMime = MIME_BY_EXT[ext];
  if (!fallbackMime) {
    return NextResponse.json({ error: "Unsupported format" }, { status: 400 });
  }

  // 1. Primary source: Hostinger MySQL (survives redeploys, restarts, and container wipes!)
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
        if (rows && rows.length > 0 && rows[0].data_base64) {
          const data = Buffer.from(rows[0].data_base64, "base64");
          return new NextResponse(data, {
            status: 200,
            headers: {
              "Content-Type": rows[0].mime_type || fallbackMime,
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          });
        }
      } catch (err) {
        console.error("[BannerMedia] MySQL read error:", err);
      }
    }
  }

  // 2. Fallback: local filesystem cache (for dev / legacy uploads)
  const filePath = path.join(UPLOAD_DIR, name);
  try {
    const data = await fs.readFile(filePath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": fallbackMime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === "production") {
      const prismaUser = await getSessionUser();
      const signedUser = prismaUser ? null : await getSignedSessionUser();
      if (!prismaUser && !signedUser) {
        return NextResponse.json(
          { error: "Authentication required to upload banners." },
          { status: 401 }
        );
      }
    }

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = checkRateLimit(`banner-upload:${clientIp}`, 20, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many uploads. Please wait before trying again." },
        { status: 429 }
      );
    }

    const body = (await req.json()) as { dataUrl?: string; prefix?: string };
    const raw = body?.dataUrl || "";
    const match = raw.match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return NextResponse.json({ error: "Invalid image data URL" }, { status: 400 });
    }
    const mime = match[1];
    const base64 = match[2];
    const buffer = Buffer.from(base64, "base64");
    if (buffer.byteLength > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Image exceeds 8 MB limit" }, { status: 413 });
    }
    const safePrefix =
      (body?.prefix || "banner").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "banner";
    const fileName = `${safePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${EXT_BY_MIME[mime]}`;

    let savedInDb = false;

    // 1. Persist permanently in Hostinger MySQL so banners NEVER disappear after redeploys!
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
            mime,
            base64,
            buffer.byteLength
          );
          savedInDb = true;
        } catch (err) {
          console.error("[BannerMedia] MySQL write error:", err);
        }
      }
    }

    // 2. Also write to local disk as best-effort cache (non-fatal if read-only container)
    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
    } catch {
      if (!savedInDb) {
        throw new Error("Could not persist banner to MySQL or local disk.");
      }
    }

    return NextResponse.json({
      ok: true,
      storage: savedInDb ? "mysql" : "disk",
      url: `/api/v1/media/banner?name=${encodeURIComponent(fileName)}`,
    });
  } catch (err) {
    console.error("Banner upload error:", err);
    return NextResponse.json({ error: "Failed to save banner" }, { status: 500 });
  }
}
