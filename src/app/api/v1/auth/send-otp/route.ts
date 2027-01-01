import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createEmailOtp,
  emailAlreadyExists,
  phoneAlreadyExists,
  normalizeEmail,
  normalizePhone,
  isValidPhoneNumber,
} from "@/lib/auth-store";
import { sendEmailOtpMail } from "@/lib/mailer";
import { isDisposableEmail } from "@/services/trust-safety";

const SendOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  displayName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(32).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = SendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const email = normalizeEmail(parsed.data.email);
    if (isDisposableEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Temporary/disposable emails aren't allowed. Please use a permanent inbox." },
        { status: 400 }
      );
    }

    if (await emailAlreadyExists(email)) {
      return NextResponse.json(
        { ok: false, error: "Looks like that email already has an account. Try signing in instead!" },
        { status: 409 }
      );
    }

    if (parsed.data.phone) {
      const cleanPhone = normalizePhone(parsed.data.phone);
      if (!isValidPhoneNumber(cleanPhone)) {
        return NextResponse.json(
          { ok: false, error: "Please enter a valid mobile number before continuing." },
          { status: 400 }
        );
      }
      if (await phoneAlreadyExists(cleanPhone)) {
        return NextResponse.json(
          { ok: false, error: "That mobile number is already registered with another account." },
          { status: 409 }
        );
      }
    }

    const created = await createEmailOtp(email, "REGISTER");
    if (!created.ok) {
      return NextResponse.json(
        { ok: false, error: created.error, retryAfterSeconds: created.retryAfterSeconds },
        { status: 429 }
      );
    }

    const mailResult = await sendEmailOtpMail({
      to: email,
      displayName: parsed.data.displayName,
      otp: created.otp,
    });

    if (!mailResult.sent) {
      if (process.env.NODE_ENV !== "production") {
        // Helpful local dev preview only — NEVER exposed in production
        console.warn(`[DEV EMAIL OTP] ${email} => ${created.otp}`);
        return NextResponse.json(
          {
            ok: true,
            sent: false,
            devPreviewOtp: created.otp,
            message:
              "SMTP isn't configured locally yet, so we put your test code right below so you can finish testing.",
            expiresAt: created.expiresAt,
          },
          { headers: { "Cache-Control": "no-store" } }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          error:
            "We couldn't send the email code just now. Please double-check your email address or try again in a minute.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        sent: true,
        message: `We just sent a 6-digit code to ${email}. Check your inbox (and spam folder, just in case).`,
        expiresAt: created.expiresAt,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[POST /api/v1/auth/send-otp] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not send verification code right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
