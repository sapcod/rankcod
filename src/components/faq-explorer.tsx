"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, Search, X } from "lucide-react";
import type { FaqSegment } from "@/data/faq-data";

interface FaqExplorerProps {
  segments: FaqSegment[];
}

export function FaqExplorer({ segments }: FaqExplorerProps) {
  const [query, setQuery] = useState("");
  const [activeSegment, setActiveSegment] = useState<string>("all");
  const [openAllKey, setOpenAllKey] = useState<"default" | "open" | "closed">("default");
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedQuery = query.trim().toLowerCase();

  // Keyboard shortcuts: "/" focuses search, "Escape" clears query
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape" && document.activeElement === inputRef.current) {
        setQuery("");
        inputRef.current?.blur();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Open exact targeted FAQ item when visiting /faq#<id>
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const target = document.getElementById(hash);
    if (!target) return;
    if (target.tagName === "DETAILS") {
      (target as HTMLDetailsElement).open = true;
    }
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const filteredSegments = useMemo(() => {
    return segments
      .filter((seg) => (activeSegment === "all" ? true : seg.id === activeSegment))
      .map((seg) => {
        if (!normalizedQuery) return seg;
        const matched = seg.items.filter(
          (item) =>
            item.q.toLowerCase().includes(normalizedQuery) ||
            item.a.toLowerCase().includes(normalizedQuery) ||
            seg.title.toLowerCase().includes(normalizedQuery) ||
            seg.shortLabel.toLowerCase().includes(normalizedQuery)
        );
        return { ...seg, items: matched };
      })
      .filter((seg) => seg.items.length > 0);
  }, [segments, activeSegment, normalizedQuery]);

  const totalMatches = useMemo(
    () => filteredSegments.reduce((sum, seg) => sum + seg.items.length, 0),
    [filteredSegments]
  );

  const totalAll = useMemo(
    () => segments.reduce((sum, seg) => sum + seg.items.length, 0),
    [segments]
  );

  function handleSelectSegment(id: string) {
    setActiveSegment(id);
    if (id !== "all" && !normalizedQuery) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleToggleAll(mode: "open" | "closed") {
    setOpenAllKey(mode);
    const details = document.querySelectorAll<HTMLDetailsElement>("[data-faq-item]");
    details.forEach((el) => {
      el.open = mode === "open";
    });
  }

  const isFiltering = normalizedQuery.length > 0 || activeSegment !== "all";

  return (
    <div className="space-y-8">
      {/* Minimal Search Bar & Quick Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search fees, leaderboards, battles, refunds, privacy..."
            aria-label="Search frequently asked questions"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-20 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] outline-none transition-colors focus:border-[var(--accent)]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg-muted)] sm:inline-block">
              /
            </kbd>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
          <span className="tabular-nums">
            {totalMatches} {totalMatches === 1 ? "answer" : "answers"}
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <button
            type="button"
            onClick={() => handleToggleAll(openAllKey === "open" ? "closed" : "open")}
            className="font-medium text-[var(--fg)] underline-offset-4 hover:underline cursor-pointer"
          >
            {openAllKey === "open" ? "Collapse all" : "Expand all"}
          </button>
          {isFiltering && (
            <>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveSegment("all");
                }}
                className="font-medium hover:underline cursor-pointer"
                style={{ color: "var(--accent)" }}
              >
                Reset
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Horizontal Segment Pills */}
      <nav
        aria-label="FAQ sections"
        className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar lg:hidden"
      >
        <button
          type="button"
          onClick={() => handleSelectSegment("all")}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            activeSegment === "all"
              ? "border-transparent text-white"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
          style={activeSegment === "all" ? { backgroundColor: "var(--fg)" } : undefined}
        >
          All ({totalAll})
        </button>
        {segments.map((seg) => {
          const isActive = activeSegment === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => handleSelectSegment(seg.id)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "border-transparent text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
              style={isActive ? { backgroundColor: "var(--fg)" } : undefined}
            >
              {seg.shortLabel}
            </button>
          );
        })}
      </nav>

      {/* Main Layout: Slim Sticky TOC + Calm FAQ Sections */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
        {/* Desktop Sticky Sidebar */}
        <aside className="hidden lg:block">
          <nav
            aria-label="FAQ segment navigation"
            className="sticky top-24 space-y-1"
          >
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Segments
            </p>
            <button
              type="button"
              onClick={() => handleSelectSegment("all")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                activeSegment === "all"
                  ? "bg-[var(--surface)] font-semibold text-[var(--fg)] border border-[var(--border)]"
                  : "border border-transparent text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]/70 hover:text-[var(--fg)]"
              }`}
            >
              <span>All Topics</span>
              <span className="text-[11px] tabular-nums opacity-70">{totalAll}</span>
            </button>
            {segments.map((seg) => {
              const isActive = activeSegment === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => handleSelectSegment(seg.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[var(--surface)] font-semibold text-[var(--fg)] border border-[var(--border)]"
                      : "border border-transparent text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]/70 hover:text-[var(--fg)]"
                  }`}
                >
                  <span className="truncate pr-2">{seg.shortLabel}</span>
                  <span className="text-[11px] tabular-nums opacity-70">
                    {seg.items.length}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Column: Clean Hairline-Divided FAQ Lists */}
        <div className="space-y-10 min-w-0">
          {filteredSegments.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center space-y-3">
              <p className="text-sm font-semibold text-[var(--fg)]">
                No matching questions found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                Try searching simpler keywords like &ldquo;fee&rdquo;, &ldquo;refund&rdquo;, &ldquo;battle&rdquo;, &ldquo;bid&rdquo;, or &ldquo;password&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveSegment("all");
                }}
                className="mt-1 inline-flex h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                Show all {totalAll} questions
              </button>
            </div>
          ) : (
            filteredSegments.map((seg) => (
              <section
                key={seg.id}
                id={seg.id}
                aria-labelledby={`heading-${seg.id}`}
                className="scroll-mt-24 space-y-3.5"
              >
                <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h2
                        id={`heading-${seg.id}`}
                        className="text-lg sm:text-xl font-bold tracking-tight text-[var(--fg)]"
                      >
                        {seg.title}
                      </h2>
                      <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--fg-muted)]">
                        {seg.items.length}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[var(--fg-muted)] max-w-2xl">
                      {seg.description}
                    </p>
                  </div>

                  <Link
                    href={seg.relatedHref}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent)] transition-colors shrink-0"
                  >
                    {seg.relatedLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] overflow-hidden">
                  {seg.items.map((item) => (
                    <details
                      key={item.id}
                      id={item.id}
                      data-faq-item
                      open={normalizedQuery.length > 0 ? true : undefined}
                      className="group scroll-mt-24 transition-colors open:bg-[var(--surface-muted)]/35"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-4.5 select-none hover:bg-[var(--surface-muted)]/40 transition-colors">
                        <h3 className="text-sm sm:text-[15px] font-semibold text-[var(--fg)] leading-snug">
                          {item.q}
                        </h3>
                        <Plus
                          className="h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform duration-200 group-open:rotate-45 group-open:text-[var(--fg)]"
                          aria-hidden="true"
                        />
                      </summary>
                      <div className="px-5 pb-4.5 sm:px-6 sm:pb-5 pr-12 text-sm text-[var(--fg-muted)] leading-relaxed">
                        <p>{item.a}</p>
                        {item.link && (
                          <Link
                            href={item.link.href}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                            style={{ color: "var(--accent)" }}
                          >
                            {item.link.label}
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
