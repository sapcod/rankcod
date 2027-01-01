"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import {
  ECOSYSTEM_PAIN_POINTS,
  SEGMENT_META,
  type AudienceSegment,
} from "@/data/pain-points";
import { cn } from "@/lib/utils";

interface EcosystemPainPointsProps {
  defaultSegment?: AudienceSegment;
  lockedSegment?: AudienceSegment;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function EcosystemPainPoints({
  defaultSegment = "CREATOR",
  lockedSegment,
  title = "Built Around Real Creator, Business & Agency Problems",
  subtitle = "Backed by 2025–2026 creator economy surveys & community feedback — every Degepe workflow removes a real bottleneck.",
  compact = false,
}: EcosystemPainPointsProps) {
  const [selected, setSelected] = useState<AudienceSegment>(lockedSegment ?? defaultSegment);
  const activeSegment = lockedSegment ?? selected;
  const items = ECOSYSTEM_PAIN_POINTS.filter((p) => p.segment === activeSegment);
  const meta = SEGMENT_META[activeSegment];

  return (
    <section
      aria-label={title}
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5",
        compact ? "p-5" : "p-6 sm:p-8"
      )}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5 max-w-2xl">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Sparkles className="h-3 w-3" /> Real-World Research · 2026 Edition
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
            {subtitle}
          </p>
        </div>

        {!lockedSegment && (
          <div
            role="tablist"
            aria-label="Audience segment"
            className="inline-flex self-start rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 text-xs font-bold"
          >
            {(["CREATOR", "BUSINESS", "AGENCY"] as AudienceSegment[]).map((seg) => {
              const active = activeSegment === seg;
              return (
                <button
                  key={seg}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelected(seg)}
                  className={cn(
                    "rounded-xl px-3.5 py-2 transition-all cursor-pointer whitespace-nowrap",
                    active
                      ? "text-white shadow-xs"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: SEGMENT_META[seg].color } : undefined}
                >
                  {SEGMENT_META[seg].shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Segment Tagline Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-[var(--fg)]">
          <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: meta.color }} />
          <span>{meta.tagline}</span>
        </span>
        <Link
          href={meta.panelHref}
          className="inline-flex items-center gap-1 font-bold hover:underline whitespace-nowrap"
          style={{ color: meta.color }}
        >
          {meta.panelLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Cards Grid */}
      <div
        className={cn(
          "grid grid-cols-1 gap-3.5",
          items.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5 space-y-3 hover:border-[var(--accent)]/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-3 w-3 shrink-0" /> Pain Point
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                {item.metricBadge}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-[var(--fg)] leading-snug">
                {item.problemTitle}
              </h3>
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Signal: {item.realDataSignal}
              </p>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                {item.impactSummary}
              </p>
            </div>

            <div className="mt-auto rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Degepe Solution
              </p>
              <p className="text-xs text-[var(--fg)] leading-relaxed">
                {item.degepeSolution}
              </p>
              <Link
                href={item.featureRoute}
                className="inline-flex items-center gap-1 pt-1 text-[11px] font-bold hover:underline"
                style={{ color: meta.color }}
              >
                {item.featureCta} <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
