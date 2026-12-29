import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/push-admin-auth";
import { generateVapidKeyPair, savePushSettings } from "@/lib/push-settings";

export async function POST() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const keys = generateVapidKeyPair();
    const saved = await savePushSettings({
      enabled: true,
      vapidPublicKey: keys.publicKey,
      vapidPrivateKey: keys.privateKey,
    });
    return NextResponse.json({
      ok: true,
      settings: saved,
      message: "New VAPID keys generated and Push Notifications enabled!",
    });
  } catch (err) {
    console.error("[POST /api/v1/admin/push/generate-vapid] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to generate VAPID keys." },
      { status: 500 }
    );
  }
}
