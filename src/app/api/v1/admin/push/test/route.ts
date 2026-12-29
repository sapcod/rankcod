import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/push-admin-auth";
import { getPushSettings } from "@/lib/push-settings";
import { listActiveSubscriptionsForAudience } from "@/lib/push-store";
import { dispatchPushToSubscriptions } from "@/lib/push-send";

const TestSchema = z
  .object({
    title: z.string().trim().max(120).optional(),
    body: z.string().trim().max(300).optional(),
    actionUrl: z.string().trim().max(300).optional(),
    targetEmail: z.string().trim().email().max(191).optional().nullable(),
  })
  .optional();

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const raw = await req.json().catch(() => ({}));
    const parsed = TestSchema.safeParse(raw);
    const data = parsed.success ? parsed.data : undefined;

    const { settings } = await getPushSettings();
    if (!settings.enabled) {
      return NextResponse.json(
        { ok: false, error: "Enable Push Notifications first in Settings." },
        { status: 400 }
      );
    }

    const email = data?.targetEmail || auth.email;
    let subs = await listActiveSubscriptionsForAudience("EMAIL", email);
    // Fallback to latest active device if admin email isn't subscribed yet
    if (subs.length === 0) {
      const all = await listActiveSubscriptionsForAudience("ALL");
      subs = all.slice(0, 1);
    }

    if (subs.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No subscribed browser or Android device found yet. Tap 'Allow' on the notification prompt first.",
        },
        { status: 400 }
      );
    }

    const result = await dispatchPushToSubscriptions(
      subs,
      {
        title: data?.title || "Degepe Test Notification",
        body:
          data?.body ||
          "Push notifications are working properly on this device!",
        category: "TEST",
        actionUrl: data?.actionUrl || "/admin?tab=push",
        iconUrl: settings.defaultIconUrl || "/icon-192.png",
      },
      settings
    );

    if (result.sentCount === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: result.errors[0] || "Test push delivery failed.",
          result,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      result,
      message: `Test push sent to ${result.sentCount} device(s)!`,
    });
  } catch (err) {
    console.error("[POST /api/v1/admin/push/test] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to send test push notification." },
      { status: 500 }
    );
  }
}
