"use client";

import { useState } from "react";
import { Building2, UserPlus, CheckCircle2, Clock } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { RoleSwitcher } from "@/components/role-switcher";
import { PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore } from "@/lib/ecosystem-store";

export default function AgencyPanelPage() {
  return (
    <AuthGuard allowedRoles={["AGENCY", "ADMIN", "SUPER_ADMIN"]}>
      <AgencyPanelInner />
    </AuthGuard>
  );
}

function AgencyPanelInner() {
  const { ecosystem, addAgencyMember, toggleAgencyConsent } = useEcosystemStore();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [commissionPct, setCommissionPct] = useState(12);

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    addAgencyMember(name.trim(), platform, handle.trim() || `@${name.trim().toLowerCase().replace(/\s+/g, "")}`, commissionPct);
    setName("");
    setHandle("");
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-400">
            Agency Roster &amp; Consent Panel
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fg)]">Manage Multi-Creator Rosters</h1>
          <p className="text-xs text-[var(--fg-muted)]">Agencies never gain account control without explicit creator consent.</p>
        </div>
        <RoleSwitcher />
      </div>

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

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
          <Building2 className="h-4 w-4" style={{ color: "var(--accent)" }} /> Creator Roster ({ecosystem.agencyRoster.length})
        </h2>
        <div className="space-y-2">
          {ecosystem.agencyRoster.map((m) => (
            <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <PlatformIcon platform={m.platform} sizePx={20} className="rounded-full" />
                <div>
                  <p className="font-bold text-[var(--fg)]">{m.creatorName}</p>
                  <p className="text-[var(--fg-muted)]">{m.platform} · {m.handle} · Commission {m.commissionPct}%</p>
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
                  Toggle Consent (Demo)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
