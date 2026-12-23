"use client";

import { useState } from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";

export default function AccountSecurityPage() {
  const [saved, setSaved] = useState(false);

  return (
    <LegalPageShell
      title="Account Security & Change Password"
      subtitle="Manage password updates, active sessions, email verification, and privacy export controls."
      badge="Security Settings"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 max-w-xl"
      >
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--fg)]">
          <ShieldCheck className="h-4 w-4 text-[#10B981]" /> Change Password
        </h2>
        {saved && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs text-[#10B981] font-semibold">
            <CheckCircle2 className="h-4 w-4" /> Password update recorded (demo mode).
          </div>
        )}
        <div>
          <label htmlFor="sec-cur" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">Current Password</label>
          <input id="sec-cur" name="currentPassword" type="password" required className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
        </div>
        <div>
          <label htmlFor="sec-new" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">New Password</label>
          <input id="sec-new" name="newPassword" type="password" minLength={8} required className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
        </div>
        <div>
          <label htmlFor="sec-cfm" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">Confirm New Password</label>
          <input id="sec-cfm" name="confirmPassword" type="password" minLength={8} required className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
        </div>
        <button type="submit" className="rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
          Update Password
        </button>
      </form>
    </LegalPageShell>
  );
}
