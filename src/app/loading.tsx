import { LeaderboardRowSkeleton, Skeleton } from "@/components/ui/interaction-engine";

/**
 * Route-level CLS-free skeleton handoff for smooth App Router transitions.
 */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page content"
      className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6 space-y-8"
    >
      <div className="mx-auto max-w-2xl space-y-4 text-center flex flex-col items-center">
        <Skeleton className="h-10 w-64 rounded-2xl" />
        <Skeleton className="h-12 w-full max-w-lg rounded-2xl" />
        <Skeleton className="h-4 w-3/4 rounded-lg" />
        <div className="flex w-full max-w-xl gap-2 pt-2">
          <Skeleton className="h-12 flex-1 rounded-xl" />
          <Skeleton className="h-12 w-36 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-3">
          <LeaderboardRowSkeleton />
          <LeaderboardRowSkeleton />
          <LeaderboardRowSkeleton />
          <LeaderboardRowSkeleton />
          <LeaderboardRowSkeleton />
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Skeleton className="h-52 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
