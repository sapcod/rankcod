"use client";

import { useRouter } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { useLocalAuth } from "@/lib/client-auth";
import { ROLE_META, type PlatformRole } from "@/services/ecosystem";

export function RoleSwitcher({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { user, switchRole } = useLocalAuth();

  if (!user) return null;

  const roles: PlatformRole[] =
    user.availableRoles && user.availableRoles.length > 0
      ? user.availableRoles
      : [user.role, "CREATOR", "USER", "BRAND", "AGENCY", "ADVERTISER"].filter(
          (v, i, a) => a.indexOf(v) === i
        ) as PlatformRole[];

  return (
    <label
      className={`inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 ${
        compact ? "py-1.5 text-[11px]" : "py-2 text-xs"
      } font-bold text-[var(--fg)]`}
    >
      <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent)" }} />
      <select
        aria-label="Switch active role panel"
        value={user.role}
        onChange={(e) => {
          const next = e.target.value as PlatformRole;
          switchRole(next);
          router.push(ROLE_META[next].dashboardHref);
        }}
        className="bg-transparent font-bold text-[var(--fg)] focus:outline-none cursor-pointer"
      >
        {roles.map((r) => (
          <option key={r} value={r}>
            {ROLE_META[r].label} Panel
          </option>
        ))}
      </select>
    </label>
  );
}
