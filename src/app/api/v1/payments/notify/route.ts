import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendPaymentDecisionEmail, sendPaymentSubmittedEmail } from "@/lib/mailer";
import { notifyTelegramPayment } from "@/lib/telegram-notify";

const NotifySchema = z.object({
  type: z.enum(["SUBMITTED", "APPROVED", "REJECTED"]),
  to: z.string().email(),
  invoiceNumber: z.string().min(1),
  listingName: z.string().min(1),
  arena: z.string().min(1),
  amountUsd: z.string().min(1),
  gateway: z.string().optional().default("STRIPE"),
  reason: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = NotifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid notification payload." }, { status: 400 });
    }

    const d = parsed.data;
    void notifyTelegramPayment({
      event: d.type,
      amountLabel: `$${d.amountUsd}`,
      gateway: d.gateway,
      payerEmail: d.to,
      itemTitle: d.listingName,
      arena: d.arena,
      invoiceNumber: d.invoiceNumber,
      reason: d.reason,
    }).catch(() => {});

    const res =
      d.type === "SUBMITTED"
        ? await sendPaymentSubmittedEmail({
            to: d.to,
            invoiceNumber: d.invoiceNumber,
            listingName: d.listingName,
            arena: d.arena,
            amountUsd: d.amountUsd,
            gateway: d.gateway,
          })
        : await sendPaymentDecisionEmail({
            to: d.to,
            approved: d.type === "APPROVED",
            invoiceNumber: d.invoiceNumber,
            listingName: d.listingName,
            arena: d.arena,
            amountUsd: d.amountUsd,
            reason: d.reason,
          });

    return NextResponse.json({ ok: true, sent: res.sent, error: res.error });
  } catch {
    return NextResponse.json({ ok: false, sent: false }, { status: 500 });
  }
}
