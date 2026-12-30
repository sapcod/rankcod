import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import {
  getEmailSettings,
  saveEmailSettings,
  toPublicEmailSettings,
} from "@/lib/email-settings";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const EmailEventsSchema = z.object({
  welcome: z.boolean().optional(),
  passwordReset: z.boolean().optional(),
  passwordChanged: z.boolean().optional(),
  paymentSuccess: z.boolean().optional(),
  paymentFailed: z.boolean().optional(),
  productDelivery: z.boolean().optional(),
  paymentSubmitted: z.boolean().optional(),
  paymentDecision: z.boolean().optional(),
  adminOrderAlerts: z.boolean().optional(),
});

const EmailSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  provider: z.enum(["GMAIL", "SMTP"]).optional(),
  host: z.string().min(1).max(191).optional(),
  port: z.number().int().min(1).max(65535).optional(),
  secure: z.boolean().optional(),
  user: z.string().max(191).optional(),
  pass: z.string().max(255).optional(),
  fromName: z.string().max(120).optional(),
  fromEmail: z.string().max(191).optional(),
  replyTo: z.string().max(191).optional(),
  companyName: z.string().max(120).optional(),
  logoUrl: z.string().max(500).optional(),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  supportEmail: z.string().max(191).optional(),
  footerTagline: z.string().max(240).optional(),
  adminAlertEmail: z.string().max(191).optional(),
  events: EmailEventsSchema.optional(),
});

export async function GET() {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { settings, source } = await getEmailSettings();
  return NextResponse.json({
    ok: true,
    settings: toPublicEmailSettings(settings, source),
  });
}

export async function PUT(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const parsed = EmailSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid email settings." },
        { status: 400 }
      );
    }
    const saved = await saveEmailSettings(parsed.data);
    return NextResponse.json({ ok: true, settings: saved });
  } catch (err) {
    console.error("[PUT /api/v1/admin/email-settings] error:", err);
    return NextResponse.json({ ok: false, error: "Could not save email settings." }, { status: 500 });
  }
}
