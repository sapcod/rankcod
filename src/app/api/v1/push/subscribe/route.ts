import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import {
  removePushSubscriptionByEndpoint,
  upsertPushSubscription,
  type PushPlatform,
} from "@/lib/push-store";

const WebSubSchema = z.object({
  channel: z.literal("WEB_PUSH").default("WEB_PUSH"),
  subscription: z.object({
    endpoint: z.string().url().max(2000),
    keys: z.object({
      p256dh: z.string().min(10).max(255),
      auth: z.string().min(4).max(128),
    }),
  }),
  platform: z.enum(["web", "android-pwa", "android-app", "ios-pwa", "desktop"]).optional(),
  deviceLabel: z.string().max(128).optional(),
  userEmail: z.string().email().max(191).optional().nullable(),
  userRole: z.string().max(40).optional().nullable(),
});

const FcmSubSchema = z.object({
  channel: z.literal("FCM_ANDROID"),
  fcmToken: z.string().min(20).max(4096),
  platform: z.enum(["android-app", "android-pwa", "web", "ios-pwa", "desktop"]).optional(),
  deviceLabel: z.string().max(128).optional(),
  userEmail: z.string().email().max(191).optional().nullable(),
  userRole: z.string().max(40).optional().nullable(),
});

const SubscribeSchema = z.union([FcmSubSchema, WebSubSchema]);

const UnsubscribeSchema = z.object({
  endpoint: z.string().min(10).max(4096),
});

function detectPlatformFromUA(ua: string, fallback: PushPlatform = "web"): PushPlatform {
  const lower = ua.toLowerCase();
  if (lower.includes("android")) {
    return lower.includes("wv") ? "android-app" : "android-pwa";
  }
  if (lower.includes("iphone") || lower.includes("ipad")) {
    return "ios-pwa";
  }
  if (lower.includes("windows") || lower.includes("macintosh") || lower.includes("linux")) {
    return "desktop";
  }
  return fallback;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid push subscription." },
        { status: 400 }
      );
    }

    const ua = req.headers.get("user-agent") || "";
    const prismaUser = await getSessionUser();
    const signedUser = await getSignedSessionUser();

    // Prefer verified session identity; allow optional client hint when user hasn't hit Prisma auth
    const userEmail =
      prismaUser?.email || signedUser?.email || parsed.data.userEmail || null;
    const userRole =
      prismaUser?.roles?.[0] || signedUser?.role || parsed.data.userRole || null;

    if (parsed.data.channel === "FCM_ANDROID") {
      const saved = await upsertPushSubscription({
        channel: "FCM_ANDROID",
        endpoint: parsed.data.fcmToken,
        userEmail,
        userRole,
        platform: parsed.data.platform ?? "android-app",
        deviceLabel: parsed.data.deviceLabel || "Android App",
        userAgent: ua,
      });
      return NextResponse.json({
        ok: true,
        id: saved.id,
        channel: saved.channel,
        platform: saved.platform,
      });
    }

    const platform = parsed.data.platform ?? detectPlatformFromUA(ua, "web");
    const saved = await upsertPushSubscription({
      channel: "WEB_PUSH",
      endpoint: parsed.data.subscription.endpoint,
      p256dh: parsed.data.subscription.keys.p256dh,
      auth: parsed.data.subscription.keys.auth,
      userEmail,
      userRole,
      platform,
      deviceLabel: parsed.data.deviceLabel || "",
      userAgent: ua,
    });

    return NextResponse.json({
      ok: true,
      id: saved.id,
      channel: saved.channel,
      platform: saved.platform,
    });
  } catch (err) {
    console.error("[POST /api/v1/push/subscribe] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not save push subscription." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = UnsubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid endpoint." }, { status: 400 });
    }
    await removePushSubscriptionByEndpoint(parsed.data.endpoint);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/v1/push/subscribe] error:", err);
    return NextResponse.json({ ok: false, error: "Could not unsubscribe." }, { status: 500 });
  }
}
