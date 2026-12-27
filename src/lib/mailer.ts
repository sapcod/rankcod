import nodemailer from "nodemailer";
import { getEmailSettings, type EmailSettings } from "@/lib/email-settings";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://degepe.com").replace(/\/+$/, "");
const LOGO_URL = `${SITE_URL}/degepe-logo-uploaded.png`;

export interface PremiumEmailOptions {
  preheader?: string;
  badge?: string;
  badgeTone?: "brand" | "success" | "warning" | "danger";
  title: string;
  greeting?: string;
  paragraphs: string[];
  details?: Array<{ label: string; value: string }>;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getBadgeStyle(tone: PremiumEmailOptions["badgeTone"]): { bg: string; fg: string } {
  switch (tone) {
    case "success":
      return { bg: "#ecfdf5", fg: "#047857" };
    case "warning":
      return { bg: "#fffbeb", fg: "#b45309" };
    case "danger":
      return { bg: "#fef2f2", fg: "#b91c1c" };
    default:
      return { bg: "#eef2ff", fg: "#1818f5" };
  }
}

/**
 * Generates a simple, ultra-clean, premium responsive HTML email template
 * using the official Degepe website logo.
 */
export function renderPremiumEmailHtml(opts: PremiumEmailOptions): string {
  const badgeStyle = getBadgeStyle(opts.badgeTone);
  const year = new Date().getFullYear();

  const detailsHtml =
    opts.details && opts.details.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0 8px;border:1px solid #e5e7eb;border-radius:14px;background:#f8fafc;border-collapse:separate;">
          ${opts.details
            .map(
              (row, i) => `
              <tr>
                <td style="padding:11px 16px;font-size:12px;color:#64748b;font-weight:600;${i < opts.details!.length - 1 ? "border-bottom:1px solid #e5e7eb;" : ""}">${escapeHtml(row.label)}</td>
                <td align="right" style="padding:11px 16px;font-size:13px;color:#0f172a;font-weight:700;${i < opts.details!.length - 1 ? "border-bottom:1px solid #e5e7eb;" : ""}">${escapeHtml(row.value)}</td>
              </tr>`
            )
            .join("")}
        </table>`
      : "";

  const ctaHtml =
    opts.ctaLabel && opts.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px auto 12px;">
          <tr>
            <td align="center" style="border-radius:12px;background:#1818f5;">
              <a href="${escapeHtml(opts.ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;letter-spacing:-0.01em;">
                ${escapeHtml(opts.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:10px 0 0;text-align:center;font-size:11px;line-height:1.5;color:#94a3b8;word-break:break-all;">
          If the button doesn&rsquo;t work, copy and open this link:<br/>
          <a href="${escapeHtml(opts.ctaUrl)}" style="color:#475569;text-decoration:underline;">${escapeHtml(opts.ctaUrl)}</a>
        </p>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;color:#0f172a;">
  ${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</div>` : ""}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f5f7;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;">
          <!-- Brand Header -->
          <tr>
            <td align="center" style="padding:0 0 22px;">
              <a href="${escapeHtml(SITE_URL)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
                <img src="${escapeHtml(LOGO_URL)}" alt="DEGEPE" height="40" style="height:40px;width:auto;display:block;border:0;outline:none;" />
              </a>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td style="background:#ffffff;border:1px solid #e5e7eb;border-radius:20px;padding:36px 32px;box-shadow:0 4px 24px rgba(15,23,42,0.04);">
              ${
                opts.badge
                  ? `<div style="margin:0 0 14px;">
                      <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${badgeStyle.bg};color:${badgeStyle.fg};font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">
                        ${escapeHtml(opts.badge)}
                      </span>
                    </div>`
                  : ""
              }

              <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:800;letter-spacing:-0.02em;color:#0f172a;">
                ${escapeHtml(opts.title)}
              </h1>

              ${
                opts.greeting
                  ? `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${escapeHtml(opts.greeting)}</p>`
                  : ""
              }

              ${opts.paragraphs
                .map(
                  (p) =>
                    `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#475569;">${escapeHtml(p)}</p>`
                )
                .join("")}

              ${detailsHtml}
              ${ctaHtml}

              ${
                opts.footerNote
                  ? `<div style="margin-top:24px;padding-top:18px;border-top:1px solid #f1f5f9;">
                      <p style="margin:0;font-size:12px;line-height:1.55;color:#64748b;">${escapeHtml(opts.footerNote)}</p>
                    </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:22px 12px 0;font-size:11px;line-height:1.6;color:#94a3b8;">
              <p style="margin:0;font-weight:600;color:#64748b;">Degepe — Global Creator Discovery &amp; Paid Promotion</p>
              <p style="margin:4px 0 0;">
                <a href="${escapeHtml(SITE_URL)}" style="color:#64748b;text-decoration:none;">degepe.com</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/terms" style="color:#94a3b8;text-decoration:none;">Terms</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/privacy" style="color:#94a3b8;text-decoration:none;">Privacy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/contact" style="color:#94a3b8;text-decoration:none;">Support</a>
              </p>
              <p style="margin:8px 0 0;">&copy; ${year} Degepe. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function createTransport(settings: EmailSettings) {
  return nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: {
      user: settings.user,
      pass: settings.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export async function sendMail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  overrideSettings?: EmailSettings;
}): Promise<{ sent: boolean; messageId?: string; error?: string }> {
  const settings = input.overrideSettings ?? (await getEmailSettings()).settings;

  if (!settings.enabled && !input.overrideSettings) {
    return { sent: false, error: "Email sending is disabled in Admin → Email Settings." };
  }
  if (!settings.host || !settings.user || !settings.pass) {
    return {
      sent: false,
      error: "SMTP credentials are incomplete. Configure Gmail/SMTP in Admin → Email Settings.",
    };
  }

  try {
    const transporter = createTransport(settings);
    const fromEmail = settings.fromEmail || settings.user;
    const fromName = settings.fromName || "Degepe";
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: input.to,
      replyTo: settings.replyTo || fromEmail,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send email via SMTP.";
    console.error("[Mailer] SMTP send error:", message);
    return { sent: false, error: message };
  }
}

export async function sendPasswordResetEmail(input: {
  to: string;
  displayName: string;
  resetUrl: string;
}) {
  const html = renderPremiumEmailHtml({
    preheader: "Reset your Degepe account password",
    badge: "Security Notice",
    badgeTone: "brand",
    title: "Reset your password",
    greeting: `Hi ${input.displayName},`,
    paragraphs: [
      "We received a request to reset the password for your Degepe account. Click the button below to choose a new password.",
      "This single-use link expires in 60 minutes for your protection.",
    ],
    ctaLabel: "Reset Password",
    ctaUrl: input.resetUrl,
    footerNote:
      "If you did not request a password reset, you can safely ignore this email — your account remains secure.",
  });
  const text = `Hi ${input.displayName},\n\nReset your Degepe password using this single-use link (expires in 60 minutes):\n${input.resetUrl}\n\nIf you did not request this, ignore this email.`;
  return sendMail({
    to: input.to,
    subject: "Reset your Degepe password",
    html,
    text,
  });
}

export async function sendWelcomeEmail(input: { to: string; displayName: string }) {
  const html = renderPremiumEmailHtml({
    preheader: "Welcome to Degepe — your account is ready",
    badge: "Welcome",
    badgeTone: "success",
    title: "Welcome to Degepe!",
    greeting: `Hi ${input.displayName},`,
    paragraphs: [
      "Your free Degepe account has been created successfully. You can now add your social profiles or websites, verify ownership, join battles, and track your leaderboard performance.",
    ],
    details: [
      { label: "Account Email", value: input.to },
      { label: "Status", value: "Active" },
    ],
    ctaLabel: "Open Dashboard",
    ctaUrl: `${SITE_URL}/dashboard`,
    footerNote: "Need help verifying your channel or website? Reply directly to this email anytime.",
  });
  const text = `Hi ${input.displayName},\n\nWelcome to Degepe! Your account (${input.to}) is ready.\nOpen your dashboard: ${SITE_URL}/dashboard`;
  return sendMail({
    to: input.to,
    subject: "Welcome to Degepe!",
    html,
    text,
  });
}

export async function sendPaymentSubmittedEmail(input: {
  to: string;
  invoiceNumber: string;
  listingName: string;
  arena: string;
  amountUsd: string;
  gateway: string;
}) {
  const html = renderPremiumEmailHtml({
    preheader: `Payment request ${input.invoiceNumber} received`,
    badge: "Pending Admin Approval",
    badgeTone: "warning",
    title: "Payment request received",
    greeting: "Hello,",
    paragraphs: [
      "Thank you for submitting your promotional bid payment. Our admin team is reviewing and verifying your payment before activating your leaderboard rank.",
    ],
    details: [
      { label: "Invoice", value: input.invoiceNumber },
      { label: "Listing", value: input.listingName },
      { label: "Arena", value: input.arena.replace("_", " ") },
      { label: "Gateway", value: input.gateway },
      { label: "Amount (USD)", value: `$${input.amountUsd}` },
      { label: "Status", value: "Pending Approval" },
    ],
    ctaLabel: "View Payment Status",
    ctaUrl: `${SITE_URL}/dashboard?tab=transactions`,
    footerNote: "You will receive another email immediately once your payment is approved.",
  });
  const text = `Your payment request ${input.invoiceNumber} for ${input.listingName} ($${input.amountUsd} via ${input.gateway}) is pending admin approval.`;
  return sendMail({
    to: input.to,
    subject: `Payment Pending Approval — ${input.invoiceNumber}`,
    html,
    text,
  });
}

export async function sendPaymentDecisionEmail(input: {
  to: string;
  approved: boolean;
  invoiceNumber: string;
  listingName: string;
  arena: string;
  amountUsd: string;
  reason?: string;
}) {
  const html = renderPremiumEmailHtml({
    preheader: input.approved
      ? `Payment ${input.invoiceNumber} approved — you are live!`
      : `Update on payment ${input.invoiceNumber}`,
    badge: input.approved ? "Approved & Live" : "Not Approved",
    badgeTone: input.approved ? "success" : "danger",
    title: input.approved ? "Your payment has been approved!" : "Payment could not be approved",
    greeting: "Hello,",
    paragraphs: input.approved
      ? [
          "Great news! Our team has verified your payment and your promotional bid is now live on the leaderboard.",
        ]
      : [
          "We could not verify or approve your recent payment submission.",
          ...(input.reason ? [`Reason: ${input.reason}`] : []),
        ],
    details: [
      { label: "Invoice", value: input.invoiceNumber },
      { label: "Listing", value: input.listingName },
      { label: "Arena", value: input.arena.replace("_", " ") },
      { label: "Amount (USD)", value: `$${input.amountUsd}` },
      { label: "Status", value: input.approved ? "Approved" : "Rejected" },
    ],
    ctaLabel: input.approved ? "View Live Leaderboard" : "Contact Support",
    ctaUrl: input.approved ? `${SITE_URL}/` : `${SITE_URL}/contact`,
  });
  const text = input.approved
    ? `Your payment ${input.invoiceNumber} for ${input.listingName} ($${input.amountUsd}) is approved and live on Degepe.`
    : `Your payment ${input.invoiceNumber} for ${input.listingName} was not approved.${input.reason ? ` Reason: ${input.reason}` : ""}`;
  return sendMail({
    to: input.to,
    subject: input.approved
      ? `Payment Approved — ${input.invoiceNumber}`
      : `Payment Update — ${input.invoiceNumber}`,
    html,
    text,
  });
}

export async function sendTestEmail(to: string, overrideSettings?: EmailSettings) {
  const html = renderPremiumEmailHtml({
    preheader: "Degepe SMTP test email",
    badge: "SMTP Connected",
    badgeTone: "success",
    title: "Your email integration is working!",
    greeting: "Hi Admin,",
    paragraphs: [
      "This is a test email sent from your Degepe Admin Panel using the premium branded email template.",
      "Password reset links, welcome emails, and payment approval notifications are now ready to send.",
    ],
    details: [
      { label: "Recipient", value: to },
      { label: "Sent At (UTC)", value: new Date().toISOString().replace("T", " ").slice(0, 19) },
    ],
    ctaLabel: "Open Admin Panel",
    ctaUrl: `${SITE_URL}/admin?tab=email`,
  });
  const text = `Your Degepe email integration is working! Sent to ${to}.`;
  return sendMail({
    to,
    subject: "Degepe — Test Email Successful",
    html,
    text,
    overrideSettings,
  });
}
