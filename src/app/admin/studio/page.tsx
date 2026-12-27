"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Gift,
  ShoppingBag,
  GraduationCap,
  Store,
  CreditCard,
  Zap,
  Settings,
  ExternalLink,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { useLocalAuth } from "@/lib/client-auth";
import {
  AdminNativeStudioTab,
  type AdminStudioSection,
} from "@/components/creator-studio/native-admin-studio";
import {
  AdminStyleFullScreenShell,
  type SidebarNavGroup,
} from "@/components/creator-studio/admin-layout-shell";

export default function AdminStudioPage() {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "ADMIN", "STAFF"]}>
      <AdminStudioPageInner />
    </AuthGuard>
  );
}

function AdminStudioPageInner() {
  const { user } = useLocalAuth();
  const [section, setSection] = useState<AdminStudioSection>("overview");

  const groups: SidebarNavGroup[] = [
    {
      label: "Core",
      items: [
        { id: "overview", label: "Studio Overview", icon: LayoutDashboard },
        { id: "referrals", label: "Refer & Earn", icon: Gift },
      ],
    },
    {
      label: "Catalog & Stores",
      items: [
        { id: "products", label: "Digital Products", icon: ShoppingBag },
        { id: "courses", label: "Courses", icon: GraduationCap },
        { id: "stores", label: "Bio Stores", icon: Store },
      ],
    },
    {
      label: "Operations",
      items: [
        { id: "orders", label: "Orders & Fees", icon: CreditCard },
        { id: "automation", label: "Automation Engine", icon: Zap },
        { id: "plans", label: "Plans & Flags", icon: Settings },
      ],
    },
  ];

  return (
    <AdminStyleFullScreenShell
      eyebrow="Master Admin Control Center"
      title="Creator Studio & Referrals Admin"
      subtitle="Full-screen management for Digital Products, Courses, Merged Bio Stores, Automation & Refer & Earn."
      groups={groups}
      activeId={section}
      onSelect={(id) => setSection(id as AdminStudioSection)}
      headerActions={
        <>
          <Link href="/admin" className="inline-flex h-9 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold hover:border-[var(--accent)]">
            ← Main Admin Panel
          </Link>
          <Link href="/dashboard?tab=digital-products" className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
            Creator Panel <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </>
      }
    >
      <AdminNativeStudioTab
        actorEmail={user?.email ?? "admin@degepe.com"}
        section={section}
        onSectionChange={setSection}
      />
    </AdminStyleFullScreenShell>
  );
}
