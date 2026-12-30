import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import { getEmailSettings, type EmailSettings } from "@/lib/email-settings";
import { sendTestEmail } from "@/lib/mailer";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const TestMailSchema = z.object({
  to: z.string().email("Enter a valid recipient email address."),
  template: z
    .enum(["DEFAULT", "WELCOME", "PASSWORD_RESET", "PASSWORD_CHANGED", "PAYMENT_SUCCESS", "PAYMENT_FAILED"])
    .optional()
    .default("DEFAULT"),
  // Optional unsaved form values so admin can test before saving
  override: z
    .object({
      provider: z.enum(["GMAIL", "SMTP"]).optional(),
      host: z.string().optional(),
      port: z.number().int().optional(),
      secure: z.boolean().optional(),
      user: z.string().optional(),
      pass: z.string().optional(),
      fromName: z.string().optional(),
      fromEmail: z.string().optional(),
      replyTo: z.string().optional(),
      companyName: z.string().optional(),
      logoUrl: z.string().optional(),
      brandColor: z.string().optional(),
      supportEmail: z.string().optional(),
      footerTagline: z.string().optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = TestMailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid recipient email." },
        { status: 400 }
      );
    }

    const { settings } = await getEmailSettings();
    let overrideSettings: EmailSettings | undefined;
    if (parsed.data.override) {
      const ov = parsed.data.override;
      overrideSettings = {
        ...settings,
        enabled: true,
        provider: ov.provider ?? settings.provider,
        host: ov.host?.trim() || settings.host,
        port: ov.port ?? settings.port,
        secure: typeof ov.secure === "boolean" ? ov.secure : settings.secure,
        user: ov.user?.trim() || settings.user,
        pass: ov.pass?.trim() || settings.pass,
        fromName: ov.fromName?.trim() || settings.fromName,
        fromEmail: ov.fromEmail?.trim() || ov.user?.trim() || settings.fromEmail,
        replyTo: ov.replyTo?.trim() || settings.replyTo,
        companyName: ov.companyName?.trim() || settings.companyName,
        logoUrl: ov.logoUrl?.trim() || settings.logoUrl,
        brandColor: ov.brandColor?.trim() || settings.brandColor,
        supportEmail: ov.supportEmail?.trim() || settings.supportEmail,
        footerTagline: ov.footerTagline?.trim() || settings.footerTagline,
      };
    }

    const res = await sendTestEmail(parsed.data.to, overrideSettings, parsed.data.template);
    if (!res.sent) {
      return NextResponse.json({ ok: false, error: res.error ?? "Failed to send test email." }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      messageId: res.messageId,
      message: `Test email sent successfully to ${parsed.data.to}!`,
    });
  } catch (err) {
    console.error("[POST /api/v1/admin/email-settings/test] error:", err);
    return NextResponse.json({ ok: false, error: "Unexpected SMTP test failure." }, { status: 500 });
  }
}
