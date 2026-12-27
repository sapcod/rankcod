import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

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

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("name") || "";
  if (!name || !SAFE_NAME.test(name)) {
    return NextResponse.json({ error: "Invalid banner name" }, { status: 400 });
  }
  const ext = path.extname(name).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported format" }, { status: 400 });
  }
  const filePath = path.join(UPLOAD_DIR, name);
  try {
    const data = await fs.readFile(filePath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Banner not found" }, { status: 404 });
  }
}

export async function POST(req: NextRequest) {
  try {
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
    const safePrefix = (body?.prefix || "banner").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "banner";
    const fileName = `${safePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${EXT_BY_MIME[mime]}`;

    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);

    return NextResponse.json({
      ok: true,
      url: `/api/v1/media/banner?name=${encodeURIComponent(fileName)}`,
    });
  } catch (err) {
    console.error("Banner upload error:", err);
    return NextResponse.json({ error: "Failed to save banner" }, { status: 500 });
  }
}
