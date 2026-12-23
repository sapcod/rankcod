"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  ShoppingBag,
  Plus,
  DollarSign,
  GitCompare,
  BadgeCheck,
  CheckCircle2,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";

type BrandTab = "overview" | "campaigns" | "creators" | "orders";

export default function BrandPanelPage() {
  return (
    <AuthGuard allowedRoles={["BRAND", "ADMIN", "SUPER_ADMIN"]}>
      <BrandPanelInner />
    </AuthGuard>
  );
}

function BrandPanelInner() {
  const { ecosystem, addCampaign } = useEcosystemStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();
  const [tab, setTab] = useState<BrandTab>("overview");
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [budgetUsd, setBudgetUsd] = useState(1500);
  const [toast, setToast] = useState<string | null>(null);

  const publicCreators = demoState.listings
    .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
    .slice(0, 6);

  const totalBudget = ecosystem.campaigns.reduce((s, c) => s + c.budgetCents, 0);

  function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addCampaign({
      brandName: "Orbit Studio Brand",
      title: title.trim(),
      objective: objective.trim() || "Transparent creator partnership with #sponsored disclosure.",
      platform: platformName,
      category: platformName,
      budgetCents: Math.max(100, budgetUsd) * 100,
      deadlineLabel: "Feb 15, 2027",
    });
    setTitle("");
    setObjective("");
    setToast("Campaign published and open for creator applications.");
  }

  return (
    <PanelShell<BrandTab>
      roleLabel="Brand"
      roleAccentClass="bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
      title="Brand Campaigns & Creator Hiring"
      subtitle="Launch influencer campaigns, shortlist creators, compare profiles, and manage marketplace orders."
      activeTab={tab}
      onTabChange={setTab}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "campaigns", label: "Campaigns", icon: Briefcase, badge: ecosystem.campaigns.length },
        { id: "creators", label: "Creator Shortlist", icon: Users, badge: publicCreators.length },
        { id: "orders", label: "Orders & Budget", icon: ShoppingBag, badge: ecosystem.orders.length },
      ]}
      headerActions={
        <Link
          href="/compare"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)]"
        >
          <GitCompare className="h-3.5 w-3.5" /> Compare Creators
        </Link>
      }
    >
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button type="button" onClick={() => setTab("campaigns")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> Active Campaigns</p>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">{ecosystem.campaigns.length}</p>
        </button>
        <button type="button" onClick={() => setTab("orders")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" /> Planned Budget</p>
          <p className="text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            ${Math.round(totalBudget / 100).toLocaleString()}
          </p>
        </button>
        <button type="button" onClick={() => setTab("creators")} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer">
          <p className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Total Applicants</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-600">
            {ecosystem.campaigns.reduce((s, c) => s + c.applicants.length, 0)}
          </p>
        </button>
      </div>

      {(tab === "overview" || tab === "campaigns") && (
        <div className="space-y-4">
          <form onSubmit={handleLaunch} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Campaign title..." className="md:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
            <select value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
              <option>YouTube</option>
              <option>Instagram</option>
              <option>TikTok</option>
              <option>X</option>
              <option>LinkedIn</option>
            </select>
            <input type="number" min={100} value={budgetUsd} onChange={(e) => setBudgetUsd(Number(e.target.value))} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
            <input value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Campaign objective, deliverables & #ad disclosure rules..." className="md:col-span-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
              <Plus className="h-4 w-4" /> Launch Campaign
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ecosystem.campaigns.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg)]">
                    <PlatformIcon platform={c.platform} sizePx={13} className="rounded-full" />
                    {c.platform}
                  </span>
                  <span className="text-emerald-600">{c.status}</span>
                </div>
                <h2 className="text-base font-bold text-[var(--fg)]">{c.title}</h2>
                <p className="text-xs text-[var(--fg-muted)]">{c.objective}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs">
                  <span className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    Budget: ${Math.round(c.budgetCents / 100).toLocaleString()}
                  </span>
                  <span className="text-[var(--fg-muted)]">{c.applicants.length} applicants · Due {c.deadlineLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "creators" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {publicCreators.map((c) => {
            const media = platform.creatorMedia[c.slug];
            return (
              <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <CreatorAvatar name={c.displayName} initials={c.initials} src={media?.src} imageType={media?.imageType ?? "INITIALS"} accentGradient={c.accentColor} sizePx={44} roundedClass="rounded-full" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--fg)] flex items-center gap-1">
                      {c.displayName}
                      {c.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
                    </p>
                    <p className="text-[11px] text-[var(--fg-muted)]">{c.platform} · {c.countryCode}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link href={`/creator/${c.slug}`} className="flex-1 rounded-lg border border-[var(--border)] py-1.5 text-center text-xs font-bold text-[var(--fg)]">
                    Profile
                  </Link>
                  <Link href={`/media-kit/${c.slug}`} className="flex-1 rounded-lg py-1.5 text-center text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
                    Media Kit
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "orders" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--fg)]">Marketplace Orders</h2>
            <Link href="/marketplace" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
              Browse Services →
            </Link>
          </div>
          {ecosystem.orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[var(--fg)]">{o.id} · {o.serviceTitle}</p>
                <p className="text-[var(--fg-muted)]">Creator: {o.creatorName} · {o.createdAt}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tabular-nums">${Math.round(o.amountCents / 100)}</span>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>{o.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
