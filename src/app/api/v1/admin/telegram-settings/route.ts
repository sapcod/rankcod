import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import {
  getTelegramSettings,
  saveTelegramSettings,
  toPublicTelegramSettings,
} from "@/lib/telegram-settings";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const TelegramSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  botToken: z.string().max(255).optional(),
  chatId: z.string().max(191).optional(),
  notifyOnRegistration: z.boolean().optional(),
  notifyOnPayment: z.boolean().optional(),
  notifyOnPaymentSubmitted: z.boolean().optional(),
  notifyOnPaymentApproved: z.boolean().optional(),
  notifyOnPaymentRejected: z.boolean().optional(),
});

export async function GET() {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { settings, source } = await getTelegramSettings();
  return NextResponse.json({
    ok: true,
    settings: toPublicTelegramSettings(settings, source),
  });
}

export async function PUT(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const parsed = TelegramSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid Telegram settings." },
        { status: 400 }
      );
    }
    const saved = await saveTelegramSettings(parsed.data);
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    console.error("[PUT /api/v1/admin/telegram-settings] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not save Telegram settings." },
      { status: 500 }
    );
  }
}
