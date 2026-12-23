import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { LeaderboardView } from "@/components/leaderboard-view";
import { getUtcPeriodBounds } from "@/services/competitions";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = INITIAL_CATEGORIES.find((c) => c.slug === slug);
  if (!category) notFound();

  const bounds = getUtcPeriodBounds("DAILY");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to categories
      </Link>

      <LeaderboardView
        competitionType="DAILY"
        periodKey={bounds.periodKey}
        endsAt={bounds.endsAt}
        entries={[]}
        title={`${category.name} Leaderboard`}
        subtitle={category.description}
      />
    </div>
  );
}
