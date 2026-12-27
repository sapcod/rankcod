"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  DollarSign,
  ExternalLink,
  LayoutDashboard,
  Palette,
  Sliders,
  ToggleRight,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import {
  AdminStyleFullScreenShell,
  type SidebarNavGroup,
} from "@/components/creator-studio/admin-layout-shell";
import {
  AdminEcosystemPanel,
  type EcosystemSection,
} from "@/components/creator-studio/admin-ecosystem-panel";

export default function AdminEcosystemPage() {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
      <AdminEcosystemInner />
    </AuthGuard>
  );
}

function AdminEcosystemInner() {
  const { ecosystem } = useEcosystemStore();
  const [section, setSection] = useState<EcosystemSection>("overview");

  const enabledFlagsCount = ecosystem.featureFlags.filter((f) => f.enabled).length;
  const enabledRevenueCount = ecosystem.revenueStreams.filter((r) => r.enabled).length;

  const groups: SidebarNavGroup[] = [
    {
      label: "Ecosystem Controls",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "branding", label: "White-Label Branding", icon: Palette },
        { id: "flags", label: "Feature Flags", icon: ToggleRight, badge: `${enabledFlagsCount}/${ecosystem.featureFlags.length}` },
        { id: "growth", label: "Growth Weights", icon: Sliders },
        { id: "revenue", label: "Revenue Streams", icon: DollarSign, badge: String(enabledRevenueCount) },
        { id: "health", label: "System Health", icon: Activity },
      ],
    },
  ];

  return (
    <AdminStyleFullScreenShell
      eyebrow="Master Admin Control Center"
      title="Ecosystem Command Center"
      subtitle="Full-width control for white-label branding, feature flags, Growth Score weights & 15 revenue streams."
      groups={groups}
      activeId={section}
      onSelect={(id) => setSection(id as EcosystemSection)}
      headerActions={
        <Link
          href="/admin"
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Open Unified Main Admin <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <AdminEcosystemPanel section={section} onSectionChange={setSection} />
    </AdminStyleFullScreenShell>
  );
}
