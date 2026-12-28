import {
  getTelegramSettings,
  type TelegramSettings,
} from "@/lib/telegram-settings";

export function escapeTelegramHtml(input: string | number | null | undefined): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatIstTimestamp(date = new Date()): string {
  try {
    return (
      new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "medium",
        hour12: true,
      }).format(date) + " IST"
    );
  } catch {
    return date.toISOString();
  }
}

function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://degepe.com"
  ).replace(/\/$/, "");
}

export async function sendTelegramMessage(params: {
  text: string;
  overrideSettings?: Pick<TelegramSettings, "enabled" | "botToken" | "chatId">;
  bypassEnabledCheck?: boolean;
}): Promise<{ sent: boolean; messageId?: number; error?: string }> {
  const { settings } = await getTelegramSettings();
  const active = params.overrideSettings
    ? {
        ...settings,
        ...params.overrideSettings,
      }
    : settings;

  if (!params.bypassEnabledCheck && !active.enabled) {
    return { sent: false, error: "Telegram notifications are disabled." };
  }
  const botToken = active.botToken?.trim();
  const chatId = active.chatId?.trim();
  if (!botToken || !chatId) {
    return { sent: false, error: "Telegram Bot Token or Chat/Channel ID is missing." };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: params.text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };

    if (!res.ok || !data?.ok) {
      const errMsg = data?.description || `Telegram API error (HTTP ${res.status})`;
      console.error("[TelegramNotify] sendMessage failed:", errMsg);
      return { sent: false, error: errMsg };
    }

    return { sent: true, messageId: data.result?.message_id };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Telegram request failed";
    console.error("[TelegramNotify] sendMessage exception:", errMsg);
    return { sent: false, error: errMsg };
  } finally {
    clearTimeout(timeout);
  }
}

export async function notifyTelegramRegistration(input: {
  userId?: string;
  displayName: string;
  email: string;
  role?: string;
  countryCode?: string;
  source?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const { settings } = await getTelegramSettings();
  if (!settings.enabled || !settings.notifyOnRegistration) {
    return { sent: false, error: "Registration notifications disabled." };
  }

  const lines = [
    `<b>🎉 New User Registration — Degepe</b>`,
    ``,
    `👤 <b>Name:</b> ${escapeTelegramHtml(input.displayName || "User")}`,
    `📧 <b>Email:</b> <code>${escapeTelegramHtml(input.email)}</code>`,
    `🏷 <b>Role:</b> ${escapeTelegramHtml(input.role || "USER")}`,
  ];
  if (input.countryCode) {
    lines.push(`🌍 <b>Country:</b> ${escapeTelegramHtml(input.countryCode)}`);
  }
  if (input.userId) {
    lines.push(`🆔 <b>User ID:</b> <code>${escapeTelegramHtml(input.userId)}</code>`);
  }
  if (input.source) {
    lines.push(`🔗 <b>Source:</b> ${escapeTelegramHtml(input.source)}`);
  }
  lines.push(`🕒 <b>Time:</b> ${escapeTelegramHtml(formatIstTimestamp())}`);
  lines.push(``);
  lines.push(`🌐 <a href="${escapeTelegramHtml(getSiteUrl())}/admin">Open Admin Panel</a>`);

  return sendTelegramMessage({ text: lines.join("\n") });
}

export type TelegramPaymentEvent =
  | "CAPTURED"
  | "SUCCEEDED"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED";

export async function notifyTelegramPayment(input: {
  event: TelegramPaymentEvent;
  amountLabel: string;
  gateway?: string;
  payerName?: string;
  payerEmail?: string;
  itemTitle?: string;
  arena?: string;
  invoiceNumber?: string;
  orderId?: string;
  paymentId?: string;
  reason?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const { settings } = await getTelegramSettings();
  if (!settings.enabled) {
    return { sent: false, error: "Telegram notifications disabled." };
  }

  const isAllowed =
    input.event === "CAPTURED" || input.event === "SUCCEEDED"
      ? settings.notifyOnPayment
      : input.event === "SUBMITTED"
        ? settings.notifyOnPaymentSubmitted
        : input.event === "APPROVED"
          ? settings.notifyOnPaymentApproved
          : settings.notifyOnPaymentRejected;

  if (!isAllowed) {
    return { sent: false, error: `Payment event ${input.event} notifications disabled.` };
  }

  const headerMap: Record<TelegramPaymentEvent, string> = {
    CAPTURED: "💰 <b>Payment Captured — Degepe</b>",
    SUCCEEDED: "💰 <b>Payment Received — Degepe</b>",
    SUBMITTED: "🧾 <b>Payment Submitted (Pending) — Degepe</b>",
    APPROVED: "✅ <b>Payment Approved — Degepe</b>",
    REJECTED: "❌ <b>Payment Rejected — Degepe</b>",
  };

  const lines = [
    headerMap[input.event],
    ``,
    `💵 <b>Amount:</b> <b>${escapeTelegramHtml(input.amountLabel)}</b>`,
    `🏦 <b>Gateway:</b> ${escapeTelegramHtml(input.gateway || "Online")}`,
  ];
  if (input.itemTitle) {
    lines.push(`📦 <b>Item:</b> ${escapeTelegramHtml(input.itemTitle)}`);
  }
  if (input.arena) {
    lines.push(`🏆 <b>Arena:</b> ${escapeTelegramHtml(input.arena)}`);
  }
  if (input.payerName) {
    lines.push(`👤 <b>Payer:</b> ${escapeTelegramHtml(input.payerName)}`);
  }
  if (input.payerEmail) {
    lines.push(`📧 <b>Email:</b> <code>${escapeTelegramHtml(input.payerEmail)}</code>`);
  }
  if (input.invoiceNumber) {
    lines.push(`🧾 <b>Invoice:</b> <code>${escapeTelegramHtml(input.invoiceNumber)}</code>`);
  }
  if (input.orderId) {
    lines.push(`🔖 <b>Order ID:</b> <code>${escapeTelegramHtml(input.orderId)}</code>`);
  }
  if (input.paymentId) {
    lines.push(`💳 <b>Payment ID:</b> <code>${escapeTelegramHtml(input.paymentId)}</code>`);
  }
  if (input.reason) {
    lines.push(`📝 <b>Reason:</b> ${escapeTelegramHtml(input.reason)}`);
  }
  lines.push(`🕒 <b>Time:</b> ${escapeTelegramHtml(formatIstTimestamp())}`);
  lines.push(``);
  lines.push(`🌐 <a href="${escapeTelegramHtml(getSiteUrl())}/admin/payments">Open Admin Payments</a>`);

  return sendTelegramMessage({ text: lines.join("\n") });
}

export async function sendTelegramTestMessage(
  override?: Partial<Pick<TelegramSettings, "botToken" | "chatId">>
): Promise<{ sent: boolean; messageId?: number; error?: string }> {
  const { settings } = await getTelegramSettings();
  const botToken = override?.botToken?.trim() || settings.botToken;
  const chatId = override?.chatId?.trim() || settings.chatId;

  const text = [
    `<b>✅ Degepe Telegram Alerts Connected!</b>`,
    ``,
    `Your Telegram channel/chat is now linked to <b>Degepe</b>.`,
    `You will receive real-time alerts for new registrations and payments.`,
    ``,
    `🕒 <b>Time:</b> ${escapeTelegramHtml(formatIstTimestamp())}`,
    `🌐 <a href="${escapeTelegramHtml(getSiteUrl())}/admin">Open Admin Panel</a>`,
  ].join("\n");

  return sendTelegramMessage({
    text,
    bypassEnabledCheck: true,
    overrideSettings: { enabled: true, botToken, chatId },
  });
}
