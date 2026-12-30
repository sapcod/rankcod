import { NextRequest, NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import {
  ensureRazorpayTables,
  getRazorpayInvoiceByNumber,
} from "@/lib/razorpay-server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const invoiceNumber = req.nextUrl.searchParams.get("invoice")?.trim() || "";
  const orderId = req.nextUrl.searchParams.get("orderId")?.trim() || "";

  if (!invoiceNumber && !orderId) {
    return NextResponse.json({ ok: false, error: "Provide invoice or orderId." }, { status: 400 });
  }

  try {
    let txData: {
      invoiceNumber: string;
      purpose: string;
      mode: string;
      status: string;
      razorpayOrderId: string;
      razorpayPaymentId: string | null;
      amountMinor: number;
      subtotalMinor: number;
      taxMinor: number;
      feeMinor: number;
      currency: string;
      itemTitle: string;
      itemRefId: string | null;
      payerName: string | null;
      payerEmail: string;
      metadata: Record<string, unknown> | null;
      paidAt: string | null;
      createdAt: string;
    } | null = null;

    if (isDatabaseConfigured() && (await ensureRazorpayTables())) {
      const row = invoiceNumber
        ? await prisma.razorpayTransaction.findUnique({ where: { invoiceNumber } })
        : await prisma.razorpayTransaction.findUnique({ where: { razorpayOrderId: orderId } });

      if (row) {
        let metadata: Record<string, unknown> | null = null;
        if (row.metadataJson) {
          try {
            metadata = JSON.parse(row.metadataJson) as Record<string, unknown>;
          } catch {
            metadata = null;
          }
        }
        txData = {
          invoiceNumber: row.invoiceNumber,
          purpose: row.purpose,
          mode: row.mode,
          status: row.status,
          razorpayOrderId: row.razorpayOrderId,
          razorpayPaymentId: row.razorpayPaymentId,
          amountMinor: row.amountMinor,
          subtotalMinor: row.subtotalMinor,
          taxMinor: row.taxMinor,
          feeMinor: row.feeMinor,
          currency: row.currency,
          itemTitle: row.itemTitle,
          itemRefId: row.itemRefId,
          payerName: row.payerName,
          payerEmail: row.payerEmail,
          metadata,
          paidAt: row.paidAt ? row.paidAt.toISOString() : null,
          createdAt: row.createdAt.toISOString(),
        };
      }
    }

    const invoice = invoiceNumber ? await getRazorpayInvoiceByNumber(invoiceNumber) : null;

    if (!txData && !invoice) {
      return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json(
      { ok: true, transaction: txData, invoice },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[GET /api/v1/payments/order-details] error:", err);
    return NextResponse.json({ ok: false, error: "Could not load order details." }, { status: 500 });
  }
}
