"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Link2,
  CreditCard,
  Megaphone,
  Heart,
  Receipt,
  Settings,
  ShieldCheck,
  Plus,
  ExternalLink,
  Download,
  ThumbsUp,
  X,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Sparkles,
  Pencil,
  Trash2,
  LayoutGrid,
  List,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import {
  findDuplicateListingByUrl,
  generateBioVerificationCode,
  normalizeSocialUrlForLock,
} from "@/services/ownership";
import { getPlanByTier } from "@/services/subscriptions";
import { INITIAL_CATEGORIES, PLATFORM_GROUPS } from "@/data/catalog";
import { useLocalAuth } from "@/lib/client-auth";
import { AuthGuard } from "@/components/auth-guard";
import { RoleSwitcher } from "@/components/role-switcher";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { CategoryIcon } from "@/components/category-icon";
import {
  CreatorBioBuilderTab,
  CreatorSubscriptionTab,
  CreatorCpcTab,
} from "@/components/creator-platform-tabs";
import { ImageUploadWidget } from "@/components/image-upload-widget";
import { VerifyOwnershipModal } from "@/components/verify-ownership-modal";
import type { DemoListing } from "@/data/demo-data";
import { formatUsdCents, formatCurrencyMinor, cn } from "@/lib/utils";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) => g.items);

type DashTab =
  | "overview"
  | "accounts"
  | "bio"
  | "subscription"
  | "cpc"
  | "plans"
  | "following"
  | "transactions"
  | "profile";

export default function DashboardPage() {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "ADMIN", "STAFF", "CREATOR", "USER", "BRAND", "AGENCY", "ADVERTISER"]}>
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1200px] px-4 py-12 text-sm text-[var(--fg-muted)]">
            Loading Creator Dashboard…
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </AuthGuard>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") ?? "overview") as DashTab;
  const { state, addListing, updateListing, deleteListing, setListingStatus, toggleListingVerified } = useDemoStore();
  const { engagement, toggleFollow } = useEngagementStore();
  const { platform, setCreatorMedia, getSubscription } = usePlatformStore();
  const { user } = useLocalAuth();

  const [tab, setTab] = useState<DashTab>(
    ["overview", "accounts", "bio", "subscription", "cpc", "plans", "following", "transactions", "profile"].includes(initialTab)
      ? initialTab
      : "overview"
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingListing, setEditingListing] = useState<DemoListing | null>(null);
  const [editForm, setEditForm] = useState({ displayName: "", title: "", description: "", publicUrl: "" });
  const [followView, setFollowView] = useState<"grid" | "list">("grid");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [verifyGuideListing, setVerifyGuideListing] = useState<DemoListing | null>(null);

  const [newAcc, setNewAcc] = useState({
    displayName: "",
    platform: "Instagram",
    handle: "",
    publicUrl: "",
    title: "",
    description: "",
    categorySlug: "instagram",
    countryCode: "IN",
  });

  const ownerEmail = user?.email ?? state.currentUserEmail;
  const sub = getSubscription(ownerEmail);
  const plan = getPlanByTier(sub.tier);
  const profileSlug =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "admin-profile"
      : user?.role === "CREATOR"
        ? "creator-demo"
        : "user-profile";
  const myMedia = platform.creatorMedia[profileSlug];

  const myListings = useMemo(
    () =>
      state.listings.filter(
        (l) => l.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()
      ),
    [state.listings, ownerEmail]
  );

  // Auto-fetch social profile picture for already-added accounts on refresh
  useEffect(() => {
    if (typeof window === "undefined") return;
    const missing = myListings.filter((l) => !platform.creatorMedia[l.slug]?.src);
    if (missing.length === 0) return;

    for (const acc of missing.slice(0, 6)) {
      const guardKey = `cr_avatar_checked_${acc.slug}`;
      if (window.sessionStorage.getItem(guardKey)) continue;
      window.sessionStorage.setItem(guardKey, "1");

      void fetch(`/api/v1/social/avatar?url=${encodeURIComponent(acc.publicUrl)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.avatarUrl) {
            setCreatorMedia(acc.slug, {
              imageType: "SOCIAL_IMAGE",
              src: data.avatarUrl,
              updatedAt: new Date().toISOString(),
            });
          }
        })
        .catch(() => {});
    }
  }, [myListings, platform.creatorMedia, setCreatorMedia]);

  const myTransactions = useMemo(
    () => state.transactions.filter((t) => t.userEmail === state.currentUserEmail),
    [state.transactions, state.currentUserEmail]
  );

  const followedListings = useMemo(
    () => state.listings.filter((l) => engagement.followedListingIds.includes(l.id)),
    [state.listings, engagement.followedListingIds]
  );

  const myCampaigns = useMemo(
    () =>
      platform.cpcCampaigns.filter(
        (c) => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || c.ownerEmail === ownerEmail
      ),
    [platform.cpcCampaigns, ownerEmail, user?.role]
  );

  const totalSpendCents = myTransactions
    .filter((t) => t.status === "SUCCEEDED")
    .reduce((acc, t) => acc + t.amountUsdCents, 0);

  const totalVotesReceived = myListings.reduce(
    (sum, l) => sum + (engagement.listingVotes[l.id] ?? 0),
    0
  );

  const verifiedCount = myListings.filter((l) => l.isVerified).length;
  const totalCpcCreditsLeft = myCampaigns.reduce((s, c) => s + c.remainingCredits, 0);
  const hasPublishedBio = Object.values(platform.bioPages).some(
    (p) => p.ownerEmail === ownerEmail && p.published
  );

  function detectPlatformFromUrl(url: string) {
    const u = url.toLowerCase();
    const rules: Array<[string, string, string]> = [
      ["instagram.com", "Instagram", "instagram"],
      ["youtube.com", "YouTube", "youtube"],
      ["youtu.be", "YouTube", "youtube"],
      ["facebook.com", "Facebook", "facebook"],
      ["x.com", "X", "x-twitter"],
      ["twitter.com", "X", "x-twitter"],
      ["whatsapp.com", "WhatsApp Channels", "whatsapp"],
      ["linkedin.com", "LinkedIn", "linkedin"],
      ["tiktok.com", "TikTok", "tiktok"],
      ["t.me", "Telegram", "telegram"],
      ["snapchat.com", "Snapchat", "snapchat"],
      ["reddit.com", "Reddit", "reddit"],
      ["pinterest.com", "Pinterest", "pinterest"],
      ["discord.gg", "Discord", "discord"],
      ["threads.net", "Threads", "threads"],
      ["twitch.tv", "Twitch", "twitch"],
      ["spotify.com", "Spotify", "spotify"],
      ["github.com", "GitHub", "github"],
      ["substack.com", "Substack", "substack"],
      ["medium.com", "Medium", "medium"],
    ];
    for (const [domain, plat, cat] of rules) {
      if (u.includes(domain)) {
        setNewAcc((prev) => ({ ...prev, publicUrl: url, platform: plat, categorySlug: cat }));
        return;
      }
    }
    setNewAcc((prev) => ({ ...prev, publicUrl: url }));
  }

  function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    const dup = findDuplicateListingByUrl(state.listings, newAcc.publicUrl);
    if (dup) return;

    const cat = INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug) ?? INITIAL_CATEGORIES[0];
    const created = addListing({
      displayName: newAcc.displayName,
      title: newAcc.title || `${newAcc.platform} creator profile`,
      description: newAcc.description || `Promoted ${newAcc.platform} account (${newAcc.handle || newAcc.publicUrl}).`,
      platform: newAcc.platform,
      handle: newAcc.handle || newAcc.publicUrl,
      category: cat.name,
      categorySlug: cat.slug,
      countryCode: newAcc.countryCode,
      publicUrl: newAcc.publicUrl,
      autoApprove: false,
    });
    if (created?.slug && newAcc.publicUrl) {
      void fetch(`/api/v1/social/avatar?url=${encodeURIComponent(newAcc.publicUrl)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.avatarUrl) {
            setCreatorMedia(created.slug, {
              imageType: "SOCIAL_IMAGE",
              src: data.avatarUrl,
              updatedAt: new Date().toISOString(),
            });
          }
        })
        .catch(() => {});
    }
    setNewAcc({
      displayName: "",
      platform: "Instagram",
      handle: "",
      publicUrl: "",
      title: "",
      description: "",
      categorySlug: "instagram",
      countryCode: "IN",
    });
    setShowAddModal(false);
    setTab("accounts");
  }

  function exportCsv() {
    const header = "Invoice,Account,Platform,Arena,Gateway,Status,AmountUSD,Currency,Date\n";
    const rows = myTransactions
      .map(
        (t) =>
          `${t.invoiceNumber},"${t.listingName}","${t.platform}",${t.arena},${t.gateway},${t.status},${(t.amountUsdCents / 100).toFixed(2)},${t.checkoutCurrency},${t.createdAt}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const navItems: Array<{ id: DashTab; label: string; icon: typeof LayoutDashboard; badge?: string }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "accounts", label: "My Profiles", icon: Users, badge: String(myListings.length) },
    { id: "bio", label: "Bio Page", icon: Link2 },
    { id: "subscription", label: "Bio Plan", icon: CreditCard, badge: plan.name.replace("Creator ", "") },
    { id: "cpc", label: "CPC Campaigns", icon: Megaphone, badge: myCampaigns.length > 0 ? String(myCampaigns.length) : undefined },
    { id: "plans", label: "Plans & Promotions", icon: Sparkles },
    { id: "following", label: "Following & Votes", icon: Heart, badge: String(followedListings.length) },
    { id: "transactions", label: "Payments", icon: Receipt, badge: String(myTransactions.length) },
    { id: "profile", label: "Profile & Security", icon: Settings },
  ];

  const checklist = [
    {
      done: myListings.length > 0,
      title: "Connect a social media profile",
      desc: "Auto-detects official platform logo & profile photo.",
      action: () => setShowAddModal(true),
      cta: "Connect",
    },
    {
      done: verifiedCount > 0,
      title: "Verify profile ownership (no password)",
      desc: "Use the step-by-step CR-XXXXX bio code popup.",
      action: () => setTab("accounts"),
      cta: "Verify",
    },
    {
      done: Boolean(myMedia?.src),
      title: "Upload your account profile image",
      desc: "Auto-optimized WebP shown in the header & cards.",
      action: () => setTab("profile"),
      cta: "Upload",
    },
    {
      done: hasPublishedBio,
      title: "Publish your unified Bio Page",
      desc: "Share all your social accounts in one link.",
      action: () => setTab("bio"),
      cta: "Open Builder",
    },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Left Workspace Sidebar */}
        <aside className="w-full lg:w-[248px] shrink-0 space-y-4 lg:sticky lg:top-6">
          {/* Creator Identity Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center gap-3 min-w-0">
              <CreatorAvatar
                name={user?.displayName ?? "Creator"}
                src={myMedia?.src}
                imageType={myMedia?.imageType ?? "INITIALS"}
                cropZoom={myMedia?.cropZoom}
                cropX={myMedia?.cropX}
                cropY={myMedia?.cropY}
                rotation={myMedia?.rotation}
                sizePx={44}
                roundedClass="rounded-full"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[var(--fg)]">
                  {user?.displayName ?? "Creator"}
                </p>
                <p className="truncate text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
                  {user?.role === "USER" ? "Fan Member" : plan.name}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-4 w-4" /> Connect Account
            </button>
            <div className="pt-1 flex justify-center">
              <RoleSwitcher compact />
            </div>
            <Link
              href="/ecosystem"
              className="block w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-1.5 text-center text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Explore 18 Ecosystem Modules →
            </Link>
          </div>

          {/* Connected Workspace Navigation */}
          <nav
            aria-label="Dashboard Navigation"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                    active
                      ? "text-white"
                      : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        active ? "bg-white/20 text-white" : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Live Workspace Canvas */}
        <main className="min-w-0 flex-1 space-y-6">
          {/* Header Row */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                {user?.role === "USER" ? "Fan & Community Dashboard" : "Creator Dashboard"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
                {tab === "overview"
                  ? `Welcome back, ${user?.displayName ?? "Creator"}`
                  : navItems.find((n) => n.id === tab)?.label}
              </h1>
            </div>

            {tab === "transactions" && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            )}
          </div>

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Connected KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setTab("accounts")}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer transition-colors"
                >
                  <p className="text-xs text-[var(--fg-muted)]">Connected Profiles</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                    {myListings.length}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#10B981] font-semibold">
                    {verifiedCount} verified
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("following")}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer transition-colors"
                >
                  <p className="text-xs text-[var(--fg-muted)]">Free Votes Received</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                    {totalVotesReceived.toLocaleString("en-US")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                    {followedListings.length} following
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("cpc")}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer transition-colors"
                >
                  <p className="text-xs text-[var(--fg-muted)]">CPC Credits Left</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    {totalCpcCreditsLeft.toLocaleString("en-US")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                    {myCampaigns.length} campaign(s)
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("transactions")}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] cursor-pointer transition-colors"
                >
                  <p className="text-xs text-[var(--fg-muted)]">Total Spend (USD)</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#10B981]">
                    {formatUsdCents(totalSpendCents, { compact: true })}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                    {myTransactions.length} receipt(s)
                  </p>
                </button>
              </div>

              {/* Interconnected Setup Checklist */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--fg)]">Creator Readiness Checklist</h2>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Every feature connects together — complete these steps to maximize your reach.
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                    {doneCount} / {checklist.length} done
                  </span>
                </div>

                <div className="divide-y divide-[var(--border)]">
                  {checklist.map((step) => (
                    <div key={step.title} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {step.done ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981] mt-0.5" />
                        ) : (
                          <Circle className="h-5 w-5 shrink-0 text-[var(--fg-muted)] mt-0.5" />
                        )}
                        <div>
                          <p className={cn("text-sm font-semibold", step.done ? "text-[var(--fg-muted)] line-through" : "text-[var(--fg)]")}>
                            {step.title}
                          </p>
                          <p className="text-xs text-[var(--fg-muted)]">{step.desc}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={step.action}
                        className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        {step.done ? "Review" : step.cta}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MY PROFILES */}
          {tab === "accounts" && (
            <div className="grid gap-4 md:grid-cols-2">
              {myListings.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <CreatorAvatar
                          name={acc.displayName}
                          initials={acc.initials}
                          src={platform.creatorMedia[acc.slug]?.src}
                          imageType={platform.creatorMedia[acc.slug]?.imageType ?? "INITIALS"}
                          accentGradient={acc.accentColor}
                          sizePx={44}
                        />
                        <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--surface)] rounded-md">
                          <PlatformIcon platform={acc.platform} sizePx={16} />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="truncate text-sm font-bold text-[var(--fg)]">{acc.displayName}</h2>
                          {acc.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />}
                        </div>
                        <p className="truncate text-xs text-[var(--fg-muted)]">
                          {acc.platform} · {acc.handle}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                        acc.status === "ACTIVE" || acc.status === "APPROVED"
                          ? "bg-emerald-500/10 text-[#10B981]"
                          : "bg-amber-500/10 text-amber-600"
                      )}
                    >
                      {acc.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2 border-y border-[var(--border)] py-3 text-center">
                    {(
                      [
                        { key: "ALL_TIME" as const, label: "All-Time" },
                        { key: "MONTHLY" as const, label: "Monthly" },
                        { key: "WEEKLY" as const, label: "Weekly" },
                        { key: "DAILY" as const, label: "Daily" },
                      ]
                    ).map((arena) => (
                      <div key={arena.key}>
                        <p className="text-[10px] font-medium text-[var(--fg-muted)]">{arena.label}</p>
                        <p className="text-xs font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                          {formatUsdCents(acc.bids[arena.key], { compact: true })}
                        </p>
                      </div>
                    ))}
                    <div>
                      <p className="text-[10px] font-medium text-[var(--fg-muted)]">Votes</p>
                      <p className="text-xs font-bold tabular-nums text-[var(--fg)]">
                        {(engagement.listingVotes[acc.id] ?? 0).toLocaleString("en-US")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <a
                        href={acc.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                      {!acc.isVerified && (
                        <button
                          type="button"
                          onClick={() => setVerifyGuideListing(acc)}
                          className="text-[11px] font-semibold hover:underline cursor-pointer"
                          style={{ color: "var(--accent)" }}
                        >
                          Verify Ownership
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingListing(acc);
                          setEditForm({
                            displayName: acc.displayName,
                            title: acc.title,
                            description: acc.description,
                            publicUrl: acc.publicUrl,
                          });
                        }}
                        title="Edit profile"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteListing(acc.id)}
                        title="Delete profile"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </div>
                    <Link
                      href={`/checkout?listing=${acc.id}&arena=all-time&bid=${Math.floor(acc.bids.ALL_TIME / 100) + 1}`}
                      className="inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      Promote <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  {verifyMsg[acc.id] && (
                    <p
                      className={cn(
                        "text-[11px] font-medium rounded-lg px-2.5 py-1.5",
                        verifyMsg[acc.id].ok
                          ? "bg-emerald-500/10 text-[#10B981]"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-300"
                      )}
                    >
                      {verifyMsg[acc.id].text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* PLANS & PROMOTIONS (Inside Dashboard) */}
          {tab === "plans" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>Bio Link Plans</p>
                    <h3 className="text-lg font-extrabold text-[var(--fg)]">From $0 to $10/mo</h3>
                    <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                      <li>• Connect 1 to Unlimited social links</li>
                      <li>• Custom templates &amp; Degepe badge removal</li>
                      <li>• Built-in link click &amp; view analytics</li>
                    </ul>
                  </div>
                  <button type="button" onClick={() => setTab("subscription")} className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                    Compare Bio Plans →
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">CPC Click Packages</p>
                    <h3 className="text-lg font-extrabold text-[var(--fg)]">$5 · $10 · $20 · $50</h3>
                    <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                      <li>• 1,000 to 20,000 validated clicks</li>
                      <li>• Featured Sponsored cards in Discovery</li>
                      <li>• Bot &amp; self-click fraud protection</li>
                    </ul>
                  </div>
                  <button type="button" onClick={() => setTab("cpc")} className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                    Launch CPC Ad →
                  </button>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-violet-600">Sponsored Leaderboard</p>
                    <h3 className="text-lg font-extrabold text-[var(--fg)]">From $1.00 USD</h3>
                    <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                      <li>• Independent Daily, Weekly, Monthly &amp; All-Time</li>
                      <li>• Pay only incremental $1+ difference</li>
                      <li>• Live local currency FX quote at checkout</li>
                    </ul>
                  </div>
                  <Link href="/promote" className="block w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 text-center text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]">
                    Claim Leaderboard Rank →
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-[var(--fg)]">How to Use Plans &amp; Promotions</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[var(--fg-muted)]">
                  <p><strong className="text-[var(--fg)]">1. Connect Profile First:</strong> Add your social account in My Profiles so you can promote or feature it.</p>
                  <p><strong className="text-[var(--fg)]">2. Pick Your Goal:</strong> Use Bio Plans for your link-in-bio hub, CPC for targeted clicks, or Leaderboard for top rank visibility.</p>
                  <p><strong className="text-[var(--fg)]">3. Track Results:</strong> Monitor active campaigns, clicks, and payment receipts right inside this dashboard.</p>
                </div>
              </div>
            </div>
          )}

          {/* PROFILE, PASSWORD & SECURITY / 2FA (Inside Dashboard) */}
          {tab === "profile" && (
            <div className="space-y-6">
              {profileNotice && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {profileNotice}
                </div>
              )}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                <h2 className="text-base font-bold text-[var(--fg)]">Account Profile Photo</h2>
                <p className="text-xs text-[var(--fg-muted)]">Shown in the top header chip and your creator workspace.</p>
                <ImageUploadWidget
                  slug={profileSlug}
                  displayName={user?.displayName ?? "Creator"}
                  initials={(user?.displayName ?? "CR").slice(0, 2).toUpperCase()}
                  accentColor="from-emerald-500 to-teal-600"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setProfileNotice("Password updated cleanly for this session.");
                  }}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                >
                  <h3 className="text-sm font-bold text-[var(--fg)]">Change Password</h3>
                  <input type="password" autoComplete="current-password" placeholder="Current password" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
                  <input type="password" autoComplete="new-password" placeholder="New password (min 8 chars)" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
                  <button type="submit" className="h-10 rounded-xl px-4 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                    Update Password
                  </button>
                </form>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" /> Security &amp; 2FA
                    </h3>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-bold", twoFactorEnabled ? "bg-emerald-500/15 text-emerald-600" : "bg-[var(--surface-muted)] text-[var(--fg-muted)]")}>
                      {twoFactorEnabled ? "2FA Enabled" : "2FA Off"}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Protect your Degepe account with an extra verification step on sign-in.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactorEnabled((v) => !v);
                      setProfileNotice(!twoFactorEnabled ? "Two-Factor Authentication enabled." : "Two-Factor Authentication disabled.");
                    }}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    {twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BIO PAGE */}
          {tab === "bio" && <CreatorBioBuilderTab />}

          {/* SUBSCRIPTION */}
          {tab === "subscription" && <CreatorSubscriptionTab />}

          {/* CPC CAMPAIGNS */}
          {tab === "cpc" && <CreatorCpcTab />}

          {/* FOLLOWING & VOTES */}
          {tab === "following" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[var(--fg)]">Following &amp; Free Votes ({followedListings.length})</h2>
                  <p className="text-xs text-[var(--fg-muted)]">Track creators you follow and their live free People&apos;s Choice votes.</p>
                </div>
                <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
                  <button
                    type="button"
                    onClick={() => setFollowView("grid")}
                    className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer", followView === "grid" ? "text-white" : "text-[var(--fg-muted)]")}
                    style={followView === "grid" ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" /> Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setFollowView("list")}
                    className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer", followView === "list" ? "text-white" : "text-[var(--fg-muted)]")}
                    style={followView === "list" ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    <List className="h-3.5 w-3.5" /> List
                  </button>
                </div>
              </div>

              {followedListings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
                  You are not following any creators yet. Click Follow on the leaderboard to build your feed.
                </div>
              ) : (
                <div className={cn(followView === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" : "space-y-3")}>
                  {followedListings.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CreatorAvatar
                          name={f.displayName}
                          initials={f.initials}
                          src={platform.creatorMedia[f.slug]?.src}
                          imageType={platform.creatorMedia[f.slug]?.imageType ?? "INITIALS"}
                          accentGradient={f.accentColor}
                          sizePx={44}
                        />
                        <div className="min-w-0">
                          <Link href={`/creator/${f.slug}`} className="truncate text-sm font-bold text-[var(--fg)] hover:underline block">
                            {f.displayName}
                          </Link>
                          <p className="text-xs text-[var(--fg-muted)]">
                            {f.platform} · {(engagement.listingVotes[f.id] ?? 0).toLocaleString("en-US")} free votes
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFollow(f.id)}
                        className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        Unfollow
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)] px-1">
                <ThumbsUp className="h-3.5 w-3.5 text-[#10B981]" />
                Free daily voting: 1 vote per social category per day.
              </p>
            </div>
          )}

          {/* PAYMENTS */}
          {tab === "transactions" && (
            <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Invoice</th>
                    <th className="px-4 py-3 font-semibold">Account</th>
                    <th className="px-4 py-3 font-semibold">Arena</th>
                    <th className="px-4 py-3 font-semibold">Gateway</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {myTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-[var(--fg)]">{tx.invoiceNumber}</td>
                      <td className="px-4 py-3 font-medium text-[var(--fg)]">{tx.listingName}</td>
                      <td className="px-4 py-3 text-[var(--fg-muted)]">{tx.arena.replace("_", " ")}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold text-white",
                            tx.gateway === "STRIPE" ? "bg-[#635BFF]" : "bg-[#0070BA]"
                          )}
                        >
                          {tx.gateway}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className="font-bold text-[var(--fg)]">{formatUsdCents(tx.amountUsdCents)}</p>
                        {tx.checkoutCurrency !== "USD" && (
                          <p className="text-[10px] text-[var(--fg-muted)]">
                            {formatCurrencyMinor(tx.checkoutAmountMinor, tx.checkoutCurrency)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold",
                            tx.status === "SUCCEEDED"
                              ? "bg-emerald-500/10 text-[#10B981]"
                              : "bg-amber-500/10 text-amber-600"
                          )}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--fg-muted)] whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Step-by-Step Ownership Verification Guide Popup */}
      {verifyGuideListing && (
        <VerifyOwnershipModal
          listing={verifyGuideListing}
          onClose={() => setVerifyGuideListing(null)}
          onVerified={(listingId) => {
            toggleListingVerified(listingId);
            setListingStatus(listingId, "APPROVED");
            setVerifyMsg((m) => ({
              ...m,
              [listingId]: { ok: true, text: "Ownership verified & approved!" },
            }));
          }}
        />
      )}

      {/* Connect Social Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PlatformIcon platform={newAcc.platform} sizePx={24} />
                <h2 className="text-lg font-bold text-[var(--fg)]">Connect Social Account</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
                className="rounded-full p-1 hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <CreatorAvatar name={newAcc.displayName || newAcc.platform} sizePx={42} />
                  <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--bg)] rounded-md">
                    <PlatformIcon platform={newAcc.platform} sizePx={16} />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--fg)]">
                    {newAcc.displayName || `Your ${newAcc.platform} Profile`}
                  </p>
                  <p className="truncate text-xs text-[var(--fg-muted)]">
                    {newAcc.platform} · {INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug)?.name ?? "Social Media"}
                  </p>
                </div>
              </div>
              <CategoryIcon
                name={INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug)?.icon ?? "Layers"}
                slug={newAcc.categorySlug}
                className="h-6 w-6"
              />
            </div>

            <form onSubmit={handleAddAccount} className="space-y-3">
              <div>
                <label htmlFor="add-url" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                  Public Profile URL (auto-detects platform &amp; logo)
                </label>
                <input
                  id="add-url"
                  type="url"
                  required
                  placeholder="https://instagram.com/yourbrand"
                  value={newAcc.publicUrl}
                  onChange={(e) => detectPlatformFromUrl(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
                />
                {(() => {
                  const dup = newAcc.publicUrl
                    ? findDuplicateListingByUrl(state.listings, newAcc.publicUrl)
                    : null;
                  if (dup) {
                    return (
                      <p className="mt-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-500">
                        Already claimed by {dup.displayName}.{" "}
                        <Link href="/report-abuse" className="underline">
                          Submit a dispute
                        </Link>
                        .
                      </p>
                    );
                  }
                  if (newAcc.publicUrl.trim().length > 8) {
                    const code = generateBioVerificationCode(
                      normalizeSocialUrlForLock(newAcc.publicUrl) ?? newAcc.publicUrl
                    );
                    return (
                      <div className="mt-1.5 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] text-[var(--fg)]">
                        Ownership code: <strong className="font-mono" style={{ color: "var(--accent)" }}>{code}</strong> — verify via step-by-step popup after saving.
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Platform"
                  value={newAcc.platform}
                  onChange={(e) => setNewAcc({ ...newAcc, platform: e.target.value })}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
                >
                  {ALL_PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <select
                  aria-label="Category"
                  value={newAcc.categorySlug}
                  onChange={(e) => setNewAcc({ ...newAcc, categorySlug: e.target.value })}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
                >
                  {INITIAL_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <input
                required
                placeholder="Display Name"
                value={newAcc.displayName}
                onChange={(e) => setNewAcc({ ...newAcc, displayName: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
              />
              <input
                required
                placeholder="@handle"
                value={newAcc.handle}
                onChange={(e) => setNewAcc({ ...newAcc, handle: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Short tagline"
                value={newAcc.title}
                onChange={(e) => setNewAcc({ ...newAcc, title: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl py-3 text-sm font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editingListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditingListing(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--fg)]">Edit Connected Profile</h3>
              <button type="button" onClick={() => setEditingListing(null)} className="text-[var(--fg-muted)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateListing(editingListing.id, {
                  displayName: editForm.displayName.trim() || editingListing.displayName,
                  title: editForm.title.trim() || editingListing.title,
                  description: editForm.description.trim() || editingListing.description,
                  publicUrl: editForm.publicUrl.trim() || editingListing.publicUrl,
                });
                setEditingListing(null);
              }}
              className="space-y-3"
            >
              <input
                required
                value={editForm.displayName}
                onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                placeholder="Display Name"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
              <input
                value={editForm.publicUrl}
                onChange={(e) => setEditForm({ ...editForm, publicUrl: e.target.value })}
                placeholder="Public Profile URL"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
              <input
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                placeholder="Short Tagline"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
              <textarea
                rows={2}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                placeholder="Description"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)]"
              />
              <button
                type="submit"
                className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
