import { NextRequest, NextResponse } from "next/server";
import { optimizeUploadedImage, ImageValidationError } from "@/lib/image-optimizer";
import type { MediaPurpose } from "@/services/media";

const ALLOWED_PURPOSES: MediaPurpose[] = [
  "AVATAR",
  "LOGO",
  "COVER",
  "BANNER",
  "GALLERY",
  "BATTLE_ART",
  "SHARE_OG",
  "THUMBNAIL",
];

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawPurpose = String(formData.get("purpose") ?? "AVATAR").toUpperCase() as MediaPurpose;
    const purpose: MediaPurpose = ALLOWED_PURPOSES.includes(rawPurpose) ? rawPurpose : "AVATAR";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const result = await optimizeUploadedImage(buffer, purpose);

    return NextResponse.json(
      {
        ok: true,
        purpose,
        asset: result,
        storageMode: process.env.R2_BUCKET ? "CDN_OBJECT_STORAGE" : "LOCAL_PREVIEW_WEBP",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof ImageValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Image optimization failed safely." },
      { status: 500 }
    );
  }
}
