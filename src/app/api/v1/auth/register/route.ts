import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { hashPassword, generateSecureToken, hashToken, createSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyTelegramRegistration } from "@/lib/telegram-notify";
import { sendWelcomeEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many registration attempts." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const { email, password, displayName, countryCode } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const otpToken = generateSecureToken(24);
    const otpHash = hashToken(otpToken);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          profile: {
            create: {
              displayName,
              countryCode,
              preferredCurrency: countryCode === "IN" ? "INR" : "USD",
            },
          },
          consents: {
            create: {
              consentType: "TERMS_AND_PRIVACY",
              version: "2026-01",
              granted: true,
              ipAddress: ip,
              userAgent: req.headers.get("user-agent") ?? undefined,
            },
          },
          emailVerifications: {
            create: {
              tokenHash: otpHash,
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
          },
        },
      });

      const userRole = await tx.role.findUnique({ where: { name: "USER" } });
      if (userRole) {
        await tx.userRoleAssignment.create({
          data: { userId: created.id, roleId: userRole.id },
        });
      }

      return created;
    });

    await createSession(user.id, {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    void notifyTelegramRegistration({
      userId: user.id,
      displayName,
      email: user.email,
      role: "USER",
      countryCode,
      source: "API v1 Register",
    }).catch(() => {});

    void sendWelcomeEmail({
      to: user.email,
      displayName,
      role: "USER",
    }).catch(() => {});

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          displayName,
          emailVerified: false,
        },
        message: "Account created. Please verify your email address.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration service unavailable." }, { status: 500 });
  }
}
