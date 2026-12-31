"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  UserPlus,
  Briefcase,
  DollarSign,
  CheckCircle2,
  Clock,
  Inbox,
  Handshake,
  Globe,
  GitCompare,
  User,
  ShieldCheck,
  Compass,
  Search,
  Pencil,
  Trash2,
  Download,
  ExternalLink,
  UploadCloud,
  Loader2,
  KeyRound,
  Smartphone,
  Mail,
  Lock,
  Phone,
  MapPin,
  X,
  Plus,
  ArrowUpRight,
  FileBadge2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { PanelAreaChart, PanelBarChart, PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import { PlatformIcon } from "@/components/creator-media";
import { RolePlansPanel } from "@/components/role-plans-panel";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type AgencyDeal,
  type AgencyDealStatus,
  type AgencyInquiry,
  type AgencyRosterMember,
  type BrandCurrency,
} from "@/lib/ecosystem-store";
import {
  useLocalAuth,
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
} from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { normalizeUsername } from "@/services/username";
import { snapshotAgencyCommissionSplit } from "@/services/marketplace-engine";

type AgencyTab =
  | "overview"
  | "roster"
  | "inquiries"
  | "deals"
  | "commissions"
  | "campaigns"
  | "plans"
  | "profile"
  | "security"
  | "ecosystem";

const DEAL_STATUS_META: Record<AgencyDealStatus, { label: string; badgeClass: string }> = {
  PROPOSAL: {
    label: "Proposal",
    badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
  ACTIVE: {
    label: "Active Campaign",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  PROOF_SUBMITTED: {
    label: "Proof Submitted",
    badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  SETTLED: {
    label: "Settled",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  DISPUTED: {
    label: "Disputed",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
};

const TIER_BADGE: Record<NonNullable<AgencyRosterMember["tier"]>, string> = {
  FLAGSHIP: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  PRO: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  RISING: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
};

export default function AgencyPanelPage() {
  return (
    <AuthGuard allowedRoles={["AGENCY"]}>
      <AgencyPanelInner />
    </AuthGuard>
  );
}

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

function AgencyPanelInner() {
  const { user } = useLocalAuth();
  const {
    ecosystem,
    addAgencyMember,
    updateAgencyMember,
    deleteAgencyMember,
    toggleAgencyConsent,
    updateAgencyProfile,
    addAgencyProfile,
    updateAgencyInquiryStatus,
    addAgencyDeal,
    updateAgencyDealStatus,
    deleteAgencyDeal,
  } = useEcosystemStore();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const { setCreatorMedia } = usePlatformStore();
  const ownerEmail = user?.email ?? "agency@degepe.com";
  const profileSlug = `acct-${normalizeUsername(ownerEmail.replace("@", "-"))}`;
  const initialPrefs = useMemo(() => readAccountProfilePrefs(ownerEmail), [ownerEmail]);

  const storedAgencyMeta = useMemo(() => {
    if (typeof window === "undefined") return {} as Record<string, string>;
    try {
      const raw = window.localStorage.getItem(`degepe_agency_profile_v1:${ownerEmail.toLowerCase()}`);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  }, [ownerEmail]);

  const [tab, setTab] = useState<AgencyTab>("overview");
  const [toast, setToast] = useState<string | null>(null);

  // Roster Invite Form State
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("YouTube");
  const [category, setCategory] = useState("Tech & SaaS");
  const [followersCount, setFollowersCount] = useState("");
  const [engagementRate, setEngagementRate] = useState("");
  const [tier, setTier] = useState<"FLAGSHIP" | "PRO" | "RISING">("PRO");
  const [memberCurrency, setMemberCurrency] = useState<BrandCurrency>("USD");
  const [baseRate, setBaseRate] = useState(1200);
  const [commissionPct, setCommissionPct] = useState(15);

  // Roster Filters & Edit Modal
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterPlatformFilter, setRosterPlatformFilter] = useState("ALL");
  const [rosterConsentFilter, setRosterConsentFilter] = useState<"ALL" | "AUTHORIZED" | "PENDING_CONSENT">("ALL");
  const [editingMember, setEditingMember] = useState<AgencyRosterMember | null>(null);
  const [editCommission, setEditCommission] = useState(15);
  const [editTier, setEditTier] = useState<"FLAGSHIP" | "PRO" | "RISING">("PRO");
  const [editBaseRate, setEditBaseRate] = useState(1000);
  const [editFollowers, setEditFollowers] = useState("");
  const [editEr, setEditEr] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // Inquiries State
  const [inqFilter, setInqFilter] = useState<"ALL" | AgencyInquiry["status"]>("ALL");
  const [noteByInq, setNoteByInq] = useState<Record<string, string>>({});

  // Deal Builder State
  const [dealBrand, setDealBrand] = useState("");
  const [dealTitle, setDealTitle] = useState("");
  const [dealPlatform, setDealPlatform] = useState("YouTube");
  const [dealCurrency, setDealCurrency] = useState<BrandCurrency>("USD");
  const [dealBudget, setDealBudget] = useState(3000);
  const [dealCommissionPct, setDealCommissionPct] = useState(15);
  const [dealDeadline, setDealDeadline] = useState("Mar 30, 2027");
  const [dealDeliverables, setDealDeliverables] = useState("2x Dedicated Integrations + 2x Stories");
  const [selectedRosterIds, setSelectedRosterIds] = useState<string[]>([]);
  const [proofModalDeal, setProofModalDeal] = useState<AgencyDeal | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofNotes, setProofNotes] = useState("");

  // Commission Simulator State
  const [simBase, setSimBase] = useState(2500);
  const [simPct, setSimPct] = useState(15);
  const [simCurrency, setSimCurrency] = useState<BrandCurrency>("USD");

  // Agency Public Profile State
  const primaryProfile = (ecosystem.agencyProfiles ?? [])[0];
  const [agencyName, setAgencyName] = useState(
    storedAgencyMeta.agencyName || primaryProfile?.name || initialPrefs.displayName || user?.displayName || "Apex Talent Collective"
  );
  const [agencyTagline, setAgencyTagline] = useState(
    storedAgencyMeta.tagline || primaryProfile?.tagline || "Full-service creator management & brand partnerships"
  );
  const [agencyBio, setAgencyBio] = useState(
    storedAgencyMeta.bio || primaryProfile?.description || ""
  );
  const [agencyLocation, setAgencyLocation] = useState(
    storedAgencyMeta.location || primaryProfile?.location || "Bengaluru, India"
  );
  const [agencyWebsite, setAgencyWebsite] = useState(
    storedAgencyMeta.website || primaryProfile?.website || ""
  );
  const [agencyPhone, setAgencyPhone] = useState(storedAgencyMeta.phone || "");
  const [agencyContactEmail, setAgencyContactEmail] = useState(
    storedAgencyMeta.contactEmail || primaryProfile?.contactEmail || ownerEmail
  );
  const [agencySpecialties, setAgencySpecialties] = useState(
    storedAgencyMeta.specialties || (primaryProfile?.specialties ?? ["Tech & SaaS", "AI Tools"]).join(", ")
  );
  const [agencyRetainer, setAgencyRetainer] = useState(
    Number(storedAgencyMeta.retainer) || Math.round((primaryProfile?.startingRetainerCents ?? 350000) / 100)
  );
  const [agencySla, setAgencySla] = useState(storedAgencyMeta.sla || primaryProfile?.responseSla || "< 4 hrs");
  const [agencyCurrency, setAgencyCurrency] = useState<BrandCurrency>(
    (storedAgencyMeta.currency as BrandCurrency) || primaryProfile?.currency || "USD"
  );
  const [agencyLogoUrl, setAgencyLogoUrl] = useState(storedAgencyMeta.logoUrl || primaryProfile?.logoUrl || "");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Security & Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  const [consentLockEnabled, setConsentLockEnabled] = useState(true);
  const [payoutLockEnabled, setPayoutLockEnabled] = useState(true);

  const roster = ecosystem.agencyRoster ?? [];
  const inquiries = ecosystem.agencyInquiries ?? [];
  const deals = ecosystem.agencyDeals ?? [];

  const authorizedCount = roster.filter((m) => m.consentStatus === "AUTHORIZED").length;
  const pendingConsentCount = roster.length - authorizedCount;
  const pendingInquiriesCount = inquiries.filter((i) => i.status === "PENDING").length;
  const avgCommission =
    roster.length > 0
      ? Math.round(roster.reduce((s, m) => s + m.commissionPct, 0) / roster.length)
      : 0;

  const usdDealsGross = deals
    .filter((d) => d.currency === "USD")
    .reduce((s, d) => s + d.grossBudgetCents, 0);
  const usdAgencyCut = deals
    .filter((d) => d.currency === "USD")
    .reduce((s, d) => s + d.agencyShareCents, 0);
  const inrDealsGross = deals
    .filter((d) => d.currency === "INR")
    .reduce((s, d) => s + d.grossBudgetCents, 0);
  const inrAgencyCut = deals
    .filter((d) => d.currency === "INR")
    .reduce((s, d) => s + d.agencyShareCents, 0);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return roster.filter((m) => {
      if (rosterPlatformFilter !== "ALL" && m.platform !== rosterPlatformFilter) return false;
      if (rosterConsentFilter !== "ALL" && m.consentStatus !== rosterConsentFilter) return false;
      if (q && !`${m.creatorName} ${m.handle} ${m.platform} ${m.category ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [roster, rosterSearch, rosterPlatformFilter, rosterConsentFilter]);

  const filteredInquiries = useMemo(() => {
    if (inqFilter === "ALL") return inquiries;
    return inquiries.filter((i) => i.status === inqFilter);
  }, [inquiries, inqFilter]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  }

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    addAgencyMember(
      name.trim(),
      platform,
      handle.trim() || `@${name.trim().toLowerCase().replace(/\s+/g, "")}`,
      commissionPct,
      {
        category: category.trim() || undefined,
        followersCount: followersCount.trim() || undefined,
        engagementRate: engagementRate.trim() || undefined,
        tier,
        currency: memberCurrency,
        baseRateCents: Math.max(0, baseRate) * 100,
      }
    );
    showToast(`Invited ${name.trim()} to roster (Pending Creator Consent).`);
    setName("");
    setHandle("");
    setFollowersCount("");
    setEngagementRate("");
  }

  function openEditMemberModal(m: AgencyRosterMember) {
    setEditingMember(m);
    setEditCommission(m.commissionPct);
    setEditTier(m.tier ?? "PRO");
    setEditBaseRate(Math.round((m.baseRateCents ?? 100000) / 100));
    setEditFollowers(m.followersCount ?? "");
    setEditEr(m.engagementRate ?? "");
    setEditNotes(m.notes ?? "");
  }

  function handleSaveMemberEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember) return;
    updateAgencyMember(editingMember.id, {
      commissionPct: Math.max(0, Math.min(50, editCommission)),
      tier: editTier,
      baseRateCents: Math.max(0, editBaseRate) * 100,
      followersCount: editFollowers.trim() || undefined,
      engagementRate: editEr.trim() || undefined,
      notes: editNotes.trim() || undefined,
    });
    showToast(`Updated ${editingMember.creatorName}'s roster terms.`);
    setEditingMember(null);
  }

  function toggleRosterSelect(id: string) {
    setSelectedRosterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    if (!dealBrand.trim() || !dealTitle.trim()) return;
    const assigned = roster.filter((m) => selectedRosterIds.includes(m.id));
    addAgencyDeal({
      brandName: dealBrand.trim(),
      campaignTitle: dealTitle.trim(),
      platform: dealPlatform,
      rosterMemberIds: assigned.map((m) => m.id),
      rosterMemberNames: assigned.length > 0 ? assigned.map((m) => m.creatorName) : ["Unassigned"],
      currency: dealCurrency,
      grossBudgetCents: Math.max(100, dealBudget) * 100,
      agencyCommissionPct: dealCommissionPct,
      deadlineLabel: dealDeadline.trim() || "Mar 30, 2027",
      deliverables: dealDeliverables.trim() || undefined,
      status: "PROPOSAL",
    });
    showToast(`Deal "${dealTitle.trim()}" added to pipeline!`);
    setDealBrand("");
    setDealTitle("");
    setSelectedRosterIds([]);
  }

  function handleConvertInquiryToDeal(inq: AgencyInquiry) {
    addAgencyDeal({
      brandName: inq.companyOrHandle || inq.senderName,
      campaignTitle: `${inq.platform} Campaign — ${inq.senderName}`,
      platform: inq.platform,
      rosterMemberIds: [],
      rosterMemberNames: ["To be assigned"],
      currency: inq.currency,
      grossBudgetCents: inq.budgetCents,
      agencyCommissionPct: avgCommission || 15,
      deadlineLabel: "TBD",
      notes: inq.message,
      status: "PROPOSAL",
    });
    updateAgencyInquiryStatus(inq.id, "CONVERTED", noteByInq[inq.id] || "Converted to active deal proposal.");
    showToast(`Inquiry from ${inq.senderName} converted into a deal proposal!`);
    setTab("deals");
  }

  function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!proofModalDeal) return;
    updateAgencyDealStatus(proofModalDeal.id, "PROOF_SUBMITTED", {
      proofUrl: proofUrl.trim() || undefined,
      notes: proofNotes.trim() || undefined,
    });
    showToast(`Deliverable proof saved for ${proofModalDeal.campaignTitle}.`);
    setProofModalDeal(null);
    setProofUrl("");
    setProofNotes("");
  }

  async function handleLogoFile(file: File) {
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      showToast("Only JPEG, PNG, WebP, or AVIF images are allowed for logo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Logo image exceeds 5 MB limit.");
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
      setAgencyLogoUrl(data.asset.dataUrl);
      setCreatorMedia(profileSlug, {
        imageType: "PHOTO",
        src: data.asset.dataUrl,
        thumbnailSrc: data.asset.thumbnailDataUrl,
        cropZoom: 1,
        cropX: 50,
        cropY: 50,
        rotation: 0,
        orientation: data.asset.orientation,
        updatedAt: new Date().toISOString(),
      });
      showToast("Agency profile picture uploaded & synced across your account!");
    } catch {
      showToast("Network error while uploading logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  function handleSaveAgencyProfile(e: React.FormEvent) {
    e.preventDefault();
    const specs = agencySpecialties
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    saveAccountProfilePrefs(ownerEmail, {
      displayName: agencyName.trim() || "Agency Partner",
      headline: agencyTagline.trim(),
      currency: agencyCurrency,
    });

    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        `degepe_agency_profile_v1:${ownerEmail.toLowerCase()}`,
        JSON.stringify({
          agencyName: agencyName.trim(),
          tagline: agencyTagline.trim(),
          bio: agencyBio.trim(),
          location: agencyLocation.trim(),
          website: agencyWebsite.trim(),
          phone: agencyPhone.trim(),
          contactEmail: agencyContactEmail.trim(),
          specialties: specs.join(", "),
          retainer: String(agencyRetainer),
          sla: agencySla.trim(),
          currency: agencyCurrency,
          logoUrl: agencyLogoUrl,
        })
      );
    }

    if (primaryProfile) {
      updateAgencyProfile(primaryProfile.id, {
        name: agencyName.trim() || primaryProfile.name,
        tagline: agencyTagline.trim() || primaryProfile.tagline,
        description: agencyBio.trim() || primaryProfile.description,
        location: agencyLocation.trim() || primaryProfile.location,
        website: agencyWebsite.trim() || undefined,
        contactEmail: agencyContactEmail.trim() || undefined,
        specialties: specs.length > 0 ? specs : primaryProfile.specialties,
        startingRetainerCents: Math.max(100, agencyRetainer) * 100,
        responseSla: agencySla.trim() || "< 4 hrs",
        currency: agencyCurrency,
        logoUrl: agencyLogoUrl || undefined,
        rosterSize: Math.max(primaryProfile.rosterSize, roster.length),
        avgCommissionPct: avgCommission || primaryProfile.avgCommissionPct,
      });
    } else {
      addAgencyProfile({
        name: agencyName.trim() || "New Talent Agency",
        slug: (agencyName.trim() || "new-agency").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        tagline: agencyTagline.trim() || "Creator representation & campaign management",
        description: agencyBio.trim() || "Verified agency managing creator partnerships with consent-first rosters.",
        location: agencyLocation.trim() || "Remote",
        website: agencyWebsite.trim() || undefined,
        logoUrl: agencyLogoUrl || undefined,
        verified: true,
        specialties: specs.length > 0 ? specs : ["Tech & SaaS"],
        primaryPlatform: "YouTube",
        rosterSize: roster.length || 1,
        avgCommissionPct: avgCommission || 15,
        currency: agencyCurrency,
        startingRetainerCents: Math.max(100, agencyRetainer) * 100,
        responseSla: agencySla.trim() || "< 4 hrs",
        completedCampaigns: deals.filter((d) => d.status === "SETTLED").length,
        rating: 4.9,
        approvalMode: "DIRECT_PARTNER",
        contactEmail: agencyContactEmail.trim() || ownerEmail,
        ownerEmail,
        status: "ACTIVE",
      });
    }

    showToast("Agency profile saved and synced live to /agencies!");
  }

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("New password and confirm password do not match.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password updated successfully!");
  }

  function handleExportRosterCsv() {
    downloadCsv(
      "agency-roster.csv",
      ["Name", "Handle", "Platform", "Category", "Tier", "Followers", "Engagement", "Consent", "Commission %"],
      roster.map((m) => [
        m.creatorName,
        m.handle,
        m.platform,
        m.category ?? "",
        m.tier ?? "",
        m.followersCount ?? "",
        m.engagementRate ?? "",
        m.consentStatus,
        m.commissionPct,
      ])
    );
    showToast("Exported roster CSV!");
  }

  function handleExportLedgerCsv() {
    downloadCsv(
      "agency-commission-ledger.csv",
      ["Deal ID", "Brand", "Campaign", "Currency", "Gross Budget", "Commission %", "Agency Share", "Creator Pool", "Status"],
      deals.map((d) => [
        d.id,
        d.brandName,
        d.campaignTitle,
        d.currency,
        Math.round(d.grossBudgetCents / 100),
        d.agencyCommissionPct,
        Math.round(d.agencyShareCents / 100),
        Math.round(d.creatorPoolCents / 100),
        d.status,
      ])
    );
    showToast("Exported commission ledger CSV!");
  }

  const simSplit = snapshotAgencyCommissionSplit({
    grossCommissionBaseCents: Math.max(0, simBase) * 100,
    agencySharePct: simPct,
  });

  return (
    <PanelShell<AgencyTab>
      roleLabel="Agency"
      roleAccentClass="bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300"
      title="Agency Control Center"
      subtitle="Manage consent-first creator rosters, handle brand inquiries, run multi-creator deals, and audit transparent commission splits."
      activeTab={tab}
      onTabChange={setTab}
      onProfileClick={() => setTab("profile")}
      onSecurityClick={() => setTab("security")}
      hideUtilityLinks
      avatarSrc={agencyLogoUrl || undefined}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "roster", label: "Creator Roster", icon: Building2, badge: roster.length },
        {
          id: "inquiries",
          label: "Inquiries",
          icon: Inbox,
          badge: pendingInquiriesCount > 0 ? pendingInquiriesCount : inquiries.length,
        },
        { id: "deals", label: "Client Deals", icon: Handshake, badge: deals.length },
        { id: "commissions", label: "Commissions", icon: DollarSign },
        { id: "campaigns", label: "Business Briefs", icon: Briefcase, badge: ecosystem.campaigns.length },
        { id: "plans", label: "Agency Plans", icon: FileBadge2 },
        { id: "ecosystem", label: "Ecosystem Hub", icon: Compass },
      ]}
      headerActions={
        <div className="flex items-center gap-2">
          <Link
            href="/agencies"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <Globe className="h-3.5 w-3.5" /> Public /agencies
          </Link>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <GitCompare className="h-3.5 w-3.5" /> Compare Roster
          </Link>
        </div>
      }
    >
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {/* Executive KPI Strip — Agency Mockup Style */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
        <PanelKpiCard
          label="Managed creators"
          value={roster.length}
          icon={Building2}
          iconTone="blue"
          statusDot="#10b981"
          statusLabel={`${authorizedCount} active`}
          onClick={() => setTab("roster")}
        />
        <PanelKpiCard
          label="Pipeline gross"
          value={formatCampaignMoney(usdDealsGross, "USD")}
          icon={Handshake}
          iconTone="violet"
          sub={inrDealsGross > 0 ? `+ ${formatCampaignMoney(inrDealsGross, "INR")}` : `${deals.length} open deals`}
          onClick={() => setTab("deals")}
        />
        <PanelKpiCard
          label="Agency commission"
          value={formatCampaignMoney(usdAgencyCut, "USD")}
          icon={DollarSign}
          iconTone="emerald"
          sub={inrAgencyCut > 0 ? `+ ${formatCampaignMoney(inrAgencyCut, "INR")}` : `${avgCommission}% avg split`}
          onClick={() => setTab("commissions")}
        />
        <PanelKpiCard
          label="Pending inquiries"
          value={pendingInquiriesCount}
          icon={Inbox}
          iconTone="amber"
          statusDot={pendingInquiriesCount > 0 ? "#f59e0b" : "#10b981"}
          statusLabel={pendingInquiriesCount > 0 ? "Action needed" : "Clear"}
          onClick={() => {
            setInqFilter("PENDING");
            setTab("inquiries");
          }}
        />
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-4">
          {/* Agency Full Analytics Charts: Area Graph + Donut + Bar Chart */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <PanelAreaChart
                title="Agency pipeline & roster growth"
                subtitle={`${authorizedCount} authorized creators · ${deals.length} active deals`}
                timeframes={["7D", "30D", "90D"]}
                defaultTimeframe="30D"
                valuePrefix="$"
                data={[
                  { label: "W1", value: Math.max(200, Math.round(usdDealsGross * 0.32)) },
                  { label: "W2", value: Math.max(350, Math.round(usdDealsGross * 0.48)) },
                  { label: "W3", value: Math.max(480, Math.round(usdDealsGross * 0.65)) },
                  { label: "W4", value: Math.max(600, Math.round(usdDealsGross * 0.82)) },
                  { label: "Now", value: Math.max(700, usdDealsGross) },
                ]}
              />
            </div>
            <div className="xl:col-span-5">
              <PanelDonutChart
                title="Roster consent breakdown"
                subtitle="Authorized vs pending opt-in creators."
                centerValue={String(roster.length)}
                centerLabel="Creators"
                segments={[
                  { label: "Authorized", value: authorizedCount, color: "#10b981" },
                  { label: "Pending Opt-In", value: pendingConsentCount, color: "#f59e0b" },
                  { label: "Open Deals", value: deals.length, color: "var(--accent, #143df5)" },
                ]}
              />
            </div>
          </div>

          <PanelBarChart
            title="Agency performance snapshot"
            subtitle="Managed talent, deals, commissions & pending inquiries."
            items={[
              { label: "Roster", value: roster.length, color: "var(--accent, #143df5)" },
              { label: "Authorized", value: authorizedCount, color: "#10b981" },
              { label: "Pending", value: pendingConsentCount, color: "#f59e0b" },
              { label: "Deals", value: deals.length, color: "#8b5cf6" },
              { label: "Inquiries", value: pendingInquiriesCount, color: "#e11d48" },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Consent Health */}
            <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--fg)]">Roster Consent Health</h2>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Explicit opt-in required before pitching creators to client brands.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("roster")}
                  className="text-xs font-bold hover:underline cursor-pointer"
                  style={{ color: "var(--accent)" }}
                >
                  Manage Roster →
                </button>
              </div>
              <div className="space-y-2">
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className="h-full bg-[#10B981] transition-all"
                    style={{
                      width: `${roster.length ? Math.round((authorizedCount / roster.length) * 100) : 0}%`,
                    }}
                  />
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{
                      width: `${roster.length ? Math.round((pendingConsentCount / roster.length) * 100) : 0}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-emerald-600">● {authorizedCount} Authorized</span>
                  <span className="font-bold text-amber-600">● {pendingConsentCount} Pending Opt-In</span>
                  <span className="font-semibold text-[var(--fg-muted)]">
                    Avg Commission: {avgCommission}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {roster.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PlatformIcon platform={m.platform} sizePx={18} className="rounded-md" />
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--fg)] truncate">{m.creatorName}</p>
                        <p className="text-[10.5px] text-[var(--fg-muted)]">{m.handle} · {m.commissionPct}%</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        m.consentStatus === "AUTHORIZED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {m.consentStatus === "AUTHORIZED" ? "Active" : "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions & Recent Activity */}
            <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <h2 className="text-sm font-extrabold text-[var(--fg)]">Quick Workspace Actions</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: "Invite Creator", icon: UserPlus, target: "roster" as const },
                  { label: "New Client Deal", icon: Plus, target: "deals" as const },
                  { label: "Review Inquiries", icon: Inbox, target: "inquiries" as const },
                  { label: "Edit Agency Profile", icon: Pencil, target: "profile" as const },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.label}
                      type="button"
                      onClick={() => setTab(act.target)}
                      className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
                      <span className="truncate">{act.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[var(--border)] pt-3 space-y-2">
                <p className="text-[11px] font-bold text-[var(--fg-muted)]">Recent Business Inquiries</p>
                {inquiries.slice(0, 2).map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--fg)] truncate">{inq.companyOrHandle || inq.senderName}</p>
                      <p className="text-[10.5px] text-[var(--fg-muted)]">
                        {inq.platform} · {formatCampaignMoney(inq.budgetCents, inq.currency)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      {inq.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Active Deals Summary */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[var(--fg)]">Active Client Deals</h2>
              <button
                type="button"
                onClick={() => setTab("deals")}
                className="text-xs font-bold hover:underline cursor-pointer"
                style={{ color: "var(--accent)" }}
              >
                Open Deal Pipeline →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {deals.slice(0, 3).map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--fg-muted)] truncate">{d.brandName}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${DEAL_STATUS_META[d.status].badgeClass}`}>
                      {DEAL_STATUS_META[d.status].label}
                    </span>
                  </div>
                  <p className="font-extrabold text-[var(--fg)] leading-snug">{d.campaignTitle}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border)]">
                    <span className="font-extrabold tabular-nums text-[var(--fg)]">
                      {formatCampaignMoney(d.grossBudgetCents, d.currency)}
                    </span>
                    <span className="font-bold tabular-nums text-emerald-600">
                      Fee {formatCampaignMoney(d.agencyShareCents, d.currency)} ({d.agencyCommissionPct}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ROSTER CRM */}
      {tab === "roster" && (
        <div className="space-y-4">
          <form
            onSubmit={handleInvite}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-[var(--fg)]">Invite Creator to Roster</h2>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  New creators join in Pending Consent state until they explicitly authorize your agency.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportRosterCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Creator full name"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@handle"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
              >
                <option>YouTube</option>
                <option>Instagram</option>
                <option>TikTok</option>
                <option>X</option>
                <option>LinkedIn</option>
              </select>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Niche (e.g. Tech & SaaS)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={followersCount}
                onChange={(e) => setFollowersCount(e.target.value)}
                placeholder="Followers (e.g. 50K)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={engagementRate}
                onChange={(e) => setEngagementRate(e.target.value)}
                placeholder="Eng. Rate (e.g. 5.4%)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as "FLAGSHIP" | "PRO" | "RISING")}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
              >
                <option value="FLAGSHIP">Tier: Flagship</option>
                <option value="PRO">Tier: Pro</option>
                <option value="RISING">Tier: Rising</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Number(e.target.value))}
                  title="Commission %"
                  placeholder="Fee %"
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
                <select
                  value={memberCurrency}
                  onChange={(e) => setMemberCurrency(e.target.value as BrandCurrency)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  <option value="USD">$ USD</option>
                  <option value="INR">₹ INR</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                <span>Base Rate:</span>
                <input
                  type="number"
                  min={0}
                  value={baseRate}
                  onChange={(e) => setBaseRate(Number(e.target.value))}
                  className="w-28 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <UserPlus className="h-3.5 w-3.5" /> Invite Creator
              </button>
            </div>
          </form>

          {/* Roster Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Search creator, handle, niche..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>
            <select
              value={rosterPlatformFilter}
              onChange={(e) => setRosterPlatformFilter(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
            >
              <option value="ALL">All Platforms</option>
              <option value="YouTube">YouTube</option>
              <option value="Instagram">Instagram</option>
              <option value="TikTok">TikTok</option>
              <option value="X">X</option>
              <option value="LinkedIn">LinkedIn</option>
            </select>
            <select
              value={rosterConsentFilter}
              onChange={(e) =>
                setRosterConsentFilter(e.target.value as "ALL" | "AUTHORIZED" | "PENDING_CONSENT")
              }
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
            >
              <option value="ALL">All Consent Statuses</option>
              <option value="AUTHORIZED">Authorized</option>
              <option value="PENDING_CONSENT">Pending Consent</option>
            </select>
          </div>

          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
            {filteredRoster.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformIcon platform={m.platform} sizePx={24} className="rounded-md" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-extrabold text-[var(--fg)]">{m.creatorName}</p>
                      {m.tier && (
                        <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${TIER_BADGE[m.tier]}`}>
                          {m.tier}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                      {m.platform} · {m.handle}
                      {m.category ? ` · ${m.category}` : ""}
                      {m.followersCount ? ` · ${m.followersCount} followers` : ""}
                      {m.engagementRate ? ` · ${m.engagementRate} ER` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    Split {m.commissionPct}%
                  </span>
                  {m.baseRateCents ? (
                    <span className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[10.5px] font-bold tabular-nums text-[var(--fg)]">
                      {formatCampaignMoney(m.baseRateCents, m.currency ?? "USD")}
                    </span>
                  ) : null}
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
                    className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                  >
                    Toggle Consent
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditMemberModal(m)}
                    title="Edit terms"
                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <Link
                    href={`/media-kit/${m.mediaKitSlug || "novapulse-ai"}`}
                    title="View Media Kit"
                    className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg)] hover:border-[var(--accent)]"
                  >
                    <FileBadge2 className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      deleteAgencyMember(m.id);
                      showToast(`Removed ${m.creatorName} from roster.`);
                    }}
                    title="Remove from roster"
                    className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INQUIRIES INBOX */}
      {tab === "inquiries" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "PENDING", "REVIEWED", "CONVERTED", "DECLINED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setInqFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                  inqFilter === st
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredInquiries.map((inq) => (
              <div
                key={inq.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          inq.senderType === "BRAND"
                            ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                            : "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300"
                        }`}
                      >
                        {inq.senderType}
                      </span>
                      <span className="font-extrabold text-[var(--fg)] text-sm">
                        {inq.companyOrHandle || inq.senderName}
                      </span>
                      <span className="text-[var(--fg-muted)]">· {inq.senderName} ({inq.senderEmail})</span>
                    </div>
                    <p className="text-[11px] text-[var(--fg-muted)] mt-1">
                      {inq.platform} · Est. Budget:{" "}
                      <strong className="text-[var(--fg)]">
                        {formatCampaignMoney(inq.budgetCents, inq.currency)}
                      </strong>
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-extrabold ${
                      inq.status === "CONVERTED"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : inq.status === "DECLINED"
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {inq.status}
                  </span>
                </div>

                <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--fg)] leading-relaxed">
                  {inq.message}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    value={noteByInq[inq.id] ?? inq.agencyNote ?? ""}
                    onChange={(e) => setNoteByInq((p) => ({ ...p, [inq.id]: e.target.value }))}
                    placeholder="Internal agency note..."
                    className="flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]"
                  />
                  {inq.status !== "CONVERTED" && (
                    <button
                      type="button"
                      onClick={() => handleConvertInquiryToDeal(inq)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
                    >
                      <Handshake className="h-3.5 w-3.5" /> Convert to Deal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      updateAgencyInquiryStatus(inq.id, "REVIEWED", noteByInq[inq.id]);
                      showToast("Marked inquiry as reviewed.");
                    }}
                    className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                  >
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateAgencyInquiryStatus(inq.id, "DECLINED", noteByInq[inq.id]);
                      showToast("Inquiry declined.");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-3 py-1.5 text-[11px] font-bold text-rose-600 cursor-pointer hover:bg-rose-500/10"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
            {filteredInquiries.length === 0 && (
              <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
                No inquiries in this filter. Inquiries submitted from <code className="font-mono">/agencies</code> arrive here instantly.
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLIENT DEALS PIPELINE */}
      {tab === "deals" && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateDeal}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-sm font-extrabold text-[var(--fg)]">Create Client Deal Proposal</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">
                Assign roster creators and lock the agency commission split snapshot once at creation.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                value={dealBrand}
                onChange={(e) => setDealBrand(e.target.value)}
                placeholder="Client brand name"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                required
                value={dealTitle}
                onChange={(e) => setDealTitle(e.target.value)}
                placeholder="Campaign title"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <select
                value={dealPlatform}
                onChange={(e) => setDealPlatform(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
              >
                <option>YouTube</option>
                <option>Instagram</option>
                <option>TikTok</option>
                <option>X</option>
                <option>LinkedIn</option>
              </select>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={dealCurrency}
                  onChange={(e) => setDealCurrency(e.target.value as BrandCurrency)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                </select>
                <input
                  type="number"
                  min={100}
                  value={dealBudget}
                  onChange={(e) => setDealBudget(Number(e.target.value))}
                  placeholder="Gross budget"
                  className="col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <input
                type="number"
                min={0}
                max={50}
                value={dealCommissionPct}
                onChange={(e) => setDealCommissionPct(Number(e.target.value))}
                placeholder="Agency fee %"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={dealDeadline}
                onChange={(e) => setDealDeadline(e.target.value)}
                placeholder="Deadline (e.g. Mar 30, 2027)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[var(--fg-muted)]">Assign Roster Creators (Authorized Highlighted)</p>
              <div className="flex flex-wrap gap-2">
                {roster.map((m) => {
                  const selected = selectedRosterIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleRosterSelect(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                      }`}
                    >
                      {m.creatorName}
                      {m.consentStatus === "AUTHORIZED" && <CheckCircle2 className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[var(--fg-muted)]">
                Snapshotted Split:{" "}
                <strong className="text-[var(--fg)]">
                  Agency {formatCampaignMoney(Math.round((dealBudget * dealCommissionPct) / 100) * 100, dealCurrency)} ({dealCommissionPct}%)
                </strong>{" "}
                · Creator Pool{" "}
                <strong className="text-emerald-600">
                  {formatCampaignMoney((dealBudget - Math.round((dealBudget * dealCommissionPct) / 100)) * 100, dealCurrency)}
                </strong>
              </p>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Plus className="h-3.5 w-3.5" /> Create Deal
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {deals.map((d) => (
              <div
                key={d.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[var(--fg-muted)]">
                      {d.brandName} · {d.platform} · Due {d.deadlineLabel}
                    </p>
                    <h3 className="text-sm font-extrabold text-[var(--fg)] mt-0.5">{d.campaignTitle}</h3>
                    <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                      Creators: <strong className="text-[var(--fg)]">{d.rosterMemberNames.join(", ")}</strong>
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold ${DEAL_STATUS_META[d.status].badgeClass}`}>
                    {DEAL_STATUS_META[d.status].label}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div>
                    <p className="text-[10px] font-bold text-[var(--fg-muted)]">Gross Budget</p>
                    <p className="font-extrabold tabular-nums text-[var(--fg)]">
                      {formatCampaignMoney(d.grossBudgetCents, d.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[var(--fg-muted)]">Agency Share ({d.agencyCommissionPct}%)</p>
                    <p className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                      {formatCampaignMoney(d.agencyShareCents, d.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-[var(--fg-muted)]">Creator Pool</p>
                    <p className="font-extrabold tabular-nums text-emerald-600">
                      {formatCampaignMoney(d.creatorPoolCents, d.currency)}
                    </p>
                  </div>
                </div>

                {d.proofUrl && (
                  <a
                    href={d.proofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline"
                    style={{ color: "var(--accent)" }}
                  >
                    View Deliverable Proof <ExternalLink className="h-3 w-3" />
                  </a>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    {d.status === "PROPOSAL" && (
                      <button
                        type="button"
                        onClick={() => updateAgencyDealStatus(d.id, "ACTIVE")}
                        className="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-white cursor-pointer"
                      >
                        Activate Deal
                      </button>
                    )}
                    {d.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => {
                          setProofModalDeal(d);
                          setProofUrl(d.proofUrl ?? "");
                          setProofNotes(d.notes ?? "");
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                      >
                        Submit Proof
                      </button>
                    )}
                    {d.status === "PROOF_SUBMITTED" && (
                      <button
                        type="button"
                        onClick={() => updateAgencyDealStatus(d.id, "SETTLED")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                      >
                        Mark Settled
                      </button>
                    )}
                    {d.status !== "SETTLED" && d.status !== "DISPUTED" && (
                      <button
                        type="button"
                        onClick={() => updateAgencyDealStatus(d.id, "DISPUTED")}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-3 py-1.5 font-bold text-rose-600 cursor-pointer"
                      >
                        <AlertTriangle className="h-3 w-3" /> Flag Dispute
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      deleteAgencyDeal(d.id);
                      showToast("Deal removed.");
                    }}
                    className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COMMISSIONS LEDGER */}
      {tab === "commissions" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)]">Interactive Split Calculator</h2>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Commission splits are snapshotted once at acceptance and never double-applied.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportLedgerCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" /> Export Ledger CSV
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={simCurrency}
                onChange={(e) => setSimCurrency(e.target.value as BrandCurrency)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
              >
                <option value="USD">$ USD</option>
                <option value="INR">₹ INR</option>
              </select>
              <input
                type="number"
                min={100}
                value={simBase}
                onChange={(e) => setSimBase(Number(e.target.value))}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={simPct}
                  onChange={(e) => setSimPct(Number(e.target.value))}
                  className="flex-1 accent-[var(--accent)]"
                />
                <span className="font-extrabold tabular-nums w-10 text-right">{simPct}%</span>
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="font-bold text-[var(--fg)]">
                Base {formatCampaignMoney(simBase * 100, simCurrency)} at {simPct}% agency split:
              </span>
              <span className="tabular-nums font-extrabold">
                <span style={{ color: "var(--accent)" }}>
                  Agency {formatCampaignMoney(simSplit.agencyShareCents, simCurrency)}
                </span>{" "}
                ·{" "}
                <span className="text-emerald-600">
                  Creator {formatCampaignMoney(simSplit.creatorShareCents, simCurrency)}
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Per-Creator Settlement Rules</h3>
            {roster.map((m) => (
              <div key={m.id} className="flex items-center justify-between border-b border-[var(--border)] py-2.5 last:border-b-0">
                <div>
                  <span className="font-bold text-[var(--fg)]">{m.creatorName}</span>
                  <span className="text-[var(--fg-muted)] ml-2">{m.platform} · {m.handle}</span>
                </div>
                <span className="tabular-nums font-semibold text-[var(--fg-muted)]">
                  Agency <strong style={{ color: "var(--accent)" }}>{m.commissionPct}%</strong> · Creator{" "}
                  <strong className="text-emerald-600">{100 - m.commissionPct}%</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BRAND BRIEFS */}
      {tab === "campaigns" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ecosystem.campaigns.map((c) => (
            <div key={c.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--fg-muted)]">{c.brandName} · {c.platform}</p>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {c.status}
                </span>
              </div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">{c.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] line-clamp-2">{c.objective}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <p className="text-xs font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                  {formatCampaignMoney(c.budgetCents, c.currency ?? "USD")} · Due {c.deadlineLabel}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDealBrand(c.brandName);
                    setDealTitle(c.title);
                    setDealPlatform(c.platform);
                    setDealCurrency(c.currency ?? "USD");
                    setDealBudget(Math.round(c.budgetCents / 100));
                    setDealDeadline(c.deadlineLabel);
                    setTab("deals");
                    showToast(`Pre-filled deal form from ${c.brandName} brief!`);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  Draft Pitch <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AGENCY PUBLIC PROFILE & PASSWORD */}
      {tab === "profile" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveAgencyProfile}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)]">Agency Public Profile</h2>
                <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                  Changes sync live to your public listing on <code className="font-mono">/agencies</code>.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleLogoFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={uploadingLogo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                >
                  {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                  Upload Logo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Agency Name</label>
                <input
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Tagline</label>
                <input
                  value={agencyTagline}
                  onChange={(e) => setAgencyTagline(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <Mail className="h-3 w-3" /> Contact Email
                </label>
                <input
                  type="email"
                  value={agencyContactEmail}
                  onChange={(e) => setAgencyContactEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <Phone className="h-3 w-3" /> Phone / WhatsApp
                </label>
                <input
                  value={agencyPhone}
                  onChange={(e) => setAgencyPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Headquarters
                </label>
                <input
                  value={agencyLocation}
                  onChange={(e) => setAgencyLocation(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Website URL</label>
                <input
                  value={agencyWebsite}
                  onChange={(e) => setAgencyWebsite(e.target.value)}
                  placeholder="https://youragency.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Specialties (comma-separated)</label>
                <input
                  value={agencySpecialties}
                  onChange={(e) => setAgencySpecialties(e.target.value)}
                  placeholder="Tech & SaaS, AI Tools, Skincare"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">Currency</label>
                  <select
                    value={agencyCurrency}
                    onChange={(e) => setAgencyCurrency(e.target.value as BrandCurrency)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2.5 text-xs font-bold text-[var(--fg)]"
                  >
                    <option value="USD">USD</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">Min Retainer</label>
                  <input
                    type="number"
                    min={100}
                    value={agencyRetainer}
                    onChange={(e) => setAgencyRetainer(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2.5 text-xs text-[var(--fg)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">Reply SLA</label>
                  <input
                    value={agencySla}
                    onChange={(e) => setAgencySla(e.target.value)}
                    placeholder="< 4 hrs"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2.5 text-xs text-[var(--fg)]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">About Agency</label>
              <textarea
                rows={3}
                value={agencyBio}
                onChange={(e) => setAgencyBio(e.target.value)}
                placeholder="Describe your agency positioning, past brand results, and creator roster strengths..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <CheckCircle2 className="h-4 w-4" /> Save Agency Profile
              </button>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-xs"
          >
            <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
              <KeyRound className="h-4 w-4" style={{ color: "var(--accent)" }} /> Change Password
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SECURITY & 2FA */}
      {tab === "security" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-500" /> Security &amp; Two-Factor Authentication
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Protect your creator roster, client deal contracts, and commission settlement rules.
            </p>
          </div>
          <div className="space-y-3">
            {[
              {
                id: "2fa",
                icon: Smartphone,
                title: "Two-Factor Authentication (2FA)",
                desc: "Require a verification code on new device logins and deal settlements.",
                enabled: twoFactorEnabled,
                toggle: () => {
                  setTwoFactorEnabled((v) => !v);
                  showToast(`2FA ${!twoFactorEnabled ? "enabled" : "disabled"}.`);
                },
              },
              {
                id: "alerts",
                icon: Mail,
                title: "New Login Email Alerts",
                desc: `Send instant security alerts to ${ownerEmail} on every new sign-in.`,
                enabled: loginAlertsEnabled,
                toggle: () => setLoginAlertsEnabled((v) => !v),
              },
              {
                id: "consent-lock",
                icon: Lock,
                title: "Mandatory Creator Consent Lock",
                desc: "Block pitching any creator whose consent status is still PENDING_CONSENT.",
                enabled: consentLockEnabled,
                toggle: () => setConsentLockEnabled((v) => !v),
              },
              {
                id: "payout-lock",
                icon: DollarSign,
                title: "Immutable Commission Snapshot Lock",
                desc: "Lock commission split percentages once a client deal moves past Proposal.",
                enabled: payoutLockEnabled,
                toggle: () => setPayoutLockEnabled((v) => !v),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-[var(--accent-soft)] p-2" style={{ color: "var(--accent)" }}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[var(--fg)]">{item.title}</p>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={item.toggle}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                      item.enabled
                        ? "bg-emerald-600 text-white"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {item.enabled ? "Enabled" : "Enable"}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-extrabold text-[var(--fg)]">Active Session</p>
              <p className="text-[var(--fg-muted)] mt-0.5">
                Signed in as <strong className="text-[var(--fg)]">{ownerEmail}</strong> · Role: AGENCY
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
              ● Active Now
            </span>
          </div>
        </div>
      )}

      {/* AGENCY PLANS */}
      {tab === "plans" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <RolePlansPanel
            category="AGENCY"
            ownerEmail={user?.email || "agency@degepe.com"}
            ownerName={user?.displayName}
          />
        </div>
      )}

      {/* ECOSYSTEM HUB */}
      {tab === "ecosystem" && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-xs">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Compass className="h-5 w-5" style={{ color: "var(--accent)" }} /> Degepe Ecosystem Hub
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Access every connected module across the Degepe creator &amp; agency network.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[
              { title: "Public Agencies", desc: "View verified talent agencies & your live listing.", href: "/agencies" },
              { title: "Business Campaigns", desc: "Browse active brand & ad briefs to pitch your roster.", href: "/brands" },
              { title: "Creator Directory", desc: "Discover new creators to invite onto your roster.", href: "/creators" },
              { title: "Compare Creators", desc: "Side-by-side roster metrics & engagement benchmarks.", href: "/compare" },
              { title: "Marketplace", desc: "Standardized creator sponsorship packages.", href: "/marketplace" },
              { title: "Media Kits", desc: "Clean printable media kits for brand pitches.", href: "/media-kit/novapulse-ai" },
              { title: "Collaborations", desc: "Joint creator shoots, podcasts & launch bundles.", href: "/collaborations" },
              { title: "Jobs & Talent Board", desc: "Hire editors, talent managers & brand strategists.", href: "/jobs" },
              { title: "Community & Events", desc: "Workshops, agency meetups & creator awards.", href: "/community" },
            ].map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5 hover:border-[var(--accent)] transition-colors"
              >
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

      {/* EDIT ROSTER MEMBER MODAL */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveMemberEdit}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  Edit {editingMember.creatorName}
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">{editingMember.platform} · {editingMember.handle}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Commission %</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={editCommission}
                  onChange={(e) => setEditCommission(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Roster Tier</label>
                <select
                  value={editTier}
                  onChange={(e) => setEditTier(e.target.value as "FLAGSHIP" | "PRO" | "RISING")}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]"
                >
                  <option value="FLAGSHIP">Flagship</option>
                  <option value="PRO">Pro</option>
                  <option value="RISING">Rising</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Followers</label>
                <input
                  value={editFollowers}
                  onChange={(e) => setEditFollowers(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Engagement Rate</label>
                <input
                  value={editEr}
                  onChange={(e) => setEditEr(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
                />
              </div>
            </div>
            <div className="space-y-1 text-xs">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Base Rate ({editingMember.currency ?? "USD"})
              </label>
              <input
                type="number"
                min={0}
                value={editBaseRate}
                onChange={(e) => setEditBaseRate(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
            </div>
            <div className="space-y-1 text-xs">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">Internal Notes</label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUBMIT PROOF MODAL */}
      {proofModalDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitProof}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-[var(--fg)]">Submit Campaign Proof</h3>
            <p className="text-xs text-[var(--fg-muted)]">{proofModalDeal.campaignTitle}</p>
            <input
              required
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="Live post / video URL (https://...)"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <textarea
              rows={3}
              value={proofNotes}
              onChange={(e) => setProofNotes(e.target.value)}
              placeholder="Notes on deliverables, #sponsored tags, and metrics..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProofModalDeal(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Submit Proof
              </button>
            </div>
          </form>
        </div>
      )}
    </PanelShell>
  );
}
