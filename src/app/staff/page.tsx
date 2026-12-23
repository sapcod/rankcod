"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2, Clock, FileCheck, AlertTriangle } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { RoleSwitcher } from "@/components/role-switcher";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useDemoStore } from "@/lib/demo-store";

export default function StaffPanelPage() {
  return (
    <AuthGuard allowedRoles={["STAFF", "ADMIN", "SUPER_ADMIN"]}>
      <StaffPanelInner />
    </AuthGuard>
  );
}

function StaffPanelInner() {
  const { ecosystem, updateTicketStatus, addTicket } = useEcosystemStore();
  const { state: demoState, setListingStatus } = useDemoStore();
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");

  const pendingListings = demoState.listings.filter((l) => l.status === "PENDING_REVIEW");

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Staff / Moderator Operations Panel
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">Support, Reviews &amp; Verification Queue</h1>
          <p className="text-xs text-[var(--fg-muted)]">Staff cannot access sensitive financial settings without Super Admin permission.</p>
        </div>
        <RoleSwitcher />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Open Tickets</p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {ecosystem.tickets.filter((t) => t.status === "OPEN").length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">In Progress</p>
          <p className="text-2xl font-extrabold tabular-nums text-amber-600">
            {ecosystem.tickets.filter((t) => t.status === "IN_PROGRESS").length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Resolved</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">
            {ecosystem.tickets.filter((t) => t.status === "RESOLVED").length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Pending Listings</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            {pendingListings.length}
          </p>
        </div>
      </div>

      {/* Pending Verification / Listings Queue */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
          <FileCheck className="h-4 w-4" style={{ color: "var(--accent)" }} /> Pending Listing Reviews
        </h2>
        {pendingListings.length === 0 ? (
          <p className="text-xs text-[var(--fg-muted)]">All submitted creator listings are reviewed.</p>
        ) : (
          <div className="space-y-2">
            {pendingListings.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <div>
                  <p className="font-bold text-[var(--fg)]">{l.displayName} ({l.platform})</p>
                  <p className="text-[var(--fg-muted)]">{l.publicUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setListingStatus(l.id, "APPROVED")}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                >
                  Approve Listing
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Support & Escalation Tickets */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500" /> Assigned Support &amp; Moderation Tickets
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="New ticket subject..."
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Internal note..."
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
          />
          <button
            type="button"
            onClick={() => {
              if (!subject.trim()) return;
              addTicket({
                subject: subject.trim(),
                category: "Support",
                priority: "MEDIUM",
                requesterEmail: "staff@degepe.com",
                note: note.trim() || "Logged via Staff Panel",
              });
              setSubject("");
              setNote("");
            }}
            className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            + Log Internal Ticket
          </button>
        </div>

        <div className="space-y-2">
          {ecosystem.tickets.map((t) => (
            <div key={t.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-[var(--fg)] flex items-center gap-2">
                  <span>{t.id}</span> · <span>{t.subject}</span>
                  <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px]">{t.category}</span>
                </p>
                <p className="text-[var(--fg-muted)]">{t.note} · {t.requesterEmail}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateTicketStatus(t.id, "IN_PROGRESS")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 font-bold text-amber-600 cursor-pointer"
                >
                  <Clock className="h-3 w-3" /> In Progress
                </button>
                <button
                  type="button"
                  onClick={() => updateTicketStatus(t.id, "RESOLVED")}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white cursor-pointer"
                >
                  <CheckCircle2 className="h-3 w-3" /> Resolve
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 text-xs text-[var(--fg-muted)] flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          Need policy escalation or financial refund approval? Route to <Link href="/admin" className="font-bold underline" style={{ color: "var(--accent)" }}>Admin Panel</Link>.
        </div>
      </section>
    </div>
  );
}
