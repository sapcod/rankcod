"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  FileCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useDemoStore } from "@/lib/demo-store";

type StaffTab = "overview" | "reviews" | "tickets" | "escalations";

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
  const [tab, setTab] = useState<StaffTab>("overview");
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [toast, setToast] = useState<string | null>(null);

  const pendingListings = demoState.listings.filter((l) => l.status === "PENDING_REVIEW");
  const openTickets = ecosystem.tickets.filter((t) => t.status === "OPEN");
  const inProgressTickets = ecosystem.tickets.filter((t) => t.status === "IN_PROGRESS");
  const resolvedTickets = ecosystem.tickets.filter((t) => t.status === "RESOLVED");

  return (
    <PanelShell<StaffTab>
      roleLabel="Staff / Moderator"
      roleAccentClass="bg-amber-500/15 text-amber-700 dark:text-amber-300"
      title="Operations & Review Queue"
      subtitle="Handle creator listing approvals, support tickets, and moderation escalations."
      activeTab={tab}
      onTabChange={setTab}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "reviews", label: "Listing Reviews", icon: FileCheck, badge: pendingListings.length },
        { id: "tickets", label: "Support Tickets", icon: ShieldAlert, badge: openTickets.length + inProgressTickets.length },
        { id: "escalations", label: "Escalations", icon: AlertTriangle },
      ]}
      headerActions={
        <Link
          href="/report-abuse"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
        >
          Abuse Reports <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button type="button" onClick={() => setTab("tickets")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Open Tickets</p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">{openTickets.length}</p>
        </button>
        <button type="button" onClick={() => setTab("tickets")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">In Progress</p>
          <p className="text-2xl font-extrabold tabular-nums text-amber-600">{inProgressTickets.length}</p>
        </button>
        <button type="button" onClick={() => setTab("tickets")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Resolved</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">{resolvedTickets.length}</p>
        </button>
        <button type="button" onClick={() => setTab("reviews")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Pending Listings</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>{pendingListings.length}</p>
        </button>
      </div>

      {(tab === "overview" || tab === "reviews") && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
            <FileCheck className="h-4 w-4" style={{ color: "var(--accent)" }} /> Pending Listing Reviews ({pendingListings.length})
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setListingStatus(l.id, "APPROVED");
                        setToast(`Approved ${l.displayName}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setListingStatus(l.id, "REJECTED", "Needs verification or policy update.");
                        setToast(`Rejected ${l.displayName}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-bold text-rose-600 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {(tab === "overview" || tab === "tickets") && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-500" /> Assigned Support &amp; Moderation Tickets
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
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
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH")}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
            >
              <option value="LOW">Low Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="HIGH">High Priority</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!subject.trim()) return;
                addTicket({
                  subject: subject.trim(),
                  category: "Support",
                  priority,
                  requesterEmail: "staff@degepe.com",
                  note: note.trim() || "Logged via Staff Panel",
                });
                setSubject("");
                setNote("");
                setToast("Internal ticket created.");
              }}
              className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              + Log Ticket
            </button>
          </div>

          <div className="space-y-2">
            {ecosystem.tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-bold text-[var(--fg)] flex flex-wrap items-center gap-2">
                    <span>{t.id}</span> · <span>{t.subject}</span>
                    <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px]">{t.category}</span>
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">{t.status}</span>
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
        </section>
      )}

      {tab === "escalations" && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-500" /> Permission &amp; Financial Escalations
          </h2>
          <p className="text-[var(--fg-muted)] leading-relaxed">
            Staff accounts cannot modify payment gateway keys, approve manual refunds, or alter platform revenue splits. Route sensitive cases to an authorized Admin or Super Admin.
          </p>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Open Admin Control Center <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}
    </PanelShell>
  );
}
