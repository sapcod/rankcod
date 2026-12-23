import Link from "next/link";
import { XCircle } from "lucide-react";

export const metadata = { title: "Payment Failed" };

export default function PaymentFailurePage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-5">
      <XCircle className="mx-auto h-14 w-14 text-rose-500" />
      <h1 className="text-3xl font-bold tracking-tight">Payment Not Completed</h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Your bid was not credited and your existing ranking was not affected. You can generate a fresh quote and try again whenever you are ready.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/checkout" className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white">
          Retry Checkout
        </Link>
        <Link href="/contact" className="rounded-lg border border-[var(--border)] px-5 py-2.5 text-sm font-medium">
          Contact Support
        </Link>
      </div>
    </div>
  );
}
