import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateUserCredentials,
  registerUserAccount,
  verifyOtpVerifiedToken,
} from "@/lib/auth-store";
import { sendWelcomeEmail } from "@/lib/mailer";
import { notifyTelegramRegistration } from "@/lib/telegram-notify";
import {
  SIGNED_SESSION_COOKIE,
  createSignedSessionToken,
  getSignedSessionUser,
} from "@/lib/signed-session";

const LoginSessionSchema = z.object({
  mode: z.literal("login").optional().default("login"),
  identifier: z.string().trim().min(1).optional(),
  email: z.string().trim().optional(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional().default(true),
});

const RegisterSessionSchema = z.object({
  mode: z.literal("register"),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  phone: z.string().trim().min(7, "Please enter a valid mobile number.").max(32).optional(),
  password: z.string().min(8, "Password must be at least 8 characters long."),
  displayName: z.string().trim().min(1).max(120),
  role: z.enum(["USER", "CREATOR", "BRAND", "AGENCY", "ADVERTISER"]).optional().default("USER"),
  otpVerificationToken: z.string().optional(),
});

function isSecureRequest(req: NextRequest): boolean {
  const host = req.headers.get("host")?.toLowerCase() ?? "";
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    return false;
  }
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedProto) return forwardedProto === "https";
  return req.nextUrl.protocol === "https:";
}

export async function GET() {
  const user = await getSignedSessionUser();
  if (!user) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }
  return NextResponse.json(
    { authenticated: true, user },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
    }

    // Server-backed registration with strict duplicate email protection & bcrypt password hashing
    if (body?.mode === "register") {
      const reg = RegisterSessionSchema.safeParse(body);
      if (!reg.success) {
        const msg = reg.error.issues[0]?.message || "Invalid registration details.";
        return NextResponse.json({ ok: false, error: msg }, { status: 400 });
      }

      const otpVerified = verifyOtpVerifiedToken(reg.data.otpVerificationToken, reg.data.email);
      if (!otpVerified) {
        return NextResponse.json(
          { ok: false, error: "Please verify your email with the 6-digit code first." },
          { status: 400 }
        );
      }

      const created = await registerUserAccount({
        email: reg.data.email,
        phone: reg.data.phone,
        password: reg.data.password,
        displayName: reg.data.displayName,
        role: reg.data.role,
        emailVerified: true,
      });

      if (!created.ok) {
        const status = created.code === "DUPLICATE" ? 409 : created.code === "INVALID" ? 400 : 500;
        return NextResponse.json({ ok: false, error: created.error, code: created.code }, { status });
      }

      // Send branded welcome email non-blockingly (if SMTP is configured)
      void sendWelcomeEmail({
        to: created.user.email,
        displayName: created.user.displayName,
      }).catch(() => {});

      // Send real-time Telegram registration alert non-blockingly
      void notifyTelegramRegistration({
        userId: created.user.id,
        displayName: created.user.displayName,
        email: created.user.email,
        role: created.user.role,
        source: "Web Sign-Up Modal",
      }).catch(() => {});

      const token = createSignedSessionToken({
        email: created.user.email,
        displayName: created.user.displayName,
        role: created.user.role,
      });

      const res = NextResponse.json(
        {
          ok: true,
          user: {
            id: created.user.id,
            email: created.user.email,
            phone: created.user.phone,
            displayName: created.user.displayName,
            role: created.user.role,
          },
        },
        { status: 201, headers: { "Cache-Control": "no-store" } }
      );
      res.cookies.set(SIGNED_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isSecureRequest(req),
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Server-backed login (accepts either Email OR Mobile Number!)
    const parsed = LoginSessionSchema.safeParse(body);
    const loginIdentifier = (parsed.data?.identifier || parsed.data?.email || "").trim();
    if (!parsed.success || !loginIdentifier) {
      return NextResponse.json(
        { ok: false, error: "Please enter your email or mobile number and password." },
        { status: 400 }
      );
    }

    const auth = await authenticateUserCredentials(loginIdentifier, parsed.data.password);
    if (!auth.ok) {
      return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
    }

    const maxAgeSec = parsed.data.rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
    const token = createSignedSessionToken(
      {
        email: auth.user.email,
        displayName: auth.user.displayName,
        role: auth.user.role,
      },
      maxAgeSec
    );

    const res = NextResponse.json(
      {
        ok: true,
        user: {
          id: auth.user.id,
          email: auth.user.email,
          phone: auth.user.phone ?? null,
          displayName: auth.user.displayName,
          role: auth.user.role,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
    res.cookies.set(SIGNED_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureRequest(req),
      path: "/",
      maxAge: maxAgeSec,
    });
    return res;
  } catch (err) {
    console.error("[POST /api/v1/auth/session] error:", err);
    return NextResponse.json({ ok: false, error: "Session creation failed." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SIGNED_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(req),
    path: "/",
    maxAge: 0,
  });
  return res;
}
