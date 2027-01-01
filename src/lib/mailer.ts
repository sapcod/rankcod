import nodemailer from "nodemailer";
import {
  appendEmailLog,
  getEmailSettings,
  type EmailEventToggles,
  type EmailLogEvent,
  type EmailSettings,
} from "@/lib/email-settings";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://degepe.com").replace(/\/+$/, "");
const DEFAULT_LOGO_URL = `${SITE_URL}/degepe-logo-uploaded.png`;

export interface PremiumEmailOptions {
  preheader?: string;
  badge?: string;
  badgeTone?: "brand" | "success" | "warning" | "danger";
  title: string;
  greeting?: string;
  paragraphs: string[];
  details?: Array<{ label: string; value: string }>;
  highlightBox?: {
    title: string;
    items: string[];
    tone?: "brand" | "success" | "warning" | "danger";
  };
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  footerNote?: string;
  // Dynamic branding overrides (pulled from Admin Email Settings automatically)
  brand?: {
    companyName?: string;
    logoUrl?: string;
    brandColor?: string;
    supportEmail?: string;
    footerTagline?: string;
  };
}

function escapeHtml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getBadgeStyle(
  tone: PremiumEmailOptions["badgeTone"],
  brandColor: string
): { bg: string; fg: string; border: string } {
  switch (tone) {
    case "success":
      return { bg: "#ecfdf5", fg: "#047857", border: "#a7f3d0" };
    case "warning":
      return { bg: "#fffbeb", fg: "#b45309", border: "#fde68a" };
    case "danger":
      return { bg: "#fef2f2", fg: "#b91c1c", border: "#fecaca" };
    default:
      return { bg: "#fff4ee", fg: brandColor, border: "#ffd6be" };
  }
}

/**
 * Generates an ultra-clean, responsive, executive-grade HTML email template
 * using the company logo, brand color, and tagline managed by Admin.
 */
export function renderPremiumEmailHtml(opts: PremiumEmailOptions): string {
  const companyName = opts.brand?.companyName || "Degepe";
  const logoUrl = opts.brand?.logoUrl || DEFAULT_LOGO_URL;
  const brandColor = opts.brand?.brandColor || "#EB5000";
  const supportEmail = opts.brand?.supportEmail || "support@degepe.com";
  const footerTagline =
    opts.brand?.footerTagline || "Global Creator Storefront, Discovery & Paid Promotion";

  const badgeStyle = getBadgeStyle(opts.badgeTone, brandColor);
  const year = new Date().getFullYear();

  const detailsHtml =
    opts.details && opts.details.length > 0
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0 8px;border:1px solid #e5e7eb;border-radius:14px;background:#f8fafc;border-collapse:separate;overflow:hidden;">
          ${opts.details
            .map(
              (row, i) => `
              <tr>
                <td style="padding:11px 16px;font-size:12px;color:#64748b;font-weight:600;vertical-align:top;${i < opts.details!.length - 1 ? "border-bottom:1px solid #e5e7eb;" : ""}">${escapeHtml(row.label)}</td>
                <td align="right" style="padding:11px 16px;font-size:13px;color:#0f172a;font-weight:700;vertical-align:top;word-break:break-word;${i < opts.details!.length - 1 ? "border-bottom:1px solid #e5e7eb;" : ""}">${escapeHtml(row.value)}</td>
              </tr>`
            )
            .join("")}
        </table>`
      : "";

  const highlightHtml =
    opts.highlightBox && opts.highlightBox.items.length > 0
      ? (() => {
          const hs = getBadgeStyle(opts.highlightBox!.tone || "success", brandColor);
          return `<div style="margin:18px 0 6px;padding:15px 18px;border-radius:14px;background:${hs.bg};border:1px solid ${hs.border};">
            <p style="margin:0 0 8px;font-size:12px;font-weight:800;color:${hs.fg};text-transform:uppercase;letter-spacing:0.03em;">
              ${escapeHtml(opts.highlightBox!.title)}
            </p>
            <ul style="margin:0;padding-left:18px;color:#1e293b;font-size:13px;line-height:1.65;">
              ${opts.highlightBox!.items.map((it) => `<li style="margin:2px 0;">${escapeHtml(it)}</li>`).join("")}
            </ul>
          </div>`;
        })()
      : "";

  const ctaHtml =
    opts.ctaLabel && opts.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px auto 10px;">
          <tr>
            <td align="center" style="border-radius:12px;background:${escapeHtml(brandColor)};">
              <a href="${escapeHtml(opts.ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 30px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;letter-spacing:-0.01em;">
                ${escapeHtml(opts.ctaLabel)}
              </a>
            </td>
            ${
              opts.secondaryCtaLabel && opts.secondaryCtaUrl
                ? `<td style="width:10px;"></td>
                   <td align="center" style="border-radius:12px;border:1px solid #cbd5e1;background:#ffffff;">
                     <a href="${escapeHtml(opts.secondaryCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-size:13px;font-weight:700;color:#0f172a;text-decoration:none;border-radius:12px;">
                       ${escapeHtml(opts.secondaryCtaLabel)}
                     </a>
                   </td>`
                : ""
            }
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
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f5f7;padding:34px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;">
          <!-- Brand Header -->
          <tr>
            <td align="center" style="padding:0 0 20px;">
              <a href="${escapeHtml(SITE_URL)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
                <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(companyName)}" height="42" style="height:42px;width:auto;max-width:220px;display:block;border:0;outline:none;" />
              </a>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td style="background:#ffffff;border:1px solid #e5e7eb;border-radius:20px;overflow:hidden;box-shadow:0 6px 28px rgba(15,23,42,0.05);">
              <!-- Accent Top Strip -->
              <div style="height:4px;background:${escapeHtml(brandColor)};width:100%;"></div>
              <div style="padding:32px 30px;">
                ${
                  opts.badge
                    ? `<div style="margin:0 0 14px;">
                        <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${badgeStyle.bg};color:${badgeStyle.fg};border:1px solid ${badgeStyle.border};font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">
                          ${escapeHtml(opts.badge)}
                        </span>
                      </div>`
                    : ""
                }

                <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:800;letter-spacing:-0.02em;color:#0f172a;">
                  ${escapeHtml(opts.title)}
                </h1>

                ${
                  opts.greeting
                    ? `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334155;font-weight:500;">${escapeHtml(opts.greeting)}</p>`
                    : ""
                }

                ${opts.paragraphs
                  .map(
                    (p) =>
                      `<p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#475569;">${escapeHtml(p)}</p>`
                  )
                  .join("")}

                ${detailsHtml}
                ${highlightHtml}
                ${ctaHtml}

                ${
                  opts.footerNote
                    ? `<div style="margin-top:24px;padding-top:18px;border-top:1px solid #f1f5f9;">
                        <p style="margin:0;font-size:12px;line-height:1.55;color:#64748b;">${escapeHtml(opts.footerNote)}</p>
                      </div>`
                    : ""
                }
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:20px 12px 0;font-size:11px;line-height:1.65;color:#94a3b8;">
              <p style="margin:0;font-weight:700;color:#475569;">${escapeHtml(companyName)} &mdash; ${escapeHtml(footerTagline)}</p>
              <p style="margin:4px 0 0;">
                Need help? Contact <a href="mailto:${escapeHtml(supportEmail)}" style="color:${escapeHtml(brandColor)};text-decoration:none;font-weight:600;">${escapeHtml(supportEmail)}</a>
              </p>
              <p style="margin:6px 0 0;">
                <a href="${escapeHtml(SITE_URL)}" style="color:#64748b;text-decoration:none;">Website</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/me/purchases" style="color:#64748b;text-decoration:none;">My Purchases</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/terms" style="color:#94a3b8;text-decoration:none;">Terms</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/privacy" style="color:#94a3b8;text-decoration:none;">Privacy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(SITE_URL)}/contact" style="color:#94a3b8;text-decoration:none;">Support</a>
              </p>
              <p style="margin:8px 0 0;">&copy; ${year} ${escapeHtml(companyName)}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function brandFromSettings(settings: EmailSettings) {
  return {
    companyName: settings.companyName || settings.fromName || "Degepe",
    logoUrl: settings.logoUrl || DEFAULT_LOGO_URL,
    brandColor: settings.brandColor || "#EB5000",
    supportEmail: settings.supportEmail || settings.replyTo || settings.fromEmail || "support@degepe.com",
    footerTagline: settings.footerTagline || "Global Creator Storefront, Discovery & Paid Promotion",
  };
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
  event?: EmailLogEvent;
  eventToggleKey?: keyof EmailEventToggles;
  meta?: Record<string, unknown>;
  overrideSettings?: EmailSettings;
}): Promise<{ sent: boolean; skipped?: boolean; messageId?: string; error?: string }> {
  const settings = input.overrideSettings ?? (await getEmailSettings()).settings;
  const logEvent: EmailLogEvent = input.event ?? "GENERAL";

  if (!input.overrideSettings && input.eventToggleKey && settings.events?.[input.eventToggleKey] === false) {
    await appendEmailLog({
      event: logEvent,
      toEmail: input.to,
      subject: input.subject,
      status: "SKIPPED",
      error: `Event '${input.eventToggleKey}' disabled in Admin → Email Settings.`,
      meta: input.meta,
    });
    return { sent: false, skipped: true, error: `Email trigger '${input.eventToggleKey}' is disabled.` };
  }

  if (!settings.enabled && !input.overrideSettings) {
    await appendEmailLog({
      event: logEvent,
      toEmail: input.to,
      subject: input.subject,
      status: "SKIPPED",
      error: "Email sending is disabled in Admin → Email Settings.",
      meta: input.meta,
    });
    return { sent: false, skipped: true, error: "Email sending is disabled in Admin → Email Settings." };
  }
  if (!settings.host || !settings.user || !settings.pass) {
    await appendEmailLog({
      event: logEvent,
      toEmail: input.to,
      subject: input.subject,
      status: "FAILED",
      error: "SMTP credentials are incomplete.",
      meta: input.meta,
    });
    return {
      sent: false,
      error: "SMTP credentials are incomplete. Configure Gmail/SMTP in Admin → Email Settings.",
    };
  }

  try {
    const transporter = createTransport(settings);
    const fromEmail = settings.fromEmail || settings.user;
    const fromName = settings.fromName || settings.companyName || "Degepe";
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: input.to,
      replyTo: settings.replyTo || fromEmail,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    await appendEmailLog({
      event: logEvent,
      toEmail: input.to,
      subject: input.subject,
      status: "SENT",
      messageId: info.messageId,
      meta: input.meta,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send email via SMTP.";
    console.error("[Mailer] SMTP send error:", message);
    await appendEmailLog({
      event: logEvent,
      toEmail: input.to,
      subject: input.subject,
      status: "FAILED",
      error: message,
      meta: input.meta,
    });
    return { sent: false, error: message };
  }
}

// ============================================================
// 1. Welcome / Registration Email
// ============================================================
export async function sendWelcomeEmail(input: {
  to: string;
  displayName: string;
  role?: string;
}) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const html = renderPremiumEmailHtml({
    brand,
    preheader: `Welcome to ${brand.companyName} — your account is ready`,
    badge: "Welcome Aboard",
    badgeTone: "success",
    title: `Welcome to ${brand.companyName}!`,
    greeting: `Hi ${input.displayName},`,
    paragraphs: [
      `Your free ${brand.companyName} account has been created successfully. You can now launch your Creator Bio Storefront, sell digital products & courses, join battles, and track your performance in real time.`,
    ],
    details: [
      { label: "Account Email", value: input.to },
      ...(input.role ? [{ label: "Account Role", value: input.role }] : []),
      { label: "Status", value: "Active" },
      { label: "Created On (UTC)", value: new Date().toISOString().replace("T", " ").slice(0, 16) },
    ],
    highlightBox: {
      title: "Quick Start Checklist",
      tone: "brand",
      items: [
        "Set up your branded /bio/username storefront",
        "Add your social profiles, digital products, or courses",
        "Verify ownership to earn your blue verified badge",
      ],
    },
    ctaLabel: "Open Dashboard",
    ctaUrl: `${SITE_URL}/dashboard`,
    secondaryCtaLabel: "Explore Marketplace",
    secondaryCtaUrl: `${SITE_URL}/`,
    footerNote: `Need help getting started? Reply directly to this email or write to ${brand.supportEmail}.`,
  });
  const text = `Hi ${input.displayName},\n\nWelcome to ${brand.companyName}! Your account (${input.to}) is ready.\nOpen your dashboard: ${SITE_URL}/dashboard`;
  return sendMail({
    to: input.to,
    subject: `Welcome to ${brand.companyName}! Your account is ready`,
    html,
    text,
    event: "WELCOME",
    eventToggleKey: "welcome",
    meta: { role: input.role },
  });
}

// ============================================================
// 2. Password Reset Link Email
// ============================================================
export async function sendPasswordResetEmail(input: {
  to: string;
  displayName: string;
  resetUrl: string;
}) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const html = renderPremiumEmailHtml({
    brand,
    preheader: `Reset your ${brand.companyName} account password`,
    badge: "Security Notice",
    badgeTone: "brand",
    title: "Reset your password",
    greeting: `Hi ${input.displayName},`,
    paragraphs: [
      `We received a request to reset the password for your ${brand.companyName} account (${input.to}). Click the button below to choose a new password.`,
      "This single-use link expires in 60 minutes for your security.",
    ],
    details: [
      { label: "Account Email", value: input.to },
      { label: "Link Validity", value: "60 minutes (single-use)" },
    ],
    ctaLabel: "Reset Password",
    ctaUrl: input.resetUrl,
    footerNote:
      "If you did not request a password reset, you can safely ignore this email — your account remains secure.",
  });
  const text = `Hi ${input.displayName},\n\nReset your ${brand.companyName} password using this single-use link (expires in 60 minutes):\n${input.resetUrl}\n\nIf you did not request this, ignore this email.`;
  return sendMail({
    to: input.to,
    subject: `Reset your ${brand.companyName} password`,
    html,
    text,
    event: "PASSWORD_RESET",
    eventToggleKey: "passwordReset",
  });
}

// ============================================================
// 3. Password Changed Confirmation Email
// ============================================================
export async function sendPasswordChangedEmail(input: {
  to: string;
  displayName?: string;
}) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const html = renderPremiumEmailHtml({
    brand,
    preheader: `Your ${brand.companyName} password has been changed`,
    badge: "Password Updated",
    badgeTone: "success",
    title: "Your password was changed",
    greeting: `Hi ${input.displayName || input.to.split("@")[0]},`,
    paragraphs: [
      `This is a confirmation that the password for your ${brand.companyName} account (${input.to}) was just updated successfully.`,
      "If you made this change, no further action is needed.",
    ],
    details: [
      { label: "Account Email", value: input.to },
      { label: "Changed At (UTC)", value: new Date().toISOString().replace("T", " ").slice(0, 19) },
    ],
    ctaLabel: "Sign In Securely",
    ctaUrl: `${SITE_URL}/login`,
    secondaryCtaLabel: "Contact Support",
    secondaryCtaUrl: `${SITE_URL}/contact`,
    footerNote: `If you did NOT authorize this change, please reset your password immediately or contact ${brand.supportEmail}.`,
  });
  const text = `Hi,\n\nYour ${brand.companyName} password for ${input.to} was changed successfully.\nIf you did not do this, contact ${brand.supportEmail} immediately.`;
  return sendMail({
    to: input.to,
    subject: `${brand.companyName} — Your password was changed`,
    html,
    text,
    event: "PASSWORD_CHANGED",
    eventToggleKey: "passwordChanged",
  });
}

// ============================================================
// 4. Order Confirmation, Receipt & Product/Course/Service Delivery Email
// ============================================================
export interface OrderReceiptEmailInput {
  to: string;
  buyerName?: string;
  invoiceNumber: string;
  orderId?: string;
  paymentId?: string;
  purpose: string;
  itemTitle: string;
  itemTypeLabel?: string;
  itemDescription?: string;
  sellerName?: string;
  sellerHandle?: string;
  amountLabel: string;
  subtotalLabel?: string;
  discountLabel?: string;
  couponCode?: string;
  taxLabel?: string;
  gateway: string;
  mode?: string;
  accessDuration?: string;
  refundPolicy?: string;
  fulfillmentNote?: string;
  deliveryUrl?: string;
  includedItems?: string[];
  bookingSlotLabel?: string;
  supportEmail?: string;
}

export async function sendOrderReceiptAndDeliveryEmail(input: OrderReceiptEmailInput) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const typeLabel =
    input.itemTypeLabel ||
    (input.purpose === "BIO_COURSE"
      ? "Online Course"
      : input.purpose === "BIO_PRODUCT"
        ? "Digital Product"
        : input.purpose === "BOOKING"
          ? "Service / 1:1 Booking"
          : input.purpose === "BIO_PLAN"
            ? "Creator Subscription Plan"
            : input.purpose === "CPC_CAMPAIGN"
              ? "CPC Ad Campaign"
              : "Promotional Order");

  const invoiceUrl = `${SITE_URL}/invoice/${encodeURIComponent(input.invoiceNumber)}`;
  const thanksQs = new URLSearchParams({
    invoice: input.invoiceNumber,
    status: "success",
  });
  const thanksUrl = `${SITE_URL}/payment/success?${thanksQs.toString()}`;
  const purchasesUrl = `${SITE_URL}/me/purchases?email=${encodeURIComponent(input.to)}`;

  const details: Array<{ label: string; value: string }> = [
    { label: "Invoice / Order #", value: input.invoiceNumber },
    { label: "Item", value: input.itemTitle },
    { label: "Type", value: typeLabel },
    ...(input.sellerName ? [{ label: "Creator / Seller", value: input.sellerHandle ? `${input.sellerName} (@${input.sellerHandle})` : input.sellerName }] : []),
    ...(input.bookingSlotLabel ? [{ label: "Scheduled Slot", value: input.bookingSlotLabel }] : []),
    ...(input.subtotalLabel ? [{ label: "Subtotal", value: input.subtotalLabel }] : []),
    ...(input.couponCode && input.discountLabel
      ? [{ label: `Coupon (${input.couponCode})`, value: `-${input.discountLabel}` }]
      : []),
    ...(input.taxLabel ? [{ label: "Tax", value: input.taxLabel }] : []),
    { label: "Total Paid", value: input.amountLabel },
    { label: "Payment Method", value: `${input.gateway}${input.mode ? ` (${input.mode})` : ""}` },
    ...(input.paymentId ? [{ label: "Payment ID", value: input.paymentId }] : []),
    ...(input.orderId ? [{ label: "Order Ref", value: input.orderId }] : []),
    ...(input.accessDuration ? [{ label: "Access", value: input.accessDuration }] : []),
    ...(input.refundPolicy ? [{ label: "Refund Policy", value: input.refundPolicy }] : []),
    { label: "Payment Status", value: "Paid & Confirmed" },
    { label: "Date (UTC)", value: new Date().toISOString().replace("T", " ").slice(0, 16) },
  ];

  const highlights: string[] = [
    ...(input.includedItems ?? []),
    ...(input.fulfillmentNote ? [input.fulfillmentNote] : []),
    ...(input.deliveryUrl ? [`Direct access link: ${input.deliveryUrl}`] : []),
  ];

  const isStorePurchase =
    input.purpose === "BIO_PRODUCT" ||
    input.purpose === "BIO_COURSE" ||
    input.purpose === "BOOKING" ||
    input.purpose === "EVENT" ||
    input.purpose === "MEMBERSHIP";

  const primaryCtaUrl = input.deliveryUrl
    ? input.deliveryUrl
    : isStorePurchase
      ? purchasesUrl
      : thanksUrl;
  const primaryCtaLabel = input.deliveryUrl
    ? "Access Product / Service"
    : isStorePurchase
      ? "Open My Purchases"
      : "View Order & Receipt";

  const html = renderPremiumEmailHtml({
    brand,
    preheader: `Payment confirmed for ${input.itemTitle} — Invoice ${input.invoiceNumber}`,
    badge: "Payment Confirmed",
    badgeTone: "success",
    title: "Thank you for your purchase!",
    greeting: `Hi ${input.buyerName || input.to.split("@")[0]},`,
    paragraphs: [
      `Your payment for "${input.itemTitle}" has been confirmed successfully. Below is your complete payment receipt and access information.`,
      ...(input.itemDescription ? [input.itemDescription.slice(0, 320)] : []),
    ],
    details,
    ...(highlights.length > 0
      ? {
          highlightBox: {
            title: "What You Received & Access Info",
            tone: "success",
            items: highlights.slice(0, 10),
          },
        }
      : {}),
    ctaLabel: primaryCtaLabel,
    ctaUrl: primaryCtaUrl,
    secondaryCtaLabel: "View Tax Invoice",
    secondaryCtaUrl: invoiceUrl,
    footerNote: `Questions about your order? Contact ${input.supportEmail || brand.supportEmail} and reference invoice ${input.invoiceNumber}.`,
  });

  const text = [
    `Thank you for your purchase on ${brand.companyName}!`,
    `Invoice: ${input.invoiceNumber}`,
    `Item: ${input.itemTitle} (${typeLabel})`,
    `Total Paid: ${input.amountLabel}`,
    input.paymentId ? `Payment ID: ${input.paymentId}` : "",
    input.deliveryUrl ? `Access Link: ${input.deliveryUrl}` : `Order Details: ${thanksUrl}`,
    `Tax Invoice: ${invoiceUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return sendMail({
    to: input.to,
    subject: `Order Confirmed: ${input.itemTitle} (${input.invoiceNumber})`,
    html,
    text,
    event: isStorePurchase ? "PRODUCT_DELIVERY" : "PAYMENT_SUCCESS",
    eventToggleKey: isStorePurchase ? "productDelivery" : "paymentSuccess",
    meta: {
      invoiceNumber: input.invoiceNumber,
      purpose: input.purpose,
      paymentId: input.paymentId,
      amountLabel: input.amountLabel,
    },
  });
}

// ============================================================
// 5. Payment Failed Notification Email
// ============================================================
export async function sendPaymentFailedEmail(input: {
  to: string;
  buyerName?: string;
  invoiceNumber?: string;
  orderId?: string;
  paymentId?: string;
  itemTitle: string;
  amountLabel: string;
  gateway: string;
  reason?: string;
  retryUrl?: string;
}) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const retryUrl = input.retryUrl
    ? input.retryUrl.startsWith("http")
      ? input.retryUrl
      : `${SITE_URL}${input.retryUrl.startsWith("/") ? "" : "/"}${input.retryUrl}`
    : `${SITE_URL}/checkout`;

  const html = renderPremiumEmailHtml({
    brand,
    preheader: `Payment failed for ${input.itemTitle} — retry anytime`,
    badge: "Payment Failed",
    badgeTone: "danger",
    title: "Your payment could not be completed",
    greeting: `Hi ${input.buyerName || input.to.split("@")[0]},`,
    paragraphs: [
      `We were unable to process your payment for "${input.itemTitle}". Your order has not been charged permanently.`,
      "If any amount was debited by your bank/UPI app, it is automatically reversed within 5–7 business days.",
    ],
    details: [
      ...(input.invoiceNumber ? [{ label: "Reference #", value: input.invoiceNumber }] : []),
      { label: "Item", value: input.itemTitle },
      { label: "Attempted Amount", value: input.amountLabel },
      { label: "Gateway", value: input.gateway },
      ...(input.orderId ? [{ label: "Order ID", value: input.orderId }] : []),
      ...(input.paymentId ? [{ label: "Payment ID", value: input.paymentId }] : []),
      ...(input.reason ? [{ label: "Reason", value: input.reason }] : []),
      { label: "Status", value: "Failed" },
    ],
    ctaLabel: "Retry Payment",
    ctaUrl: retryUrl,
    secondaryCtaLabel: "Contact Support",
    secondaryCtaUrl: `${SITE_URL}/contact`,
    footerNote: `Need assistance completing your order? Write to ${brand.supportEmail}.`,
  });

  const text = `Hi,\n\nYour payment for ${input.itemTitle} (${input.amountLabel}) failed.${input.reason ? ` Reason: ${input.reason}` : ""}\nRetry anytime: ${retryUrl}`;
  return sendMail({
    to: input.to,
    subject: `Payment Failed — ${input.itemTitle}`,
    html,
    text,
    event: "PAYMENT_FAILED",
    eventToggleKey: "paymentFailed",
    meta: { invoiceNumber: input.invoiceNumber, orderId: input.orderId, reason: input.reason },
  });
}

// ============================================================
// 6. Admin Alert Email (New Order / Payment Failed)
// ============================================================
export async function sendAdminOrderAlertEmail(input: {
  event: "CAPTURED" | "FAILED";
  invoiceNumber: string;
  itemTitle: string;
  purpose: string;
  amountLabel: string;
  buyerName?: string;
  buyerEmail: string;
  gateway: string;
  mode?: string;
  paymentId?: string;
  reason?: string;
}) {
  const { settings } = await getEmailSettings();
  const to = (settings.adminAlertEmail || settings.supportEmail || settings.fromEmail || "").trim();
  if (!to || !to.includes("@")) {
    return { sent: false, skipped: true, error: "No admin alert email configured." };
  }
  const brand = brandFromSettings(settings);
  const ok = input.event === "CAPTURED";
  const html = renderPremiumEmailHtml({
    brand,
    preheader: ok
      ? `New payment received: ${input.amountLabel} — ${input.itemTitle}`
      : `Payment failed alert: ${input.itemTitle}`,
    badge: ok ? "Admin · New Payment" : "Admin · Payment Failed",
    badgeTone: ok ? "success" : "danger",
    title: ok ? `Payment received: ${input.amountLabel}` : `Payment failed: ${input.itemTitle}`,
    paragraphs: [
      ok
        ? "A customer just completed a payment on your platform."
        : "A customer payment attempt failed on your platform.",
    ],
    details: [
      { label: "Invoice #", value: input.invoiceNumber },
      { label: "Item", value: input.itemTitle },
      { label: "Purpose", value: input.purpose },
      { label: "Customer", value: input.buyerName ? `${input.buyerName} (${input.buyerEmail})` : input.buyerEmail },
      { label: "Amount", value: input.amountLabel },
      { label: "Gateway", value: `${input.gateway}${input.mode ? ` (${input.mode})` : ""}` },
      ...(input.paymentId ? [{ label: "Payment ID", value: input.paymentId }] : []),
      ...(input.reason ? [{ label: "Reason", value: input.reason }] : []),
    ],
    ctaLabel: "Manage in Admin Panel",
    ctaUrl: `${SITE_URL}/admin?tab=transactions`,
  });

  return sendMail({
    to,
    subject: ok
      ? `[Admin] New Order ${input.amountLabel} — ${input.itemTitle}`
      : `[Admin] Payment Failed — ${input.itemTitle}`,
    html,
    text: `${ok ? "New payment" : "Payment failed"}: ${input.itemTitle} (${input.amountLabel}) by ${input.buyerEmail}. Invoice: ${input.invoiceNumber}`,
    event: "ADMIN_ALERT",
    eventToggleKey: "adminOrderAlerts",
    meta: { invoiceNumber: input.invoiceNumber, event: input.event },
  });
}

// ============================================================
// 7. Legacy Manual Payment Request & Decision Emails
// ============================================================
export async function sendPaymentSubmittedEmail(input: {
  to: string;
  invoiceNumber: string;
  listingName: string;
  arena: string;
  amountUsd: string;
  gateway: string;
}) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const html = renderPremiumEmailHtml({
    brand,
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
    event: "PAYMENT_SUBMITTED",
    eventToggleKey: "paymentSubmitted",
    meta: { invoiceNumber: input.invoiceNumber },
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
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const html = renderPremiumEmailHtml({
    brand,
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
    ? `Your payment ${input.invoiceNumber} for ${input.listingName} ($${input.amountUsd}) is approved and live on ${brand.companyName}.`
    : `Your payment ${input.invoiceNumber} for ${input.listingName} was not approved.${input.reason ? ` Reason: ${input.reason}` : ""}`;
  return sendMail({
    to: input.to,
    subject: input.approved
      ? `Payment Approved — ${input.invoiceNumber}`
      : `Payment Update — ${input.invoiceNumber}`,
    html,
    text,
    event: "PAYMENT_DECISION",
    eventToggleKey: "paymentDecision",
    meta: { invoiceNumber: input.invoiceNumber, approved: input.approved },
  });
}

// ============================================================
// 8. Test Email (with optional template sample)
// ============================================================
export async function sendTestEmail(
  to: string,
  overrideSettings?: EmailSettings,
  template: "DEFAULT" | "WELCOME" | "PASSWORD_RESET" | "PASSWORD_CHANGED" | "PAYMENT_SUCCESS" | "PAYMENT_FAILED" = "DEFAULT"
) {
  const settings = overrideSettings ?? (await getEmailSettings()).settings;
  const brand = brandFromSettings(settings);

  const optsMap: Record<typeof template, { subject: string; opts: PremiumEmailOptions }> = {
    DEFAULT: {
      subject: `${brand.companyName} — Test Email Successful`,
      opts: {
        brand,
        preheader: `${brand.companyName} SMTP test email`,
        badge: "SMTP Connected",
        badgeTone: "success",
        title: "Your email integration is working!",
        greeting: "Hi Admin,",
        paragraphs: [
          `This is a test email sent from your ${brand.companyName} Admin Panel using your branded email template.`,
          "Registration welcome emails, password reset links, password change alerts, order receipts, product delivery links, and payment failure notices are all ready.",
        ],
        details: [
          { label: "Recipient", value: to },
          { label: "Company", value: brand.companyName },
          { label: "Sent At (UTC)", value: new Date().toISOString().replace("T", " ").slice(0, 19) },
        ],
        ctaLabel: "Open Admin Panel",
        ctaUrl: `${SITE_URL}/admin?tab=email`,
      },
    },
    WELCOME: {
      subject: `[Preview] Welcome to ${brand.companyName}!`,
      opts: {
        brand,
        badge: "Welcome Aboard",
        badgeTone: "success",
        title: `Welcome to ${brand.companyName}!`,
        greeting: "Hi Creator,",
        paragraphs: [`Your free ${brand.companyName} account is ready. Start building your storefront and selling digital products.`],
        details: [{ label: "Account Email", value: to }, { label: "Status", value: "Active" }],
        ctaLabel: "Open Dashboard",
        ctaUrl: `${SITE_URL}/dashboard`,
      },
    },
    PASSWORD_RESET: {
      subject: `[Preview] Reset your ${brand.companyName} password`,
      opts: {
        brand,
        badge: "Security Notice",
        badgeTone: "brand",
        title: "Reset your password",
        greeting: "Hi Creator,",
        paragraphs: ["We received a request to reset your password. This single-use link expires in 60 minutes."],
        ctaLabel: "Reset Password",
        ctaUrl: `${SITE_URL}/forgot-password`,
      },
    },
    PASSWORD_CHANGED: {
      subject: `[Preview] Your ${brand.companyName} password was changed`,
      opts: {
        brand,
        badge: "Password Updated",
        badgeTone: "success",
        title: "Your password was changed",
        greeting: "Hi Creator,",
        paragraphs: ["Your account password was updated successfully."],
        ctaLabel: "Sign In Securely",
        ctaUrl: `${SITE_URL}/login`,
      },
    },
    PAYMENT_SUCCESS: {
      subject: `[Preview] Order Confirmed — Sample Product (DGP-2026-0001)`,
      opts: {
        brand,
        badge: "Payment Confirmed",
        badgeTone: "success",
        title: "Thank you for your purchase!",
        greeting: "Hi Buyer,",
        paragraphs: ["Your payment has been confirmed. Here is your full receipt and product access."],
        details: [
          { label: "Invoice #", value: "DGP-2026-0001" },
          { label: "Item", value: "Sample Digital Guide / Course" },
          { label: "Total Paid", value: "₹499.00" },
          { label: "Status", value: "Paid & Confirmed" },
        ],
        highlightBox: {
          title: "What You Received",
          tone: "success",
          items: ["Instant protected digital download", "Lifetime future updates included"],
        },
        ctaLabel: "Open My Purchases",
        ctaUrl: `${SITE_URL}/me/purchases`,
        secondaryCtaLabel: "View Tax Invoice",
        secondaryCtaUrl: `${SITE_URL}/invoice/DGP-2026-0001`,
      },
    },
    PAYMENT_FAILED: {
      subject: `[Preview] Payment Failed — Sample Product`,
      opts: {
        brand,
        badge: "Payment Failed",
        badgeTone: "danger",
        title: "Your payment could not be completed",
        greeting: "Hi Buyer,",
        paragraphs: ["We could not complete your payment. No permanent charge was made."],
        details: [
          { label: "Item", value: "Sample Digital Guide / Course" },
          { label: "Amount", value: "₹499.00" },
          { label: "Reason", value: "Bank declined transaction (sample)" },
        ],
        ctaLabel: "Retry Payment",
        ctaUrl: `${SITE_URL}/checkout`,
      },
    },
  };

  const chosen = optsMap[template] ?? optsMap.DEFAULT;
  const html = renderPremiumEmailHtml(chosen.opts);
  const text = `${chosen.opts.title} — test preview sent to ${to}.`;
  return sendMail({
    to,
    subject: chosen.subject,
    html,
    text,
    event: "TEST",
    meta: { template },
    overrideSettings,
  });
}

// ============================================================
// 8. Email OTP Verification Code (Anti-Spam Step-by-Step Sign-Up)
// ============================================================
export async function sendEmailOtpMail(input: {
  to: string;
  displayName?: string;
  otp: string;
}) {
  const { settings } = await getEmailSettings();
  const brand = brandFromSettings(settings);
  const firstName = (input.displayName || "").trim().split(/\s+/)[0] || "friend";
  const html = renderPremiumEmailHtml({
    brand,
    preheader: `Your verification code is ${input.otp}`,
    badge: "Quick Check",
    badgeTone: "brand",
    title: `Here's your code: ${input.otp}`,
    greeting: `Hey ${firstName},`,
    paragraphs: [
      `Really glad you're joining ${brand.companyName}. Just type this 6-digit code in the sign-up window so we know this inbox really belongs to you:`,
      "It stays valid for the next 10 minutes. If you didn't ask for it, no worries at all — you can simply close this email.",
    ],
    details: [
      { label: "Your Verification Code", value: input.otp },
      { label: "Valid For", value: "10 minutes" },
      { label: "Email", value: input.to },
    ],
    footerNote: `Never share this code with anyone. Questions? Reply anytime — a real person reads ${brand.supportEmail}.`,
  });
  const text = `Hey ${firstName},\n\nYour ${brand.companyName} verification code is: ${input.otp}\n\nIt expires in 10 minutes. If you didn't request this, you can safely ignore this email.`;
  return sendMail({
    to: input.to,
    subject: `${input.otp} is your ${brand.companyName} verification code`,
    html,
    text,
    event: "EMAIL_OTP",
  });
}
