import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_ACCOUNTS } from "@/config/demo-accounts";
import {
  SIGNED_SESSION_COOKIE,
  createSignedSessionToken,
  getSignedSessionUser,
} from "@/lib/signed-session";

const SessionSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function GET() {
  const user = await getSignedSessionUser();
  if (!user) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({ authenticated: true, user });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 400 });
    }

    const normalized = parsed.data.email.trim().toLowerCase();
    const match = DEMO_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === normalized && a.password === parsed.data.password
    );
    if (!match) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = createSignedSessionToken({
      email: match.email,
      displayName: match.displayName,
      role: match.role,
    });

    const res = NextResponse.json({
      ok: true,
      user: {
        email: match.email,
        displayName: match.displayName,
        role: match.role,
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
  } catch {
    return NextResponse.json({ error: "Session creation failed." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SIGNED_SESSION_COOKIE);
  return res;
}
