import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consumePasswordResetToken } from "@/lib/auth-store";
import { sendPasswordChangedEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rate-limit";

const ResetSchema = z.object({
  email: z.string().email("Invalid email address."),
  token: z.string().min(10, "Invalid or missing reset token."),
  newPassword: z.string().min(8, "Password must be at least 8 characters long."),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`reset:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = ResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid reset details." },
        { status: 400 }
      );
    }

    const result = await consumePasswordResetToken(parsed.data);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
    }

    void sendPasswordChangedEmail({
      to: result.email || parsed.data.email,
    }).catch(() => {});

    return NextResponse.json({
      ok: true,
      email: result.email,
      message: "Password updated successfully! You can now sign in with your new password.",
    });
  } catch (err) {
    console.error("[POST /api/v1/auth/reset-password] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not reset password right now. Please try again." },
      { status: 500 }
    );
  }
}
