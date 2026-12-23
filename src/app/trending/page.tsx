import Link from "next/link";
import { Flame } from "lucide-react";

export const metadata = { title: "Trending" };

export default function TrendingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Flame className="h-7 w-7 text-amber-500" /> Trending Movers
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Fastest-rising approved listings and competitive categories across Daily, Weekly, Monthly, and All-Time arenas.
        </p>
      </div>
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
        <p className="text-sm text-[var(--fg-muted)]">
          Trending velocity updates appear automatically as verified bids are confirmed in PostgreSQL. We never fabricate trending scores.
        </p>
        <Link href="/leaderboard" className="inline-block text-sm font-semibold text-[#2563EB] hover:underline">
          Explore active leaderboards →
        </Link>
      </div>
    </div>
  );
}
