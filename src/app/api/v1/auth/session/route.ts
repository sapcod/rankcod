import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateUserCredentials,
  registerUserAccount,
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
  email: z.string().email(),
  password: z.string().min(1),
});

const RegisterSessionSchema = z.object({
  mode: z.literal("register"),
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters long."),
  displayName: z.string().min(1).max(120),
  role: z.enum(["USER", "CREATOR", "BRAND", "AGENCY", "ADVERTISER"]).optional().default("USER"),
});

export async function GET() {
  const user = await getSignedSessionUser();
  if (!user) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({ authenticated: true, user });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Server-backed registration with strict duplicate email protection & bcrypt password hashing
    if (body?.mode === "register") {
      const reg = RegisterSessionSchema.safeParse(body);
      if (!reg.success) {
        const msg = reg.error.issues[0]?.message || "Invalid registration details.";
        return NextResponse.json({ ok: false, error: msg }, { status: 400 });
      }

      const created = await registerUserAccount({
        email: reg.data.email,
        password: reg.data.password,
        displayName: reg.data.displayName,
        role: reg.data.role,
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
            displayName: created.user.displayName,
            role: created.user.role,
          },
        },
        { status: 201 }
      );
      res.cookies.set(SIGNED_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Server-backed login (checks registered MySQL users, demo accounts, and prisma.user)
    const parsed = LoginSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid email or password format." }, { status: 400 });
    }

    const auth = await authenticateUserCredentials(parsed.data.email, parsed.data.password);
    if (!auth.ok) {
      return NextResponse.json({ ok: false, error: auth.error }, { status: 401 });
    }

    const token = createSignedSessionToken({
      email: auth.user.email,
      displayName: auth.user.displayName,
      role: auth.user.role,
    });

    const res = NextResponse.json({
      ok: true,
      user: {
        id: auth.user.id,
        email: auth.user.email,
        displayName: auth.user.displayName,
        role: auth.user.role,
      },
    });
    res.cookies.set(SIGNED_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("[POST /api/v1/auth/session] error:", err);
    return NextResponse.json({ ok: false, error: "Session creation failed." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SIGNED_SESSION_COOKIE);
  return res;
}
