"use client";

import { GraduationCap, CheckCircle2, PlayCircle, Award } from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";

export default function AcademyPage() {
  const { ecosystem, completeNextLesson } = useEcosystemStore();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <GraduationCap className="h-3.5 w-3.5" /> Creator Learning Academy
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Learn &amp; Level Up</h1>
        <p className="text-sm text-[var(--fg-muted)]">Practical courses on branding, monetization, disclosures, and AI workflows — no guaranteed income hype.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {ecosystem.courses.map((course) => {
          const done = ecosystem.courseProgress[course.id] ?? 0;
          const total = course.lessons.length;
          const pct = Math.round((done / total) * 100);
          const finished = done >= total;
          return (
            <div key={course.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg)]">{course.level} · {course.category}</span>
                  <span className="text-emerald-600">{course.priceCents === 0 ? "Free" : `$${course.priceCents / 100}`}</span>
                </div>
                <h2 className="text-lg font-bold text-[var(--fg)]">{course.title}</h2>
                <p className="text-xs text-[var(--fg-muted)]">{course.description}</p>
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Instructor: {course.instructor}</p>

                <div className="space-y-1.5 pt-2">
                  {course.lessons.map((lesson, idx) => (
                    <div key={lesson} className="flex items-center gap-2 text-xs">
                      {idx < done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <PlayCircle className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
                      )}
                      <span className={idx < done ? "line-through text-[var(--fg-muted)]" : "text-[var(--fg)]"}>{lesson}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[var(--fg-muted)]">Progress</span>
                  <span className="tabular-nums text-[var(--fg)]">{done}/{total} ({pct}%)</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: finished ? "#10B981" : "var(--accent)" }} />
                </div>
                {finished ? (
                  <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/10 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <Award className="h-4 w-4" /> Completed · Certificate Ready
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => completeNextLesson(course.id, total)}
                    className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Mark Next Lesson Complete
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
