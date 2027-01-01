import { NextRequest, NextResponse } from "next/server";
import {
  emailAlreadyExists,
  phoneAlreadyExists,
  normalizeEmail,
  normalizePhone,
  isValidPhoneNumber,
} from "@/lib/auth-store";
import { isDisposableEmail } from "@/services/trust-safety";

export async function GET(req: NextRequest) {
  try {
    const emailRaw = req.nextUrl.searchParams.get("email") || "";
    const phoneRaw = req.nextUrl.searchParams.get("phone") || "";

    const result: {
      emailChecked: boolean;
      emailAvailable?: boolean;
      emailMessage?: string;
      phoneChecked: boolean;
      phoneAvailable?: boolean;
      phoneMessage?: string;
    } = {
      emailChecked: false,
      phoneChecked: false,
    };

    if (emailRaw.trim()) {
      const email = normalizeEmail(emailRaw);
      const validFormat = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      result.emailChecked = true;
      if (!validFormat) {
        result.emailAvailable = false;
        result.emailMessage = "Doesn't look like a complete email yet.";
      } else if (isDisposableEmail(email)) {
        result.emailAvailable = false;
        result.emailMessage = "Please use a real personal or work email (temp emails aren't allowed).";
      } else {
        const exists = await emailAlreadyExists(email);
        result.emailAvailable = !exists;
        result.emailMessage = exists
          ? "Already registered — looks like you already have an account with us!"
          : "Nice, this email is available!";
      }
    }

    if (phoneRaw.trim()) {
      const phone = normalizePhone(phoneRaw);
      result.phoneChecked = true;
      if (!isValidPhoneNumber(phone)) {
        result.phoneAvailable = false;
        result.phoneMessage = "Enter a valid mobile number (7–15 digits).";
      } else {
        const exists = await phoneAlreadyExists(phone);
        result.phoneAvailable = !exists;
        result.phoneMessage = exists
          ? "This mobile number is already linked to another account."
          : "Great, this number is free to use!";
      }
    }

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[GET /api/v1/auth/check-availability] error:", err);
    return NextResponse.json(
      { error: "Could not check availability right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
