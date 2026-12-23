import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyEmailSchema } from "@/lib/validation";
import { hashToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifyEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification token." }, { status: 422 });
  }

  try {
    const tokenHash = hashToken(parsed.data.token);
    const record = await prisma.emailVerification.findUnique({ where: { tokenHash } });

    if (!record || record.consumedAt || record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Token is invalid or expired." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.emailVerification.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ verified: true });
  } catch (err) {
    console.error("Email verification error:", err);
    return NextResponse.json({ error: "Verification service unavailable." }, { status: 500 });
  }
}
