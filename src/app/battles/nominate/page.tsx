"use client";

import { useState } from "react";
import { ThumbsUp, CheckCircle2, Sparkles, ShieldCheck } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";

interface NominationItem {
  id: string;
  matchup: string;
  category: string;
  supports: number;
  threshold: number;
  supported?: boolean;
}

const INITIAL_NOMINATIONS: NominationItem[] = [
  { id: "nom-1", matchup: "ByteSizedTech vs AlgoSprint", category: "Technology & Developers", supports: 8, threshold: 10 },
  { id: "nom-2", matchup: "NovaPulse AI vs PromptVault", category: "AI Tools & Creators", supports: 9, threshold: 10 },
  { id: "nom-3", matchup: "LensCraft Co vs UrbanFrame", category: "Photography", supports: 6, threshold: 10 },
];

export default function NominateBattlePage() {
  const [matchup, setMatchup] = useState("");
  const [category, setCategory] = useState("Technology & Developers");
  const [submitted, setSubmitted] = useState(false);
  const [nominations, setNominations] = useState<NominationItem[]>(INITIAL_NOMINATIONS);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!matchup.trim()) return;
    setNominations((prev) => [
      {
        id: `nom-${Date.now()}`,
        matchup: matchup.trim(),
        category,
        supports: 1,
        threshold: 10,
        supported: true,
      },
      ...prev,
    ]);
    setMatchup("");
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  }

  function handleSupport(id: string) {
    setNominations((prev) =>
      prev.map((n) =>
        n.id === id && !n.supported ? { ...n, supports: n.supports + 1, supported: true } : n
      )
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
          Public Demand Nominations
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Suggest a creator or 1v1 matchup. When a nomination reaches 10 community supports, we invite both creators to opt in.
        </p>
      </div>

      <BattleArenaNav />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
        >
          <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Suggest a New Matchup
          </h2>

          {submitted && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs font-semibold text-[#10B981]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Nomination submitted! Added to the community support list.
            </div>
          )}

          <div>
            <label htmlFor="nom-matchup" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              Suggested Matchup or Creator
            </label>
            <input
              id="nom-matchup"
              required
              value={matchup}
              onChange={(e) => setMatchup(e.target.value)}
              placeholder="e.g. ByteSizedTech vs AlgoSprint"
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
          </div>

          <div>
            <label htmlFor="nom-cat" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              Category
            </label>
            <select
              id="nom-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            >
              <option>Technology &amp; Developers</option>
              <option>AI Tools &amp; Creators</option>
              <option>Gaming &amp; Esports</option>
              <option>Music &amp; Audio</option>
              <option>Photography</option>
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <ThumbsUp className="h-4 w-4" /> Submit Nomination
          </button>

          <p className="flex items-start gap-2 text-[11px] text-[var(--fg-muted)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
            Nominations never create unauthorized profiles or schedule battles without explicit creator consent.
          </p>
        </form>

        {/* Community Support Queue */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[var(--fg)]">Trending Community Nominations</h2>
          <div className="space-y-3">
            {nominations.map((n) => {
              const pct = Math.min(100, Math.round((n.supports / n.threshold) * 100));
              return (
                <div
                  key={n.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[var(--fg)]">{n.matchup}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">{n.category}</p>
                    </div>
                    <button
                      type="button"
                      disabled={n.supported}
                      onClick={() => handleSupport(n.id)}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-white cursor-pointer disabled:opacity-60 disabled:cursor-default"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <ThumbsUp className="h-3 w-3" /> {n.supported ? "Supported" : "Support"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)] tabular-nums">
                    <span>{n.supports} / {n.threshold} supports</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div className="h-full" style={{ width: `${pct}%`, backgroundColor: "var(--accent)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
