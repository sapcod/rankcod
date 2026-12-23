"use client";

import { useState } from "react";
import { Flame, CalendarClock, Award, Send, CheckCircle2 } from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

export default function ChallengesPage() {
  const { ecosystem, addChallengeSubmission, isModuleEnabled } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  if (!isModuleEnabled("challenges")) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[var(--fg)]">Creator Challenges is currently disabled</h1>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">Re-enable this module from Super Admin → Feature Flags.</p>
      </div>
    );
  }

  function handleSubmit(challengeId: string) {
    if (!user) {
      openAuthModal("login", "/challenges");
      return;
    }
    if (!link.trim().startsWith("http")) {
      setToast("Enter a valid public https:// link to your submission.");
      return;
    }
    addChallengeSubmission(challengeId, user.displayName, link.trim(), note.trim() || "Challenge entry");
    setLink("");
    setNote("");
    setActiveId(null);
    setToast("Submission added! Pending transparent community review.");
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
            <Flame className="h-3.5 w-3.5" /> Free Creative Challenges
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Creator Challenges</h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Daily, weekly, and monthly creative prompts judged fairly. Zero paid advantage or wagering.
          </p>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {ecosystem.challenges.map((ch) => (
          <div key={ch.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--fg)]">
                  {ch.type} · {ch.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  <Award className="h-3.5 w-3.5" /> {ch.badgeLabel}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[var(--fg)]">{ch.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{ch.description}</p>
              <div className="rounded-xl bg-[var(--bg)] p-3 text-[11px] text-[var(--fg-muted)] space-y-1">
                <p><strong className="text-[var(--fg)]">Criteria:</strong> {ch.criteria}</p>
                <p className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> {ch.endsAtLabel}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Entries ({ch.submissions.length})
                </p>
                {ch.submissions.slice(0, 3).map((s) => (
                  <div key={s.id} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs">
                    <p className="font-bold text-[var(--fg)]">{s.creatorName}</p>
                    <p className="text-[var(--fg-muted)] truncate">{s.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {activeId === ch.id ? (
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <input
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://youtube.com/..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Short description of your entry"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleSubmit(ch.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    <Send className="h-3.5 w-3.5" /> Submit
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
                    className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-bold text-[var(--fg-muted)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveId(ch.id)}
                className="w-full rounded-xl px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Submit Free Entry
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
