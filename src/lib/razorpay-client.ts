"use client";

export interface RazorpayCheckoutOptions {
  amountMinor: number; // paise for INR, cents for USD
  currency?: string;
  receipt?: string;
  purpose:
    | "LEADERBOARD_SPONSORSHIP"
    | "BIO_PRODUCT"
    | "BIO_COURSE"
    | "BIO_PLAN"
    | "CPC_CAMPAIGN"
    | "GENERAL";
  itemTitle: string;
  itemRefId?: string;
  usdAmountCents?: number;
  subtotalMinor?: number;
  taxMinor?: number;
  feeMinor?: number;
  payerName?: string;
  payerEmail: string;
  payerContact?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface RazorpayCheckoutResult {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
  orderId?: string;
  paymentId?: string;
  invoiceNumber?: string;
  mode?: "TEST" | "LIVE";
  currency?: string;
  amountMinor?: number;
}

interface RzpSuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RzpFailed {
  error?: { description?: string; reason?: string; metadata?: { payment_id?: string; order_id?: string } };
}

interface RzpInstance {
  open: () => void;
  on: (event: "payment.failed", handler: (resp: RzpFailed) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RzpInstance;
  }
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Unified Razorpay Standard Checkout launcher used across:
 * - /checkout (Leaderboard Sponsorships)
 * - /bio/[username] (Digital Products & Online Courses)
 * - PackageCheckoutModal (Bio Subscriptions & CPC Campaigns)
 *
 * Creates a real Razorpay order saved in MySQL, opens the modal,
 * verifies HMAC-SHA256 signature on the server, and generates a real invoice.
 */
export async function openRazorpayCheckout(
  opts: RazorpayCheckoutOptions
): Promise<RazorpayCheckoutResult> {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    return { ok: false, error: "Could not load Razorpay Checkout SDK. Please check your internet connection." };
  }

  let orderRes: Response;
  try {
    orderRes = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Math.round(opts.amountMinor),
        currency: (opts.currency || "INR").toUpperCase(),
        receipt: opts.receipt,
        purpose: opts.purpose,
        itemTitle: opts.itemTitle,
        itemRefId: opts.itemRefId,
        usdAmountCents: opts.usdAmountCents,
        subtotalMinor: opts.subtotalMinor,
        taxMinor: opts.taxMinor,
        feeMinor: opts.feeMinor,
        payerName: opts.payerName,
        payerEmail: opts.payerEmail,
        payerContact: opts.payerContact,
        metadata: opts.metadata,
      }),
    });
  } catch {
    return { ok: false, error: "Network error while creating Razorpay order." };
  }

  const orderData = (await orderRes.json().catch(() => null)) as {
    order_id?: string;
    amount?: number;
    currency?: string;
    key_id?: string;
    mode?: "TEST" | "LIVE";
    invoice_number?: string;
    error?: string;
  } | null;

  if (!orderRes.ok || !orderData?.order_id) {
    return {
      ok: false,
      error: orderData?.error || "Failed to create Razorpay order.",
    };
  }

  const publicKey = orderData.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!publicKey) {
    return { ok: false, error: "Razorpay public key is not configured." };
  }

  return new Promise<RazorpayCheckoutResult>((resolve) => {
    let settled = false;
    const finish = (res: RazorpayCheckoutResult) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const rzp = new window.Razorpay!({
      key: publicKey,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "Degepe",
      description: opts.description || opts.itemTitle,
      image: "https://degepe.com/icon-192.png",
      order_id: orderData.order_id,
      prefill: {
        name: opts.payerName || "",
        email: opts.payerEmail || "",
        contact: opts.payerContact || "",
      },
      notes: {
        purpose: opts.purpose,
        invoice_number: orderData.invoice_number || "",
      },
      theme: {
        color: "#EB5000",
      },
      modal: {
        ondismiss: () => {
          finish({ ok: false, cancelled: true, error: "Payment cancelled." });
        },
      },
      handler: async (resp: RzpSuccess) => {
        try {
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            }),
          });
          const verifyData = (await verifyRes.json().catch(() => null)) as {
            verified?: boolean;
            order_id?: string;
            payment_id?: string;
            invoice_number?: string;
            error?: string;
          } | null;

          if (!verifyRes.ok || !verifyData?.verified) {
            finish({
              ok: false,
              error: verifyData?.error || "Payment verification failed.",
            });
            return;
          }

          finish({
            ok: true,
            orderId: verifyData.order_id || resp.razorpay_order_id,
            paymentId: verifyData.payment_id || resp.razorpay_payment_id,
            invoiceNumber: verifyData.invoice_number || orderData.invoice_number,
            mode: orderData.mode,
            currency: orderData.currency,
            amountMinor: orderData.amount,
          });
        } catch {
          finish({ ok: false, error: "Network error while verifying payment." });
        }
      },
    });

    rzp.on("payment.failed", (failed) => {
      finish({
        ok: false,
        orderId: failed?.error?.metadata?.order_id || orderData.order_id,
        paymentId: failed?.error?.metadata?.payment_id,
        invoiceNumber: orderData.invoice_number,
        mode: orderData.mode,
        currency: orderData.currency,
        amountMinor: orderData.amount,
        error: failed?.error?.description || "Payment failed. Please try again.",
      });
    });

    rzp.open();
  });
}
