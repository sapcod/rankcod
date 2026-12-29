"use client";

import { useState, useMemo, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  XCircle,
  Clock,
  Zap,
  ShieldCheck,
  Trash2,
  Globe,
  Inbox,
  ExternalLink,
  UploadCloud,
  Loader2,
  AlertTriangle,
  Banknote,
  Lock,
  ImageIcon,
  CalendarDays,
  X,
  User,
  Compass,
  KeyRound,
  Building2,
  MapPin,
  Phone,
  Mail,
  Smartphone,
  Pencil,
  Megaphone,
  MousePointerClick,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { PanelAreaChart, PanelBarChart, PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { RolePlansPanel } from "@/components/role-plans-panel";
import {
  BusinessAdsWorkspace,
  type AdsSubTab,
} from "@/components/business-ads-workspace";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type BrandCampaign,
  type BrandCurrency,
  type BrandDeal,
  type BrandPaymentMethod,
} from "@/lib/ecosystem-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import {
  useLocalAuth,
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
} from "@/lib/client-auth";

type BrandTab =
  | "overview"
  | "campaigns"
  | "applications"
  | "ads"
  | "creators"
  | "orders"
  | "plans"
  | "profile"
  | "security"
  | "ecosystem";

const DEAL_STATUS_META: Record<
  BrandDeal["status"],
  { label: string; badgeClass: string }
> = {
  PENDING_FUNDING: {
    label: "Deposit Required",
    badgeClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
  FUNDED_IN_ESCROW: {
    label: "Held in Escrow",
    badgeClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  WORK_SUBMITTED: {
    label: "Proof Submitted",
    badgeClass: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  APPROVED_PAYOUT_PENDING: {
    label: "Admin Releasing Payout",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  RELEASED_TO_CREATOR: {
    label: "Paid to Creator",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  DISPUTED: {
    label: "Disputed (Admin Review)",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  REFUNDED: {
    label: "Refunded to Brand",
    badgeClass: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300",
  },
};

export default function BrandPanelPage() {
  return (
    <AuthGuard allowedRoles={["BRAND", "ADVERTISER"]}>
      <Suspense fallback={null}>
        <BrandPanelInner />
      </Suspense>
    </AuthGuard>
  );
}

function BrandPanelInner() {
  const searchParams = useSearchParams();
  const { user } = useLocalAuth();
  const {
    ecosystem,
    addCampaign,
    updateBrandCampaign,
    deleteBrandCampaign,
    reviewBrandApplication,
    fundBrandDeal,
    approveBrandDealWork,
    disputeBrandDeal,
  } = useEcosystemStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const ownerEmail = user?.email ?? "brand@degepe.com";
  const initialPrefs = useMemo(() => readAccountProfilePrefs(ownerEmail), [ownerEmail]);
  const storedBrandMeta = useMemo(() => {
    if (typeof window === "undefined") return {} as Record<string, string>;
    try {
      const raw = window.localStorage.getItem(`degepe_brand_profile_v1:${ownerEmail.toLowerCase()}`);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  }, [ownerEmail]);

  const [tab, setTab] = useState<BrandTab>("overview");
  const [adsInitialSubTab, setAdsInitialSubTab] = useState<AdsSubTab>("campaigns");

  useEffect(() => {
    const qTab = searchParams.get("tab")?.toLowerCase();
    if (!qTab) return;
    if (qTab === "ads" || qTab === "advertiser") {
      setAdsInitialSubTab("campaigns");
      setTab("ads");
    } else if (
      qTab === "placements" ||
      qTab === "packages" ||
      qTab === "analytics" ||
      qTab === "fraud"
    ) {
      setAdsInitialSubTab(qTab as AdsSubTab);
      setTab("ads");
    } else if (
      qTab === "overview" ||
      qTab === "campaigns" ||
      qTab === "applications" ||
      qTab === "creators" ||
      qTab === "orders" ||
      qTab === "plans" ||
      qTab === "profile" ||
      qTab === "security" ||
      qTab === "ecosystem"
    ) {
      setTab(qTab as BrandTab);
    }
  }, [searchParams]);
  const [brandName, setBrandName] = useState(
    storedBrandMeta.brandName || initialPrefs.displayName || user?.displayName || "Orbit Studio Brand"
  );
  const [brandWebsite, setBrandWebsite] = useState(storedBrandMeta.website || "");
  const [brandTagline, setBrandTagline] = useState(
    storedBrandMeta.tagline || initialPrefs.headline || "Verified Brand Partner"
  );
  const [brandBio, setBrandBio] = useState(storedBrandMeta.bio || "");
  const [brandLocation, setBrandLocation] = useState(storedBrandMeta.location || "New Delhi, India");
  const [brandPhone, setBrandPhone] = useState(storedBrandMeta.phone || "");
  const [brandContactEmail, setBrandContactEmail] = useState(
    storedBrandMeta.contactEmail || ownerEmail
  );
  const [brandInstagram, setBrandInstagram] = useState(storedBrandMeta.instagram || "");
  const [brandYoutube, setBrandYoutube] = useState(storedBrandMeta.youtube || "");
  const [brandTwitter, setBrandTwitter] = useState(storedBrandMeta.twitter || "");
  const [brandLinkedin, setBrandLinkedin] = useState(storedBrandMeta.linkedin || "");
  const [brandLogoUrl, setBrandLogoUrl] = useState(storedBrandMeta.logoUrl || "");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Security & 2FA state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  const [payoutLockEnabled, setPayoutLockEnabled] = useState(true);
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [category, setCategory] = useState("Tech & SaaS");
  const [currency, setCurrency] = useState<BrandCurrency>("USD");
  const [budgetAmount, setBudgetAmount] = useState(1500);
  const [deadlineLabel, setDeadlineLabel] = useState("Mar 30, 2027");
  const [deliverables, setDeliverables] = useState("1x Dedicated Video / Integration + 2x Stories");
  const [requirements, setRequirements] = useState("Min 5K followers, verified creator profile");
  const [spotsTotal, setSpotsTotal] = useState(10);
  const [approvalMode, setApprovalMode] = useState<"MANUAL" | "DIRECT_APPROVED">("MANUAL");

  // Banner image upload state
  const [bannerImage, setBannerImage] = useState<string>("");
  const [bannerUrlInput, setBannerUrlInput] = useState<string>("");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [appFilter, setAppFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "DISAPPROVED">("ALL");
  const [noteByApp, setNoteByApp] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Escrow deposit modal state
  const [fundingDeal, setFundingDeal] = useState<BrandDeal | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<BrandPaymentMethod>("RAZORPAY_UPI");
  const [paymentRef, setPaymentRef] = useState("");

  // Dispute modal state
  const [disputingDeal, setDisputingDeal] = useState<BrandDeal | null>(null);
  const [disputeReason, setDisputeReason] = useState("");

  // Edit campaign modal state
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const [editingCampaign, setEditingCampaign] = useState<BrandCampaign | null>(null);
  const [editBrandName, setEditBrandName] = useState("");
  const [editBrandWebsite, setEditBrandWebsite] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editPlatform, setEditPlatform] = useState("YouTube");
  const [editCurrency, setEditCurrency] = useState<BrandCurrency>("USD");
  const [editBudget, setEditBudget] = useState(1500);
  const [editDeliverables, setEditDeliverables] = useState("");
  const [editRequirements, setEditRequirements] = useState("");
  const [editDeadline, setEditDeadline] = useState("");
  const [editSpots, setEditSpots] = useState(10);
  const [editObjective, setEditObjective] = useState("");
  const [editApprovalMode, setEditApprovalMode] = useState<"MANUAL" | "DIRECT_APPROVED">("MANUAL");
  const [editStatus, setEditStatus] = useState<"OPEN" | "IN_REVIEW" | "CLOSED">("OPEN");
  const [editBannerImage, setEditBannerImage] = useState("");
  const [editBannerUrl, setEditBannerUrl] = useState("");
  const [editUploadingBanner, setEditUploadingBanner] = useState(false);
  const [editUploadError, setEditUploadError] = useState<string | null>(null);

  function openEditModal(c: BrandCampaign) {
    setEditingCampaign(c);
    setEditBrandName(c.brandName);
    setEditBrandWebsite(c.brandWebsite ?? "");
    setEditCategory(c.category);
    setEditTitle(c.title);
    setEditPlatform(c.platform);
    setEditCurrency(c.currency ?? "USD");
    setEditBudget(Math.round(c.budgetCents / 100));
    setEditDeliverables(c.deliverables ?? "");
    setEditRequirements(c.requirements ?? "");
    setEditDeadline(c.deadlineLabel);
    setEditSpots(c.spotsTotal ?? 10);
    setEditObjective(c.objective);
    setEditApprovalMode(c.approvalMode ?? "MANUAL");
    setEditStatus(c.status);
    setEditBannerImage(c.bannerImage ?? "");
    setEditBannerUrl("");
    setEditUploadError(null);
  }

  async function handleEditBannerFile(file: File) {
    setEditUploadError(null);
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      setEditUploadError("Only JPEG, PNG, WebP, or AVIF images are allowed (SVG blocked).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setEditUploadError("Image exceeds 5 MB upload limit.");
      return;
    }
    setEditUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "BANNER");
      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setEditUploadError(data.error || "Banner upload failed.");
        return;
      }
      setEditBannerImage(data.asset.dataUrl);
      setEditBannerUrl("");
    } catch {
      setEditUploadError("Network error while uploading image.");
    } finally {
      setEditUploadingBanner(false);
    }
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCampaign || !editTitle.trim()) return;
    const chosenBanner = editBannerImage || editBannerUrl.trim() || undefined;
    updateBrandCampaign(editingCampaign.id, {
      brandName: editBrandName.trim() || editingCampaign.brandName,
      brandWebsite: editBrandWebsite.trim() || undefined,
      category: editCategory.trim() || editPlatform,
      title: editTitle.trim(),
      platform: editPlatform,
      currency: editCurrency,
      budgetCents: Math.max(100, editBudget) * 100,
      deliverables: editDeliverables.trim() || undefined,
      requirements: editRequirements.trim() || undefined,
      deadlineLabel: editDeadline.trim() || editingCampaign.deadlineLabel,
      spotsTotal: Math.max(1, editSpots),
      objective: editObjective.trim() || editingCampaign.objective,
      approvalMode: editApprovalMode,
      status: editStatus,
      bannerImage: chosenBanner,
    });
    showToast(`Campaign "${editTitle.trim()}" updated successfully!`);
    setEditingCampaign(null);
  }

  const publicCreators = demoState.listings
    .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
    .slice(0, 8);

  const feePct = ecosystem.brandPlatformFeePct ?? 10;
  const brandDeals = ecosystem.brandDeals ?? [];

  const totalUsdBudget = ecosystem.campaigns
    .filter((c) => (c.currency ?? "USD") === "USD")
    .reduce((s, c) => s + c.budgetCents, 0);
  const totalInrBudget = ecosystem.campaigns
    .filter((c) => c.currency === "INR")
    .reduce((s, c) => s + c.budgetCents, 0);

  const pendingFundCount = brandDeals.filter((d) => d.status === "PENDING_FUNDING").length;
  const proofReviewCount = brandDeals.filter((d) => d.status === "WORK_SUBMITTED").length;

  const allApplications = useMemo(() => {
    return ecosystem.campaigns.flatMap((c) =>
      (c.applications ?? []).map((app) => ({
        ...app,
        campaignTitle: c.title,
        campaignBrand: c.brandName,
        campaignCurrency: c.currency ?? "USD",
        campaignBudgetCents: c.budgetCents,
      }))
    );
  }, [ecosystem.campaigns]);

  const pendingCount = allApplications.filter((a) => a.status === "PENDING").length;
  const approvedCount = allApplications.filter((a) => a.status === "APPROVED").length;

  const filteredApplications = useMemo(() => {
    if (appFilter === "ALL") return allApplications;
    return allApplications.filter((a) => a.status === appFilter);
  }, [allApplications, appFilter]);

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

  function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const chosenBanner = bannerImage || bannerUrlInput.trim() || undefined;
    addCampaign({
      brandName: brandName.trim() || "Brand Partner",
      brandWebsite: brandWebsite.trim() || undefined,
      bannerImage: chosenBanner,
      currency,
      title: title.trim(),
      objective:
        objective.trim() || "Transparent creator partnership with #sponsored disclosure.",
      platform: platformName,
      category: category.trim() || platformName,
      budgetCents: Math.max(100, budgetAmount) * 100,
      deadlineLabel: deadlineLabel.trim() || "Mar 30, 2027",
      deliverables: deliverables.trim() || undefined,
      requirements: requirements.trim() || undefined,
      spotsTotal: Math.max(1, spotsTotal),
      approvalMode,
    });
    setTitle("");
    setObjective("");
    setBannerImage("");
    setBannerUrlInput("");
    showToast(
      approvalMode === "DIRECT_APPROVED"
        ? `Direct-Approved campaign published in ${currency}! Appears live on /brands.`
        : `Campaign published in ${currency}! Creators can now apply from /brands.`
    );
  }

  function handleDecision(
    campaignId: string,
    applicationId: string,
    decision: "APPROVED" | "DISAPPROVED"
  ) {
    reviewBrandApplication(campaignId, applicationId, decision, noteByApp[applicationId]);
    showToast(
      decision === "APPROVED"
        ? "Creator approved & Escrow Deal created! Deposit funds in the Escrow & Payments tab."
        : "Creator application disapproved."
    );
  }

  function handleConfirmDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (!fundingDeal) return;
    fundBrandDeal(fundingDeal.id, paymentMethod, paymentRef);
    showToast(
      `Deposited ${formatCampaignMoney(fundingDeal.amountCents, fundingDeal.currency)} safely into Escrow for ${fundingDeal.creatorName}.`
    );
    setFundingDeal(null);
    setPaymentRef("");
  }

  function handleConfirmDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!disputingDeal) return;
    disputeBrandDeal(disputingDeal.id, disputeReason);
    showToast(`Dispute raised on ${disputingDeal.id}. Admin will review and resolve.`);
    setDisputingDeal(null);
    setDisputeReason("");
  }

  async function handleLogoFile(file: File) {
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      showToast("Only JPEG, PNG, WebP, or AVIF images are allowed for brand logo.");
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
      setBrandLogoUrl(data.asset.dataUrl);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          `degepe_brand_profile_v1:${ownerEmail.toLowerCase()}`,
          JSON.stringify({
            brandName,
            website: brandWebsite,
            tagline: brandTagline,
            bio: brandBio,
            location: brandLocation,
            phone: brandPhone,
            contactEmail: brandContactEmail,
            instagram: brandInstagram,
            youtube: brandYoutube,
            twitter: brandTwitter,
            linkedin: brandLinkedin,
            logoUrl: data.asset.dataUrl,
          })
        );
      }
      showToast("Brand profile picture updated!");
    } catch {
      showToast("Network error while uploading logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  function handleSaveBrandProfile(e: React.FormEvent) {
    e.preventDefault();
    saveAccountProfilePrefs(ownerEmail, {
      displayName: brandName.trim() || "Brand Partner",
      headline: brandTagline.trim(),
      currency,
    });
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        `degepe_brand_profile_v1:${ownerEmail.toLowerCase()}`,
        JSON.stringify({
          brandName: brandName.trim(),
          website: brandWebsite.trim(),
          tagline: brandTagline.trim(),
          bio: brandBio.trim(),
          location: brandLocation.trim(),
          phone: brandPhone.trim(),
          contactEmail: brandContactEmail.trim(),
          instagram: brandInstagram.trim(),
          youtube: brandYoutube.trim(),
          twitter: brandTwitter.trim(),
          linkedin: brandLinkedin.trim(),
          logoUrl: brandLogoUrl,
        })
      );
    }
    showToast("Brand profile saved successfully!");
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

  const estimatedFee = Math.round((Math.max(0, budgetAmount) * feePct) / 100);
  const estimatedNet = Math.max(0, budgetAmount - estimatedFee);

  const adCampaignsList = ecosystem.adCampaigns ?? [];
  const activeAdsCount = adCampaignsList.filter((c) => c.status === "ACTIVE").length;
  const adCreditsBalance = ecosystem.advertiserCredits ?? 0;
  const totalAdClicks = adCampaignsList.reduce((s, c) => s + c.validClicks, 0);

  return (
    <PanelShell<BrandTab>
      roleLabel="Business"
      roleAccentClass="bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
      title="Business Control Center"
      subtitle="Unified Brand & Ads panel — launch creator campaigns, run CPC/banner ads, manage escrow payouts, and track ROI from one wallet."
      activeTab={tab}
      onTabChange={setTab}
      hideUtilityLinks
      avatarSrc={brandLogoUrl || undefined}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "campaigns", label: "Creator Campaigns", icon: Briefcase, badge: ecosystem.campaigns.length },
        {
          id: "applications",
          label: "Applications",
          icon: Inbox,
          badge: pendingCount > 0 ? pendingCount : allApplications.length,
        },
        {
          id: "ads",
          label: "Paid Ads & CPC",
          icon: Megaphone,
          badge: activeAdsCount > 0 ? `${activeAdsCount} live` : adCampaignsList.length,
        },
        { id: "creators", label: "Creator Shortlist", icon: Users, badge: publicCreators.length },
        {
          id: "orders",
          label: "Escrow & Payments",
          icon: ShoppingBag,
          badge: pendingFundCount + proofReviewCount > 0 ? `${pendingFundCount + proofReviewCount}!` : brandDeals.length,
        },
        { id: "plans", label: "Business Plans", icon: Zap },
        { id: "profile", label: "Profile & Password", icon: User },
        { id: "security", label: "Security & 2FA", icon: ShieldCheck },
        { id: "ecosystem", label: "Ecosystem Hub", icon: Compass },
      ]}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAdsInitialSubTab("campaigns");
              setTab("ads");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Megaphone className="h-3.5 w-3.5" /> Run Paid Ad
          </button>
          <Link
            href="/brands"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <Globe className="h-3.5 w-3.5" /> /brands
          </Link>
          <Link
            href="/advertise"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <MousePointerClick className="h-3.5 w-3.5" /> /advertise
          </Link>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            <GitCompare className="h-3.5 w-3.5" /> Compare
          </Link>
        </div>
      }
    >
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {/* Unified Business KPI Cards (Brand Campaigns + Paid Ads) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
        <PanelKpiCard
          label="Creator campaigns"
          value={ecosystem.campaigns.length}
          icon={Briefcase}
          iconTone="blue"
          statusDot="#10b981"
          statusLabel={`${pendingCount} pending`}
          onClick={() => setTab("campaigns")}
        />
        <PanelKpiCard
          label="Paid ads & CPC"
          value={adCampaignsList.length}
          icon={Megaphone}
          iconTone="violet"
          sub={`${adCreditsBalance.toLocaleString()} credits · ${totalAdClicks.toLocaleString()} clicks`}
          statusDot={activeAdsCount > 0 ? "#10b981" : "#f59e0b"}
          statusLabel={activeAdsCount > 0 ? `${activeAdsCount} live` : "Launch"}
          onClick={() => {
            setAdsInitialSubTab("campaigns");
            setTab("ads");
          }}
        />
        <PanelKpiCard
          label="Planned budget"
          value={formatCampaignMoney(totalUsdBudget, "USD")}
          icon={DollarSign}
          iconTone="emerald"
          sub={totalInrBudget > 0 ? `+ ${formatCampaignMoney(totalInrBudget, "INR")}` : "Unified business pool"}
          onClick={() => setTab("orders")}
        />
        <PanelKpiCard
          label="Escrow deals"
          value={brandDeals.length}
          icon={ShieldCheck}
          iconTone="amber"
          statusDot="#10b981"
          statusLabel="Protected"
          onClick={() => setTab("orders")}
        />
      </div>

      {/* BRAND OVERVIEW SNAPSHOT — Active Campaigns + Budget Donut + Suggested Creators */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                    Active campaigns
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">
                    Live creator briefs and application progress.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("campaigns")}
                  className="text-xs font-bold text-[#143df5] hover:underline cursor-pointer shrink-0"
                >
                  View all →
                </button>
              </div>
              <div className="space-y-3">
                {ecosystem.campaigns.slice(0, 3).map((c, idx) => {
                  const pct = [70, 45, 60][idx % 3];
                  return (
                    <div
                      key={c.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3.5"
                    >
                      <div className="h-14 w-full sm:w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#143df5]/15 to-violet-500/15 flex items-center justify-center">
                        {c.bannerImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.bannerImage} alt={c.title} className="h-full w-full object-cover" />
                        ) : (
                          <Briefcase className="h-5 w-5 text-[#143df5]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-slate-900 dark:text-[var(--fg)] truncate">
                            {c.title}
                          </p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                            <div
                              className="h-full rounded-full bg-[#143df5]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-slate-500 tabular-nums shrink-0">
                            {pct}%
                          </span>
                        </div>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] tabular-nums">
                          {formatCampaignMoney(Math.round(c.budgetCents / 100), c.currency ?? "USD")}
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-[var(--fg-muted)]">
                          Budget
                        </p>
                      </div>
                    </div>
                  );
                })}
                {ecosystem.campaigns.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Launch your first brand campaign below to start receiving creator applications.
                  </p>
                )}
              </div>
            </div>

            <div className="xl:col-span-5">
              <PanelDonutChart
                title="Budget & escrow split"
                subtitle="Allocated across campaigns and pending requests."
                centerValue={formatCampaignMoney(totalUsdBudget, "USD")}
                centerLabel="Planned"
                segments={[
                  {
                    label: "Active Escrow",
                    value: Math.max(brandDeals.length, 1),
                    color: "#143df5",
                    displayValue: `${brandDeals.length} deals`,
                  },
                  {
                    label: "Pending Apps",
                    value: Math.max(pendingCount, 0),
                    color: "#8b5cf6",
                    displayValue: `${pendingCount}`,
                  },
                  {
                    label: "Available Pool",
                    value: Math.max(ecosystem.campaigns.length, 1),
                    color: "#dce5f9",
                    displayValue: `${ecosystem.campaigns.length} briefs`,
                  },
                ]}
              />
            </div>
          </div>

          {/* Brand Campaign & Ad Performance Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <PanelAreaChart
              title="Campaign & ad momentum"
              subtitle="Clicks, credits & creator brief delivery over time."
              timeframes={["7D", "30D", "90D"]}
              defaultTimeframe="30D"
              data={[
                { label: "W1", value: Math.max(10, Math.round(totalAdClicks * 0.35)) },
                { label: "W2", value: Math.max(18, Math.round(totalAdClicks * 0.48)) },
                { label: "W3", value: Math.max(25, Math.round(totalAdClicks * 0.62)) },
                { label: "W4", value: Math.max(32, Math.round(totalAdClicks * 0.78)) },
                { label: "W5", value: Math.max(40, Math.round(totalAdClicks * 0.9)) },
                { label: "Now", value: Math.max(45, totalAdClicks) },
              ]}
            />
            <PanelBarChart
              title="Unified business stats"
              subtitle="Campaigns, live ads, pending briefs & escrow deals."
              items={[
                { label: "Briefs", value: ecosystem.campaigns.length, color: "var(--accent, #143df5)" },
                { label: "Paid Ads", value: adCampaignsList.length, color: "#8b5cf6" },
                { label: "Live Ads", value: activeAdsCount, color: "#10b981" },
                { label: "Pending", value: pendingCount, color: "#f59e0b" },
                { label: "Escrow", value: brandDeals.length, color: "#0284c7" },
              ]}
            />
          </div>

          {publicCreators.length > 0 && (
            <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                    Suggested creators
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">
                    Verified creators matching your brand campaign goals.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("creators")}
                  className="text-xs font-bold text-[#143df5] hover:underline cursor-pointer shrink-0"
                >
                  View more →
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {publicCreators.slice(0, 3).map((cr) => (
                  <div
                    key={cr.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3.5"
                  >
                    <CreatorAvatar name={cr.displayName} sizePx={44} roundedClass="rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-[var(--fg)]">
                        {cr.displayName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">
                        {cr.handle}
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("creators")}
                        className="mt-1.5 inline-flex items-center rounded-lg border border-[#143df5]/30 bg-white dark:bg-[var(--surface)] px-2.5 py-1 text-[10.5px] font-bold text-[#143df5] hover:bg-[#e9efff] cursor-pointer"
                      >
                        Shortlist
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* OVERVIEW / CAMPAIGNS: Professional Campaign Builder */}
      {(tab === "overview" || tab === "campaigns") && (
        <div className="space-y-5">
          <form
            onSubmit={handleLaunch}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)]">
                  Create Brand Promotion / Campaign
                </h2>
                <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                  Published campaigns with your banner &amp; currency appear live on{" "}
                  <code className="font-mono">/brands</code> for verified creators to apply.
                </p>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                <button
                  type="button"
                  onClick={() => setApprovalMode("MANUAL")}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                    approvalMode === "MANUAL"
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  Manual Approval
                </button>
                <button
                  type="button"
                  onClick={() => setApprovalMode("DIRECT_APPROVED")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                    approvalMode === "DIRECT_APPROVED"
                      ? "bg-emerald-600 text-white"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <Zap className="h-3 w-3" /> Direct Approved
                </button>
              </div>
            </div>

            {/* Banner Image Upload */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-3 space-y-2">
                <label className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                  Promotion Banner Image (16:9 recommended)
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
                  <div className="relative aspect-[16/9] max-h-52 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0B1221]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bannerImage || bannerUrlInput.trim()}
                      alt="Campaign banner preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setBannerImage("");
                        setBannerUrlInput("");
                      }}
                      className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" /> Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingBanner}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-7 text-center hover:border-[var(--accent)] cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {uploadingBanner ? (
                      <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
                    ) : (
                      <UploadCloud className="h-6 w-6 text-[var(--accent)]" />
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[var(--fg)]">
                        {uploadingBanner
                          ? "Optimizing & uploading banner..."
                          : "Click to upload brand promotion banner"}
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        JPG, PNG, WebP or AVIF · Max 5 MB · Auto-optimized
                      </p>
                    </div>
                  </button>
                )}
                {uploadError && (
                  <p className="text-[11px] font-semibold text-rose-600">{uploadError}</p>
                )}
                <input
                  value={bannerUrlInput}
                  onChange={(e) => {
                    setBannerUrlInput(e.target.value);
                    if (e.target.value.trim()) setBannerImage("");
                  }}
                  placeholder="Or paste an image URL (https://...)"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>

              {/* Escrow Fee Summary Preview */}
              <div className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-emerald-500" /> Escrow Payment Breakdown
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">
                    When you approve a creator, your budget is held in platform escrow and released only after you approve their live promotion link.
                  </p>
                </div>
                <div className="space-y-1.5 border-t border-[var(--border)] pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--fg-muted)]">Campaign Budget</span>
                    <strong className="tabular-nums text-[var(--fg)]">
                      {formatCampaignMoney(budgetAmount * 100, currency)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--fg-muted)]">Platform Escrow Fee ({feePct}%)</span>
                    <strong className="tabular-nums" style={{ color: "var(--accent)" }}>
                      {formatCampaignMoney(estimatedFee * 100, currency)}
                    </strong>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-1.5">
                    <span className="font-bold text-[var(--fg)]">Creator Net Payout</span>
                    <strong className="tabular-nums text-emerald-600">
                      {formatCampaignMoney(estimatedNet * 100, currency)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Structured Form Fields */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Company / Brand Name
                </label>
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Orbit Studio Brand"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Brand Website
                </label>
                <input
                  value={brandWebsite}
                  onChange={(e) => setBrandWebsite(e.target.value)}
                  placeholder="https://yourbrand.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Industry / Category
                </label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Tech & SaaS, Beauty, Fintech"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Campaign Title *
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Q1 Product Launch Walkthrough"
                  required
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Platform</label>
                <select
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-bold text-[var(--fg)]"
                >
                  <option>YouTube</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>X</option>
                  <option>LinkedIn</option>
                  <option>Website</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Currency</label>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                  {(["USD", "INR"] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setCurrency(cur)}
                      className={`rounded-lg py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                        currency === cur
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {cur === "USD" ? "$ USD" : "₹ INR"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Budget ({currency === "INR" ? "₹" : "$"})
                </label>
                <input
                  type="number"
                  min={100}
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-extrabold tabular-nums text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Deadline
                </label>
                <input
                  value={deadlineLabel}
                  onChange={(e) => setDeadlineLabel(e.target.value)}
                  placeholder="Mar 30, 2027"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Creator Spots
                </label>
                <input
                  type="number"
                  min={1}
                  value={spotsTotal}
                  onChange={(e) => setSpotsTotal(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Deliverables
                </label>
                <textarea
                  rows={3}
                  value={deliverables}
                  onChange={(e) => setDeliverables(e.target.value)}
                  placeholder="1x Dedicated Video / Integration (60s)&#10;3x Instagram Story Frames with Swipe Link&#10;Pinned comment with tracking URL"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)] leading-relaxed"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Creator Requirements
                </label>
                <textarea
                  rows={3}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Min 5K followers, verified creator profile&#10;Active audience in target niche & region&#10;Clean content history with #ad compliance"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)] leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Campaign Objective &amp; #ad Disclosure Guidelines
              </label>
              <textarea
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                rows={2}
                placeholder="Describe your product, talking points, and mandatory #sponsored/#ad disclosure rules..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[var(--fg-muted)]">
                Payments are protected via Degepe Escrow with {feePct}% platform commission.
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90 shadow-xs"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Plus className="h-4 w-4" /> Publish Brand Campaign
              </button>
            </div>
          </form>

          {/* Campaigns List with Banner Previews — 3 Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ecosystem.campaigns.map((c: BrandCampaign, idx: number) => {
              const apps = c.applications ?? [];
              const cPending = apps.filter((a) => a.status === "PENDING").length;
              const cApproved = apps.filter((a) => a.status === "APPROVED").length;
              const isDirect = c.approvalMode === "DIRECT_APPROVED";
              const cardBanner =
                c.bannerImage ||
                (c.title.toLowerCase().includes("audio") || idx % 2 === 0
                  ? "/campaigns/audio-upgrade.jpg"
                  : "/campaigns/filmmaker-reels.jpg");

              return (
                <div
                  key={c.id}
                  className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col shadow-xs"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[#0B1221]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cardBanner}
                      alt={c.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-3 flex-1 flex flex-col min-w-0">
                    {/* Brand Header */}
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <PlatformIcon platform={c.platform} sizePx={18} className="shrink-0" />
                        <span className="truncate text-xs font-extrabold text-[var(--fg)]">
                          {c.brandName}
                        </span>
                      </div>
                      <span
                        className="shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums whitespace-nowrap"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        {formatCampaignMoney(c.budgetCents, c.currency ?? "USD")}
                      </span>
                    </div>

                    {/* Approval Mode + Due Date Row */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      {isDirect ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                          <Zap className="h-2.5 w-2.5" /> Direct Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                          <ShieldCheck className="h-2.5 w-2.5" /> Manual Review
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--fg-muted)] whitespace-nowrap">
                        <CalendarDays className="h-3 w-3 shrink-0" /> Due {c.deadlineLabel}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-[var(--fg)] leading-snug">
                        {c.title}
                      </h3>
                      <p className="text-xs text-[var(--fg-muted)] mt-1 line-clamp-2 leading-relaxed">
                        {c.objective}
                      </p>
                    </div>

                    {(c.deliverables || c.requirements) && (
                      <div className="rounded-xl bg-[var(--bg)] p-2.5 text-[11px] space-y-1 text-[var(--fg-muted)]">
                        {c.deliverables && (
                          <p className="line-clamp-2">
                            <strong className="text-[var(--fg)]">Deliverables:</strong> {c.deliverables}
                          </p>
                        )}
                        {c.requirements && (
                          <p className="line-clamp-2">
                            <strong className="text-[var(--fg)]">Requirements:</strong> {c.requirements}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Bottom Aligned Remaining Budget + Stats + Actions */}
                    <div className="mt-auto space-y-2.5 pt-1">
                      {(() => {
                        const rawSpent = brandDeals
                          .filter((d) => d.campaignId === c.id && d.status !== "REFUNDED")
                          .reduce((s, d) => s + d.amountCents, 0);
                        const total = Math.max(1, c.budgetCents);
                        const remaining = Math.max(0, c.budgetCents - rawSpent);
                        const pctLeft = Math.round((remaining / total) * 100);
                        const barColor =
                          pctLeft > 40 ? "#10B981" : pctLeft > 15 ? "#F59E0B" : "#F43F5E";
                        return (
                          <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                            <div className="flex items-center justify-between gap-2 text-[10.5px]">
                              <span className="font-bold text-[var(--fg-muted)] whitespace-nowrap">
                                Remaining
                              </span>
                              <span className="font-extrabold tabular-nums text-[var(--fg)] whitespace-nowrap">
                                {formatCampaignMoney(remaining, c.currency ?? "USD")}{" "}
                                <span className="font-semibold text-[var(--fg-muted)]">
                                  ({pctLeft}%)
                                </span>
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${pctLeft}%`, backgroundColor: barColor }}
                              />
                            </div>
                          </div>
                        );
                      })()}

                      <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[10.5px] text-[var(--fg-muted)]">
                        <span>Status: <strong className="text-[var(--fg)]">{c.status}</strong></span>
                        <span>Pending: <strong className="text-amber-600">{cPending}</strong></span>
                        <span>Approved: <strong className="text-emerald-600">{cApproved}</strong></span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="flex-1 inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 text-[11px] font-bold hover:opacity-90 cursor-pointer"
                          style={{ color: "var(--accent)" }}
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateBrandCampaign(c.id, {
                              approvalMode: isDirect ? "MANUAL" : "DIRECT_APPROVED",
                            })
                          }
                          className="flex-1 inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] px-2 text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          {isDirect ? "Manual" : "Direct"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateBrandCampaign(c.id, {
                              status: c.status === "OPEN" ? "CLOSED" : "OPEN",
                            })
                          }
                          className="flex-1 inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] px-2 text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          {c.status === "OPEN" ? "Close" : "Reopen"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBrandCampaign(c.id)}
                          aria-label="Delete campaign"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* APPLICATIONS INBOX: Approve / Disapprove Creator Requests */}
      {tab === "applications" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--fg)]">
              Creator Applications ({filteredApplications.length})
            </h2>
            <div className="flex items-center gap-1.5">
              {(["ALL", "PENDING", "APPROVED", "DISAPPROVED"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAppFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                    appFilter === f
                      ? "bg-[var(--accent)] text-white"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
              No creator applications in this filter yet. Creators can apply from{" "}
              <Link href="/brands" className="font-bold underline" style={{ color: "var(--accent)" }}>
                /brands
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApplications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[var(--fg)]">
                          {app.creatorName}
                        </span>
                        {app.creatorHandle && (
                          <span className="text-xs text-[var(--fg-muted)]">
                            {app.creatorHandle}
                          </span>
                        )}
                        <span className="rounded-md bg-[var(--bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                          {app.platform}
                          {app.followersCount ? ` · ${app.followersCount}` : ""}
                        </span>
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-extrabold tabular-nums"
                          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                        >
                          Budget {formatCampaignMoney(app.campaignBudgetCents, app.campaignCurrency)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        Applied for: <strong className="text-[var(--fg)]">{app.campaignTitle}</strong>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        app.status === "APPROVED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : app.status === "DISAPPROVED"
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <p className="rounded-xl bg-[var(--bg)] p-3 text-xs text-[var(--fg)]">
                    {app.pitch}
                  </p>

                  {app.portfolioUrl && (
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      View Creator Portfolio <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
                    <input
                      value={noteByApp[app.id] ?? app.brandNote ?? ""}
                      onChange={(e) =>
                        setNoteByApp((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      placeholder="Optional note to creator..."
                      className="flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleDecision(app.campaignId, app.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Create Escrow
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(app.campaignId, app.id, "DISAPPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Disapprove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATOR SHORTLIST */}
      {tab === "creators" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {publicCreators.map((l) => (
            <div
              key={l.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CreatorAvatar
                  name={l.displayName}
                  initials={l.initials}
                  src={platform.creatorMedia[l.slug]?.src}
                  imageType={platform.creatorMedia[l.slug]?.imageType ?? "INITIALS"}
                  accentGradient={l.accentColor}
                  sizePx={42}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-sm font-bold text-[var(--fg)]">{l.displayName}</p>
                    {l.isVerified && (
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[var(--fg-muted)]">{l.platform}</p>
                </div>
              </div>
              <Link
                href={`/creator/${l.slug}`}
                className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              >
                Profile
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* ESCROW & PAYMENTS TAB */}
      {tab === "orders" && (
        <div className="space-y-4">
          {/* 4-step Escrow Lifecycle Explainer */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-xs font-extrabold text-[var(--fg)] mb-3 flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-emerald-500" />
              How Brand ↔ Creator Escrow Transactions Work
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
              {[
                { step: "1. Approve Creator", desc: "Escrow deal created automatically when approved." },
                { step: "2. Fund Escrow", desc: "Deposit via UPI/Razorpay, Card, or Bank Transfer." },
                { step: "3. Verify Proof", desc: "Creator submits live post URL; you review & approve." },
                { step: `4. Payout (-${feePct}%)`, desc: "Admin verifies & releases net payout to creator." },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <p className="font-extrabold text-[var(--fg)]">{item.step}</p>
                  <p className="text-[var(--fg-muted)] mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {brandDeals.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
              No escrow deals yet. Approve a creator application to start a secure escrow transaction.
            </div>
          ) : (
            <div className="space-y-3">
              {brandDeals.map((deal) => {
                const meta = DEAL_STATUS_META[deal.status];
                return (
                  <div
                    key={deal.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                            {deal.id}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span className="rounded-md bg-[var(--bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                            {deal.platform} · {deal.currency}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[var(--fg)]">
                          {deal.campaignTitle}
                        </h3>
                        <p className="text-xs text-[var(--fg-muted)]">
                          Creator: <strong className="text-[var(--fg)]">{deal.creatorName}</strong>
                          {deal.creatorHandle ? ` (${deal.creatorHandle})` : ""}
                          {deal.paymentReference ? ` · Ref: ${deal.paymentReference}` : ""}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-center text-[11px] shrink-0">
                        <div className="px-2">
                          <p className="text-[10px] text-[var(--fg-muted)]">Total</p>
                          <p className="font-extrabold tabular-nums text-[var(--fg)]">
                            {formatCampaignMoney(deal.amountCents, deal.currency)}
                          </p>
                        </div>
                        <div className="px-2 border-x border-[var(--border)]">
                          <p className="text-[10px] text-[var(--fg-muted)]">
                            Fee ({deal.platformFeePct}%)
                          </p>
                          <p className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                            {formatCampaignMoney(deal.platformFeeCents, deal.currency)}
                          </p>
                        </div>
                        <div className="px-2">
                          <p className="text-[10px] text-[var(--fg-muted)]">Creator Net</p>
                          <p className="font-extrabold tabular-nums text-emerald-600">
                            {formatCampaignMoney(deal.creatorNetCents, deal.currency)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {(deal.proofUrl || deal.proofNote || deal.disputeReason) && (
                      <div className="rounded-xl bg-[var(--bg)] p-3 text-xs space-y-1">
                        {deal.proofUrl && (
                          <a
                            href={deal.proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold hover:underline"
                            style={{ color: "var(--accent)" }}
                          >
                            View Submitted Promotion Proof <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {deal.proofNote && (
                          <p className="text-[var(--fg-muted)]">{deal.proofNote}</p>
                        )}
                        {deal.disputeReason && (
                          <p className="text-rose-600 font-semibold">
                            Dispute: {deal.disputeReason}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                      {deal.status === "PENDING_FUNDING" && (
                        <button
                          type="button"
                          onClick={() => setFundingDeal(deal)}
                          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                          style={{ backgroundColor: "var(--accent)" }}
                        >
                          <Banknote className="h-3.5 w-3.5" /> Deposit to Escrow
                        </button>
                      )}
                      {deal.status === "WORK_SUBMITTED" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setDisputingDeal(deal)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" /> Raise Dispute
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              approveBrandDealWork(deal.id);
                              showToast(
                                `Work approved! ${formatCampaignMoney(deal.creatorNetCents, deal.currency)} payout queued for Admin release.`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Queue Payout
                          </button>
                        </>
                      )}
                      {deal.status === "FUNDED_IN_ESCROW" && (
                        <button
                          type="button"
                          onClick={() => setDisputingDeal(deal)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg-muted)] hover:text-rose-600 cursor-pointer"
                        >
                          Report Issue
                        </button>
                      )}
                      {deal.adminNote && (
                        <span className="text-[11px] text-[var(--fg-muted)] mr-auto">
                          Admin: <strong className="text-[var(--fg)]">{deal.adminNote}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PROFILE & PASSWORD (IN-PAGE) */}
      {tab === "profile" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveBrandProfile}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
                  <Building2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
                  Brand Profile &amp; Identity
                </h2>
                <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                  Upload your brand logo/profile picture and complete your public partner details.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified Brand Account
              </span>
            </div>

            {/* Brand Profile Pic / Logo Upload */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <div className="relative shrink-0">
                <CreatorAvatar
                  name={brandName || "Brand"}
                  src={brandLogoUrl || undefined}
                  imageType={brandLogoUrl ? "PHOTO" : "INITIALS"}
                  sizePx={88}
                  roundedClass="rounded-2xl"
                />
              </div>
              <div className="space-y-2 flex-1">
                <p className="text-xs font-extrabold text-[var(--fg)]">
                  Brand Profile Picture / Logo
                </p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Displayed in your workspace sidebar, campaign briefs, and creator deal invitations. Square JPG, PNG, WebP or AVIF (max 5 MB).
                </p>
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
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-60"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {uploadingLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5" />
                    )}
                    {uploadingLogo ? "Uploading..." : "Upload Logo / Photo"}
                  </button>
                  {brandLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setBrandLogoUrl("")}
                      className="rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Full Brand Info Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Company / Brand Name
                </label>
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Tagline / Headline
                </label>
                <input
                  value={brandTagline}
                  onChange={(e) => setBrandTagline(e.target.value)}
                  placeholder="e.g. Just Do It — Performance Innovation"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <Globe className="h-3 w-3" /> Official Website
                </label>
                <input
                  value={brandWebsite}
                  onChange={(e) => setBrandWebsite(e.target.value)}
                  placeholder="https://www.yourbrand.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Industry / Category
                </label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Sportswear, Tech & SaaS, Beauty..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <Mail className="h-3 w-3" /> Business Contact Email
                </label>
                <input
                  type="email"
                  value={brandContactEmail}
                  onChange={(e) => setBrandContactEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <Phone className="h-3 w-3" /> Phone / WhatsApp
                </label>
                <input
                  value={brandPhone}
                  onChange={(e) => setBrandPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Headquarters / City &amp; Country
                </label>
                <input
                  value={brandLocation}
                  onChange={(e) => setBrandLocation(e.target.value)}
                  placeholder="Beaverton, USA / Mumbai, India"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Default Campaign Currency
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                  {(["USD", "INR"] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setCurrency(cur)}
                      className={`rounded-lg py-1.5 text-xs font-extrabold cursor-pointer ${
                        currency === cur
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--fg-muted)]"
                      }`}
                    >
                      {cur === "USD" ? "$ USD" : "₹ INR"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                About Brand / Story
              </label>
              <textarea
                rows={3}
                value={brandBio}
                onChange={(e) => setBrandBio(e.target.value)}
                placeholder="Tell creators about your brand values, flagship products, and ideal creator partners..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <input
                value={brandInstagram}
                onChange={(e) => setBrandInstagram(e.target.value)}
                placeholder="Instagram @handle"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={brandYoutube}
                onChange={(e) => setBrandYoutube(e.target.value)}
                placeholder="YouTube channel URL"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={brandTwitter}
                onChange={(e) => setBrandTwitter(e.target.value)}
                placeholder="X / Twitter @handle"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <input
                value={brandLinkedin}
                onChange={(e) => setBrandLinkedin(e.target.value)}
                placeholder="LinkedIn company URL"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <CheckCircle2 className="h-4 w-4" /> Save Brand Profile
              </button>
            </div>
          </form>

          {/* Inline Change Password Form */}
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

      {/* SECURITY & 2FA (IN-PAGE) */}
      {tab === "security" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-500" /> Security &amp; Two-Factor Authentication
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Protect your brand workspace, escrow deposits, and campaign payouts.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: "2fa",
                  icon: Smartphone,
                  title: "Two-Factor Authentication (2FA)",
                  desc: "Require a verification code on new device logins and high-value escrow releases.",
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
                  desc: `Send instant security alerts to ${ownerEmail} whenever your account signs in.`,
                  enabled: loginAlertsEnabled,
                  toggle: () => setLoginAlertsEnabled((v) => !v),
                },
                {
                  id: "payout-lock",
                  icon: Lock,
                  title: "Escrow Payout Confirmation Lock",
                  desc: "Require explicit brand confirmation before Admin can release creator payouts.",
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
                  Signed in as <strong className="text-[var(--fg)]">{ownerEmail}</strong> · Role: BRAND
                </p>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                ● Active Now
              </span>
            </div>
          </div>
        </div>
      )}

      {/* PAID ADS & CPC WORKSPACE (MERGED FROM ADVERTISER PANEL) */}
      {tab === "ads" && (
        <BusinessAdsWorkspace
          businessName={brandName}
          initialSubTab={adsInitialSubTab}
          onToast={showToast}
          onSwitchToCampaigns={() => setTab("campaigns")}
        />
      )}

      {/* UNIFIED BUSINESS PLANS (BRAND + PAID ADS) */}
      {tab === "plans" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <RolePlansPanel
              category="BRAND"
              ownerEmail={user?.email || "brand@degepe.com"}
              ownerName={user?.displayName}
            />
          </div>
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-[var(--fg)]">
                Paid Ads &amp; Impression Add-on Packs
              </h3>
              <p className="text-xs text-[var(--fg-muted)]">
                Optional monthly banner &amp; impression upgrades to scale your Business Panel ads even faster.
              </p>
            </div>
            <RolePlansPanel
              category="ADVERTISER"
              ownerEmail={user?.email || "brand@degepe.com"}
              ownerName={user?.displayName}
            />
          </div>
        </div>
      )}

      {/* ECOSYSTEM HUB (IN-PAGE) */}
      {tab === "ecosystem" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-xs">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
                <Compass className="h-5 w-5" style={{ color: "var(--accent)" }} /> Degepe Ecosystem Hub
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Explore every connected module across the Degepe creator &amp; brand network right from your workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {[
                { title: "Brands Marketplace", desc: "Public view of all live sponsored campaigns & briefs.", href: "/brands" },
                { title: "Creator Directory", desc: "Discover verified creators across YouTube, Instagram & TikTok.", href: "/creators" },
                { title: "Compare Creators", desc: "Side-by-side follower, engagement & niche comparisons.", href: "/compare" },
                { title: "Agencies Network", desc: "Partner with talent agencies representing verified rosters.", href: "/agencies" },
                { title: "Collaborations", desc: "Browse creator-led joint shoots, podcasts & challenges.", href: "/collaborations" },
                { title: "Advertise & Sponsored", desc: "Boost leaderboard visibility & homepage featured banners.", href: "/advertise" },
                { title: "Creator Battles", desc: "Sponsor viral head-to-head creator battle tournaments.", href: "/battles" },
                { title: "Jobs & Talent Board", desc: "Hire full-time or freelance video editors & strategists.", href: "/jobs" },
                { title: "Community & Events", desc: "Connect with creators in workshops, meetups & awards.", href: "/community" },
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
        </div>
      )}

      {/* DEPOSIT TO ESCROW MODAL */}
      {fundingDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmDeposit}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  Deposit Funds to Escrow
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">{fundingDeal.campaignTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setFundingDeal(null)}
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[var(--bg)] p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Amount Held in Escrow</span>
                <strong className="tabular-nums text-[var(--fg)]">
                  {formatCampaignMoney(fundingDeal.amountCents, fundingDeal.currency)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Platform Fee ({fundingDeal.platformFeePct}%)</span>
                <span className="tabular-nums text-[var(--fg-muted)]">
                  {formatCampaignMoney(fundingDeal.platformFeeCents, fundingDeal.currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-1.5">
                <span className="font-bold text-[var(--fg)]">Creator Payout Upon Approval</span>
                <strong className="tabular-nums text-emerald-600">
                  {formatCampaignMoney(fundingDeal.creatorNetCents, fundingDeal.currency)}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "RAZORPAY_UPI", label: "UPI / Razorpay" },
                    { id: "STRIPE_CARD", label: "Card / Stripe" },
                    { id: "BANK_ESCROW", label: "Bank Wire" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`rounded-xl border py-2 text-[11px] font-bold cursor-pointer ${
                      paymentMethod === m.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Transaction / UTR Reference (optional)
              </label>
              <input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. UTR123456789 or pay_Rzp..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Confirm Escrow Deposit ({formatCampaignMoney(fundingDeal.amountCents, fundingDeal.currency)})
            </button>
          </form>
        </div>
      )}

      {/* DISPUTE MODAL */}
      {disputingDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmDispute}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-[var(--fg)]">
              Raise Escrow Dispute
            </h3>
            <p className="text-xs text-[var(--fg-muted)]">
              Escrow funds remain frozen until Degepe Admin reviews both sides and either releases payout or refunds your brand.
            </p>
            <textarea
              required
              rows={3}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Explain what deliverable requirement was missed..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputingDeal(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Submit Dispute
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT BRAND CAMPAIGN POPUP MODAL */}
      {editingCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  <Pencil className="h-4 w-4" style={{ color: "var(--accent)" }} />
                  Edit Brand Campaign
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Changes update immediately across Brand Panel, /brands, and Creator Dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Banner Image */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Promotion Banner Image (16:9)
              </label>
              <input
                ref={editFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleEditBannerFile(f);
                }}
              />
              {editBannerImage || editBannerUrl.trim() ? (
                <div className="relative aspect-[16/9] max-h-44 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0B1221]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={editBannerImage || editBannerUrl.trim()}
                    alt="Campaign banner preview"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute right-2 top-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => editFileInputRef.current?.click()}
                      className="rounded-lg bg-black/75 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditBannerImage("");
                        setEditBannerUrl("");
                      }}
                      className="rounded-lg bg-rose-600/90 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => editFileInputRef.current?.click()}
                  disabled={editUploadingBanner}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] py-5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                >
                  {editUploadingBanner ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  ) : (
                    <UploadCloud className="h-4 w-4 text-[var(--accent)]" />
                  )}
                  {editUploadingBanner ? "Uploading..." : "Upload new banner image"}
                </button>
              )}
              {editUploadError && (
                <p className="text-[11px] font-semibold text-rose-600">{editUploadError}</p>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => editFileInputRef.current?.click()}
                  disabled={editUploadingBanner}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {editUploadingBanner ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="h-3.5 w-3.5" />
                  )}
                  {editUploadingBanner ? "Uploading..." : "Upload Photo"}
                </button>
                <input
                  value={editBannerUrl}
                  onChange={(e) => {
                    setEditBannerUrl(e.target.value);
                    if (e.target.value.trim()) setEditBannerImage("");
                  }}
                  placeholder="Or paste image URL (https://...)"
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Brand Name</label>
                <input
                  value={editBrandName}
                  onChange={(e) => setEditBrandName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Website</label>
                <input
                  value={editBrandWebsite}
                  onChange={(e) => setEditBrandWebsite(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Category</label>
                <input
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Campaign Title *</label>
                <input
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Platform</label>
                <select
                  value={editPlatform}
                  onChange={(e) => setEditPlatform(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  <option>YouTube</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>X</option>
                  <option>LinkedIn</option>
                  <option>Website</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as "OPEN" | "IN_REVIEW" | "CLOSED")}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_REVIEW">IN_REVIEW</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Currency</label>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                  {(["USD", "INR"] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setEditCurrency(cur)}
                      className={`rounded-lg py-1 text-[11px] font-extrabold cursor-pointer ${
                        editCurrency === cur
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--fg-muted)]"
                      }`}
                    >
                      {cur === "USD" ? "$ USD" : "₹ INR"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Budget ({editCurrency === "INR" ? "₹" : "$"})
                </label>
                <input
                  type="number"
                  min={100}
                  value={editBudget}
                  onChange={(e) => setEditBudget(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-extrabold tabular-nums text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Deadline</label>
                <input
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Spots</label>
                <input
                  type="number"
                  min={1}
                  value={editSpots}
                  onChange={(e) => setEditSpots(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Deliverables
                </label>
                <textarea
                  rows={3}
                  value={editDeliverables}
                  onChange={(e) => setEditDeliverables(e.target.value)}
                  placeholder="List all required videos, reels, stories, links, etc..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] leading-relaxed"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                  Creator Requirements
                </label>
                <textarea
                  rows={3}
                  value={editRequirements}
                  onChange={(e) => setEditRequirements(e.target.value)}
                  placeholder="Minimum followers, niche, engagement rate, region, etc..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Approval Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditApprovalMode("MANUAL")}
                  className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                    editApprovalMode === "MANUAL"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                  }`}
                >
                  Manual Approval
                </button>
                <button
                  type="button"
                  onClick={() => setEditApprovalMode("DIRECT_APPROVED")}
                  className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                    editApprovalMode === "DIRECT_APPROVED"
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                  }`}
                >
                  Direct Approved (Instant)
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">
                Campaign Objective &amp; #ad Guidelines
              </label>
              <textarea
                rows={3}
                value={editObjective}
                onChange={(e) => setEditObjective(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </PanelShell>
  );
}
