import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature, isPaymentReconciled } from "@/services/payments";

const webhookSchema = z.object({
  eventId: z.string().min(4),
  provider: z.string().min(2),
  eventType: z.enum(["payment.succeeded", "payment.failed", "payment.refunded", "payment.chargeback"]),
  paymentOrderId: z.string().uuid(),
  settledUsdCents: z.number().int().nonnegative(),
  settlementCurrency: z.string().length(3).toUpperCase().default("USD"),
  settlementAmountMinor: z.number().int().nonnegative().optional(),
});

export async function POST(req: NextRequest) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET || "";
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-crestrank-signature");
  const timestamp = req.headers.get("x-crestrank-timestamp");

  const sigCheck = verifyWebhookSignature({
    rawBody,
    signatureHeader: signature,
    timestampHeader: timestamp,
    secret,
  });

  if (!sigCheck.valid) {
    return NextResponse.json({ error: sigCheck.reason ?? "Invalid signature." }, { status: 401 });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = webhookSchema.safeParse(parsedBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook schema." }, { status: 422 });
  }

  const data = parsed.data;

  try {
    // Replay protection
    const duplicateEvent = await prisma.paymentEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: data.provider,
          providerEventId: data.eventId,
        },
      },
    });
    if (duplicateEvent) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    await prisma.$transaction(async (tx) => {
      const order = await tx.paymentOrder.findUnique({
        where: { id: data.paymentOrderId },
      });

      await tx.paymentEvent.create({
        data: {
          paymentOrderId: order?.id ?? null,
          provider: data.provider,
          providerEventId: data.eventId,
          eventType: data.eventType,
          payload: parsedBody as object,
          signatureValid: true,
        },
      });

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (data.eventType === "payment.succeeded") {
        if (order.status === "SUCCEEDED") return;

        if (!isPaymentReconciled(order.usdAmountCents, data.settledUsdCents)) {
          await tx.riskEvent.create({
            data: {
              eventType: "UNDERPAID_PAYMENT",
              severity: "HIGH",
              summary: `Order ${order.id} settled ${data.settledUsdCents} < quoted ${order.usdAmountCents} cents`,
              metadata: { paymentOrderId: order.id, settledUsdCents: data.settledUsdCents },
            },
          });
          return;
        }

        // Row-level lock on competition_entries inside PostgreSQL transaction
        await tx.$queryRaw`
          SELECT id FROM competition_entries WHERE id = ${order.competitionEntryId}::uuid FOR UPDATE
        `;

        const entry = await tx.competitionEntry.findUniqueOrThrow({
          where: { id: order.competitionEntryId },
        });

        const previousAmount = entry.currentBidUsdCents;
        const newAmount = previousAmount + order.usdAmountCents;
        const now = new Date();

        await tx.financialLedger.create({
          data: {
            paymentOrderId: order.id,
            entryType: "BID_CREDIT",
            amountUsdCents: order.usdAmountCents,
            currency: "USD",
            description: `Confirmed bid increment for entry ${entry.id}`,
          },
        });

        await tx.bid.create({
          data: {
            competitionEntryId: entry.id,
            paymentOrderId: order.id,
            previousAmountCents: previousAmount,
            newAmountCents: newAmount,
            incrementCents: order.usdAmountCents,
            confirmedAt: now,
          },
        });

        await tx.bidTransaction.create({
          data: {
            competitionEntryId: entry.id,
            paymentOrderId: order.id,
            deltaUsdCents: order.usdAmountCents,
            balanceAfterCents: newAmount,
            reason: "CONFIRMED_PAYMENT",
          },
        });

        await tx.competitionEntry.update({
          where: { id: entry.id },
          data: {
            currentBidUsdCents: newAmount,
            totalContributedCents: entry.totalContributedCents + order.usdAmountCents,
            firstConfirmedPaymentAt: entry.firstConfirmedPaymentAt ?? now,
            lastConfirmedPaymentAt: now,
          },
        });

        await tx.listing.update({
          where: { id: entry.listingId },
          data: { status: "ACTIVE" },
        });

        await tx.paymentOrder.update({
          where: { id: order.id },
          data: {
            status: "SUCCEEDED",
            paidAt: now,
            settlementCurrency: data.settlementCurrency,
            settlementAmountMinor: data.settlementAmountMinor ?? data.settledUsdCents,
          },
        });

        await tx.activityEvent.create({
          data: {
            eventType: "BID_CONFIRMED",
            actorLabel: "Verified Advertiser",
            summary: `Confirmed bid increment of $${(order.usdAmountCents / 100).toFixed(2)}.`,
            isPublic: true,
          },
        });
      } else if (data.eventType === "payment.failed") {
        await tx.paymentOrder.update({
          where: { id: order.id },
          data: { status: "FAILED" },
        });
      } else if (data.eventType === "payment.refunded") {
        await tx.paymentOrder.update({
          where: { id: order.id },
          data: { status: "REFUNDED" },
        });
      } else if (data.eventType === "payment.chargeback") {
        await tx.paymentOrder.update({
          where: { id: order.id },
          data: { status: "CHARGEBACK" },
        });
      }
    });

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
