"use client";

import { useState } from "react";
import { Briefcase, Bookmark, BadgeCheck, CheckCircle2 } from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

export default function JobsPage() {
  const { ecosystem, toggleJobSave, applyToJob } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [typeFilter, setTypeFilter] = useState("All");

  const jobs = ecosystem.jobs.filter((j) => typeFilter === "All" || j.type === typeFilter);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
            <Briefcase className="h-3.5 w-3.5" /> Creator Jobs Board
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Creator Economy Jobs</h1>
          <p className="text-sm text-[var(--fg-muted)]">Remote video editors, community managers, UGC creators, and brand partnerships.</p>
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)]"
        >
          <option>All</option>
          <option>Full-time</option>
          <option>Part-time</option>
          <option>Freelance</option>
          <option>Contract</option>
        </select>
      </div>

      <div className="space-y-3">
        {jobs.map((job) => {
          const saved = ecosystem.savedJobIds.includes(job.id);
          const applied = ecosystem.appliedJobIds.includes(job.id);
          return (
            <div key={job.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <PlatformIcon platform={job.category} sizePx={16} className="rounded-full" />
                  <h2 className="text-base font-bold text-[var(--fg)]">{job.title}</h2>
                  <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                    {job.type} · {job.location}
                  </span>
                </div>
                <p className="text-xs text-[var(--fg-muted)] flex items-center gap-1.5">
                  <span className="font-bold text-[var(--fg)]">{job.company}</span>
                  {job.verifiedEmployer && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
                  <span>· {job.compensation} · {job.applicants} applicants</span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleJobSave(job.id)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                    saved ? "border-amber-500/40 bg-amber-500/10 text-amber-600" : "border-[var(--border)] text-[var(--fg-muted)]"
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} /> {saved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  disabled={applied}
                  onClick={() => {
                    if (!user) {
                      openAuthModal("login", "/jobs");
                      return;
                    }
                    applyToJob(job.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: applied ? "#10B981" : "var(--accent)" }}
                >
                  {applied ? <><CheckCircle2 className="h-3.5 w-3.5" /> Applied</> : "Apply Now"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
