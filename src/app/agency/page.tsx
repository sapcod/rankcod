"use client";

import { useState, useMemo, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
  ArrowRight,
  FileBadge2,
  XCircle,
  AlertTriangle,
  Megaphone,
  Users,
  BarChart3,
  FileText,
  Sparkles,
  BadgeCheck,
  Check,
  Eye,
  Send,
  Zap,
  Store,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import { PlatformIcon } from "@/components/creator-media";
import { RolePlansPanel } from "@/components/role-plans-panel";
import {
  BusinessAdsWorkspace,
  type AdsSubTab,
} from "@/components/business-ads-workspace";
import {
  AgencyAnalyticsPanel,
  AgencyCreatorDiscoveryHub,
  AgencyDealDetailModal,
  AgencyPitchDeckBuilder,
  AgencyPublicPreviewPanel,
  AgencySolutionsBlueprint,
  exportAgencyCsv,
  type AgencyCreatorSubTab,
} from "@/components/agency-panel-modules";
import type { DemoListing } from "@/data/demo-data";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type AgencyDeal,
  type AgencyDealStatus,
  type AgencyInquiry,
  type AgencyPitchDeck,
  type AgencyRosterMember,
  type BrandCampaign,
  type BrandCurrency,
} from "@/lib/ecosystem-store";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import {
  useLocalAuth,
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
} from "@/lib/client-auth";
import { normalizeUsername } from "@/services/username";

type AgencyTab =
  | "overview"
  | "solutions"
  | "roster"
  | "creators"
  | "pitches"
  | "inquiries"
  | "deals"
  | "commissions"
  | "campaigns"
  | "ads"
  | "showcase"
  | "analytics"
  | "plans"
  | "profile"
  | "security"
  | "ecosystem";

const DEAL_STATUS_META: Record<
  AgencyDealStatus,
  { label: string; badgeClass: string }
> = {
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
      <Suspense fallback={null}>
        <AgencyPanelInner />
      </Suspense>
    </AuthGuard>
  );
}

function AgencyPanelInner() {
  const searchParams = useSearchParams();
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
    updateAgencyDeal,
    updateAgencyDealStatus,
    fundAgencyDealEscrow,
    deleteAgencyDeal,
    addAgencyPitchDeck,
    updateAgencyPitchDeck,
    deleteAgencyPitchDeck,
    applyToBrandCampaign,
  } = useEcosystemStore();
  const { state: demoState } = useDemoStore();
  const { engagement } = useEngagementStore();
  const { platform, setCreatorMedia, addMediaRecord } = usePlatformStore();

  const logoInputRef = useRef<HTMLInputElement>(null);
  const ownerEmail = user?.email ?? "";
  const profileSlug = ownerEmail
    ? `acct-${normalizeUsername(ownerEmail.replace("@", "-"))}`
    : "agency-profile";
  const syncedMedia = platform.creatorMedia[profileSlug];

  const agencyMetaKey = ownerEmail
    ? `degepe_agency_profile_v1:${ownerEmail.toLowerCase()}`
    : "";
  const shortlistKey = ownerEmail
    ? `degepe_agency_shortlist_v1:${ownerEmail.toLowerCase()}`
    : "";

  const [tab, setTab] = useState<AgencyTab>("overview");
  const [adsInitialSubTab, setAdsInitialSubTab] = useState<AdsSubTab>("campaigns");
  const [creatorSubTab, setCreatorSubTab] = useState<AgencyCreatorSubTab>("discover");
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Persisted profile state (zero fake defaults!)
  const primaryProfile = useMemo(() => {
    const list = ecosystem.agencyProfiles ?? [];
    if (!ownerEmail) return list[0];
    return (
      list.find((p) => p.ownerEmail?.toLowerCase() === ownerEmail.toLowerCase()) ??
      list[0]
    );
  }, [ecosystem.agencyProfiles, ownerEmail]);

  const [agencyName, setAgencyName] = useState("");
  const [agencyTagline, setAgencyTagline] = useState("");
  const [agencyBio, setAgencyBio] = useState("");
  const [agencyLocation, setAgencyLocation] = useState("");
  const [agencyWebsite, setAgencyWebsite] = useState("");
  const [agencyPhone, setAgencyPhone] = useState("");
  const [agencyContactEmail, setAgencyContactEmail] = useState("");
  const [agencySpecialties, setAgencySpecialties] = useState("");
  const [agencyRetainer, setAgencyRetainer] = useState(2500);
  const [agencySla, setAgencySla] = useState("< 4 hrs");
  const [agencyCurrency, setAgencyCurrency] = useState<BrandCurrency>("USD");
  const [agencyLogoUrl, setAgencyLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoStatus, setLogoStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Security & 2FA state (persisted!)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  const [consentLockEnabled, setConsentLockEnabled] = useState(true);
  const [payoutLockEnabled, setPayoutLockEnabled] = useState(true);
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState<string | null>(null);

  // Shortlist (persisted per account)
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);

  // Roster Invite Form
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [creatorEmail, setCreatorEmail] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [category, setCategory] = useState("");
  const [followersCount, setFollowersCount] = useState("");
  const [engagementRate, setEngagementRate] = useState("");
  const [tier, setTier] = useState<"FLAGSHIP" | "PRO" | "RISING">("PRO");
  const [memberCurrency, setMemberCurrency] = useState<BrandCurrency>("USD");
  const [baseRate, setBaseRate] = useState(1200);
  const [commissionPct, setCommissionPct] = useState(15);

  // Roster filters & edit modal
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

  // Inquiries state
  const [inqFilter, setInqFilter] = useState<"ALL" | AgencyInquiry["status"]>("ALL");
  const [noteByInq, setNoteByInq] = useState<Record<string, string>>({});

  // Deal Builder state (+ Contract / Usage Rights / Exclusivity!)
  const [showDealModal, setShowDealModal] = useState(false);
  const [dealBrand, setDealBrand] = useState("");
  const [dealTitle, setDealTitle] = useState("");
  const [dealPlatform, setDealPlatform] = useState("YouTube");
  const [dealCurrency, setDealCurrency] = useState<BrandCurrency>("USD");
  const [dealBudget, setDealBudget] = useState(3000);
  const [dealCommissionPct, setDealCommissionPct] = useState(15);
  const [dealDeadline, setDealDeadline] = useState("");
  const [dealDeliverables, setDealDeliverables] = useState("");
  const [dealUsageDays, setDealUsageDays] = useState(30);
  const [dealWhitelisting, setDealWhitelisting] = useState(false);
  const [dealExclCategory, setDealExclCategory] = useState("");
  const [dealRevisionLimit, setDealRevisionLimit] = useState(2);
  const [selectedRosterIds, setSelectedRosterIds] = useState<string[]>([]);
  const [dealStatusFilter, setDealStatusFilter] = useState<"ALL" | AgencyDealStatus>("ALL");
  const [activeDealModalId, setActiveDealModalId] = useState<string | null>(null);

  // Proof submission modal
  const [proofModalDeal, setProofModalDeal] = useState<AgencyDeal | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofNotes, setProofNotes] = useState("");

  // Cross-panel Brand Brief Pitch modal
  const [pitchingBrief, setPitchingBrief] = useState<BrandCampaign | null>(null);
  const [briefSelectedMemberIds, setBriefSelectedMemberIds] = useState<string[]>([]);
  const [briefPitchNote, setBriefPitchNote] = useState("");

  // Commission Simulator state
  const [simBase, setSimBase] = useState(2500);
  const [simPct, setSimPct] = useState(15);
  const [simCurrency, setSimCurrency] = useState<BrandCurrency>("USD");

  function showToast(msg: string, ok = true) {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4200);
  }

  // Hydrate persisted profile, security & shortlist cleanly
  useEffect(() => {
    if (!ownerEmail || typeof window === "undefined") return;
    const prefs = readAccountProfilePrefs(ownerEmail);
    let meta: Record<string, unknown> = {};
    try {
      const raw = window.localStorage.getItem(agencyMetaKey);
      if (raw) meta = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      meta = {};
    }
    setAgencyName(String(meta.agencyName || primaryProfile?.name || prefs.displayName || user?.displayName || ""));
    setAgencyTagline(String(meta.tagline || primaryProfile?.tagline || prefs.headline || ""));
    setAgencyBio(String(meta.bio || primaryProfile?.description || prefs.bio || ""));
    setAgencyLocation(String(meta.location || primaryProfile?.location || ""));
    setAgencyWebsite(String(meta.website || primaryProfile?.website || prefs.website || ""));
    setAgencyPhone(String(meta.phone || ""));
    setAgencyContactEmail(String(meta.contactEmail || primaryProfile?.contactEmail || ownerEmail));
    setAgencySpecialties(
      String(meta.specialties || (primaryProfile?.specialties ?? []).join(", "))
    );
    setAgencyRetainer(
      Number(meta.retainer) ||
        (primaryProfile?.startingRetainerCents
          ? Math.round(primaryProfile.startingRetainerCents / 100)
          : 2500)
    );
    setAgencySla(String(meta.sla || primaryProfile?.responseSla || "< 4 hrs"));
    setAgencyCurrency(
      (meta.currency as BrandCurrency) ||
        primaryProfile?.currency ||
        (prefs.currency === "INR" ? "INR" : "USD")
    );
    setAgencyLogoUrl(String(meta.logoUrl || primaryProfile?.logoUrl || ""));
    setTwoFactorEnabled(Boolean(prefs.twoFactorEnabled ?? meta.twoFactorEnabled ?? false));
    setLoginAlertsEnabled(meta.loginAlertsEnabled !== false);
    setConsentLockEnabled(meta.consentLockEnabled !== false);
    setPayoutLockEnabled(meta.payoutLockEnabled !== false);
    setPasswordUpdatedAt(prefs.passwordUpdatedAt ?? null);

    try {
      const rawShort = window.localStorage.getItem(shortlistKey);
      setShortlistedIds(rawShort ? (JSON.parse(rawShort) as string[]) : []);
    } catch {
      setShortlistedIds([]);
    }
  }, [ownerEmail, agencyMetaKey, shortlistKey, primaryProfile, user?.displayName]);

  // Deep-link query param sync
  useEffect(() => {
    const qTab = searchParams.get("tab")?.toLowerCase();
    if (!qTab) return;
    if (qTab === "placements" || qTab === "packages" || qTab === "fraud") {
      setAdsInitialSubTab(qTab as AdsSubTab);
      setTab("ads");
    } else if (qTab === "compare") {
      setCreatorSubTab("compare");
      setTab("creators");
    } else if (
      [
        "overview",
        "solutions",
        "roster",
        "creators",
        "pitches",
        "inquiries",
        "deals",
        "commissions",
        "campaigns",
        "ads",
        "showcase",
        "analytics",
        "plans",
        "profile",
        "security",
        "ecosystem",
      ].includes(qTab)
    ) {
      setTab(qTab as AgencyTab);
    }
  }, [searchParams]);

  function persistAgencyMeta(patch: Record<string, unknown>) {
    if (!agencyMetaKey || typeof window === "undefined") return;
    try {
      const existing = window.localStorage.getItem(agencyMetaKey);
      const prev = existing ? (JSON.parse(existing) as Record<string, unknown>) : {};
      window.localStorage.setItem(agencyMetaKey, JSON.stringify({ ...prev, ...patch }));
    } catch {
      // ignore storage errors
    }
  }

  const resolvedAvatarSrc = syncedMedia?.src || agencyLogoUrl || undefined;
  const roster = ecosystem.agencyRoster ?? [];
  const inquiries = ecosystem.agencyInquiries ?? [];
  const deals = ecosystem.agencyDeals ?? [];
  const pitchDecks = ecosystem.agencyPitchDecks ?? [];
  const adCampaignsList = ecosystem.adCampaigns ?? [];
  const activeAdsCount = adCampaignsList.filter((c) => c.status === "ACTIVE").length;
  const agencyPlatformFeePct = ecosystem.agencyPlatformFeePct ?? 3;

  const publicCreators = useMemo(
    () => demoState.listings.filter((l) => l.status === "ACTIVE" || l.status === "APPROVED"),
    [demoState.listings]
  );

  const authorizedMembers = useMemo(
    () => roster.filter((m) => m.consentStatus === "AUTHORIZED"),
    [roster]
  );
  const authorizedCount = authorizedMembers.length;
  const pendingConsentCount = roster.length - authorizedCount;
  const pendingInquiriesCount = inquiries.filter((i) => i.status === "PENDING").length;
  const avgCommission =
    roster.length > 0
      ? Math.round(roster.reduce((s, m) => s + m.commissionPct, 0) / roster.length)
      : 0;

  const usdDealsGross = deals.filter((d) => d.currency === "USD").reduce((s, d) => s + d.grossBudgetCents, 0);
  const usdAgencyCut = deals.filter((d) => d.currency === "USD").reduce((s, d) => s + d.agencyShareCents, 0);
  const inrDealsGross = deals.filter((d) => d.currency === "INR").reduce((s, d) => s + d.grossBudgetCents, 0);
  const inrAgencyCut = deals.filter((d) => d.currency === "INR").reduce((s, d) => s + d.agencyShareCents, 0);
  const unfundedDealsCount = deals.filter((d) => d.escrowStatus !== "FUNDED_IN_ESCROW" && d.status !== "SETTLED").length;
  const disputedDealsCount = deals.filter((d) => d.status === "DISPUTED").length;

  const activeDealModal = useMemo(
    () => deals.find((d) => d.id === activeDealModalId) ?? null,
    [deals, activeDealModalId]
  );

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

  const filteredDeals = useMemo(() => {
    if (dealStatusFilter === "ALL") return deals;
    return deals.filter((d) => d.status === dealStatusFilter);
  }, [deals, dealStatusFilter]);

  // Real Agency Readiness & Trust Checklist
  const trustChecklist = useMemo(
    () => [
      {
        label: "Upload Agency Logo / Profile Photo",
        done: Boolean(resolvedAvatarSrc),
        action: () => setTab("profile"),
      },
      {
        label: "Publish Agency Name, Tagline & Retainer",
        done: Boolean(agencyName.trim() && agencyTagline.trim() && primaryProfile),
        action: () => setTab("profile"),
      },
      {
        label: "Enable Two-Factor Auth (2FA)",
        done: twoFactorEnabled,
        action: () => setTab("security"),
      },
      {
        label: "Invite First Creator (Consent-First)",
        done: roster.length > 0,
        action: () => setTab("roster"),
      },
      {
        label: "Create First Deal or Pitch Proposal",
        done: deals.length > 0 || pitchDecks.length > 0,
        action: () => setShowDealModal(true),
      },
    ],
    [resolvedAvatarSrc, agencyName, agencyTagline, primaryProfile, twoFactorEnabled, roster.length, deals.length, pitchDecks.length]
  );
  const readinessScore = Math.round(
    (trustChecklist.filter((i) => i.done).length / trustChecklist.length) * 100
  );

  // Deal form live fee breakdown (Degepe Settlement Fee + Agency Fee + Creator Pool)
  const previewGrossCents = Math.max(0, dealBudget) * 100;
  const previewPlatFeeCents = Math.round((previewGrossCents * agencyPlatformFeePct) / 100);
  const previewAfterPlatCents = Math.max(0, previewGrossCents - previewPlatFeeCents);
  const previewAgencyCutCents = Math.round((previewAfterPlatCents * dealCommissionPct) / 100);
  const previewCreatorPoolCents = Math.max(0, previewAfterPlatCents - previewAgencyCutCents);

  // Simulator breakdown
  const simGrossCents = Math.max(0, simBase) * 100;
  const simPlatFeeCents = Math.round((simGrossCents * agencyPlatformFeePct) / 100);
  const simAfterPlatCents = Math.max(0, simGrossCents - simPlatFeeCents);
  const simAgencyCents = Math.round((simAfterPlatCents * simPct) / 100);
  const simCreatorCents = Math.max(0, simAfterPlatCents - simAgencyCents);

  function handleToggleShortlist(creatorId: string) {
    setShortlistedIds((prev) => {
      const exists = prev.includes(creatorId);
      const next = exists ? prev.filter((id) => id !== creatorId) : [creatorId, ...prev];
      if (shortlistKey && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(shortlistKey, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      showToast(exists ? "Removed creator from shortlist." : "Saved creator to shortlist!");
      return next;
    });
  }

  function handleInviteFromDirectory(
    creator: DemoListing,
    commPct: number,
    invTier: "FLAGSHIP" | "PRO" | "RISING"
  ) {
    addAgencyMember(creator.displayName, creator.platform, creator.handle, commPct, {
      category: creator.category,
      email: creator.ownerEmail,
      mediaKitSlug: creator.slug,
      tier: invTier,
      currency: agencyCurrency,
      baseRateCents: 120000,
    });
    showToast(`Sent consent-first roster invite to ${creator.displayName}!`);
  }

  function handleInviteManual(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    addAgencyMember(
      name.trim(),
      platformName,
      handle.trim() || `@${name.trim().toLowerCase().replace(/\s+/g, "")}`,
      commissionPct,
      {
        email: creatorEmail.trim() || undefined,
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
    setCreatorEmail("");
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
    if (consentLockEnabled && assigned.some((m) => m.consentStatus !== "AUTHORIZED")) {
      showToast("Consent Lock blocked an unauthorized creator. Wait for opt-in first.", false);
      return;
    }
    addAgencyDeal({
      brandName: dealBrand.trim(),
      campaignTitle: dealTitle.trim(),
      platform: dealPlatform,
      rosterMemberIds: assigned.map((m) => m.id),
      rosterMemberNames: assigned.length > 0 ? assigned.map((m) => m.creatorName) : ["Unassigned"],
      currency: dealCurrency,
      grossBudgetCents: Math.max(100, dealBudget) * 100,
      agencyCommissionPct: dealCommissionPct,
      deadlineLabel: dealDeadline.trim() || "TBD",
      deliverables: dealDeliverables.trim() || undefined,
      status: "PROPOSAL",
      contractTerms: {
        usageRightsDays: dealUsageDays,
        whitelistingIncluded: dealWhitelisting,
        exclusivityCategory: dealExclCategory.trim(),
        exclusivityDays: dealExclCategory.trim() ? 30 : 0,
        revisionLimit: dealRevisionLimit,
        adDisclosureRequired: true,
        paymentNetDays: 7,
      },
    });
    showToast(`Deal "${dealTitle.trim()}" created with immutable split & escrow terms!`);
    setDealBrand("");
    setDealTitle("");
    setDealDeadline("");
    setDealDeliverables("");
    setDealExclCategory("");
    setSelectedRosterIds([]);
    setShowDealModal(false);
    setTab("deals");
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
    updateAgencyInquiryStatus(
      inq.id,
      "CONVERTED",
      noteByInq[inq.id] || "Converted to active deal proposal."
    );
    showToast(`Converted inquiry from ${inq.senderName} into a client deal!`);
    setTab("deals");
  }

  function handleConvertPitchToDeal(deck: AgencyPitchDeck) {
    addAgencyDeal({
      brandName: deck.targetBrand,
      campaignTitle: deck.title,
      platform: deck.platform,
      rosterMemberIds: deck.memberIds,
      rosterMemberNames: deck.memberNames,
      currency: deck.currency,
      grossBudgetCents: deck.totalEstimateCents,
      agencyCommissionPct: avgCommission || 15,
      deadlineLabel: "TBD",
      notes: deck.campaignGoal,
      status: "PROPOSAL",
    });
    updateAgencyPitchDeck(deck.id, { status: "ACCEPTED" });
    showToast(`Converted pitch "${deck.title}" into an escrow-backed deal!`);
    setTab("deals");
  }

  // Real Cross-Panel Pitch: Agency → /brand Applications!
  function handlePitchToBrandBrief(e: React.FormEvent) {
    e.preventDefault();
    if (!pitchingBrief) return;
    const picked = roster.filter((m) => briefSelectedMemberIds.includes(m.id));
    if (picked.length === 0) {
      showToast("Select at least one roster creator to pitch.", false);
      return;
    }
    if (consentLockEnabled && picked.some((m) => m.consentStatus !== "AUTHORIZED")) {
      showToast("Cannot pitch un-authorized creators while Consent Lock is enabled.", false);
      return;
    }
    picked.forEach((m) => {
      applyToBrandCampaign(pitchingBrief.id, {
        creatorName: m.creatorName,
        creatorEmail: m.email,
        creatorHandle: m.handle,
        platform: m.platform,
        followersCount: m.followersCount,
        pitch: `[Agency Pitch · ${agencyName || user?.displayName || "Verified Agency"}] ${
          briefPitchNote.trim() ||
          `Represented by ${agencyName || "Agency"} (${m.commissionPct}% managed split). Ready for escrow-backed collaboration.`
        }`,
      });
    });
    showToast(
      `Pitched ${picked.length} creator${picked.length > 1 ? "s" : ""} directly into ${pitchingBrief.brandName}'s Applications!`
    );
    setPitchingBrief(null);
    setBriefSelectedMemberIds([]);
    setBriefPitchNote("");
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
    setLogoStatus(null);
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      setLogoStatus({ ok: false, msg: "Only JPEG, PNG, WebP, or AVIF allowed (SVG blocked)." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoStatus({ ok: false, msg: "Logo exceeds 5 MB upload limit." });
      return;
    }
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "LOGO");
      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.asset?.dataUrl) {
        setLogoStatus({ ok: false, msg: data?.error || "Logo upload failed." });
        return;
      }
      const asset = data.asset;
      setAgencyLogoUrl(asset.dataUrl);
      setCreatorMedia(profileSlug, {
        imageType: "PHOTO",
        src: asset.dataUrl,
        thumbnailSrc: asset.thumbnailDataUrl,
        cropZoom: 1,
        cropX: 50,
        cropY: 50,
        rotation: 0,
        orientation: asset.orientation,
        updatedAt: new Date().toISOString(),
      });
      addMediaRecord({
        id: `med-${Date.now()}`,
        filename: asset.filename,
        ownerEmail: ownerEmail || "agency@degepe.com",
        purpose: "LOGO",
        originalBytes: asset.originalBytes,
        optimizedBytes: asset.optimizedBytes,
        savedPercent: asset.savedPercent,
        width: asset.width,
        height: asset.height,
        outputFormat: asset.outputFormat,
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      });
      persistAgencyMeta({ logoUrl: asset.dataUrl });
      setLogoStatus({
        ok: true,
        msg: `Logo uploaded & optimized (${asset.savedPercent}% smaller). Synced across your account.`,
      });
      showToast("Agency logo uploaded & synced across all panels!");
    } catch {
      setLogoStatus({ ok: false, msg: "Network error while uploading logo." });
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  }

  function handleSaveAgencyProfile(e: React.FormEvent) {
    e.preventDefault();
    const specs = agencySpecialties
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (ownerEmail) {
      saveAccountProfilePrefs(ownerEmail, {
        displayName: agencyName.trim() || user?.displayName || "Agency Partner",
        headline: agencyTagline.trim(),
        bio: agencyBio.trim(),
        website: agencyWebsite.trim(),
        currency: agencyCurrency,
      });
    }

    persistAgencyMeta({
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
    });

    const featuredRoster = authorizedMembers.slice(0, 4).map((m) => ({
      name: m.creatorName,
      platform: m.platform,
      followers: m.followersCount || "Verified",
      niche: m.category || m.platform,
    }));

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
        rosterSize: roster.length,
        avgCommissionPct: avgCommission || primaryProfile.avgCommissionPct,
        featuredRoster,
      });
    } else {
      addAgencyProfile({
        name: agencyName.trim() || user?.displayName || "Talent Agency",
        slug: (agencyName.trim() || "talent-agency").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        tagline: agencyTagline.trim() || "Consent-first creator management & brand partnerships",
        description:
          agencyBio.trim() ||
          "Verified agency managing creator partnerships with transparent escrow splits & usage-rights protection.",
        location: agencyLocation.trim() || "Remote",
        website: agencyWebsite.trim() || undefined,
        logoUrl: agencyLogoUrl || undefined,
        verified: true,
        specialties: specs.length > 0 ? specs : ["Tech & SaaS"],
        primaryPlatform: "YouTube",
        rosterSize: roster.length,
        avgCommissionPct: avgCommission || 15,
        currency: agencyCurrency,
        startingRetainerCents: Math.max(100, agencyRetainer) * 100,
        responseSla: agencySla.trim() || "< 4 hrs",
        completedCampaigns: deals.filter((d) => d.status === "SETTLED").length,
        rating: 5.0,
        approvalMode: "DIRECT_PARTNER",
        contactEmail: agencyContactEmail.trim() || ownerEmail,
        ownerEmail,
        featuredRoster,
        status: "ACTIVE",
      });
    }

    showToast("Agency profile saved and synced live to /agencies & Showcase!");
  }

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters long.", false);
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", false);
      return;
    }
    const updatedAt = new Date().toISOString();
    if (ownerEmail) {
      saveAccountProfilePrefs(ownerEmail, {
        passwordOverride: newPassword,
        passwordUpdatedAt: updatedAt,
      });
    }
    setPasswordUpdatedAt(updatedAt);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password updated successfully!");
  }

  function toggleSecuritySetting(key: "2fa" | "alerts" | "consentLock" | "payoutLock") {
    if (key === "2fa") {
      const next = !twoFactorEnabled;
      setTwoFactorEnabled(next);
      if (ownerEmail) saveAccountProfilePrefs(ownerEmail, { twoFactorEnabled: next });
      persistAgencyMeta({ twoFactorEnabled: next });
      showToast(`Two-Factor Authentication ${next ? "enabled" : "disabled"}.`);
    } else if (key === "alerts") {
      const next = !loginAlertsEnabled;
      setLoginAlertsEnabled(next);
      persistAgencyMeta({ loginAlertsEnabled: next });
      showToast(`Login alerts ${next ? "enabled" : "disabled"}.`);
    } else if (key === "consentLock") {
      const next = !consentLockEnabled;
      setConsentLockEnabled(next);
      persistAgencyMeta({ consentLockEnabled: next });
      showToast(`Mandatory Creator Consent Lock ${next ? "enabled" : "disabled"}.`);
    } else {
      const next = !payoutLockEnabled;
      setPayoutLockEnabled(next);
      persistAgencyMeta({ payoutLockEnabled: next });
      showToast(`Immutable Commission Snapshot Lock ${next ? "enabled" : "disabled"}.`);
    }
  }

  function handleExportRosterCsv() {
    exportAgencyCsv(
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
    exportAgencyCsv(
      "agency-settlement-ledger.csv",
      ["Invoice", "Brand", "Campaign", "Currency", "Gross", "Degepe Fee", "Agency Share", "Creator Pool", "Escrow", "Status"],
      deals.map((d) => [
        d.invoiceNumber || d.id,
        d.brandName,
        d.campaignTitle,
        d.currency,
        Math.round(d.grossBudgetCents / 100),
        Math.round((d.platformFeeCents ?? 0) / 100),
        Math.round(d.agencyShareCents / 100),
        Math.round(d.creatorPoolCents / 100),
        d.escrowStatus || "UNFUNDED",
        d.status,
      ])
    );
    showToast("Exported immutable settlement ledger CSV!");
  }

  const pageMeta: Record<AgencyTab, { title: string; subtitle: string }> = {
    overview: {
      title: "Agency Control Center",
      subtitle:
        "Enterprise talent workspace interconnected with Brands, Creators, Public /agencies & Admin Escrow — built to solve real agency bottlenecks.",
    },
    solutions: {
      title: "Problem → Solution Blueprint",
      subtitle: "See how Degepe solves the 5 costliest bottlenecks of big agencies and powers multi-stream revenue.",
    },
    roster: {
      title: "Consent-First Creator Roster",
      subtitle: "Invite creators with explicit authorization locks, manage tiers, commission splits, and media kits.",
    },
    creators: {
      title: "Discover & Compare Creators",
      subtitle: "Browse verified creators, shortlist prospects, compare side by side, and send 1-click consent invites.",
    },
    pitches: {
      title: "Client Pitch Builder",
      subtitle: "Assemble multi-creator brand proposals in 60 seconds with consent locks and 1-click conversion to escrow deals.",
    },
    inquiries: {
      title: "Inbound Inquiries",
      subtitle: "Brand hiring briefs and creator representation requests arriving live from /agencies.",
    },
    deals: {
      title: "Client Deals & Escrow",
      subtitle: "Manage multi-creator contracts, usage rights, exclusivity conflict alerts, revision caps & escrow settlements.",
    },
    commissions: {
      title: "Splits & Settlement Ledger",
      subtitle: "Transparent immutable breakdown of Gross Budget → Degepe Fee → Agency Share → Creator Pool.",
    },
    campaigns: {
      title: "Live Brand Briefs",
      subtitle: "Directly pitch your authorized roster creators into open /brand campaigns or draft a managed deal.",
    },
    ads: {
      title: "Paid Boosts & CPC Ads",
      subtitle: "Sponsor your agency card at the top of /agencies & directories using fraud-protected CPC credits.",
    },
    showcase: {
      title: "Public Listing Preview",
      subtitle: "Preview how brands & creators see your verified agency profile on /agencies without leaving your panel.",
    },
    analytics: {
      title: "Margin & Revenue Analytics",
      subtitle: "Real-time gross pipeline, net agency commission, Degepe settlement fees & boost performance.",
    },
    plans: {
      title: "Agency Plans & Credits",
      subtitle: "Scale roster limits, team seats, verified badges & directory boosts managed live by Admin.",
    },
    profile: {
      title: "Profile & Password",
      subtitle: "Manage your agency identity, upload your logo (synced globally), and update your login password.",
    },
    security: {
      title: "Security & Locks",
      subtitle: "Control 2FA, mandatory consent locks, immutable commission rules & active sessions.",
    },
    ecosystem: {
      title: "Ecosystem Hub",
      subtitle: "Navigate every connected panel & module across the Degepe network.",
    },
  };

  return (
    <PanelShell<AgencyTab>
      roleLabel="Agency"
      title={pageMeta[tab].title}
      subtitle={pageMeta[tab].subtitle}
      activeTab={tab}
      onTabChange={setTab}
      onProfileClick={() => setTab("profile")}
      onSecurityClick={() => setTab("security")}
      onSearchSubmit={(q) => {
        setRosterSearch(q);
        setTab("roster");
      }}
      searchPlaceholder="Search roster creators, deals, or briefs..."
      avatarSrc={resolvedAvatarSrc}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "solutions", label: "Why Degepe", icon: Sparkles },
        { id: "roster", label: "Creator Roster", icon: Building2, badge: roster.length || undefined },
        { id: "creators", label: "Discover & Compare", icon: Users, badge: publicCreators.length || undefined },
        { id: "pitches", label: "Pitch Builder", icon: FileText, badge: pitchDecks.length || undefined },
        {
          id: "inquiries",
          label: "Inquiries",
          icon: Inbox,
          badge: pendingInquiriesCount > 0 ? `${pendingInquiriesCount}!` : inquiries.length || undefined,
        },
        {
          id: "deals",
          label: "Deals & Escrow",
          icon: Handshake,
          badge: disputedDealsCount > 0 ? `${disputedDealsCount}!` : deals.length || undefined,
        },
        { id: "commissions", label: "Commissions", icon: DollarSign },
        { id: "campaigns", label: "Brand Briefs", icon: Briefcase, badge: ecosystem.campaigns.length || undefined },
        {
          id: "ads",
          label: "Paid Boosts & Ads",
          icon: Megaphone,
          badge: activeAdsCount > 0 ? `${activeAdsCount} live` : adCampaignsList.length || undefined,
        },
        { id: "showcase", label: "Public Preview", icon: Store },
        { id: "analytics", label: "Margin Analytics", icon: BarChart3 },
        { id: "plans", label: "Agency Plans", icon: Zap },
        { id: "ecosystem", label: "Ecosystem Hub", icon: Compass },
      ]}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDealModal(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#0f31d1] cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> New Deal
          </button>
          <button
            type="button"
            onClick={() => setTab("pitches")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#047857] cursor-pointer transition-colors"
          >
            <FileText className="h-3.5 w-3.5" /> Build Pitch
          </button>
          <button
            type="button"
            onClick={() => {
              setAdsInitialSubTab("campaigns");
              setTab("ads");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer transition-colors"
          >
            <Megaphone className="h-3.5 w-3.5" /> Boost Listing
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatorSubTab("compare");
              setTab("creators");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer transition-colors"
          >
            <GitCompare className="h-3.5 w-3.5" /> Compare
          </button>
          <button
            type="button"
            onClick={() => setTab("showcase")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer transition-colors"
          >
            <Globe className="h-3.5 w-3.5" /> Live Card
          </button>
        </div>
      }
    >
      {toast && (
        <div
          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
            toast.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
            {toast.msg}
          </span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
            <PanelKpiCard
              label="Managed creators"
              value={roster.length}
              icon={Building2}
              iconTone="blue"
              statusDot={pendingConsentCount > 0 ? "#f59e0b" : "#10b981"}
              statusLabel={roster.length > 0 ? `${authorizedCount} authorized` : "Invite talent"}
              onClick={() => setTab("roster")}
            />
            <PanelKpiCard
              label="Deal pipeline"
              value={formatCampaignMoney(usdDealsGross, "USD")}
              icon={Handshake}
              iconTone="violet"
              sub={inrDealsGross > 0 ? `+ ${formatCampaignMoney(inrDealsGross, "INR")}` : `${deals.length} deals`}
              onClick={() => setTab("deals")}
            />
            <PanelKpiCard
              label="Agency net margin"
              value={formatCampaignMoney(usdAgencyCut, "USD")}
              icon={DollarSign}
              iconTone="emerald"
              sub={inrAgencyCut > 0 ? `+ ${formatCampaignMoney(inrAgencyCut, "INR")}` : `${avgCommission}% avg split`}
              onClick={() => setTab("analytics")}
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

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Active Deals Snapshot */}
            <div className="xl:col-span-7 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-[var(--fg)]">
                    Active Client Deals &amp; Escrow
                  </h2>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Multi-creator contracts with immutable splits, usage rights &amp; scope protection.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDealModal(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#e9efff] dark:bg-[#143df5]/20 px-3 text-[11px] font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> New Deal
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("deals")}
                    className="text-xs font-bold text-[var(--fg-muted)] hover:text-[#143df5] cursor-pointer"
                  >
                    View all →
                  </button>
                </div>
              </div>

              {deals.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-8 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]">
                    <Handshake className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-[var(--fg)]">No client deals yet</p>
                    <p className="mx-auto max-w-md text-xs text-[var(--fg-muted)]">
                      Create an escrow-protected deal with automatic split math, usage-rights vault, and revision caps — or pitch straight into live Brand Briefs.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDealModal(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-4 text-xs font-bold text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Create First Deal
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("campaigns")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] cursor-pointer"
                    >
                      <Briefcase className="h-3.5 w-3.5" /> Browse Brand Briefs
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {deals.slice(0, 4).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setActiveDealModalId(d.id)}
                      className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3.5 text-left hover:border-[#143df5]/50 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-[var(--fg)] truncate">{d.campaignTitle}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${DEAL_STATUS_META[d.status].badgeClass}`}>
                            {DEAL_STATUS_META[d.status].label}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                          {d.brandName} · {d.platform} · {d.rosterMemberNames.join(", ")}
                        </p>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <p className="text-xs font-extrabold tabular-nums text-[var(--fg)]">
                          {formatCampaignMoney(d.grossBudgetCents, d.currency)}
                        </p>
                        <p className="text-[10.5px] font-bold tabular-nums text-emerald-600">
                          Fee {formatCampaignMoney(d.agencyShareCents, d.currency)} ({d.agencyCommissionPct}%)
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Agency Trust & Readiness Checklist + Workflow Split */}
            <div className="xl:col-span-5 space-y-4">
              <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                      <BadgeCheck className="h-4 w-4 text-emerald-500" /> Agency Trust &amp; Readiness
                    </h2>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      Verified agencies win 3× more inbound brand retainers.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#e9efff] dark:bg-[#143df5]/20 px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#143df5] dark:text-[#86a8ff]">
                    {readinessScore}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#143df5] to-emerald-500 transition-all duration-500"
                    style={{ width: `${readinessScore}%` }}
                  />
                </div>
                <div className="space-y-1.5">
                  {trustChecklist.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] px-3 py-2 text-left text-xs hover:border-[#143df5]/40 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full ${
                            item.done ? "bg-emerald-500 text-white" : "border border-slate-300 dark:border-[var(--border)]"
                          }`}
                        >
                          {item.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                        </span>
                        <span className={`truncate font-semibold ${item.done ? "text-[var(--fg-muted)] line-through" : "text-[var(--fg)]"}`}>
                          {item.label}
                        </span>
                      </span>
                      {!item.done && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#143df5]" />}
                    </button>
                  ))}
                </div>
              </div>

              <PanelDonutChart
                title="Live agency workflow"
                subtitle="Real counts across roster, deals, pitches & boosts."
                centerValue={String(roster.length + deals.length + pitchDecks.length + adCampaignsList.length)}
                centerLabel="Total Items"
                segments={
                  roster.length === 0 && deals.length === 0 && pitchDecks.length === 0 && adCampaignsList.length === 0
                    ? [{ label: "No active items yet", value: 1, color: "#e2e8f0", displayValue: "0" }]
                    : [
                        { label: "Roster", value: roster.length, color: "#143df5", displayValue: `${roster.length}` },
                        { label: "Deals", value: deals.length, color: "#10b981", displayValue: `${deals.length}` },
                        { label: "Pitches", value: pitchDecks.length, color: "#8b5cf6", displayValue: `${pitchDecks.length}` },
                        { label: "Paid Boosts", value: adCampaignsList.length, color: "#f59e0b", displayValue: `${adCampaignsList.length}` },
                      ]
                }
              />
            </div>
          </div>

          {/* Priority Action Queue + Why Top Agencies Use Degepe */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#143df5]" /> Priority Action Queue
              </h2>
              <div className="space-y-2 text-xs">
                {[
                  { label: "Creators Pending Consent", count: pendingConsentCount, cta: "Review", onClick: () => { setRosterConsentFilter("PENDING_CONSENT"); setTab("roster"); } },
                  { label: "Inbound Brand Inquiries", count: pendingInquiriesCount, cta: "Reply", onClick: () => { setInqFilter("PENDING"); setTab("inquiries"); } },
                  { label: "Unfunded Client Deals", count: unfundedDealsCount, cta: "Escrow", onClick: () => setTab("deals") },
                  { label: "Open Brand Briefs to Pitch", count: ecosystem.campaigns.length, cta: "Pitch", onClick: () => setTab("campaigns") },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-[var(--fg)]">{row.label}</span>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums ${row.count > 0 ? "bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff]" : "bg-slate-500/10 text-[var(--fg-muted)]"}`}>
                        {row.count}
                      </span>
                      <button
                        type="button"
                        onClick={row.onClick}
                        className="text-[11px] font-bold text-[#143df5] dark:text-[#86a8ff] hover:underline cursor-pointer"
                      >
                        {row.cta} →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#1e1b4b] p-5 text-white flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                  <ShieldCheck className="h-3 w-3 text-emerald-300" /> Enterprise Advantage
                </span>
                <h3 className="text-lg font-extrabold leading-snug">
                  5 Costly Agency Problems — Solved in One Connected OS
                </h3>
                <p className="text-xs text-white/75 leading-relaxed">
                  Consent-first representation locks, exclusivity conflict alerts, revision scope-creep guards, 1-click client pitch builder, and multi-creator escrow splits ({agencyPlatformFeePct}% settlement fee) — zero spreadsheets needed.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab("solutions")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#143df5] cursor-pointer hover:bg-blue-50"
                >
                  Explore Solutions Blueprint <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTab("plans")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-white/20"
                >
                  View Agency Plans
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SOLUTIONS BLUEPRINT */}
      {tab === "solutions" && (
        <AgencySolutionsBlueprint
          platformFeePct={agencyPlatformFeePct}
          onNavigateTab={(target) => {
            if (target === "ads") setAdsInitialSubTab("campaigns");
            setTab(target);
          }}
        />
      )}

      {/* CREATOR ROSTER CRM */}
      {tab === "roster" && (
        <div className="space-y-4">
          <form
            onSubmit={handleInviteManual}
            className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-[var(--fg)]">Invite Creator to Roster (Consent-First)</h2>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Invited creators receive an opt-in request in their dashboard and stay locked until they authorize.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTab("creators")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#143df5]/30 bg-[#e9efff] dark:bg-[#143df5]/20 px-3 py-1.5 text-[11px] font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" /> Browse Live Directory
                </button>
                <button
                  type="button"
                  onClick={handleExportRosterCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Creator full name *" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@handle" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <input type="email" value={creatorEmail} onChange={(e) => setCreatorEmail(e.target.value)} placeholder="Creator email (syncs to Dashboard)" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <select value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]">
                <option>YouTube</option><option>Instagram</option><option>TikTok</option><option>X</option><option>LinkedIn</option>
              </select>
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Niche (e.g. Tech & SaaS)" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <input value={followersCount} onChange={(e) => setFollowersCount(e.target.value)} placeholder="Followers (e.g. 50K)" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <input value={engagementRate} onChange={(e) => setEngagementRate(e.target.value)} placeholder="Eng. Rate (e.g. 5.4%)" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <div className="grid grid-cols-3 gap-1.5">
                <select value={tier} onChange={(e) => setTier(e.target.value as "FLAGSHIP" | "PRO" | "RISING")} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-1.5 py-2 font-bold text-[var(--fg)]">
                  <option value="FLAGSHIP">Flagship</option><option value="PRO">Pro</option><option value="RISING">Rising</option>
                </select>
                <input type="number" min={0} max={50} value={commissionPct} onChange={(e) => setCommissionPct(Number(e.target.value))} title="Commission %" placeholder="Fee %" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-[var(--fg)]" />
                <select value={memberCurrency} onChange={(e) => setMemberCurrency(e.target.value as BrandCurrency)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-1.5 py-2 font-bold text-[var(--fg)]">
                  <option value="USD">USD</option><option value="INR">INR</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                <span>Base Rate ({memberCurrency}):</span>
                <input type="number" min={0} value={baseRate} onChange={(e) => setBaseRate(Number(e.target.value))} className="w-28 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]" />
              </div>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90">
                <UserPlus className="h-3.5 w-3.5" /> Invite Creator
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-3">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={rosterSearch} onChange={(e) => setRosterSearch(e.target.value)} placeholder="Search creator, handle, niche..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]" />
            </div>
            <select value={rosterPlatformFilter} onChange={(e) => setRosterPlatformFilter(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]">
              <option value="ALL">All Platforms</option><option value="YouTube">YouTube</option><option value="Instagram">Instagram</option><option value="TikTok">TikTok</option><option value="X">X</option><option value="LinkedIn">LinkedIn</option>
            </select>
            <select value={rosterConsentFilter} onChange={(e) => setRosterConsentFilter(e.target.value as "ALL" | "AUTHORIZED" | "PENDING_CONSENT")} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]">
              <option value="ALL">All Consent Statuses</option><option value="AUTHORIZED">Authorized</option><option value="PENDING_CONSENT">Pending Consent</option>
            </select>
          </div>

          {filteredRoster.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-10 text-center space-y-2">
              <Building2 className="mx-auto h-7 w-7 text-slate-400" />
              <p className="text-sm font-extrabold text-[var(--fg)]">No creators in your roster yet</p>
              <p className="text-xs text-[var(--fg-muted)]">Invite a creator above or recruit verified talent straight from Discover &amp; Compare.</p>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-2.5">
              {filteredRoster.map((m) => (
                <div key={m.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <PlatformIcon platform={m.platform} sizePx={24} className="rounded-md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-extrabold text-[var(--fg)]">{m.creatorName}</p>
                        {m.tier && <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${TIER_BADGE[m.tier]}`}>{m.tier}</span>}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                        {m.platform} · {m.handle}
                        {m.category ? ` · ${m.category}` : ""}
                        {m.followersCount ? ` · ${m.followersCount}` : ""}
                        {m.engagementRate ? ` · ${m.engagementRate} ER` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#e9efff] dark:bg-[#143df5]/20 px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums text-[#143df5] dark:text-[#86a8ff]">
                      Split {m.commissionPct}%
                    </span>
                    {m.baseRateCents ? (
                      <span className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[10.5px] font-bold tabular-nums text-[var(--fg)]">
                        {formatCampaignMoney(m.baseRateCents, m.currency ?? "USD")}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleAgencyConsent(m.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                        m.consentStatus === "AUTHORIZED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {m.consentStatus === "AUTHORIZED" ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {m.consentStatus === "AUTHORIZED" ? "Authorized" : "Pending Consent"}
                    </button>
                    <button type="button" onClick={() => openEditMemberModal(m)} title="Edit terms" className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg)] cursor-pointer hover:border-[#143df5]">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {m.mediaKitSlug && (
                      <Link href={`/media-kit/${m.mediaKitSlug}`} title="View Media Kit" className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg)] hover:border-[#143df5]">
                        <FileBadge2 className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <button type="button" onClick={() => { deleteAgencyMember(m.id); showToast(`Removed ${m.creatorName}.`); }} title="Remove" className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* IN-PANEL CREATOR DISCOVERY & COMPARE */}
      {tab === "creators" && (
        <AgencyCreatorDiscoveryHub
          creators={publicCreators}
          creatorMedia={platform.creatorMedia}
          listingVotes={engagement.listingVotes}
          roster={roster}
          shortlistedIds={shortlistedIds}
          initialSubTab={creatorSubTab}
          onToggleShortlist={handleToggleShortlist}
          onInviteToRoster={handleInviteFromDirectory}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {/* 1-CLICK CLIENT PITCH BUILDER */}
      {tab === "pitches" && (
        <AgencyPitchDeckBuilder
          agencyName={agencyName || user?.displayName || "Agency Partner"}
          roster={roster}
          pitchDecks={pitchDecks}
          consentLockEnabled={consentLockEnabled}
          onCreateDeck={(deck) => addAgencyPitchDeck(deck)}
          onUpdateDeck={(id, patch) => updateAgencyPitchDeck(id, patch)}
          onDeleteDeck={(id) => {
            deleteAgencyPitchDeck(id);
            showToast("Pitch proposal deleted.");
          }}
          onConvertToDeal={handleConvertPitchToDeal}
          onToast={(msg) => showToast(msg)}
        />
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
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer ${
                  inqFilter === st
                    ? "bg-[#143df5] text-white"
                    : "border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredInquiries.map((inq) => (
              <div key={inq.id} className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${inq.senderType === "BRAND" ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" : "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300"}`}>
                        {inq.senderType}
                      </span>
                      <span className="font-extrabold text-[var(--fg)] text-sm">{inq.companyOrHandle || inq.senderName}</span>
                      <span className="text-[var(--fg-muted)]">· {inq.senderName} ({inq.senderEmail})</span>
                    </div>
                    <p className="text-[11px] text-[var(--fg-muted)] mt-1">
                      {inq.platform} · Est. Budget: <strong className="text-[var(--fg)]">{formatCampaignMoney(inq.budgetCents, inq.currency)}</strong>
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold ${inq.status === "CONVERTED" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : inq.status === "DECLINED" ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>
                    {inq.status}
                  </span>
                </div>
                <p className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--fg)]">{inq.message}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input value={noteByInq[inq.id] ?? inq.agencyNote ?? ""} onChange={(e) => setNoteByInq((p) => ({ ...p, [inq.id]: e.target.value }))} placeholder="Internal agency note..." className="flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]" />
                  {inq.status !== "CONVERTED" && (
                    <button type="button" onClick={() => handleConvertInquiryToDeal(inq)} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white cursor-pointer">
                      <Handshake className="h-3.5 w-3.5" /> Convert to Deal
                    </button>
                  )}
                  <button type="button" onClick={() => { updateAgencyInquiryStatus(inq.id, "REVIEWED", noteByInq[inq.id]); showToast("Marked reviewed."); }} className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer">
                    Mark Reviewed
                  </button>
                  <button type="button" onClick={() => { updateAgencyInquiryStatus(inq.id, "DECLINED", noteByInq[inq.id]); showToast("Declined."); }} className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-3 py-1.5 text-[11px] font-bold text-rose-600 cursor-pointer">
                    <XCircle className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
            {filteredInquiries.length === 0 && (
              <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
                No inquiries yet. Inquiries submitted from <code className="font-mono">/agencies</code> arrive here instantly.
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLIENT DEALS & ESCROW PIPELINE */}
      {tab === "deals" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(["ALL", "PROPOSAL", "ACTIVE", "PROOF_SUBMITTED", "SETTLED", "DISPUTED"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDealStatusFilter(s)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                    dealStatusFilter === s
                      ? "bg-[#143df5] text-white"
                      : "border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                  }`}
                >
                  {s === "ALL" ? `All (${deals.length})` : DEAL_STATUS_META[s].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowDealModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Deal Contract
            </button>
          </div>

          {filteredDeals.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
              <Handshake className="mx-auto h-7 w-7 text-slate-400" />
              <p className="text-sm font-extrabold text-[var(--fg)]">No client deals in this filter</p>
              <p className="text-xs text-[var(--fg-muted)]">Create a deal contract with escrow protection, usage rights, and multi-creator splits.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDeals.map((d) => {
                const doneChecks = (d.deliverableChecklist ?? []).filter((c) => c.done).length;
                const totalChecks = (d.deliverableChecklist ?? []).length;
                return (
                  <div key={d.id} className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold text-[var(--fg-muted)]">
                          <span className="font-mono">{d.invoiceNumber || d.id}</span> · {d.brandName} · {d.platform} · Due {d.deadlineLabel}
                        </p>
                        <h3 className="text-sm font-extrabold text-[var(--fg)] mt-0.5">{d.campaignTitle}</h3>
                        <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                          Talent: <strong className="text-[var(--fg)]">{d.rosterMemberNames.join(", ")}</strong>
                          {d.contractTerms?.exclusivityCategory ? ` · Excl: ${d.contractTerms.exclusivityCategory}` : ""}
                          {totalChecks > 0 ? ` · Checklist ${doneChecks}/${totalChecks}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${d.escrowStatus === "FUNDED_IN_ESCROW" || d.escrowStatus === "RELEASED" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>
                          {d.escrowStatus || "UNFUNDED"}
                        </span>
                        <span className={`rounded-full px-3 py-0.5 text-[10px] font-extrabold ${DEAL_STATUS_META[d.status].badgeClass}`}>
                          {DEAL_STATUS_META[d.status].label}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-3">
                      <div>
                        <p className="text-[10px] font-bold text-[var(--fg-muted)]">Gross Budget</p>
                        <p className="font-extrabold tabular-nums text-[var(--fg)]">{formatCampaignMoney(d.grossBudgetCents, d.currency)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-[var(--fg-muted)]">Degepe Fee ({d.platformFeePct ?? agencyPlatformFeePct}%)</p>
                        <p className="font-extrabold tabular-nums text-[#143df5]">−{formatCampaignMoney(d.platformFeeCents ?? 0, d.currency)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-[var(--fg-muted)]">Agency ({d.agencyCommissionPct}%)</p>
                        <p className="font-extrabold tabular-nums text-violet-600 dark:text-violet-400">{formatCampaignMoney(d.agencyShareCents, d.currency)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-[var(--fg-muted)]">Creator Pool</p>
                        <p className="font-extrabold tabular-nums text-emerald-600">{formatCampaignMoney(d.creatorPoolCents, d.currency)}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveDealModalId(d.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#143df5]/40 bg-[#e9efff] dark:bg-[#143df5]/20 px-3 py-1.5 font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Contract, Rights &amp; Escrow
                        </button>
                        {d.status === "PROPOSAL" && (
                          <button type="button" onClick={() => updateAgencyDealStatus(d.id, "ACTIVE")} className="rounded-xl bg-[#143df5] px-3 py-1.5 font-bold text-white cursor-pointer">
                            Activate Deal
                          </button>
                        )}
                        {d.status === "ACTIVE" && (
                          <button type="button" onClick={() => { setProofModalDeal(d); setProofUrl(d.proofUrl ?? ""); setProofNotes(d.notes ?? ""); }} className="rounded-xl bg-indigo-600 px-3 py-1.5 font-bold text-white cursor-pointer">
                            Submit Proof
                          </button>
                        )}
                        {d.status === "PROOF_SUBMITTED" && (
                          <button type="button" onClick={() => updateAgencyDealStatus(d.id, "SETTLED")} className="rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer">
                            Mark Settled
                          </button>
                        )}
                        {d.status !== "SETTLED" && d.status !== "DISPUTED" && (
                          <button type="button" onClick={() => updateAgencyDealStatus(d.id, "DISPUTED")} className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-3 py-1.5 font-bold text-rose-600 cursor-pointer">
                            <AlertTriangle className="h-3 w-3" /> Dispute
                          </button>
                        )}
                      </div>
                      <button type="button" onClick={() => { deleteAgencyDeal(d.id); showToast("Deal deleted."); }} className="rounded-lg border border-[var(--border)] p-1.5 text-rose-600 cursor-pointer hover:bg-rose-500/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* COMMISSIONS & IMMUTABLE SETTLEMENT LEDGER */}
      {tab === "commissions" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)]">Immutable Split Calculator</h2>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Shows exact waterfall: Gross Budget → Degepe Escrow Fee ({agencyPlatformFeePct}%) → Agency Fee → Creator Pool.
                </p>
              </div>
              <button type="button" onClick={handleExportLedgerCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]">
                <Download className="h-3.5 w-3.5" /> Export Ledger CSV
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select value={simCurrency} onChange={(e) => setSimCurrency(e.target.value as BrandCurrency)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
                <option value="USD">$ USD</option><option value="INR">₹ INR</option>
              </select>
              <input type="number" min={100} value={simBase} onChange={(e) => setSimBase(Number(e.target.value))} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <div className="flex items-center gap-2">
                <input type="range" min={5} max={40} value={simPct} onChange={(e) => setSimPct(Number(e.target.value))} className="flex-1 accent-[#143df5]" />
                <span className="font-extrabold tabular-nums w-10 text-right">{simPct}%</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-4">
              <div>
                <p className="text-[10px] font-bold text-[var(--fg-muted)]">Gross Budget</p>
                <p className="text-base font-extrabold tabular-nums text-[var(--fg)]">{formatCampaignMoney(simGrossCents, simCurrency)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--fg-muted)]">Degepe Fee ({agencyPlatformFeePct}%)</p>
                <p className="text-base font-extrabold tabular-nums text-[#143df5]">−{formatCampaignMoney(simPlatFeeCents, simCurrency)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--fg-muted)]">Agency ({simPct}%)</p>
                <p className="text-base font-extrabold tabular-nums text-violet-600">{formatCampaignMoney(simAgencyCents, simCurrency)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--fg-muted)]">Creator Pool</p>
                <p className="text-base font-extrabold tabular-nums text-emerald-600">{formatCampaignMoney(simCreatorCents, simCurrency)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Per-Creator Settlement Rules</h3>
            {roster.length === 0 ? (
              <p className="text-[var(--fg-muted)]">Add creators to your roster to configure per-creator commission rules.</p>
            ) : (
              roster.map((m) => (
                <div key={m.id} className="flex items-center justify-between border-b border-[var(--border)] py-2.5 last:border-b-0">
                  <div>
                    <span className="font-bold text-[var(--fg)]">{m.creatorName}</span>
                    <span className="text-[var(--fg-muted)] ml-2">{m.platform} · {m.handle}</span>
                  </div>
                  <span className="tabular-nums font-semibold text-[var(--fg-muted)]">
                    Agency <strong className="text-[#143df5]">{m.commissionPct}%</strong> · Creator <strong className="text-emerald-600">{100 - m.commissionPct}%</strong>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* LIVE BRAND BRIEFS (DIRECT INTERCONNECTION TO /brand!) */}
      {tab === "campaigns" && (
        ecosystem.campaigns.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
            <Briefcase className="mx-auto h-7 w-7 text-slate-400" />
            <p className="text-sm font-extrabold text-[var(--fg)]">No open brand briefs right now</p>
            <p className="text-xs text-[var(--fg-muted)]">When brands publish campaigns in <code className="font-mono">/brand</code>, they appear live here for instant roster pitching.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ecosystem.campaigns.map((c) => (
              <div key={c.id} className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--fg-muted)] flex items-center gap-1.5">
                    <PlatformIcon platform={c.platform} sizePx={14} /> {c.brandName} · {c.platform}
                  </p>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {c.status}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-[var(--fg)]">{c.title}</h2>
                <p className="text-xs text-[var(--fg-muted)] line-clamp-2">{c.objective}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
                  <p className="text-xs font-extrabold tabular-nums text-[#143df5] dark:text-[#86a8ff]">
                    {formatCampaignMoney(c.budgetCents, c.currency ?? "USD")} · Due {c.deadlineLabel}
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDealBrand(c.brandName);
                        setDealTitle(c.title);
                        setDealPlatform(c.platform);
                        setDealCurrency(c.currency ?? "USD");
                        setDealBudget(Math.round(c.budgetCents / 100));
                        setDealDeadline(c.deadlineLabel);
                        setShowDealModal(true);
                      }}
                      className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]"
                    >
                      Draft Deal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPitchingBrief(c);
                        setBriefSelectedMemberIds(authorizedMembers.slice(0, 1).map((m) => m.id));
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#143df5] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                    >
                      <Send className="h-3 w-3" /> Pitch Roster
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* PAID BOOSTS & CPC ADS (REVENUE ENGINE — SHARED WITH /brand!) */}
      {tab === "ads" && (
        <BusinessAdsWorkspace
          businessName={agencyName || user?.displayName || "Agency Partner"}
          initialSubTab={adsInitialSubTab}
          onToast={(msg) => showToast(msg)}
          onSwitchToCampaigns={() => setTab("campaigns")}
        />
      )}

      {/* IN-PANEL PUBLIC /agencies PREVIEW */}
      {tab === "showcase" && (
        <AgencyPublicPreviewPanel
          profile={primaryProfile}
          rosterCount={roster.length}
          avgCommission={avgCommission}
          onEditProfile={() => setTab("profile")}
          onBoostListing={() => {
            setAdsInitialSubTab("campaigns");
            setTab("ads");
          }}
        />
      )}

      {/* REAL MARGIN & REVENUE ANALYTICS */}
      {tab === "analytics" && (
        <AgencyAnalyticsPanel
          roster={roster}
          deals={deals}
          inquiries={inquiries}
          adCampaigns={adCampaignsList}
          platformFeePct={agencyPlatformFeePct}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {/* AGENCY PLANS */}
      {tab === "plans" && (
        <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 sm:p-6">
          <RolePlansPanel
            category="AGENCY"
            ownerEmail={ownerEmail || "agency@degepe.com"}
            ownerName={user?.displayName}
          />
        </div>
      )}

      {/* AGENCY PROFILE & PASSWORD */}
      {tab === "profile" && (
        <div className="space-y-5">
          <form onSubmit={handleSaveAgencyProfile} className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="flex items-center gap-3.5">
                {resolvedAvatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolvedAvatarSrc} alt="Agency logo" className="h-14 w-14 rounded-2xl border border-[var(--border)] object-cover" />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#143df5] text-sm font-black text-white">
                    {(agencyName || "AG").slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div>
                  <h2 className="text-base font-extrabold text-[var(--fg)]">Agency Public Profile</h2>
                  <p className="text-xs text-[var(--fg-muted)]">Syncs live to your public listing on <code className="font-mono">/agencies</code> &amp; Showcase tab.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input ref={logoInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleLogoFile(f); }} />
                <button type="button" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[#143df5]">
                  {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />} Upload Logo
                </button>
              </div>
            </div>
            {logoStatus && (
              <p className={`text-xs font-semibold ${logoStatus.ok ? "text-emerald-600" : "text-rose-600"}`}>{logoStatus.msg}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Agency Name</label>
                <input value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder="Your Agency Name" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Tagline</label>
                <input value={agencyTagline} onChange={(e) => setAgencyTagline(e.target.value)} placeholder="Full-service creator talent management" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Mail className="h-3 w-3" /> Contact Email</label>
                <input type="email" value={agencyContactEmail} onChange={(e) => setAgencyContactEmail(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Phone className="h-3 w-3" /> Phone / WhatsApp</label>
                <input value={agencyPhone} onChange={(e) => setAgencyPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><MapPin className="h-3 w-3" /> Headquarters</label>
                <input value={agencyLocation} onChange={(e) => setAgencyLocation(e.target.value)} placeholder="City, Country" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Website URL</label>
                <input value={agencyWebsite} onChange={(e) => setAgencyWebsite(e.target.value)} placeholder="https://youragency.com" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Specialties (comma-separated)</label>
                <input value={agencySpecialties} onChange={(e) => setAgencySpecialties(e.target.value)} placeholder="Tech & SaaS, AI Tools, Beauty" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">Currency</label>
                  <select value={agencyCurrency} onChange={(e) => setAgencyCurrency(e.target.value as BrandCurrency)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2.5 text-xs font-bold text-[var(--fg)]">
                    <option value="USD">USD</option><option value="INR">INR</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">Min Retainer</label>
                  <input type="number" min={100} value={agencyRetainer} onChange={(e) => setAgencyRetainer(Number(e.target.value))} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2.5 text-xs text-[var(--fg)]" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[var(--fg-muted)]">Reply SLA</label>
                  <input value={agencySla} onChange={(e) => setAgencySla(e.target.value)} placeholder="< 4 hrs" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2.5 text-xs text-[var(--fg)]" />
                </div>
              </div>
            </div>
            <textarea rows={3} value={agencyBio} onChange={(e) => setAgencyBio(e.target.value)} placeholder="Describe your agency strengths, case studies, and creator roster..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-6 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90">
                <CheckCircle2 className="h-4 w-4" /> Save &amp; Publish Profile
              </button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#143df5]" /> Change Password
              </h3>
              {passwordUpdatedAt && (
                <span className="text-[11px] text-[var(--fg-muted)]">
                  Updated {new Date(passwordUpdatedAt).toLocaleDateString()}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 8 chars)" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
              <input type="password" required minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]" />
            </div>
            <div className="flex justify-end">
              <button type="submit" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer">
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SECURITY & LOCKS */}
      {tab === "security" && (
        <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-5 shadow-xs">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-500" /> Security, Consent &amp; Commission Locks
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">All security toggles persist per account across reloads.</p>
          </div>
          <div className="space-y-3">
            {[
              { id: "2fa" as const, icon: Smartphone, title: "Two-Factor Authentication (2FA)", desc: "Require verification on new device logins & deal settlements.", enabled: twoFactorEnabled },
              { id: "alerts" as const, icon: Mail, title: "New Login Email Alerts", desc: `Instant security alerts to ${ownerEmail || "your email"}.`, enabled: loginAlertsEnabled },
              { id: "consentLock" as const, icon: Lock, title: "Mandatory Creator Consent Lock", desc: "Block pitching or building decks with PENDING_CONSENT creators.", enabled: consentLockEnabled },
              { id: "payoutLock" as const, icon: DollarSign, title: "Immutable Commission Snapshot Lock", desc: "Prevent commission fee drift after a deal leaves Proposal stage.", enabled: payoutLockEnabled },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-[#e9efff] dark:bg-[#143df5]/20 p-2 text-[#143df5] dark:text-[#86a8ff]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[var(--fg)]">{item.title}</p>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSecuritySetting(item.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer ${
                      item.enabled ? "bg-emerald-600 text-white" : "border border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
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
        <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#143df5]" /> Connected Ecosystem Hub
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">Jump to any in-panel tool or live public directory.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { title: "Problem → Solution Blueprint", desc: "See all 5 big agency problems & Degepe solutions.", icon: Sparkles, action: () => setTab("solutions") },
              { title: "Consent-First Roster", desc: "Manage creator representation & opt-in status.", icon: Building2, action: () => setTab("roster") },
              { title: "Discover & Compare", desc: "Recruit verified creators & compare side by side.", icon: Users, action: () => setTab("creators") },
              { title: "Client Pitch Builder", desc: "Assemble multi-creator proposals in 60 seconds.", icon: FileText, action: () => setTab("pitches") },
              { title: "Live Brand Briefs", desc: "Pitch roster directly into /brand campaigns.", icon: Briefcase, action: () => setTab("campaigns") },
              { title: "Paid Boosts & CPC Ads", desc: "Sponsor your agency card with credit packs.", icon: Megaphone, action: () => setTab("ads") },
              { title: "Deals & Escrow Vault", desc: "Contracts, usage rights, splits & statements.", icon: Lock, action: () => setTab("deals") },
              { title: "Public /agencies Preview", desc: "Inspect your live listing in-panel.", icon: Store, action: () => setTab("showcase") },
              { title: "Margin Analytics", desc: "Real pipeline, profit & settlement fee reporting.", icon: BarChart3, action: () => setTab("analytics") },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.title}
                  type="button"
                  onClick={m.action}
                  className="group rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-4 text-left space-y-1.5 hover:border-[#143df5] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#143df5]" />
                  </div>
                  <p className="text-sm font-extrabold text-[var(--fg)] pt-1">{m.title}</p>
                  <p className="text-xs text-[var(--fg-muted)]">{m.desc}</p>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
            <Link href="/agencies" className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]">
              Public /agencies <ExternalLink className="h-3 w-3" />
            </Link>
            <Link href="/brands" className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]">
              Public /brands <ExternalLink className="h-3 w-3" />
            </Link>
            <Link href="/creators" className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]">
              Public /creators <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}

      {/* CREATE DEAL MODAL (WITH ESCROW, RIGHTS & EXCLUSIVITY) */}
      {showDealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs" onClick={() => setShowDealModal(false)}>
          <form onSubmit={handleCreateDeal} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Create Client Deal Contract</h3>
                <p className="text-xs text-[var(--fg-muted)]">Locks Degepe escrow fee, agency split, usage rights &amp; revision caps once.</p>
              </div>
              <button type="button" onClick={() => setShowDealModal(false)} className="p-1 text-[var(--fg-muted)] cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input required value={dealBrand} onChange={(e) => setDealBrand(e.target.value)} placeholder="Client brand name *" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <input required value={dealTitle} onChange={(e) => setDealTitle(e.target.value)} placeholder="Campaign title *" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <select value={dealPlatform} onChange={(e) => setDealPlatform(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]">
                <option>YouTube</option><option>Instagram</option><option>TikTok</option><option>X</option><option>LinkedIn</option>
              </select>
              <div className="grid grid-cols-3 gap-1.5">
                <select value={dealCurrency} onChange={(e) => setDealCurrency(e.target.value as BrandCurrency)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 font-bold text-[var(--fg)]">
                  <option value="USD">USD</option><option value="INR">INR</option>
                </select>
                <input type="number" min={100} value={dealBudget} onChange={(e) => setDealBudget(Number(e.target.value))} placeholder="Gross" className="col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              </div>
              <input type="number" min={0} max={50} value={dealCommissionPct} onChange={(e) => setDealCommissionPct(Number(e.target.value))} placeholder="Agency Fee %" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
              <input value={dealDeadline} onChange={(e) => setDealDeadline(e.target.value)} placeholder="Deadline (e.g. Mar 30, 2027)" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl border border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-3 text-xs">
              <div><p className="text-[10px] text-[var(--fg-muted)]">Gross</p><p className="font-extrabold tabular-nums text-[var(--fg)]">{formatCampaignMoney(previewGrossCents, dealCurrency)}</p></div>
              <div><p className="text-[10px] text-[var(--fg-muted)]">Degepe ({agencyPlatformFeePct}%)</p><p className="font-extrabold tabular-nums text-[#143df5]">−{formatCampaignMoney(previewPlatFeeCents, dealCurrency)}</p></div>
              <div><p className="text-[10px] text-[var(--fg-muted)]">Agency ({dealCommissionPct}%)</p><p className="font-extrabold tabular-nums text-violet-600">{formatCampaignMoney(previewAgencyCutCents, dealCurrency)}</p></div>
              <div><p className="text-[10px] text-[var(--fg-muted)]">Creator Pool</p><p className="font-extrabold tabular-nums text-emerald-600">{formatCampaignMoney(previewCreatorPoolCents, dealCurrency)}</p></div>
            </div>

            {/* Contract Rights & Scope-Creep Guards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="space-y-1">
                <label className="text-[10.5px] font-bold text-[var(--fg-muted)]">Usage Rights (days)</label>
                <input type="number" min={0} value={dealUsageDays} onChange={(e) => setDealUsageDays(Number(e.target.value))} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="text-[10.5px] font-bold text-[var(--fg-muted)]">Revision Cap</label>
                <input type="number" min={1} max={10} value={dealRevisionLimit} onChange={(e) => setDealRevisionLimit(Number(e.target.value))} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2" />
              </div>
              <div className="space-y-1">
                <label className="text-[10.5px] font-bold text-[var(--fg-muted)]">Exclusivity Niche</label>
                <input value={dealExclCategory} onChange={(e) => setDealExclCategory(e.target.value)} placeholder="e.g. Fintech" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2" />
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 mt-4 cursor-pointer font-bold">
                <input type="checkbox" checked={dealWhitelisting} onChange={(e) => setDealWhitelisting(e.target.checked)} /> Whitelisting
              </label>
            </div>

            <textarea rows={2} value={dealDeliverables} onChange={(e) => setDealDeliverables(e.target.value)} placeholder="Deliverables & #ad / #sponsored requirements..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[var(--fg-muted)]">Assign Roster Creators ({selectedRosterIds.length} selected)</p>
              <div className="flex flex-wrap gap-1.5">
                {roster.length === 0 ? (
                  <p className="text-[11px] text-[var(--fg-muted)]">No roster creators yet — deal can be created unassigned and assigned later.</p>
                ) : (
                  roster.map((m) => {
                    const selected = selectedRosterIds.includes(m.id);
                    const locked = consentLockEnabled && m.consentStatus !== "AUTHORIZED";
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={locked}
                        onClick={() => toggleRosterSelect(m.id)}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          selected ? "border-[#143df5] bg-[#143df5] text-white" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                        }`}
                      >
                        {m.creatorName}
                        {locked ? <Lock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
              <button type="button" onClick={() => setShowDealModal(false)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#143df5] px-5 py-2 text-xs font-bold text-white cursor-pointer">Create Deal Contract</button>
            </div>
          </form>
        </div>
      )}

      {/* PITCH AUTHORIZED ROSTER TO /brand BRIEF MODAL */}
      {pitchingBrief && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs" onClick={() => setPitchingBrief(null)}>
          <form onSubmit={handlePitchToBrandBrief} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Pitch Roster to {pitchingBrief.brandName}</h3>
                <p className="text-xs text-[var(--fg-muted)]">{pitchingBrief.title} — submits directly into Brand Applications.</p>
              </div>
              <button type="button" onClick={() => setPitchingBrief(null)} className="p-1 text-[var(--fg-muted)] cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[var(--fg-muted)]">Select Creators (Consent Lock respected)</p>
              {authorizedMembers.length === 0 ? (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                  Authorize at least one creator in your Roster before pitching directly to brand campaigns.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {authorizedMembers.map((m) => {
                    const sel = briefSelectedMemberIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setBriefSelectedMemberIds((prev) =>
                            prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                          )
                        }
                        className={`rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer ${sel ? "border-[#143df5] bg-[#143df5] text-white" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"}`}
                      >
                        {m.creatorName}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <textarea rows={3} value={briefPitchNote} onChange={(e) => setBriefPitchNote(e.target.value)} placeholder="Why is your roster a great fit for this brief?" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPitchingBrief(null)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">Cancel</button>
              <button type="submit" disabled={authorizedMembers.length === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50">
                <Send className="h-3.5 w-3.5" /> Send Pitch to Brand
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DEAL CONTRACT, EXCLUSIVITY, CHECKLIST & ESCROW MODAL */}
      {activeDealModal && (
        <AgencyDealDetailModal
          deal={activeDealModal}
          allDeals={deals}
          agencyName={agencyName || user?.displayName || "Agency Partner"}
          onClose={() => setActiveDealModalId(null)}
          onUpdateDeal={(id, patch) => updateAgencyDeal(id, patch)}
          onFundEscrow={(id, method, ref) => fundAgencyDealEscrow(id, method, ref)}
          onToast={(msg) => showToast(msg)}
        />
      )}

      {/* EDIT ROSTER MEMBER MODAL */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleSaveMemberEdit} className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Edit {editingMember.creatorName}</h3>
                <p className="text-xs text-[var(--fg-muted)]">{editingMember.platform} · {editingMember.handle}</p>
              </div>
              <button type="button" onClick={() => setEditingMember(null)} className="p-1 text-[var(--fg-muted)] cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1"><label className="text-[11px] font-bold text-[var(--fg-muted)]">Commission %</label><input type="number" min={0} max={50} value={editCommission} onChange={(e) => setEditCommission(Number(e.target.value))} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" /></div>
              <div className="space-y-1"><label className="text-[11px] font-bold text-[var(--fg-muted)]">Tier</label><select value={editTier} onChange={(e) => setEditTier(e.target.value as "FLAGSHIP" | "PRO" | "RISING")} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]"><option value="FLAGSHIP">Flagship</option><option value="PRO">Pro</option><option value="RISING">Rising</option></select></div>
              <div className="space-y-1"><label className="text-[11px] font-bold text-[var(--fg-muted)]">Followers</label><input value={editFollowers} onChange={(e) => setEditFollowers(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" /></div>
              <div className="space-y-1"><label className="text-[11px] font-bold text-[var(--fg-muted)]">Eng. Rate</label><input value={editEr} onChange={(e) => setEditEr(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]" /></div>
            </div>
            <input type="number" min={0} value={editBaseRate} onChange={(e) => setEditBaseRate(Number(e.target.value))} placeholder={`Base rate (${editingMember.currency ?? "USD"})`} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <textarea rows={2} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder="Internal notes..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingMember(null)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#143df5] px-5 py-2 text-xs font-bold text-white cursor-pointer">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* SUBMIT PROOF MODAL */}
      {proofModalDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleSubmitProof} className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-[var(--fg)]">Submit Campaign Proof</h3>
            <p className="text-xs text-[var(--fg-muted)]">{proofModalDeal.campaignTitle}</p>
            <input required value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder="Live URL (https://...)" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <textarea rows={3} value={proofNotes} onChange={(e) => setProofNotes(e.target.value)} placeholder="Deliverables & #sponsored notes..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setProofModalDeal(null)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white cursor-pointer">Submit Proof</button>
            </div>
          </form>
        </div>
      )}
    </PanelShell>
  );
}
