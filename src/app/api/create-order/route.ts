import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import {
  generateInvoiceNumber,
  getActiveRazorpayCredentials,
  recordRazorpayOrder,
  type RazorpayPurpose,
} from "@/lib/razorpay-server";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const ALLOWED_CURRENCIES = new Set([
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AED",
  "SGD",
  "AUD",
  "CAD",
]);
const MAX_AMOUNT_MINOR = 100_000_000; // 1,000,000 major units safety cap

const VALID_PURPOSES = new Set<string>([
  "LEADERBOARD_SPONSORSHIP",
  "BIO_PRODUCT",
  "BIO_COURSE",
  "BIO_PLAN",
  "CPC_CAMPAIGN",
  "GENERAL",
]);

export async function POST(req: NextRequest) {
  try {
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = checkRateLimit(`rzp-create-order:${clientIp}`, 20, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many payment order requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const { config, mode, keyId, keySecret } = await getActiveRazorpayCredentials();

    if (!config.enabled) {
      return NextResponse.json(
        { error: "Razorpay gateway is currently disabled by admin." },
        { status: 503 }
      );
    }

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: `Razorpay ${mode} credentials are not configured.` },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => null)) as {
      amount?: unknown;
      currency?: unknown;
      receipt?: unknown;
      purpose?: unknown;
      itemTitle?: unknown;
      itemRefId?: unknown;
      usdAmountCents?: unknown;
      subtotalMinor?: unknown;
      taxMinor?: unknown;
      feeMinor?: unknown;
      payerName?: unknown;
      payerEmail?: unknown;
      payerContact?: unknown;
      metadata?: unknown;
    } | null;

    const amount = Number(body?.amount);
    if (
      !Number.isFinite(amount) ||
      !Number.isInteger(amount) ||
      amount < 100 ||
      amount > MAX_AMOUNT_MINOR
    ) {
      return NextResponse.json(
        { error: "Invalid amount. Must be an integer between 100 and 100,000,000 minor units." },
        { status: 400 }
      );
    }

    const purposeRaw =
      typeof body?.purpose === "string" ? body.purpose.toUpperCase() : "GENERAL";
    const purpose = (
      VALID_PURPOSES.has(purposeRaw) ? purposeRaw : "GENERAL"
    ) as RazorpayPurpose;

    if (
      (purpose === "LEADERBOARD_SPONSORSHIP" && !config.enableLeaderboard) ||
      ((purpose === "BIO_PRODUCT" || purpose === "BIO_COURSE") && !config.enableBioStore) ||
      (purpose === "BIO_PLAN" && !config.enablePlans) ||
      (purpose === "CPC_CAMPAIGN" && !config.enableCpc)
    ) {
      return NextResponse.json(
        { error: "Razorpay is disabled for this payment category." },
        { status: 503 }
      );
    }

    const currency =
      typeof body?.currency === "string" && body.currency.trim()
        ? body.currency.trim().toUpperCase()
        : (config.defaultCurrency || "INR").toUpperCase();

    if (!ALLOWED_CURRENCIES.has(currency)) {
      return NextResponse.json(
        { error: `Unsupported currency: ${currency}` },
        { status: 400 }
      );
    }

    const invoiceNumber = await generateInvoiceNumber(config.invoicePrefix);
    const receipt =
      typeof body?.receipt === "string" && body.receipt.trim()
        ? body.receipt.trim().slice(0, 40)
        : invoiceNumber.slice(0, 40);

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt,
      notes: {
        purpose,
        invoice_number: invoiceNumber,
        mode,
      },
    });

    const subtotalMinor =
      Number.isInteger(Number(body?.subtotalMinor)) && Number(body?.subtotalMinor) >= 0
        ? Number(body?.subtotalMinor)
        : amount;
    const taxMinor =
      Number.isInteger(Number(body?.taxMinor)) && Number(body?.taxMinor) >= 0
        ? Number(body?.taxMinor)
        : 0;
    const feeMinor =
      Number.isInteger(Number(body?.feeMinor)) && Number(body?.feeMinor) >= 0
        ? Number(body?.feeMinor)
        : 0;
    const usdAmountCents =
      Number.isInteger(Number(body?.usdAmountCents)) && Number(body?.usdAmountCents) >= 0
        ? Number(body?.usdAmountCents)
        : 0;

    const tx = await recordRazorpayOrder({
      razorpayOrderId: order.id,
      receipt,
      invoiceNumber,
      purpose,
      mode,
      amountMinor: Number(order.amount),
      subtotalMinor,
      taxMinor,
      feeMinor,
      currency: order.currency,
      usdAmountCents,
      itemTitle:
        typeof body?.itemTitle === "string" && body.itemTitle.trim()
          ? body.itemTitle.trim()
          : `Degepe ${purpose.replace(/_/g, " ")}`,
      itemRefId: typeof body?.itemRefId === "string" ? body.itemRefId : undefined,
      payerName: typeof body?.payerName === "string" ? body.payerName : undefined,
      payerEmail:
        typeof body?.payerEmail === "string" && body.payerEmail.includes("@")
          ? body.payerEmail
          : "customer@degepe.com",
      payerContact:
        typeof body?.payerContact === "string" ? body.payerContact : undefined,
      metadata:
        body?.metadata && typeof body.metadata === "object"
          ? (body.metadata as Record<string, unknown>)
          : undefined,
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId,
      mode,
      invoice_number: tx.invoiceNumber,
      transaction_id: tx.id,
    });
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" &&
      err !== null &&
      "statusCode" in err &&
      typeof (err as { statusCode?: unknown }).statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : 500;

    if (statusCode === 401) {
      return NextResponse.json(
        { error: "Razorpay authentication failed. Check your Key ID & Secret." },
        { status: 401 }
      );
    }

    console.error("[POST /api/create-order] error:", err);
    return NextResponse.json(
      { error: "Failed to create Razorpay order." },
      { status: 500 }
    );
  }
}
