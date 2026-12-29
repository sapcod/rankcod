"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Megaphone,
  MousePointerClick,
  Eye,
  ShieldCheck,
  Package,
  BarChart3,
  Globe,
  Trophy,
  User,
  Compass,
  CheckCircle2,
  UploadCloud,
  Loader2,
  ImageIcon,
  X,
  Pause,
  Play,
  Trash2,
  Download,
  ExternalLink,
  Search,
  Ban,
  KeyRound,
  Smartphone,
  Mail,
  Lock,
  Phone,
  MapPin,
  Plus,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { PanelAreaChart, PanelKpiCard } from "@/components/panel-charts";
import { useDemoStore } from "@/lib/demo-store";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type AdvertiserCampaign,
  type AdvertiserFormat,
  type BrandCurrency,
} from "@/lib/ecosystem-store";
import {
  useLocalAuth,
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
} from "@/lib/client-auth";
import { DEFAULT_CPC_PACKAGES, computeEffectiveCpcCents } from "@/services/cpc";
import { RolePlansPanel } from "@/components/role-plans-panel";

type AdsTab =
  | "overview"
  | "campaigns"
  | "placements"
  | "packages"
  | "analytics"
  | "fraud"
  | "profile"
  | "security"
  | "ecosystem";

const FORMAT_LABELS: Record<AdvertiserFormat, string> = {
  DISPLAY_BANNER: "Display Banner",
  CPC_FEATURED: "Featured CPC",
  SPONSORED_LEADERBOARD: "Sponsored Arena",
  INLINE_FEED: "Inline Feed",
};

const PLACEMENT_OPTIONS = [
  "Creators Directory (Top Row)",
  "Bottom Featured Banner (1200×600)",
  "Right Sidebar Sticky (600×500)",
  "Inline Feed (Every 10 Items)",
  "Monthly Sponsored Leaderboard",
];

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdvertiserPanelPage() {
  return (
    <AuthGuard allowedRoles={["ADVERTISER"]}>
      <AdvertiserPanelInner />
    </AuthGuard>
  );
}

function AdvertiserPanelInner() {
  const { user } = useLocalAuth();
  const { state } = useDemoStore();
  const {
    ecosystem,
    addAdCampaign,
    toggleAdCampaignStatus,
    deleteAdCampaign,
    purchaseCpcCredits,
  } = useEcosystemStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const ownerEmail = user?.email ?? "advertiser@degepe.com";
  const initialPrefs = useMemo(() => readAccountProfilePrefs(ownerEmail), [ownerEmail]);
  const storedMeta = useMemo(() => {
    if (typeof window === "undefined") return {} as Record<string, string>;
    try {
      const raw = window.localStorage.getItem(`degepe_advertiser_profile_v1:${ownerEmail.toLowerCase()}`);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  }, [ownerEmail]);

  const [tab, setTab] = useState<AdsTab>("overview");
  const [toast, setToast] = useState<string | null>(null);

  // Campaign Builder Form State
  const [advertiserName, setAdvertiserName] = useState(
    storedMeta.companyName || initialPrefs.displayName || user?.displayName || "NovaCloud AI"
  );
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<AdvertiserFormat>("CPC_FEATURED");
  const [placement, setPlacement] = useState(PLACEMENT_OPTIONS[0]);
  const [targetUrl, setTargetUrl] = useState("https://");
  const [currency, setCurrency] = useState<BrandCurrency>((storedMeta.currency as BrandCurrency) || "USD");
  const [budgetAmount, setBudgetAmount] = useState(20);
  const [creditAmount, setCreditAmount] = useState(6000);
  const [deadlineLabel, setDeadlineLabel] = useState("Mar 30, 2027");
  const [notes, setNotes] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [bannerUrlInput, setBannerUrlInput] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Filters
  const [campSearch, setCampSearch] = useState("");
  const [campFormatFilter, setCampFormatFilter] = useState<"ALL" | AdvertiserFormat>("ALL");

  // Profile & Security State
  const [website, setWebsite] = useState(storedMeta.website || "");
  const [contactEmail, setContactEmail] = useState(storedMeta.contactEmail || ownerEmail);
  const [phone, setPhone] = useState(storedMeta.phone || "");
  const [location, setLocation] = useState(storedMeta.location || "Mumbai, India");
  const [bio, setBio] = useState(storedMeta.bio || "");
  const [logoUrl, setLogoUrl] = useState(storedMeta.logoUrl || "");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  const [budgetCapLock, setBudgetCapLock] = useState(true);
  const [signedTokenOnly, setSignedTokenOnly] = useState(true);

  const adCampaigns = ecosystem.adCampaigns ?? [];
  const creditBalance = ecosystem.advertiserCredits ?? 0;

  const totalImpressions =
    adCampaigns.reduce((s, c) => s + c.impressions, 0) +
    state.ads.reduce((s, a) => s + a.impressions, 0);
  const totalValidClicks =
    adCampaigns.reduce((s, c) => s + c.validClicks, 0) +
    state.ads.reduce((s, a) => s + a.clicks, 0);
  const totalBlocked = adCampaigns.reduce((s, c) => s + c.invalidClicksBlocked, 0);
  const avgCtr = totalImpressions > 0 ? ((totalValidClicks / totalImpressions) * 100).toFixed(2) : "0.00";
  const activeCount =
    adCampaigns.filter((c) => c.status === "ACTIVE").length +
    state.ads.filter((a) => a.isActive).length;

  const filteredCampaigns = useMemo(() => {
    const q = campSearch.trim().toLowerCase();
    return adCampaigns.filter((c) => {
      if (campFormatFilter !== "ALL" && c.format !== campFormatFilter) return false;
      if (q && !`${c.title} ${c.advertiserName} ${c.placement}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [adCampaigns, campSearch, campFormatFilter]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  async function handleBannerFile(file: File) {
    setUploadError(null);
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      setUploadError("Only JPEG, PNG, WebP, or AVIF images are allowed (SVG blocked).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image exceeds 5 MB upload limit.");
      return;
    }
    setUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "BANNER");
      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setUploadError(data.error || "Banner upload failed.");
        return;
      }
      setBannerImage(data.asset.dataUrl);
      setBannerUrlInput("");
    } catch {
      setUploadError("Network error while uploading image.");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleLogoFile(file: File) {
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      showToast("Only JPEG, PNG, WebP, or AVIF images are allowed.");
      return;
    }
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "LOGO");
      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || "Logo upload failed.");
        return;
      }
      setLogoUrl(data.asset.dataUrl);
      showToast("Logo uploaded! Click Save Profile to persist.");
    } catch {
      showToast("Network error while uploading logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addAdCampaign({
      advertiserName: advertiserName.trim() || "Advertiser",
      title: title.trim(),
      format,
      placement,
      targetUrl: targetUrl.trim().startsWith("http") ? targetUrl.trim() : "https://degepe.com",
      bannerImage: bannerImage || bannerUrlInput.trim() || undefined,
      currency,
      budgetCents: Math.max(1, budgetAmount) * 100,
      totalCredits: Math.max(100, creditAmount),
      deadlineLabel: deadlineLabel.trim() || "Mar 30, 2027",
      status: "ACTIVE",
      notes: notes.trim() || undefined,
    });
    setTitle("");
    setNotes("");
    setBannerImage("");
    setBannerUrlInput("");
    showToast(`Ad campaign "${title.trim()}" launched and visible on /advertise!`);
  }

  function handleBuyPack(pkgName: string, credits: number) {
    purchaseCpcCredits(credits, pkgName);
    showToast(`Added +${credits.toLocaleString()} verified click credits from ${pkgName}!`);
  }

  function handleExportCsv() {
    downloadCsv(
      "advertiser-performance-report.csv",
      ["ID", "Advertiser", "Title", "Format", "Placement", "Currency", "Budget", "Impressions", "Valid Clicks", "Bots Blocked", "Status"],
      adCampaigns.map((c) => [
        c.id,
        c.advertiserName,
        c.title,
        c.format,
        c.placement,
        c.currency,
        Math.round(c.budgetCents / 100),
        c.impressions,
        c.validClicks,
        c.invalidClicksBlocked,
        c.status,
      ])
    );
    showToast("Exported advertiser performance CSV!");
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    saveAccountProfilePrefs(ownerEmail, {
      displayName: advertiserName.trim() || "Advertiser",
      currency,
    });
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        `degepe_advertiser_profile_v1:${ownerEmail.toLowerCase()}`,
        JSON.stringify({
          companyName: advertiserName.trim(),
          website: website.trim(),
          contactEmail: contactEmail.trim(),
          phone: phone.trim(),
          location: location.trim(),
          bio: bio.trim(),
          currency,
          logoUrl,
        })
      );
    }
    showToast("Advertiser profile saved successfully!");
  }

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password updated successfully!");
  }

  return (
    <PanelShell<AdsTab>
      roleLabel="Advertiser"
      roleAccentClass="bg-rose-500/15 text-rose-700 dark:text-rose-300"
      title="Advertiser Control Center"
      subtitle="Launch display banners & CPC campaigns, manage credit balances, inspect CTR analytics, and monitor Click-Fraud Shield."
      activeTab={tab}
      onTabChange={setTab}
      hideUtilityLinks
      avatarSrc={logoUrl || undefined}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "campaigns", label: "Ad Campaigns", icon: Plus, badge: adCampaigns.length },
        { id: "placements", label: "Display Slots", icon: Megaphone, badge: state.ads.filter((a) => a.isActive).length },
        { id: "packages", label: "Plans & CPC", icon: Package, badge: "Live" },
        { id: "analytics", label: "Analytics", icon: BarChart3 },
        { id: "fraud", label: "Fraud Shield", icon: ShieldCheck },
        { id: "profile", label: "Profile & Password", icon: User },
        { id: "security", label: "Security & 2FA", icon: Lock },
        { id: "ecosystem", label: "Ecosystem Hub", icon: Compass },
      ]}
      headerActions={
        <div className="flex items-center gap-2">
          <Link
            href="/advertise"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <Globe className="h-3.5 w-3.5" /> Public /advertise
          </Link>
          <Link
            href="/promote"
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Trophy className="h-3.5 w-3.5" /> Sponsor Arena
          </Link>
        </div>
      }
    >
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {/* Executive KPI Strip — Advertiser Mockup Style */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <PanelKpiCard
          label="Impressions"
          value={totalImpressions.toLocaleString()}
          icon={Eye}
          iconTone="blue"
          delta="+12.5%"
          deltaPositive
          sub="across active slots"
          onClick={() => setTab("analytics")}
        />
        <PanelKpiCard
          label="Valid clicks"
          value={totalValidClicks.toLocaleString()}
          icon={MousePointerClick}
          iconTone="violet"
          delta={`${avgCtr}% CTR`}
          deltaPositive
          sub="verified human"
          onClick={() => setTab("analytics")}
        />
        <PanelKpiCard
          label="Credit balance"
          value={creditBalance.toLocaleString()}
          icon={Package}
          iconTone="emerald"
          statusDot="#10b981"
          statusLabel={`${activeCount} live`}
          onClick={() => setTab("packages")}
        />
        <PanelKpiCard
          label="Bots blocked"
          value={totalBlocked.toLocaleString()}
          icon={Ban}
          iconTone="rose"
          sub="Fraud Shield active"
          onClick={() => setTab("fraud")}
        />
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-4">
          {/* Clicks Area Chart + Ad Spend Progress Card */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <PanelAreaChart
                title="Clicks"
                subtitle="Verified human click delivery across display & CPC campaigns"
                timeframes={["7D", "30D", "90D", "12M"]}
                defaultTimeframe="7D"
                badgeLabel={totalValidClicks.toLocaleString("en-US")}
                data={[
                  { label: "D1", value: Math.max(40, Math.round(totalValidClicks * 0.45)) },
                  { label: "D2", value: Math.max(55, Math.round(totalValidClicks * 0.62)) },
                  { label: "D3", value: Math.max(50, Math.round(totalValidClicks * 0.58)) },
                  { label: "D4", value: Math.max(68, Math.round(totalValidClicks * 0.74)) },
                  { label: "D5", value: Math.max(76, Math.round(totalValidClicks * 0.85)) },
                  { label: "D6", value: Math.max(92, Math.round(totalValidClicks * 0.96)) },
                  { label: "D7", value: Math.max(95, totalValidClicks) },
                ]}
              />
            </div>

            <div className="xl:col-span-4 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                    Ad credits &amp; spend
                  </h3>
                  <span className="rounded-lg bg-[#f0eaff] px-2 py-0.5 text-[11px] font-bold text-[#6d28d9]">
                    {activeCount} live
                  </span>
                </div>
                <p className="text-2xl font-black text-slate-950 dark:text-[var(--fg)] tabular-nums">
                  {creditBalance.toLocaleString()}{" "}
                  <span className="text-xs font-semibold text-slate-500">credits left</span>
                </p>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                  <div
                    className="h-full rounded-full bg-[#143df5]"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(18, Math.round((totalValidClicks / Math.max(totalValidClicks + creditBalance, 1)) * 100))
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">
                  {totalBlocked.toLocaleString()} invalid/bot clicks blocked automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab("packages")}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#143df5]/30 bg-white dark:bg-[var(--bg)] px-4 text-xs font-extrabold text-[#143df5] hover:bg-[#e9efff] transition-colors cursor-pointer"
              >
                <Package className="h-4 w-4" /> Add credits
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950 dark:text-[var(--fg)]">Campaigns</h2>
                  <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">Top active campaigns across display &amp; CPC formats.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("campaigns")}
                  className="text-xs font-bold text-[#143df5] hover:underline cursor-pointer"
                >
                  View all →
                </button>
              </div>
              <div className="space-y-2.5">
                {adCampaigns.slice(0, 3).map((c) => {
                  const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-slate-900 dark:text-[var(--fg)] truncate">{c.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">
                          {FORMAT_LABELS[c.format]} · {c.placement}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-slate-500 dark:text-[var(--fg-muted)]">{c.impressions.toLocaleString()} imp</span>
                        <span className="font-bold text-emerald-600">{ctr}% CTR</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                            c.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-500/15 text-[var(--fg-muted)]"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${c.status === "ACTIVE" ? "bg-emerald-500" : "bg-slate-400"}`} />
                          {c.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <h2 className="text-base font-extrabold text-slate-950 dark:text-[var(--fg)]">Quick Advertiser Actions</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: "New Ad Campaign", icon: Plus, target: "campaigns" as const },
                  { label: "Buy CPC Credits", icon: Package, target: "packages" as const },
                  { label: "View Analytics", icon: BarChart3, target: "analytics" as const },
                  { label: "Fraud Shield Logs", icon: ShieldCheck, target: "fraud" as const },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.label}
                      type="button"
                      onClick={() => setTab(act.target)}
                      className="flex items-center gap-2 rounded-xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3 text-left text-xs font-bold text-slate-800 dark:text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#143df5]" />
                      <span className="truncate">{act.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs space-y-1">
                <p className="font-extrabold text-[#10B981] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Fraud Shield Protection Active
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">
                  {totalBlocked.toLocaleString()} invalid/bot clicks blocked — zero credits wasted on non-human traffic.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AD CAMPAIGNS BUILDER & MANAGER */}
      {tab === "campaigns" && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCampaign}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)]">Create New Ad Campaign</h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Upload a 16:9 / 2:1 banner and launch immediately across Degepe discovery slots.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>

            {/* Banner Upload */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Ad Creative Banner
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleBannerFile(f);
                }}
              />
              {bannerImage || bannerUrlInput.trim() ? (
                <div className="relative aspect-[21/7] max-h-44 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0B1221]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerImage || bannerUrlInput.trim()}
                    alt="Creative preview"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBannerImage("");
                      setBannerUrlInput("");
                    }}
                    className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer hover:bg-rose-600"
                  >
                    <X className="h-3 w-3" /> Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingBanner}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] py-6 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                >
                  {uploadingBanner ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  ) : (
                    <UploadCloud className="h-5 w-5 text-[var(--accent)]" />
                  )}
                  {uploadingBanner ? "Uploading creative..." : "Click to upload banner (JPG/PNG/WebP · Max 5 MB)"}
                </button>
              )}
              {uploadError && <p className="text-[11px] font-semibold text-rose-600">{uploadError}</p>}
              <input
                value={bannerUrlInput}
                onChange={(e) => {
                  setBannerUrlInput(e.target.value);
                  if (e.target.value.trim()) setBannerImage("");
                }}
                placeholder="Or paste image URL (https://...)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                value={advertiserName}
                onChange={(e) => setAdvertiserName(e.target.value)}
                placeholder="Advertiser / Brand name"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Campaign title"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as AdvertiserFormat)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
              >
                <option value="CPC_FEATURED">Featured CPC Ad</option>
                <option value="DISPLAY_BANNER">Display Banner</option>
                <option value="INLINE_FEED">Inline Feed Slot</option>
                <option value="SPONSORED_LEADERBOARD">Sponsored Leaderboard</option>
              </select>
              <select
                value={placement}
                onChange={(e) => setPlacement(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
              >
                {PLACEMENT_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="Destination URL (https://...)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={deadlineLabel}
                onChange={(e) => setDeadlineLabel(e.target.value)}
                placeholder="End date (e.g. Mar 30, 2027)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as BrandCurrency)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(Number(e.target.value))}
                  placeholder="Budget"
                  className="col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <input
                type="number"
                min={100}
                value={creditAmount}
                onChange={(e) => setCreditAmount(Number(e.target.value))}
                placeholder="Target Click Credits"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal note (optional)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Plus className="h-4 w-4" /> Launch Ad Campaign
              </button>
            </div>
          </form>

          {/* Filter & List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={campSearch}
                onChange={(e) => setCampSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>
            <select
              value={campFormatFilter}
              onChange={(e) => setCampFormatFilter(e.target.value as "ALL" | AdvertiserFormat)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
            >
              <option value="ALL">All Formats</option>
              <option value="CPC_FEATURED">Featured CPC</option>
              <option value="DISPLAY_BANNER">Display Banner</option>
              <option value="INLINE_FEED">Inline Feed</option>
              <option value="SPONSORED_LEADERBOARD">Sponsored Arena</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {filteredCampaigns.map((c) => {
              const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
              return (
                <div
                  key={c.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={c.bannerImage || "/campaigns/audio-upgrade.jpg"}
                      alt={c.title}
                      className="h-12 w-20 shrink-0 rounded-xl object-cover border border-[var(--border)]"
                    />
                    <div className="min-w-0">
                      <p className="font-extrabold text-[var(--fg)] truncate">{c.title}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {c.advertiserName} · {FORMAT_LABELS[c.format]} · {formatCampaignMoney(c.budgetCents, c.currency)}
                      </p>
                      <p className="text-[10.5px] text-[var(--fg-muted)] tabular-nums mt-0.5">
                        {c.impressions.toLocaleString()} imp · {c.validClicks.toLocaleString()} clicks ·{" "}
                        <strong className="text-emerald-600">{ctr}% CTR</strong> ·{" "}
                        <span className="text-rose-600">{c.invalidClicksBlocked} blocked</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        c.status === "ACTIVE"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : c.status === "PAUSED"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-slate-500/15 text-[var(--fg-muted)]"
                      }`}
                    >
                      {c.status}
                    </span>
                    {c.status !== "EXHAUSTED" && (
                      <button
                        type="button"
                        onClick={() => toggleAdCampaignStatus(c.id)}
                        className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                        title={c.status === "ACTIVE" ? "Pause" : "Resume"}
                      >
                        {c.status === "ACTIVE" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        deleteAdCampaign(c.id);
                        showToast(`Deleted campaign "${c.title}".`);
                      }}
                      className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LIVE DISPLAY SLOTS */}
      {tab === "placements" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="text-base font-extrabold text-[var(--fg)]">Active Display Placements</h2>
          <div className="space-y-2.5">
            {state.ads.map((ad) => {
              const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : "0.00";
              return (
                <div key={ad.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {ad.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ad.imageUrl} alt={ad.title} className="h-11 w-18 shrink-0 rounded-lg object-cover border border-[var(--border)]" />
                    ) : (
                      <div className={`h-11 w-18 shrink-0 rounded-lg bg-gradient-to-br ${ad.gradient}`} />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--fg)] truncate">{ad.title}</p>
                      <p className="text-[var(--fg-muted)]">{ad.placement} · Slot #{ad.slotIndex} · {ad.badge}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${ad.isActive ? "bg-emerald-500/15 text-emerald-600" : "bg-slate-500/15 text-[var(--fg-muted)]"}`}>
                      {ad.isActive ? "Active" : "Paused"}
                    </span>
                    <span>{ad.impressions.toLocaleString()} imp</span>
                    <span className="font-bold">{ad.clicks.toLocaleString()} clicks</span>
                    <span className="text-emerald-600 font-bold">{ctr}% CTR</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ADVERTISER, CPC & PROMOTION PLANS */}
      {tab === "packages" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <RolePlansPanel
              category="ADVERTISER"
              ownerEmail={ownerEmail}
              ownerName={user?.displayName}
            />
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <RolePlansPanel
              category="CPC"
              ownerEmail={ownerEmail}
              ownerName={user?.displayName}
            />
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <RolePlansPanel
              category="PROMOTION"
              ownerEmail={ownerEmail}
              ownerName={user?.displayName}
            />
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--fg)]">Available Advertiser Click Credit Balance:</span>
            <span className="text-lg font-extrabold tabular-nums text-emerald-600">
              {creditBalance.toLocaleString()} Verified Clicks
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {DEFAULT_CPC_PACKAGES.map((pkg) => {
              const effCpc = (computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits) / 100).toFixed(4);
              return (
                <div key={pkg.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 flex flex-col">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[var(--fg-muted)]">{pkg.name}</p>
                    {pkg.badge && (
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    ${Math.round(pkg.priceUsdCents / 100)}
                  </p>
                  <p className="text-xs font-bold text-emerald-600">{pkg.clickCredits.toLocaleString()} valid clicks</p>
                  <p className="text-[10.5px] text-[var(--fg-muted)]">≈ ${effCpc} / click</p>
                  <p className="text-[11px] text-[var(--fg-muted)] flex-1">{pkg.description}</p>
                  <button
                    type="button"
                    onClick={() => handleBuyPack(pkg.name, pkg.clickCredits)}
                    className="mt-2 w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Add Credits
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ANALYTICS */}
      {tab === "analytics" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[var(--fg)]">Performance Funnel by Format</h2>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" /> Export Report CSV
              </button>
            </div>
            {(["CPC_FEATURED", "DISPLAY_BANNER", "INLINE_FEED", "SPONSORED_LEADERBOARD"] as const).map((fmt) => {
              const items = adCampaigns.filter((c) => c.format === fmt);
              const imp = items.reduce((s, c) => s + c.impressions, 0);
              const clk = items.reduce((s, c) => s + c.validClicks, 0);
              const ctr = imp > 0 ? ((clk / imp) * 100).toFixed(2) : "0.00";
              const barPct = totalImpressions > 0 ? Math.min(100, Math.round((imp / totalImpressions) * 100)) : 0;
              return (
                <div key={fmt} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--fg)]">{FORMAT_LABELS[fmt]} ({items.length})</span>
                    <span className="tabular-nums text-[var(--fg-muted)]">
                      {imp.toLocaleString()} imp · <strong className="text-[var(--fg)]">{clk.toLocaleString()} clicks</strong> ·{" "}
                      <strong className="text-emerald-600">{ctr}% CTR</strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div className="h-full rounded-full transition-all" style={{ width: `${barPct}%`, backgroundColor: "var(--accent)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FRAUD SHIELD */}
      {tab === "fraud" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-500" /> Click-Fraud Shield Telemetry
            </h2>
            <p className="text-[var(--fg-muted)] leading-relaxed">
              Signed impression tokens, self-click exclusion, 10-minute duplicate click windows, and bot UA filtering protect your CPC balance automatically. Invalid traffic never deducts advertising credits.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="text-[11px] font-bold text-[var(--fg-muted)]">Total Bot Clicks Blocked</p>
                <p className="text-2xl font-extrabold tabular-nums text-rose-600 mt-1">{totalBlocked.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="text-[11px] font-bold text-[var(--fg-muted)]">Dedup Window</p>
                <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)] mt-1">10 min</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="text-[11px] font-bold text-[var(--fg-muted)]">Token Enforcement</p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">Signed</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-[var(--fg)]">Blocked Invalid Traffic by Campaign</p>
              {adCampaigns.map((c) => (
                <div key={c.id} className="flex items-center justify-between border-b border-[var(--border)] py-2 last:border-b-0">
                  <span className="font-semibold text-[var(--fg)]">{c.title}</span>
                  <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-600 tabular-nums">
                    {c.invalidClicksBlocked.toLocaleString()} blocked · credits saved
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PROFILE & PASSWORD */}
      {tab === "profile" && (
        <div className="space-y-5">
          <form onSubmit={handleSaveProfile} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-extrabold text-[var(--fg)]">Advertiser Profile</h2>
              <input ref={logoInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleLogoFile(f); }} />
              <button type="button" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]">
                {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />} Upload Logo
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Company / Advertiser Name</label>
                <input value={advertiserName} onChange={(e) => setAdvertiserName(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Website</label>
                <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://company.com" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Mail className="h-3 w-3" /> Billing Email</label>
                <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Phone className="h-3 w-3" /> Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><MapPin className="h-3 w-3" /> Location</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Default Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value as BrandCurrency)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-bold text-[var(--fg)]">
                  <option value="USD">$ USD</option>
                  <option value="INR">₹ INR</option>
                </select>
              </div>
            </div>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Describe your advertising goals and target creator niches..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                <CheckCircle2 className="h-4 w-4" /> Save Advertiser Profile
              </button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2"><KeyRound className="h-4 w-4" style={{ color: "var(--accent)" }} /> Change Password</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
              <input type="password" required minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]" />
            </div>
            <div className="flex justify-end">
              <button type="submit" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]">Update Password</button>
            </div>
          </form>
        </div>
      )}

      {/* SECURITY & 2FA */}
      {tab === "security" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-emerald-500" /> Security &amp; Two-Factor Authentication</h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">Protect your ad credit wallet, banner placements, and destination URLs.</p>
          </div>
          <div className="space-y-3">
            {[
              { id: "2fa", icon: Smartphone, title: "Two-Factor Authentication (2FA)", desc: "Require verification code for credit purchases & high-budget ads.", enabled: twoFactorEnabled, toggle: () => setTwoFactorEnabled((v) => !v) },
              { id: "alerts", icon: Mail, title: "New Login Email Alerts", desc: `Instant security alerts to ${ownerEmail}.`, enabled: loginAlertsEnabled, toggle: () => setLoginAlertsEnabled((v) => !v) },
              { id: "cap", icon: Lock, title: "Daily Budget Cap Lock", desc: "Prevent unexpected spikes beyond your configured campaign budget.", enabled: budgetCapLock, toggle: () => setBudgetCapLock((v) => !v) },
              { id: "token", icon: ShieldCheck, title: "Signed Impression Token Enforcement", desc: "Reject any click lacking a valid HMAC-signed impression token.", enabled: signedTokenOnly, toggle: () => setSignedTokenOnly((v) => !v) },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-[var(--accent-soft)] p-2" style={{ color: "var(--accent)" }}><Icon className="h-4 w-4" /></div>
                    <div>
                      <p className="text-xs font-extrabold text-[var(--fg)]">{item.title}</p>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button type="button" onClick={item.toggle} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer ${item.enabled ? "bg-emerald-600 text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"}`}>
                    {item.enabled ? "Enabled" : "Enable"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ECOSYSTEM HUB */}
      {tab === "ecosystem" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2"><Compass className="h-5 w-5" style={{ color: "var(--accent)" }} /> Degepe Ecosystem Hub</h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">Explore every connected module across the Degepe network.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[
              { title: "Public Advertise Page", desc: "Live ad inventory, banner specs & CPC simulator.", href: "/advertise" },
              { title: "Sponsored Leaderboards", desc: "Claim Daily, Weekly, Monthly or 3 Months rankings.", href: "/promote" },
              { title: "Brand Campaigns", desc: "Launch creator-led sponsorship briefs with escrow.", href: "/brands" },
              { title: "Agencies Network", desc: "Partner with verified multi-creator talent rosters.", href: "/agencies" },
              { title: "Creator Directory", desc: "See where Featured CPC ads appear live.", href: "/creators" },
              { title: "Marketplace", desc: "Direct creator packages & integrations.", href: "/marketplace" },
            ].map((m) => (
              <Link key={m.href} href={m.href} className="group rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5 hover:border-[var(--accent)] transition-colors">
                <p className="text-sm font-extrabold text-[var(--fg)] flex items-center justify-between gap-2">
                  {m.title}
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--fg-muted)] group-hover:text-[var(--accent)]" />
                </p>
                <p className="text-xs text-[var(--fg-muted)]">{m.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </PanelShell>
  );
}
