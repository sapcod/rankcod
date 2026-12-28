import { NextRequest, NextResponse } from "next/server";
import { getRazorpayInvoiceByNumber } from "@/lib/razorpay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ invoiceNumber: string }> }
) {
  const { invoiceNumber } = await context.params;
  const invoice = await getRazorpayInvoiceByNumber(decodeURIComponent(invoiceNumber));
  if (!invoice) {
    return NextResponse.json({ ok: false, error: "Invoice not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, invoice });
}
