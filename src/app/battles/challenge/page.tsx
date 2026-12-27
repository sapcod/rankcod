"use client";

import { useState } from "react";
import { Swords, CheckCircle2, ShieldCheck, Clock } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { useLocalAuth } from "@/lib/client-auth";

export default function ChallengeCreatorPage() {
  const { state } = useDemoStore();
  const { addChallenge } = useEngagementStore();
  const { user } = useLocalAuth();
  const [opponent, setOpponent] = useState(state.listings[1]?.id ?? "");
  const [duration, setDuration] = useState("24h");
  const [sent, setSent] = useState(false);

  const selectedOpp = state.listings.find((l) => l.id === opponent);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOpp) return;
    addChallenge({
      challengerName: user?.displayName ?? "Creator Member",
      opponentId: selectedOpp.id,
      opponentName: selectedOpp.displayName,
      duration,
    });
    setSent(true);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
          Challenge a Creator
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Invite an eligible creator to a 1v1 battle. Both participants must consent before scheduling; common-owner matchups are blocked.
        </p>
      </div>

      <BattleArenaNav />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {sent ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#10B981]" />
            <h2 className="text-lg font-bold text-[var(--fg)]">Challenge Sent!</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Your {duration} battle challenge to <strong>{selectedOpp?.displayName ?? "the creator"}</strong> is awaiting opponent consent.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="rounded-xl px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Send Another Challenge
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
          >
            <div>
              <label htmlFor="ch-opp" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
                Select Eligible Opponent
              </label>
              <select
                id="ch-opp"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
              >
                {state.listings.slice(0, 15).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.displayName} ({l.platform})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ch-dur" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
                Battle Duration
              </label>
              <select
                id="ch-dur"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
              >
                <option value="1h">Flash Battle (1 hour)</option>
                <option value="6h">Quick Battle (6 hours)</option>
                <option value="12h">Half-Day Battle (12 hours)</option>
                <option value="24h">Daily Battle (24 hours)</option>
                <option value="48h">Weekend Battle (48 hours)</option>
                <option value="7d">Weekly Championship (7 days)</option>
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Swords className="h-4 w-4" /> Send Battle Challenge
            </button>
          </form>
        )}

        {/* Matchmaking & Consent Rules */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3 text-xs text-[var(--fg-muted)]">
          <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            Challenge &amp; Consent Rules
          </h2>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>Both creators must explicitly opt in and accept before the battle goes live.</li>
            <li>Accounts sharing a common owner cannot challenge each other.</li>
            <li>Challenge requests expire automatically if unanswered after 48 hours.</li>
            <li>100% free public voting — paid promotions never influence battle outcomes.</li>
          </ul>
          <p className="flex items-center gap-1.5 pt-1 text-[11px]">
            <Clock className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            All scheduled battle times are canonical UTC.
          </p>
        </div>
      </div>
    </div>
  );
}
