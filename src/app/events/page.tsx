"use client";

import { CalendarDays, Users, CheckCircle2 } from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

export default function EventsPage() {
  const { ecosystem, toggleEventRegister } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <CalendarDays className="h-3.5 w-3.5" /> Webinars, Workshops &amp; Awards
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Creator Events</h1>
        <p className="text-sm text-[var(--fg-muted)]">Register for live creator workshops, summits, and annual award ceremonies (all times in UTC).</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {ecosystem.events.map((ev) => {
          const registered = ecosystem.registeredEventIds.includes(ev.id);
          const pct = Math.min(100, Math.round((ev.registered / ev.capacity) * 100));
          return (
            <div key={ev.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg)]">{ev.type}</span>
                  <span className="text-emerald-600">{ev.priceCents === 0 ? "Free RSVP" : `$${ev.priceCents / 100}`}</span>
                </div>
                <h2 className="text-base font-bold text-[var(--fg)]">{ev.title}</h2>
                <p className="text-xs font-medium text-[var(--fg-muted)]">{ev.dateLabel}</p>
                <p className="text-xs text-[var(--fg-muted)]">Hosted by <strong className="text-[var(--fg)]">{ev.host}</strong></p>
                <div className="pt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {ev.registered} / {ev.capacity}</span>
                    <span>{pct}% full</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: "var(--accent)" }} />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    openAuthModal("login", "/events");
                    return;
                  }
                  toggleEventRegister(ev.id);
                }}
                className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold cursor-pointer ${
                  registered ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "text-white"
                }`}
                style={!registered ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {registered ? <><CheckCircle2 className="h-4 w-4" /> Registered (Cancel)</> : "Register Free"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
