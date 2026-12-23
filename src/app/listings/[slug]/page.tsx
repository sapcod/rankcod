import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, ShieldCheck, Flag } from "lucide-react";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Listing Detail</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Connect PostgreSQL (`DATABASE_URL`) to load live approved listings.
        </p>
        <Link href="/leaderboard" className="text-sm font-semibold text-[#2563EB] hover:underline">
          ← Back to Leaderboard
        </Link>
      </div>
    );
  }

  let listing = null;
  try {
    listing = await prisma.listing.findUnique({
      where: { slug },
      include: {
        platform: true,
        primaryCategory: true,
        competitionEntries: {
          include: { period: { include: { competition: true } } },
        },
      },
    });
  } catch {
    listing = null;
  }

  if (!listing || !["APPROVED", "ACTIVE"].includes(listing.status)) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-8">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold sm:text-3xl">{listing.displayName}</h1>
              {listing.isVerified && <ShieldCheck className="h-5 w-5 text-[#10B981]" />}
            </div>
            <p className="text-sm text-[var(--fg-muted)]">
              {listing.platform.name} · {listing.primaryCategory.name} · {listing.countryCode}
            </p>
          </div>
          <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
            Sponsored Placement
          </span>
        </div>

        <p className="text-sm leading-relaxed text-[var(--fg)]">{listing.description}</p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href={listing.publicUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Visit Official Profile
            <ExternalLink className="h-4 w-4" />
          </a>
          <Link
            href="/report-abuse"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-4 py-2.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <Flag className="h-3.5 w-3.5" />
            Report Listing
          </Link>
        </div>
      </div>
    </div>
  );
}
