import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyEmailOtp, normalizeEmail } from "@/lib/auth-store";

const VerifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  otp: z.string().trim().regex(/^\d{6}$/, "Please enter the 6-digit code."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = VerifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Please enter a valid 6-digit code." },
        { status: 400 }
      );
    }

    const result = await verifyEmailOtp(normalizeEmail(parsed.data.email), parsed.data.otp, "REGISTER");
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        verified: true,
        verificationToken: result.verificationToken,
        message: "Confirmed! That inbox is officially yours.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[POST /api/v1/auth/verify-otp] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not verify the code right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
