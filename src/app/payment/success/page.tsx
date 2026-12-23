import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export const metadata = { title: "Payment Successful" };

export default function PaymentSuccessPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-5">
      <CheckCircle2 className="mx-auto h-14 w-14 text-[#10B981]" />
      <h1 className="text-3xl font-bold tracking-tight">Payment Confirmed</h1>
      <p className="text-sm text-[var(--fg-muted)]">
        Once the signed payment webhook finishes reconciling your USD ledger credit, your updated rank will appear on the selected independent competition leaderboard.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/dashboard" className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white">
          Go to Dashboard
        </Link>
        <Link href="/leaderboard" className="rounded-lg border border-[var(--border)] px-5 py-2.5 text-sm font-medium">
          View Leaderboard
        </Link>
      </div>
    </div>
  );
}
