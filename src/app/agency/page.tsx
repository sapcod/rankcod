"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Building2,
  UserPlus,
  Briefcase,
  DollarSign,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { snapshotAgencyCommissionSplit } from "@/services/marketplace-engine";

type AgencyTab = "overview" | "roster" | "campaigns" | "commissions";

export default function AgencyPanelPage() {
  return (
    <AuthGuard allowedRoles={["AGENCY", "ADMIN", "SUPER_ADMIN"]}>
      <AgencyPanelInner />
    </AuthGuard>
  );
}

function AgencyPanelInner() {
  const { ecosystem, addAgencyMember, toggleAgencyConsent } = useEcosystemStore();
  const [tab, setTab] = useState<AgencyTab>("overview");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [commissionPct, setCommissionPct] = useState(12);

  const authorizedCount = ecosystem.agencyRoster.filter((m) => m.consentStatus === "AUTHORIZED").length;
  const avgCommission =
    ecosystem.agencyRoster.length > 0
      ? Math.round(
          ecosystem.agencyRoster.reduce((s, m) => s + m.commissionPct, 0) /
            ecosystem.agencyRoster.length
        )
      : 0;

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    addAgencyMember(
      name.trim(),
      platform,
      handle.trim() || `@${name.trim().toLowerCase().replace(/\s+/g, "")}`,
      commissionPct
    );
    setName("");
    setHandle("");
  }

  return (
    <PanelShell<AgencyTab>
      roleLabel="Agency"
      roleAccentClass="bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300"
      title="Creator Roster & Client Hub"
      subtitle="Manage multi-creator rosters with explicit consent, track brand campaigns, and review commissions."
      activeTab={tab}
      onTabChange={setTab}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "roster", label: "Creator Roster", icon: Building2, badge: ecosystem.agencyRoster.length },
        { id: "campaigns", label: "Brand Campaigns", icon: Briefcase, badge: ecosystem.campaigns.length },
        { id: "commissions", label: "Commissions", icon: DollarSign },
      ]}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Total Roster</p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">{ecosystem.agencyRoster.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Consent Authorized</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">{authorizedCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-bold text-[var(--fg-muted)]">Avg Commission</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>{avgCommission}%</p>
        </div>
      </div>

      {(tab === "overview" || tab === "roster") && (
        <div className="space-y-4">
          <form onSubmit={handleInvite} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 md:grid-cols-5 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Creator name" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@handle" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
              <option>YouTube</option>
              <option>Instagram</option>
              <option>TikTok</option>
              <option>X</option>
            </select>
            <input type="number" min={0} max={40} value={commissionPct} onChange={(e) => setCommissionPct(Number(e.target.value))} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
              <UserPlus className="h-3.5 w-3.5" /> Invite Creator
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
            {ecosystem.agencyRoster.map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <PlatformIcon platform={m.platform} sizePx={22} className="rounded-full" />
                  <div>
                    <p className="font-bold text-[var(--fg)]">{m.creatorName}</p>
                    <p className="text-[var(--fg-muted)]">{m.platform} · {m.handle} · Split {m.commissionPct}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {m.consentStatus === "AUTHORIZED" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Authorized
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <Clock className="h-3 w-3" /> Pending Consent
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleAgencyConsent(m.id)}
                    className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-bold text-[var(--fg)] cursor-pointer"
                  >
                    Toggle Consent
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "campaigns" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ecosystem.campaigns.map((c) => (
            <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
              <p className="text-xs font-bold text-[var(--fg-muted)]">{c.brandName} · {c.platform}</p>
              <h2 className="text-base font-bold text-[var(--fg)]">{c.title}</h2>
              <p className="text-xs text-[var(--fg-muted)]">{c.objective}</p>
              <p className="text-xs font-extrabold" style={{ color: "var(--accent)" }}>
                Budget: ${Math.round(c.budgetCents / 100).toLocaleString()} · Due {c.deadlineLabel}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "commissions" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
          <div>
            <h2 className="text-base font-bold text-[var(--fg)]">Per-Creator Settlement Rules</h2>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Commission splits are snapshotted once at acceptance and never double-applied. Inquiry-only mode is active; no custodial wallet or escrow is operated.
            </p>
          </div>
          {(() => {
            const sample = snapshotAgencyCommissionSplit({
              grossCommissionBaseCents: 100000,
              agencySharePct: 15,
            });
            return (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[var(--fg)]">Example split ($1,000 base · 15% agency share):</span>
                <span className="tabular-nums font-semibold" style={{ color: "var(--accent)" }}>
                  Agency ${(sample.agencyShareCents / 100).toFixed(0)} · Creator ${(sample.creatorShareCents / 100).toFixed(0)}
                </span>
              </div>
            );
          })()}
          <div>
            {ecosystem.agencyRoster.map((m) => (
              <div key={m.id} className="flex items-center justify-between border-b border-[var(--border)] py-2.5 last:border-b-0">
                <span className="font-bold text-[var(--fg)]">{m.creatorName}</span>
                <span className="tabular-nums text-[var(--fg-muted)]">
                  Agency {m.commissionPct}% · Creator {100 - m.commissionPct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </PanelShell>
  );
}
