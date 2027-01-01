"use client";

import { useRef, useState } from "react";
import Script from "next/script";
import { triggerHaptic } from "@/lib/haptics";
import {
  HoldToConfirmButton,
  ProgressActionButton,
  type ActionButtonStatus,
} from "@/components/ui/interaction-engine";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    description?: string;
    reason?: string;
    metadata?: {
      payment_id?: string;
      order_id?: string;
    };
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailedResponse) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export interface RazorpayCheckoutButtonProps {
  amountPaise: number;
  currency?: string;
  receipt?: string;
  name?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  label?: string;
  /** Require deliberate press-and-hold before opening checkout (Payment Safety) */
  requireHoldToConfirm?: boolean;
  className?: string;
  onVerified?: (result: { order_id: string; payment_id: string }) => void;
  onError?: (message: string) => void;
}

export function RazorpayCheckoutButton({
  amountPaise,
  currency = "INR",
  receipt,
  name = "Degepe",
  description = "Order Payment",
  prefill,
  label = "Pay with Razorpay",
  requireHoldToConfirm = false,
  className = "",
  onVerified,
  onError,
}: RazorpayCheckoutButtonProps) {
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [status, setStatus] = useState<ActionButtonStatus>("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Strict ref-based idempotency lock prevents rapid duplicate order submissions
  const inFlightRef = useRef(false);
  const idempotencyKeyRef = useRef<string>("");

  function reportError(msg: string) {
    inFlightRef.current = false;
    setStatus("error");
    setErrorMessage(msg);
    setStatusMessage(null);
    triggerHaptic("error");
    onError?.(msg);
  }

  async function handlePay() {
    if (inFlightRef.current) return;

    setErrorMessage(null);
    setStatusMessage(null);

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!keyId) {
      reportError("Razorpay public key is not configured.");
      return;
    }

    if (!scriptLoaded && typeof window !== "undefined" && !window.Razorpay) {
      reportError("Razorpay checkout script is still loading. Please try again.");
      return;
    }

    if (!Number.isInteger(amountPaise) || amountPaise < 100) {
      reportError("Minimum payable amount is 100 paise.");
      return;
    }

    inFlightRef.current = true;
    setStatus("loading");
    idempotencyKeyRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `rzp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    try {
      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency,
          receipt,
        }),
      });

      const orderData = (await orderRes.json().catch(() => null)) as {
        order_id?: string;
        amount?: number;
        currency?: string;
        error?: string;
      } | null;

      if (!orderRes.ok || !orderData?.order_id) {
        reportError(orderData?.error || "Unable to create Razorpay order.");
        return;
      }

      if (!window.Razorpay) {
        reportError("Razorpay Checkout SDK unavailable.");
        return;
      }

      const rzp = new window.Razorpay({
        key: keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name,
        description,
        order_id: orderData.order_id,
        prefill,
        modal: {
          ondismiss: () => {
            inFlightRef.current = false;
            setStatus("idle");
            setErrorMessage("Payment cancelled. You can safely try again.");
            triggerHaptic("warning");
            onError?.("Payment cancelled by user.");
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Idempotency-Key": idempotencyKeyRef.current,
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = (await verifyRes.json().catch(() => null)) as {
              verified?: boolean;
              order_id?: string;
              payment_id?: string;
              error?: string;
            } | null;

            if (!verifyRes.ok || !verifyData?.verified) {
              reportError(verifyData?.error || "Payment signature verification failed.");
              return;
            }

            inFlightRef.current = false;
            setStatus("success");
            setErrorMessage(null);
            setStatusMessage("Payment verified successfully.");
            triggerHaptic("confirm");
            onVerified?.({
              order_id: verifyData.order_id || response.razorpay_order_id,
              payment_id: verifyData.payment_id || response.razorpay_payment_id,
            });
          } catch {
            reportError("Network error while verifying payment.");
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        reportError(
          resp?.error?.description || "Payment failed. Please try again."
        );
      });

      rzp.open();
    } catch {
      reportError("Failed to initiate Razorpay checkout.");
    }
  }

  return (
    <div className="space-y-2">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
      />
      {requireHoldToConfirm && status === "idle" ? (
        <HoldToConfirmButton
          label={label}
          holdingLabel="Keep holding to pay…"
          confirmedLabel="Opening secure checkout…"
          onConfirm={handlePay}
          className={`bg-[#EB5000] hover:brightness-110 ${className}`}
        />
      ) : (
        <ProgressActionButton
          status={status}
          idleLabel={label}
          loadingLabel="Processing…"
          successLabel="Payment Verified"
          errorLabel="Retry Payment"
          onClick={() => void handlePay()}
          className={`bg-[#EB5000] hover:brightness-110 ${className}`}
        />
      )}
      {statusMessage && (
        <p className="text-xs font-semibold text-emerald-600">{statusMessage}</p>
      )}
      {errorMessage && (
        <p className="text-xs font-semibold text-rose-600">{errorMessage}</p>
      )}
    </div>
  );
}
