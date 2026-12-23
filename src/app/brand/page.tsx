"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, Plus, Users, DollarSign, GitCompare } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { RoleSwitcher } from "@/components/role-switcher";
import { useEcosystemStore } from "@/lib/ecosystem-store";

export default function BrandPanelPage() {
  return (
    <AuthGuard allowedRoles={["BRAND", "ADMIN", "SUPER_ADMIN"]}>
      <BrandPanelInner />
    </AuthGuard>
  );
}

function BrandPanelInner() {
  const { ecosystem, addCampaign } = useEcosystemStore();
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [budgetUsd, setBudgetUsd] = useState(1500);

  function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addCampaign({
      brandName: "Orbit Studio Brand",
      title: title.trim(),
      objective: objective.trim() || "Transparent creator partnership with #sponsored disclosure.",
      platform,
      category: platform,
      budgetCents: Math.max(100, budgetUsd) * 100,
      deadlineLabel: "Feb 15, 2027",
    });
    setTitle("");
    setObjective("");
  }

  const totalBudget = ecosystem.campaigns.reduce((s, c) => s + c.budgetCents, 0);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Brand &amp; Influencer Campaign Panel
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">Discover Creators &amp; Run Campaigns</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/compare" className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
            <GitCompare className="h-3.5 w-3.5" /> Compare Creators
          </Link>
          <RoleSwitcher />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> Active Campaigns</p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">{ecosystem.campaigns.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" /> Planned Budget</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            ${Math.round(totalBudget / 100).toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Total Applicants</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">
            {ecosystem.campaigns.reduce((s, c) => s + c.applicants.length, 0)}
          </p>
        </div>
      </div>

      <form onSubmit={handleLaunch} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Campaign title..."
          className="md:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
        />
        <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
          <option>YouTube</option>
          <option>Instagram</option>
          <option>TikTok</option>
          <option>X</option>
          <option>LinkedIn</option>
        </select>
        <input
          type="number"
          min={100}
          value={budgetUsd}
          onChange={(e) => setBudgetUsd(Number(e.target.value))}
          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
        />
        <input
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          placeholder="Campaign objective, deliverables & #ad disclosure rules..."
          className="md:col-span-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
        />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
          <Plus className="h-4 w-4" /> Create Campaign
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ecosystem.campaigns.map((c) => (
          <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg)]">{c.platform}</span>
              <span className="text-emerald-600">{c.status}</span>
            </div>
            <h2 className="text-base font-bold text-[var(--fg)]">{c.title}</h2>
            <p className="text-xs text-[var(--fg-muted)]">{c.objective}</p>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs">
              <span className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                Budget: ${Math.round(c.budgetCents / 100).toLocaleString()}
              </span>
              <span className="text-[var(--fg-muted)]">{c.applicants.length} applicants · Due {c.deadlineLabel}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
