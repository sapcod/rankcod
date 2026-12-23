import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";
import { verifyPassword, createSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credentials format." }, { status: 422 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: {
        profile: true,
        roleAssignments: { include: { role: true } },
      },
    });

    if (!user || !user.passwordHash || !user.isActive) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await createSession(user.id, {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.profile?.displayName ?? user.email.split("@")[0],
        roles: user.roleAssignments.map((r) => r.role.name),
        emailVerified: Boolean(user.emailVerifiedAt),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 500 });
  }
}
