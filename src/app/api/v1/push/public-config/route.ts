import { NextResponse } from "next/server";
import { getPushSettings, toPublicClientPushConfig } from "@/lib/push-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { settings } = await getPushSettings();
    return NextResponse.json(
      { ok: true, config: toPublicClientPushConfig(settings) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/v1/push/public-config] error:", err);
    return NextResponse.json(
      {
        ok: true,
        config: {
          enabled: false,
          vapidPublicKey: "",
          promptEnabled: false,
          promptTitle: "",
          promptBody: "",
          promptDelaySeconds: 6,
          defaultIconUrl: "/icon-192.png",
          defaultClickUrl: "/",
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
