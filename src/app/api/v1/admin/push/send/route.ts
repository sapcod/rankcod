import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/push-admin-auth";
import { sendPushCampaign } from "@/lib/push-send";

const SendSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(120),
  body: z.string().trim().min(2, "Message body is required.").max(500),
  category: z.enum(["OFFER", "ANNOUNCEMENT", "BATTLE", "UPDATE", "CUSTOM"]).default("OFFER"),
  audience: z
    .enum(["ALL", "ANDROID", "WEB", "CREATORS", "BRANDS", "AGENCIES", "USERS", "EMAIL"])
    .default("ALL"),
  targetEmail: z.string().trim().email().max(191).optional().nullable(),
  actionUrl: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  mediaUrl: z.string().trim().max(500).optional().nullable(),
  mediaType: z.enum(["IMAGE", "PDF"]).optional().nullable(),
  extraUrl: z.string().trim().max(500).optional().nullable(),
  extraUrlLabel: z.string().trim().max(40).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const parsed = SendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid notification payload." },
        { status: 400 }
      );
    }

    if (parsed.data.audience === "EMAIL" && !parsed.data.targetEmail) {
      return NextResponse.json(
        { ok: false, error: "Please enter a target email address." },
        { status: 400 }
      );
    }

    const result = await sendPushCampaign({
      ...parsed.data,
      imageUrl: parsed.data.imageUrl || null,
      mediaUrl: parsed.data.mediaUrl || null,
      mediaType: parsed.data.mediaType || null,
      extraUrl: parsed.data.extraUrl || null,
      extraUrlLabel: parsed.data.extraUrlLabel || null,
      targetEmail: parsed.data.targetEmail || null,
      createdBy: auth.email,
    });

    if (result.totalTargeted === 0 && result.errors.length > 0) {
      return NextResponse.json({ ok: false, error: result.errors[0], result }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      result,
      message:
        result.totalTargeted === 0
          ? "No active subscribers matched this audience yet. Enable notifications on a browser or Android device first."
          : `Sent to ${result.sentCount}/${result.totalTargeted} devices (Web: ${result.webSent}, Android FCM: ${result.fcmSent}${result.failedCount > 0 ? `, Failed: ${result.failedCount}` : ""}).`,
    });
  } catch (err) {
    console.error("[POST /api/v1/admin/push/send] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to send push notification." },
      { status: 500 }
    );
  }
}
