import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPasswordResetToken, normalizeEmail } from "@/lib/auth-store";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { checkRateLimit } from "@/lib/rate-limit";

const ForgotSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`forgot:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many reset requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = ForgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const email = normalizeEmail(parsed.data.email);
    const tokenRes = await createPasswordResetToken(email, 60);

    if (!tokenRes.registered || !tokenRes.rawToken) {
      return NextResponse.json({
        ok: true,
        sent: false,
        message: "If an account exists for that email, a single-use password reset link has been sent.",
      });
    }

    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://degepe.com";
    const resetUrl = `${origin.replace(/\/+$/, "")}/reset-password?token=${encodeURIComponent(
      tokenRes.rawToken
    )}&email=${encodeURIComponent(email)}`;

    const mailRes = await sendPasswordResetEmail({
      to: email,
      displayName: tokenRes.displayName || email.split("@")[0],
      resetUrl,
    });

    if (!mailRes.sent) {
      console.warn("[ForgotPassword] Mail delivery failed:", mailRes.error);
      return NextResponse.json(
        {
          ok: false,
          sent: false,
          error:
            "Email service is not configured yet. Please ask the admin to enable Gmail/SMTP in Admin → Email Settings.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      sent: true,
      message: "Password reset link sent! Check your inbox (and spam folder).",
    });
  } catch (err) {
    console.error("[POST /api/v1/auth/forgot-password] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not process password reset right now. Please try again." },
      { status: 500 }
    );
  }
}
