import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/push-admin-auth";
import {
  getPushSettings,
  savePushSettings,
  toPublicAdminPushSettings,
} from "@/lib/push-settings";

export const dynamic = "force-dynamic";

const PushSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  vapidPublicKey: z.string().max(500).optional(),
  vapidPrivateKey: z.string().max(500).optional(),
  vapidSubject: z.string().max(255).optional(),
  fcmEnabled: z.boolean().optional(),
  fcmProjectId: z.string().max(191).optional(),
  fcmClientEmail: z.string().max(255).optional(),
  fcmPrivateKey: z.string().max(8000).optional(),
  fcmServiceAccountJson: z.string().max(12000).optional(),
  promptEnabled: z.boolean().optional(),
  promptTitle: z.string().max(100).optional(),
  promptBody: z.string().max(220).optional(),
  promptDelaySeconds: z.number().min(0).max(120).optional(),
  defaultIconUrl: z.string().max(300).optional(),
  defaultClickUrl: z.string().max(300).optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { settings, source } = await getPushSettings();
  return NextResponse.json({
    ok: true,
    settings: toPublicAdminPushSettings(settings, source),
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const parsed = PushSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid push settings." },
        { status: 400 }
      );
    }
    const saved = await savePushSettings(parsed.data);
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not save push settings.";
    console.error("[PUT /api/v1/admin/push/settings] error:", err);
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}
