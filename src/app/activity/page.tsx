import Link from "next/link";
import { Activity } from "lucide-react";

export const metadata = { title: "Live Activity" };

export default function ActivityPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Activity className="h-7 w-7 text-[#10B981]" /> Live Activity Feed
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Recent verified bidding and ranking milestones emitted after signed webhook confirmation.
        </p>
      </div>
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
        <p className="text-sm text-[var(--fg-muted)]">
          No verified bidding events have been recorded yet in this environment.
        </p>
        <Link href="/promote" className="inline-block text-sm font-semibold text-[#2563EB] hover:underline">
          Submit your profile to get started →
        </Link>
      </div>
    </div>
  );
}
