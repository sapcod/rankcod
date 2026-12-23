"use client";

import Link from "next/link";
import { Layers, ShieldCheck, ArrowUpRight } from "lucide-react";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { useDemoStore } from "@/lib/demo-store";
import { formatUsdCents, cn } from "@/lib/utils";

export default function CategoriesPage() {
  const { state } = useDemoStore();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-[var(--fg)]">
            All Categories
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--fg-muted)]">
            Explore all 36 independent categories with top listings shown directly underneath each category.
          </p>
        </div>
        <Link
          href="/promote"
          className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap hover:opacity-90"
          style={{ backgroundColor: "var(--accent)" }}
        >
          List Your Profile <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INITIAL_CATEGORIES.map((cat) => {
          const catListings = [...state.listings]
            .filter(
              (l) =>
                (l.status === "ACTIVE" || l.status === "APPROVED") &&
                l.categorySlug === cat.slug
            )
            .sort((a, b) => b.bids.ALL_TIME - a.bids.ALL_TIME)
            .slice(0, 3);

          return (
            <div
              key={cat.slug}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 hover:border-[var(--accent)]/50 transition-colors"
            >
              <Link href={`/categories/${cat.slug}`} className="group flex items-start gap-3">
                <div
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  <Layers className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
                    {cat.group}
                  </p>
                  <h2 className="text-base font-bold text-[var(--fg)] group-hover:underline">
                    {cat.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)] line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </Link>

              {/* Up to 3 Listings Under Each Category */}
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                {catListings.length > 0 ? (
                  catListings.map((item, idx) => (
                    <Link
                      key={item.id}
                      href={`/checkout?listing=${item.id}&arena=all-time&bid=${Math.floor(item.bids.ALL_TIME / 100) + 1}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)]/60 px-3 py-2 text-xs hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="font-bold tabular-nums w-4 shrink-0"
                          style={{ color: idx === 0 ? "var(--accent)" : "var(--fg-muted)" }}
                        >
                          #{idx + 1}
                        </span>
                        <div
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-[9px] font-bold text-white",
                            item.accentColor
                          )}
                        >
                          {item.initials}
                        </div>
                        <span className="truncate font-semibold text-[var(--fg)]">
                          {item.displayName}
                        </span>
                        {item.isVerified && <ShieldCheck className="h-3 w-3 shrink-0 text-[#10B981]" />}
                      </div>
                      <span className="font-bold tabular-nums shrink-0" style={{ color: "var(--accent)" }}>
                        {formatUsdCents(item.bids.ALL_TIME, { compact: true })}
                      </span>
                    </Link>
                  ))
                ) : (
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-[var(--border)] px-3 py-2 text-xs">
                    <span className="text-[var(--fg-muted)]">No listings yet</span>
                    <Link
                      href={`/promote?category=${cat.slug}`}
                      className="font-semibold hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      Claim #1 ($1) →
                    </Link>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Link
                  href={`/categories/${cat.slug}`}
                  className="text-xs font-semibold hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  View all in {cat.name} →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
