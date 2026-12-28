import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import { sendTelegramTestMessage } from "@/lib/telegram-notify";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const TestSchema = z
  .object({
    override: z
      .object({
        botToken: z.string().max(255).optional(),
        chatId: z.string().max(191).optional(),
      })
      .optional(),
  })
  .optional();

export async function POST(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const raw = await req.json().catch(() => ({}));
    const parsed = TestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid test payload." }, { status: 400 });
    }

    const res = await sendTelegramTestMessage(parsed.data?.override);
    if (!res.sent) {
      return NextResponse.json(
        { ok: false, error: res.error ?? "Failed to send Telegram test alert." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      messageId: res.messageId,
      message: "Test notification sent to your Telegram channel/chat!",
    });
  } catch (err) {
    console.error("[POST /api/v1/admin/telegram-settings/test] error:", err);
    return NextResponse.json(
      { ok: false, error: "Unexpected Telegram test failure." },
      { status: 500 }
    );
  }
}
