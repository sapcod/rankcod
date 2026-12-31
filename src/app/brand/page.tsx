"use client";

import { useState, useMemo, useRef, useEffect, Suspense } from "react";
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
  Eye,
  Copy,
  Download,
  BarChart3,
  Search,
  LayoutGrid,
  List,
  Sparkles,
  Check,
  ArrowRight,
  Layers,
  Store,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PanelShell } from "@/components/panel-shell";
import { PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { RolePlansPanel } from "@/components/role-plans-panel";
import {
  BusinessAdsWorkspace,
  type AdsSubTab,
} from "@/components/business-ads-workspace";
import {
  BrandAnalyticsPanel,
  BrandCampaignPreviewModal,
  BrandCreatorsHub,
  BrandMarketplacePreview,
  exportCsvFile,
  type CreatorHubSubTab,
} from "@/components/brand-panel-modules";
import type { DemoListing } from "@/data/demo-data";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type BrandCampaign,
  type BrandCurrency,
  type BrandDeal,
  type BrandPaymentMethod,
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

type BrandTab =
  | "overview"
  | "campaigns"
  | "applications"
  | "ads"
  | "creators"
  | "marketplace"
  | "orders"
  | "analytics"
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

const DELIVERABLE_TEMPLATES = [
  {
    label: "YouTube Integration",
    platform: "YouTube",
    deliverables: "1x Dedicated 60s YouTube Integration\nPinned comment with tracked URL\n#ad / #sponsored disclosure included",
    requirements: "Verified YouTube creator, active audience in niche, clean content history",
  },
  {
    label: "Instagram Reel Pack",
    platform: "Instagram",
    deliverables: "1x Vertical Instagram Reel (30–60s)\n2x Story Frames with product link sticker\nPaid Partnership tag enabled",
    requirements: "Verified Instagram creator, consistent Reels engagement, original filming",
  },
  {
    label: "X Launch Thread",
    platform: "X",
    deliverables: "1x 5–7 post storytelling launch thread\n1x follow-up quote post after 48 hours\nTracked landing URL in thread",
    requirements: "Active founder/creator audience, transparent #sponsored label",
  },
  {
    label: "LinkedIn Case Study",
    platform: "LinkedIn",
    deliverables: "1x Native LinkedIn carousel or breakdown post\nKey metrics & product takeaway\nCTA link in first comment",
    requirements: "B2B, SaaS, product, or design creator profile with verified ownership",
  },
];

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
    applyToBrandCampaign,
    reviewBrandApplication,
    fundBrandDeal,
    approveBrandDealWork,
    disputeBrandDeal,
  } = useEcosystemStore();
  const { state: demoState } = useDemoStore();
  const { engagement } = useEngagementStore();
  const { platform, setCreatorMedia, addMediaRecord } = usePlatformStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const ownerEmail = user?.email ?? "";
  const profileSlug = ownerEmail
    ? `acct-${normalizeUsername(ownerEmail.replace("@", "-"))}`
    : "user-profile";
  const syncedMedia = platform.creatorMedia[profileSlug];

  const brandMetaKey = ownerEmail
    ? `degepe_brand_profile_v1:${ownerEmail.toLowerCase()}`
    : "";
  const shortlistKey = ownerEmail
    ? `degepe_brand_shortlist_v1:${ownerEmail.toLowerCase()}`
    : "";

  const [tab, setTab] = useState<BrandTab>("overview");
  const [adsInitialSubTab, setAdsInitialSubTab] = useState<AdsSubTab>("campaigns");
  const [creatorHubSubTab, setCreatorHubSubTab] = useState<CreatorHubSubTab>("discover");

  // Profile state (hydrated cleanly from storage — zero fake defaults!)
  const [brandName, setBrandName] = useState("");
  const [brandWebsite, setBrandWebsite] = useState("");
  const [brandTagline, setBrandTagline] = useState("");
  const [brandBio, setBrandBio] = useState("");
  const [brandLocation, setBrandLocation] = useState("");
  const [brandPhone, setBrandPhone] = useState("");
  const [brandContactEmail, setBrandContactEmail] = useState("");
  const [brandCategory, setBrandCategory] = useState("");
  const [brandInstagram, setBrandInstagram] = useState("");
  const [brandYoutube, setBrandYoutube] = useState("");
  const [brandTwitter, setBrandTwitter] = useState("");
  const [brandLinkedin, setBrandLinkedin] = useState("");
  const [brandLogoUrl, setBrandLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoStatus, setLogoStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Security & 2FA state (persisted!)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  const [payoutLockEnabled, setPayoutLockEnabled] = useState(true);
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState<string | null>(null);

  // Shortlist (persisted per account)
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);

  // Create campaign modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [category, setCategory] = useState("");
  const [currency, setCurrency] = useState<BrandCurrency>("USD");
  const [budgetAmount, setBudgetAmount] = useState(1500);
  const [deadlineLabel, setDeadlineLabel] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [requirements, setRequirements] = useState("");
  const [spotsTotal, setSpotsTotal] = useState(5);
  const [approvalMode, setApprovalMode] = useState<"MANUAL" | "DIRECT_APPROVED">("MANUAL");
  const [bannerImage, setBannerImage] = useState("");
  const [bannerUrlInput, setBannerUrlInput] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Campaigns filters & view mode
  const [campQuery, setCampQuery] = useState("");
  const [campPlatform, setCampPlatform] = useState("ALL");
  const [campStatus, setCampStatus] = useState<"ALL" | "OPEN" | "IN_REVIEW" | "CLOSED">("ALL");
  const [campCurrency, setCampCurrency] = useState<"ALL" | BrandCurrency>("ALL");
  const [campView, setCampView] = useState<"grid" | "list">("grid");

  // Applications filters
  const [appFilter, setAppFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "DISAPPROVED">("ALL");
  const [appQuery, setAppQuery] = useState("");
  const [appCampaignFilter, setAppCampaignFilter] = useState("ALL");
  const [noteByApp, setNoteByApp] = useState<Record<string, string>>({});

  // Deal / Escrow filters
  const [dealStatusFilter, setDealStatusFilter] = useState<"ALL" | BrandDeal["status"]>("ALL");

  // Modals
  const [previewCampaign, setPreviewCampaign] = useState<BrandCampaign | null>(null);
  const [fundingDeal, setFundingDeal] = useState<BrandDeal | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<BrandPaymentMethod>("RAZORPAY_UPI");
  const [paymentRef, setPaymentRef] = useState("");
  const [disputingDeal, setDisputingDeal] = useState<BrandDeal | null>(null);
  const [disputeReason, setDisputeReason] = useState("");

  // Edit campaign modal state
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
  const [editSpots, setEditSpots] = useState(5);
  const [editObjective, setEditObjective] = useState("");
  const [editApprovalMode, setEditApprovalMode] = useState<"MANUAL" | "DIRECT_APPROVED">("MANUAL");
  const [editStatus, setEditStatus] = useState<"OPEN" | "IN_REVIEW" | "CLOSED">("OPEN");
  const [editBannerImage, setEditBannerImage] = useState("");
  const [editBannerUrl, setEditBannerUrl] = useState("");
  const [editUploadingBanner, setEditUploadingBanner] = useState(false);
  const [editUploadError, setEditUploadError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  function showToast(msg: string, ok = true) {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4200);
  }

  // Hydrate persisted profile, security prefs, and shortlist on mount/account switch
  useEffect(() => {
    if (!ownerEmail || typeof window === "undefined") return;
    const prefs = readAccountProfilePrefs(ownerEmail);
    let meta: Record<string, unknown> = {};
    try {
      const raw = window.localStorage.getItem(brandMetaKey);
      if (raw) meta = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      meta = {};
    }
    setBrandName(String(meta.brandName || prefs.displayName || user?.displayName || ""));
    setBrandWebsite(String(meta.website || prefs.website || ""));
    setBrandTagline(String(meta.tagline || prefs.headline || ""));
    setBrandBio(String(meta.bio || prefs.bio || ""));
    setBrandLocation(String(meta.location || ""));
    setBrandPhone(String(meta.phone || ""));
    setBrandContactEmail(String(meta.contactEmail || ownerEmail));
    setBrandCategory(String(meta.category || ""));
    setBrandInstagram(String(meta.instagram || ""));
    setBrandYoutube(String(meta.youtube || ""));
    setBrandTwitter(String(meta.twitter || ""));
    setBrandLinkedin(String(meta.linkedin || ""));
    setBrandLogoUrl(String(meta.logoUrl || ""));
    if (prefs.currency === "INR" || prefs.currency === "USD") {
      setCurrency(prefs.currency);
    }
    setTwoFactorEnabled(Boolean(prefs.twoFactorEnabled ?? meta.twoFactorEnabled ?? false));
    setLoginAlertsEnabled(meta.loginAlertsEnabled !== false);
    setPayoutLockEnabled(meta.payoutLockEnabled !== false);
    setPasswordUpdatedAt(prefs.passwordUpdatedAt ?? null);

    try {
      const rawShort = window.localStorage.getItem(shortlistKey);
      setShortlistedIds(rawShort ? (JSON.parse(rawShort) as string[]) : []);
    } catch {
      setShortlistedIds([]);
    }
  }, [ownerEmail, brandMetaKey, shortlistKey, user?.displayName]);

  // Sync deep-link query params inside /brand
  useEffect(() => {
    const qTab = searchParams.get("tab")?.toLowerCase();
    if (!qTab) return;
    if (qTab === "ads" || qTab === "advertiser") {
      setAdsInitialSubTab("campaigns");
      setTab("ads");
    } else if (
      qTab === "placements" ||
      qTab === "packages" ||
      qTab === "fraud"
    ) {
      setAdsInitialSubTab(qTab as AdsSubTab);
      setTab("ads");
    } else if (qTab === "compare") {
      setCreatorHubSubTab("compare");
      setTab("creators");
    } else if (
      qTab === "overview" ||
      qTab === "campaigns" ||
      qTab === "applications" ||
      qTab === "creators" ||
      qTab === "marketplace" ||
      qTab === "orders" ||
      qTab === "analytics" ||
      qTab === "plans" ||
      qTab === "profile" ||
      qTab === "security" ||
      qTab === "ecosystem"
    ) {
      setTab(qTab as BrandTab);
    }
  }, [searchParams]);

  function persistBrandMeta(patch: Record<string, unknown>) {
    if (!brandMetaKey || typeof window === "undefined") return;
    try {
      const existing = window.localStorage.getItem(brandMetaKey);
      const prev = existing ? (JSON.parse(existing) as Record<string, unknown>) : {};
      window.localStorage.setItem(brandMetaKey, JSON.stringify({ ...prev, ...patch }));
    } catch {
      // ignore storage errors
    }
  }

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
      showToast(exists ? "Removed creator from shortlist." : "Saved creator to your shortlist!");
      return next;
    });
  }

  function handleInviteCreator(creator: DemoListing, campaignId: string, note: string) {
    const camp = ecosystem.campaigns.find((c) => c.id === campaignId);
    if (!camp) return;
    applyToBrandCampaign(campaignId, {
      creatorName: creator.displayName,
      creatorEmail: creator.ownerEmail,
      creatorHandle: creator.handle,
      platform: creator.platform,
      pitch: note
        ? `[Brand Invite] ${note}`
        : `[Brand Invite] Invited by ${brandName || user?.displayName || "Brand"} to collaborate on "${camp.title}".`,
      portfolioUrl: creator.publicUrl,
    });
    showToast(`Invitation sent to ${creator.displayName} for "${camp.title}"!`);
  }

  const resolvedAvatarSrc = syncedMedia?.src || brandLogoUrl || undefined;

  const publicCreators = useMemo(
    () =>
      demoState.listings.filter(
        (l) => l.status === "ACTIVE" || l.status === "APPROVED"
      ),
    [demoState.listings]
  );

  const feePct = ecosystem.brandPlatformFeePct ?? 10;
  const brandDeals = ecosystem.brandDeals ?? [];
  const adCampaignsList = ecosystem.adCampaigns ?? [];
  const activeAdsCount = adCampaignsList.filter((c) => c.status === "ACTIVE").length;
  const adCreditsBalance = ecosystem.advertiserCredits ?? 0;
  const totalAdClicks = adCampaignsList.reduce((s, c) => s + c.validClicks, 0);

  const totalUsdBudget = ecosystem.campaigns
    .filter((c) => (c.currency ?? "USD") === "USD")
    .reduce((s, c) => s + c.budgetCents, 0);
  const totalInrBudget = ecosystem.campaigns
    .filter((c) => c.currency === "INR")
    .reduce((s, c) => s + c.budgetCents, 0);

  const pendingFundCount = brandDeals.filter((d) => d.status === "PENDING_FUNDING").length;
  const proofReviewCount = brandDeals.filter((d) => d.status === "WORK_SUBMITTED").length;

  const allApplications = useMemo(
    () =>
      ecosystem.campaigns.flatMap((c) =>
        (c.applications ?? []).map((app) => ({
          ...app,
          campaignTitle: c.title,
          campaignBrand: c.brandName,
          campaignCurrency: c.currency ?? "USD",
          campaignBudgetCents: c.budgetCents,
        }))
      ),
    [ecosystem.campaigns]
  );

  const pendingCount = allApplications.filter((a) => a.status === "PENDING").length;

  const filteredCampaigns = useMemo(() => {
    const q = campQuery.trim().toLowerCase();
    return ecosystem.campaigns.filter((c) => {
      if (campPlatform !== "ALL" && c.platform.toLowerCase() !== campPlatform.toLowerCase()) return false;
      if (campStatus !== "ALL" && c.status !== campStatus) return false;
      if (campCurrency !== "ALL" && (c.currency ?? "USD") !== campCurrency) return false;
      if (q && !`${c.title} ${c.brandName} ${c.category} ${c.platform} ${c.objective}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [ecosystem.campaigns, campQuery, campPlatform, campStatus, campCurrency]);

  const filteredApplications = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    return allApplications.filter((a) => {
      if (appFilter !== "ALL" && a.status !== appFilter) return false;
      if (appCampaignFilter !== "ALL" && a.campaignId !== appCampaignFilter) return false;
      if (q && !`${a.creatorName} ${a.creatorHandle ?? ""} ${a.platform} ${a.campaignTitle} ${a.pitch}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allApplications, appFilter, appCampaignFilter, appQuery]);

  const filteredDeals = useMemo(() => {
    if (dealStatusFilter === "ALL") return brandDeals;
    return brandDeals.filter((d) => d.status === dealStatusFilter);
  }, [brandDeals, dealStatusFilter]);

  // Dynamic Brand Trust & Creator Readiness Checklist (computed from REAL state)
  const trustChecklist = useMemo(
    () => [
      {
        label: "Upload Brand Logo / Profile Photo",
        done: Boolean(resolvedAvatarSrc),
        action: () => setTab("profile"),
      },
      {
        label: "Add Company Name & Tagline",
        done: Boolean(brandName.trim() && brandTagline.trim()),
        action: () => setTab("profile"),
      },
      {
        label: "Verify Website & Business Email",
        done: Boolean(brandWebsite.trim() && brandContactEmail.trim()),
        action: () => setTab("profile"),
      },
      {
        label: "Enable Two-Factor Auth (2FA)",
        done: twoFactorEnabled,
        action: () => setTab("security"),
      },
      {
        label: "Launch First Creator Campaign",
        done: ecosystem.campaigns.length > 0,
        action: () => setShowCreateModal(true),
      },
    ],
    [resolvedAvatarSrc, brandName, brandTagline, brandWebsite, brandContactEmail, twoFactorEnabled, ecosystem.campaigns.length]
  );
  const readinessScore = Math.round(
    (trustChecklist.filter((i) => i.done).length / trustChecklist.length) * 100
  );

  const estimatedFee = Math.round((Math.max(0, budgetAmount) * feePct) / 100);
  const estimatedNet = Math.max(0, budgetAmount - estimatedFee);

  async function uploadImageToServer(file: File, purpose: "AVATAR" | "BANNER" | "LOGO") {
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      throw new Error("Only JPEG, PNG, WebP, or AVIF images are allowed (SVG blocked).");
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image exceeds 5 MB upload limit.");
    }
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", purpose);
    const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.asset?.dataUrl) {
      throw new Error(data?.error || "Image upload failed.");
    }
    return data.asset as {
      dataUrl: string;
      thumbnailDataUrl?: string;
      filename: string;
      originalBytes: number;
      optimizedBytes: number;
      savedPercent: number;
      width: number;
      height: number;
      outputFormat: string;
      orientation: "square" | "horizontal" | "vertical";
    };
  }

  async function handleBannerFile(file: File) {
    setUploadError(null);
    setUploadingBanner(true);
    try {
      const asset = await uploadImageToServer(file, "BANNER");
      setBannerImage(asset.dataUrl);
      setBannerUrlInput("");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Banner upload failed.");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleEditBannerFile(file: File) {
    setEditUploadError(null);
    setEditUploadingBanner(true);
    try {
      const asset = await uploadImageToServer(file, "BANNER");
      setEditBannerImage(asset.dataUrl);
      setEditBannerUrl("");
    } catch (err) {
      setEditUploadError(err instanceof Error ? err.message : "Banner upload failed.");
    } finally {
      setEditUploadingBanner(false);
    }
  }

  async function handleLogoFile(file: File) {
    setLogoStatus(null);
    setUploadingLogo(true);
    try {
      const asset = await uploadImageToServer(file, "AVATAR");
      setBrandLogoUrl(asset.dataUrl);
      // Save directly to platform.creatorMedia so header avatar, SiteHeader & ALL panels update immediately & sync to DB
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
        ownerEmail: ownerEmail || "brand@degepe.com",
        purpose: "AVATAR",
        originalBytes: asset.originalBytes,
        optimizedBytes: asset.optimizedBytes,
        savedPercent: asset.savedPercent,
        width: asset.width,
        height: asset.height,
        outputFormat: asset.outputFormat,
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      });
      persistBrandMeta({ logoUrl: asset.dataUrl });
      setLogoStatus({
        ok: true,
        msg: `Profile photo uploaded & optimized (${asset.savedPercent}% smaller). Synced across your account.`,
      });
      showToast("Profile picture uploaded successfully!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Logo upload failed.";
      setLogoStatus({ ok: false, msg });
      showToast(msg, false);
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  }

  function handleRemoveLogo() {
    setBrandLogoUrl("");
    setCreatorMedia(profileSlug, {
      imageType: "INITIALS",
      updatedAt: new Date().toISOString(),
    });
    persistBrandMeta({ logoUrl: "" });
    setLogoStatus({ ok: true, msg: "Profile picture removed; reverted to initials." });
  }

  function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const chosenBanner = bannerImage || bannerUrlInput.trim() || undefined;
    addCampaign({
      brandName: brandName.trim() || user?.displayName || "Verified Brand",
      brandWebsite: brandWebsite.trim() || undefined,
      brandDescription: brandBio.trim() || undefined,
      bannerImage: chosenBanner,
      currency,
      title: title.trim(),
      objective:
        objective.trim() || "Transparent creator collaboration with mandatory #ad disclosure.",
      platform: platformName,
      category: category.trim() || brandCategory.trim() || platformName,
      budgetCents: Math.max(100, budgetAmount) * 100,
      deadlineLabel: deadlineLabel.trim() || "Open",
      deliverables: deliverables.trim() || undefined,
      requirements: requirements.trim() || undefined,
      spotsTotal: Math.max(1, spotsTotal),
      approvalMode,
    });
    setTitle("");
    setObjective("");
    setDeliverables("");
    setRequirements("");
    setDeadlineLabel("");
    setBannerImage("");
    setBannerUrlInput("");
    setShowCreateModal(false);
    setTab("campaigns");
    showToast(
      approvalMode === "DIRECT_APPROVED"
        ? `Direct-approved campaign published in ${currency}!`
        : `Campaign published in ${currency}! Review creators inside Applications.`
    );
  }

  function handleDuplicateCampaign(c: BrandCampaign) {
    addCampaign({
      brandName: c.brandName,
      brandWebsite: c.brandWebsite,
      brandDescription: c.brandDescription,
      bannerImage: c.bannerImage,
      currency: c.currency ?? "USD",
      title: `${c.title} (Copy)`,
      objective: c.objective,
      platform: c.platform,
      category: c.category,
      budgetCents: c.budgetCents,
      deadlineLabel: c.deadlineLabel,
      deliverables: c.deliverables,
      requirements: c.requirements,
      spotsTotal: c.spotsTotal ?? 5,
      approvalMode: c.approvalMode ?? "MANUAL",
    });
    showToast(`Duplicated "${c.title}"!`);
  }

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
    setEditSpots(c.spotsTotal ?? 5);
    setEditObjective(c.objective);
    setEditApprovalMode(c.approvalMode ?? "MANUAL");
    setEditStatus(c.status);
    setEditBannerImage(c.bannerImage ?? "");
    setEditBannerUrl("");
    setEditUploadError(null);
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
    showToast(`Campaign "${editTitle.trim()}" updated!`);
    setEditingCampaign(null);
  }

  function handleDecision(
    campaignId: string,
    applicationId: string,
    decision: "APPROVED" | "DISAPPROVED"
  ) {
    reviewBrandApplication(campaignId, applicationId, decision, noteByApp[applicationId]);
    showToast(
      decision === "APPROVED"
        ? "Creator approved & Escrow deal created inside Escrow & Payments!"
        : "Creator application declined with note."
    );
  }

  function handleConfirmDeposit(e: React.FormEvent) {
    e.preventDefault();
    if (!fundingDeal) return;
    fundBrandDeal(fundingDeal.id, paymentMethod, paymentRef);
    showToast(
      `Deposited ${formatCampaignMoney(fundingDeal.amountCents, fundingDeal.currency)} safely into Escrow.`
    );
    setFundingDeal(null);
    setPaymentRef("");
  }

  function handleConfirmDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!disputingDeal) return;
    disputeBrandDeal(disputingDeal.id, disputeReason);
    showToast(`Dispute submitted for ${disputingDeal.id}. Admin will review.`);
    setDisputingDeal(null);
    setDisputeReason("");
  }

  function handleSaveBrandProfile(e: React.FormEvent) {
    e.preventDefault();
    if (ownerEmail) {
      saveAccountProfilePrefs(ownerEmail, {
        displayName: brandName.trim() || user?.displayName || "Business Partner",
        headline: brandTagline.trim(),
        bio: brandBio.trim(),
        website: brandWebsite.trim(),
        currency,
      });
    }
    persistBrandMeta({
      brandName: brandName.trim(),
      website: brandWebsite.trim(),
      tagline: brandTagline.trim(),
      bio: brandBio.trim(),
      location: brandLocation.trim(),
      phone: brandPhone.trim(),
      contactEmail: brandContactEmail.trim(),
      category: brandCategory.trim(),
      instagram: brandInstagram.trim(),
      youtube: brandYoutube.trim(),
      twitter: brandTwitter.trim(),
      linkedin: brandLinkedin.trim(),
      logoUrl: brandLogoUrl,
    });
    showToast("Brand profile saved and synced!");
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

  function toggleSecuritySetting(key: "2fa" | "alerts" | "payoutLock") {
    if (key === "2fa") {
      const next = !twoFactorEnabled;
      setTwoFactorEnabled(next);
      if (ownerEmail) saveAccountProfilePrefs(ownerEmail, { twoFactorEnabled: next });
      persistBrandMeta({ twoFactorEnabled: next });
      showToast(`Two-Factor Authentication ${next ? "enabled" : "disabled"}.`);
    } else if (key === "alerts") {
      const next = !loginAlertsEnabled;
      setLoginAlertsEnabled(next);
      persistBrandMeta({ loginAlertsEnabled: next });
      showToast(`Login email alerts ${next ? "enabled" : "disabled"}.`);
    } else {
      const next = !payoutLockEnabled;
      setPayoutLockEnabled(next);
      persistBrandMeta({ payoutLockEnabled: next });
      showToast(`Escrow payout lock ${next ? "enabled" : "disabled"}.`);
    }
  }

  function getCampaignSpent(campaignId: string) {
    return brandDeals
      .filter((d) => d.campaignId === campaignId && d.status !== "REFUNDED")
      .reduce((s, d) => s + d.amountCents, 0);
  }

  const pageMeta: Record<BrandTab, { title: string; subtitle: string }> = {
    overview: {
      title: "Business Control Center",
      subtitle:
        "Enterprise workspace for brands & creators — launch briefs, manage escrow payouts, run CPC ads, and compare verified creators without leaving your panel.",
    },
    campaigns: {
      title: "Creator Campaigns",
      subtitle: "Create, edit, duplicate, preview, and manage sponsored briefs with transparent net creator payouts.",
    },
    applications: {
      title: "Creator Applications",
      subtitle: "Review creator pitches, approve deals into Escrow, and share direct feedback.",
    },
    ads: {
      title: "Paid Ads & CPC Engine",
      subtitle: "Launch display banners, featured CPC cards, and sponsored leaderboard slots with fraud protection.",
    },
    creators: {
      title: "Creators & Compare",
      subtitle: "Discover verified creators, manage your shortlist, compare side by side, and send direct invitations.",
    },
    marketplace: {
      title: "Live Marketplace View",
      subtitle: "Preview how your campaigns, budgets, and creator net payouts appear in the marketplace — right inside your panel.",
    },
    orders: {
      title: "Escrow & Payments",
      subtitle: "Milestone-protected brand ↔ creator deals with transparent commission breakdowns and CSV ledger export.",
    },
    analytics: {
      title: "Analytics & ROI",
      subtitle: "Real-time funnel, escrow volume, and paid ad performance computed strictly from live data.",
    },
    plans: {
      title: "Business Plans",
      subtitle: "Upgrade campaign limits, team features, and ad credit packs from one workspace.",
    },
    profile: {
      title: "Profile & Password",
      subtitle: "Manage your brand identity, upload your profile picture, and update your login password.",
    },
    security: {
      title: "Security & 2FA",
      subtitle: "Protect escrow deposits, payout releases, and active business sessions.",
    },
    ecosystem: {
      title: "Ecosystem Hub",
      subtitle: "Navigate every connected module inside your Business Control Center.",
    },
  };

  return (
    <PanelShell<BrandTab>
      roleLabel="Business"
      title={pageMeta[tab].title}
      subtitle={pageMeta[tab].subtitle}
      activeTab={tab}
      onTabChange={setTab}
      onProfileClick={() => setTab("profile")}
      onSecurityClick={() => setTab("security")}
      onSearchSubmit={(q) => {
        setCampQuery(q);
        setTab("campaigns");
      }}
      searchPlaceholder="Search campaigns, creators, or briefs..."
      avatarSrc={resolvedAvatarSrc}
      navItems={[
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "campaigns", label: "Creator Campaigns", icon: Briefcase, badge: ecosystem.campaigns.length || undefined },
        {
          id: "applications",
          label: "Applications",
          icon: Inbox,
          badge: pendingCount > 0 ? `${pendingCount}!` : allApplications.length || undefined,
        },
        {
          id: "ads",
          label: "Paid Ads & CPC",
          icon: Megaphone,
          badge: activeAdsCount > 0 ? `${activeAdsCount} live` : adCampaignsList.length || undefined,
        },
        { id: "creators", label: "Creators & Compare", icon: Users, badge: publicCreators.length || undefined },
        { id: "marketplace", label: "Marketplace View", icon: Store },
        {
          id: "orders",
          label: "Escrow & Payments",
          icon: ShoppingBag,
          badge: pendingFundCount + proofReviewCount > 0 ? `${pendingFundCount + proofReviewCount}!` : brandDeals.length || undefined,
        },
        { id: "analytics", label: "Analytics & ROI", icon: BarChart3 },
        { id: "plans", label: "Business Plans", icon: Zap },
        { id: "ecosystem", label: "Ecosystem Hub", icon: Compass },
      ]}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#0f31d1] cursor-pointer transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> New Campaign
          </button>
          <button
            type="button"
            onClick={() => {
              setAdsInitialSubTab("campaigns");
              setTab("ads");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#047857] cursor-pointer transition-colors"
          >
            <Megaphone className="h-3.5 w-3.5" /> Run Paid Ad
          </button>
          <button
            type="button"
            onClick={() => setTab("marketplace")}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold cursor-pointer transition-colors ${
              tab === "marketplace"
                ? "border-[#143df5] bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff]"
                : "border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg)] hover:border-[#143df5]/50"
            }`}
          >
            <Globe className="h-3.5 w-3.5" /> Live Briefs
          </button>
          <button
            type="button"
            onClick={() => {
              setAdsInitialSubTab("placements");
              setTab("ads");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[#143df5]/50 cursor-pointer transition-colors"
          >
            <MousePointerClick className="h-3.5 w-3.5" /> Ad Formats
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatorHubSubTab("compare");
              setTab("creators");
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold cursor-pointer transition-colors ${
              tab === "creators" && creatorHubSubTab === "compare"
                ? "border-[#143df5] bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff]"
                : "border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg)] hover:border-[#143df5]/50"
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" /> Compare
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

      {/* KPI STRIP — Shown on Overview */}
      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
            <PanelKpiCard
              label="Creator campaigns"
              value={ecosystem.campaigns.length}
              icon={Briefcase}
              iconTone="blue"
              statusDot={pendingCount > 0 ? "#f59e0b" : "#10b981"}
              statusLabel={pendingCount > 0 ? `${pendingCount} pending` : "Up to date"}
              onClick={() => setTab("campaigns")}
            />
            <PanelKpiCard
              label="Paid ads & CPC"
              value={adCampaignsList.length}
              icon={Megaphone}
              iconTone="violet"
              sub={`${adCreditsBalance.toLocaleString()} credits · ${totalAdClicks.toLocaleString()} clicks`}
              statusDot={activeAdsCount > 0 ? "#10b981" : "#94a3b8"}
              statusLabel={activeAdsCount > 0 ? `${activeAdsCount} live` : "Ready"}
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
              sub={totalInrBudget > 0 ? `+ ${formatCampaignMoney(totalInrBudget, "INR")}` : "Real campaign budgets"}
              onClick={() => setTab("analytics")}
            />
            <PanelKpiCard
              label="Escrow deals"
              value={brandDeals.length}
              icon={ShieldCheck}
              iconTone="amber"
              statusDot={pendingFundCount + proofReviewCount > 0 ? "#f59e0b" : "#10b981"}
              statusLabel={
                pendingFundCount + proofReviewCount > 0
                  ? `${pendingFundCount + proofReviewCount} action`
                  : "Protected"
              }
              onClick={() => setTab("orders")}
            />
          </div>

          {/* Executive Welcome / Dual Brand & Creator Value Strip */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Active Campaigns Snapshot */}
            <div className="xl:col-span-7 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                    Active Creator Briefs
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">
                    Real-time funding utilization and creator application status.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#e9efff] dark:bg-[#143df5]/20 px-3 text-[11px] font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("campaigns")}
                    className="text-xs font-bold text-slate-500 hover:text-[#143df5] cursor-pointer"
                  >
                    View all →
                  </button>
                </div>
              </div>

              {ecosystem.campaigns.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-8 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]">
                    <Briefcase className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-[var(--fg)]">
                      No brand campaigns yet
                    </p>
                    <p className="mx-auto max-w-md text-xs text-[var(--fg-muted)]">
                      Launch your first transparent brief with deliverables, net creator payout breakdown, and escrow protection.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-4 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Launch First Campaign
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("creators")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5" /> Browse Creators
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {ecosystem.campaigns.slice(0, 4).map((c) => {
                    const spent = getCampaignSpent(c.id);
                    const pctUsed =
                      c.budgetCents > 0
                        ? Math.min(100, Math.round((spent / c.budgetCents) * 100))
                        : 0;
                    const approvedApps = (c.applications ?? []).filter(
                      (a) => a.status === "APPROVED"
                    ).length;
                    return (
                      <div
                        key={c.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3.5 hover:border-[#143df5]/40 transition-colors"
                      >
                        <div className="h-14 w-full sm:w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#0f172a] to-[#1e293b] flex items-center justify-center">
                          {c.bannerImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.bannerImage} alt={c.title} className="h-full w-full object-cover" />
                          ) : (
                            <PlatformIcon platform={c.platform} sizePx={22} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-extrabold text-slate-900 dark:text-[var(--fg)] truncate">
                              {c.title}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                c.status === "OPEN"
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : c.status === "IN_REVIEW"
                                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    : "bg-slate-500/15 text-slate-600 dark:text-slate-300"
                              }`}
                            >
                              {c.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                              <div
                                className="h-full rounded-full bg-[#143df5] transition-all"
                                style={{ width: `${pctUsed}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-500 tabular-nums shrink-0">
                              {pctUsed}% funded
                            </span>
                          </div>
                          <p className="text-[10.5px] text-[var(--fg-muted)]">
                            {approvedApps}/{c.spotsTotal ?? 5} creators approved · Due {c.deadlineLabel}
                          </p>
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] tabular-nums">
                            {formatCampaignMoney(c.budgetCents, c.currency ?? "USD")}
                          </p>
                          <button
                            type="button"
                            onClick={() => setPreviewCampaign(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-white dark:bg-[var(--surface)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Brand Readiness Score + Real Budget Split */}
            <div className="xl:col-span-5 space-y-4">
              <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                      <BadgeCheck className="h-4 w-4 text-emerald-500" /> Brand Trust &amp; Readiness
                    </h2>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      Complete profiles attract higher-quality verified creators.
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
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] px-3 py-2 text-left text-xs hover:border-[#143df5]/40 cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full ${
                            item.done
                              ? "bg-emerald-500 text-white"
                              : "border border-slate-300 dark:border-[var(--border)]"
                          }`}
                        >
                          {item.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                        </span>
                        <span
                          className={`truncate font-semibold ${
                            item.done
                              ? "text-[var(--fg-muted)] line-through"
                              : "text-[var(--fg)]"
                          }`}
                        >
                          {item.label}
                        </span>
                      </span>
                      {!item.done && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#143df5]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <PanelDonutChart
                title="Live workflow split"
                subtitle="Real counts across briefs, apps, escrow & ads."
                centerValue={String(
                  ecosystem.campaigns.length + brandDeals.length + adCampaignsList.length
                )}
                centerLabel="Total Items"
                segments={
                  ecosystem.campaigns.length === 0 &&
                  pendingCount === 0 &&
                  brandDeals.length === 0 &&
                  adCampaignsList.length === 0
                    ? [{ label: "No active items yet", value: 1, color: "#e2e8f0", displayValue: "0" }]
                    : [
                        {
                          label: "Campaigns",
                          value: ecosystem.campaigns.length,
                          color: "#143df5",
                          displayValue: `${ecosystem.campaigns.length}`,
                        },
                        {
                          label: "Pending Apps",
                          value: pendingCount,
                          color: "#8b5cf6",
                          displayValue: `${pendingCount}`,
                        },
                        {
                          label: "Escrow Deals",
                          value: brandDeals.length,
                          color: "#10b981",
                          displayValue: `${brandDeals.length}`,
                        },
                        {
                          label: "Paid Ads",
                          value: adCampaignsList.length,
                          color: "#f59e0b",
                          displayValue: `${adCampaignsList.length}`,
                        },
                      ]
                }
              />
            </div>
          </div>

          {/* Action Queue + Creator-Friendly Spotlight */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#143df5]" /> Priority Action Queue
              </h2>
              <div className="space-y-2 text-xs">
                {[
                  {
                    label: "Pending Creator Applications",
                    count: pendingCount,
                    tone: pendingCount > 0 ? "amber" : "slate",
                    cta: "Review",
                    onClick: () => setTab("applications"),
                  },
                  {
                    label: "Escrow Deposits Needed",
                    count: pendingFundCount,
                    tone: pendingFundCount > 0 ? "blue" : "slate",
                    cta: "Fund",
                    onClick: () => {
                      setDealStatusFilter("PENDING_FUNDING");
                      setTab("orders");
                    },
                  },
                  {
                    label: "Proofs Awaiting Approval",
                    count: proofReviewCount,
                    tone: proofReviewCount > 0 ? "emerald" : "slate",
                    cta: "Verify",
                    onClick: () => {
                      setDealStatusFilter("WORK_SUBMITTED");
                      setTab("orders");
                    },
                  },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={q.onClick}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3 text-left hover:border-[#143df5]/40 cursor-pointer"
                  >
                    <div>
                      <p className="font-bold text-[var(--fg)]">{q.label}</p>
                      <p className="text-[11px] text-[var(--fg-muted)] tabular-nums">
                        {q.count} item{q.count === 1 ? "" : "s"} waiting
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[var(--surface)] border border-[var(--border)] px-2.5 py-1 text-[11px] font-bold text-[#143df5]">
                      {q.cta} →
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--fg)]">
                    Verified Creators Ready for Collaboration
                  </h2>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Shortlist, compare side by side, or invite creators straight inside your panel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCreatorHubSubTab("discover");
                    setTab("creators");
                  }}
                  className="text-xs font-bold text-[#143df5] hover:underline cursor-pointer shrink-0"
                >
                  Open Hub →
                </button>
              </div>
              {publicCreators.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] p-6 text-center text-xs text-[var(--fg-muted)]">
                  No verified creator listings found yet. As creators join and verify ownership, they will appear here automatically.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {publicCreators.slice(0, 3).map((cr) => (
                    <div
                      key={cr.id}
                      className="flex flex-col gap-2.5 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CreatorAvatar
                          name={cr.displayName}
                          initials={cr.initials}
                          src={platform.creatorMedia[cr.slug]?.src}
                          imageType={platform.creatorMedia[cr.slug]?.imageType ?? "INITIALS"}
                          accentGradient={cr.accentColor}
                          sizePx={40}
                          roundedClass="rounded-xl"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-extrabold text-[var(--fg)] flex items-center gap-1">
                            {cr.displayName}
                            {cr.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                          </p>
                          <p className="truncate text-[10.5px] text-[var(--fg-muted)]">
                            {cr.handle} · {cr.platform}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleShortlist(cr.id)}
                          className="flex-1 rounded-lg border border-[var(--border)] bg-white dark:bg-[var(--surface)] py-1 text-[10.5px] font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                        >
                          {shortlistedIds.includes(cr.id) ? "Saved" : "Shortlist"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCreatorHubSubTab("compare");
                            setTab("creators");
                          }}
                          className="flex-1 rounded-lg bg-[#e9efff] dark:bg-[#143df5]/20 py-1 text-[10.5px] font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
                        >
                          Compare
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* CREATOR CAMPAIGNS TAB */}
      {tab === "campaigns" && (
        <div className="space-y-4">
          {/* Toolbar: Search, Filters, View Switch, Export, Create */}
          <div className="flex flex-col gap-3 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={campQuery}
                  onChange={(e) => setCampQuery(e.target.value)}
                  placeholder="Search campaigns..."
                  className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)]"
                />
              </div>
              <select
                value={campPlatform}
                onChange={(e) => setCampPlatform(e.target.value)}
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
              >
                <option value="ALL">All Platforms</option>
                <option value="YouTube">YouTube</option>
                <option value="Instagram">Instagram</option>
                <option value="TikTok">TikTok</option>
                <option value="X">X</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Website">Website</option>
              </select>
              <select
                value={campStatus}
                onChange={(e) => setCampStatus(e.target.value as "ALL" | "OPEN" | "IN_REVIEW" | "CLOSED")}
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">OPEN</option>
                <option value="IN_REVIEW">IN_REVIEW</option>
                <option value="CLOSED">CLOSED</option>
              </select>
              <select
                value={campCurrency}
                onChange={(e) => setCampCurrency(e.target.value as "ALL" | BrandCurrency)}
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
              >
                <option value="ALL">USD &amp; INR</option>
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-0.5">
                <button
                  type="button"
                  onClick={() => setCampView("grid")}
                  aria-label="Grid view"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                    campView === "grid" ? "bg-white dark:bg-[var(--surface)] text-[#143df5] shadow-xs" : "text-slate-400"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCampView("list")}
                  aria-label="List view"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                    campView === "list" ? "bg-white dark:bg-[var(--surface)] text-[#143df5] shadow-xs" : "text-slate-400"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  exportCsvFile(
                    "brand-campaigns.csv",
                    ["ID", "Title", "Brand", "Platform", "Category", "Currency", "Budget", "Status", "Approval Mode", "Deadline", "Applications"],
                    ecosystem.campaigns.map((c) => [
                      c.id,
                      c.title,
                      c.brandName,
                      c.platform,
                      c.category,
                      c.currency ?? "USD",
                      (c.budgetCents / 100).toFixed(2),
                      c.status,
                      c.approvalMode ?? "MANUAL",
                      c.deadlineLabel,
                      (c.applications ?? []).length,
                    ])
                  );
                  showToast("Exported campaigns CSV!");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-4 text-xs font-bold text-white hover:bg-[#0f31d1] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Create Campaign
              </button>
            </div>
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]">
                <Briefcase className="h-6 w-6" />
              </div>
              <p className="text-sm font-extrabold text-[var(--fg)]">
                {ecosystem.campaigns.length === 0
                  ? "No campaigns created yet"
                  : "No campaigns match your filters"}
              </p>
              <p className="mx-auto max-w-md text-xs text-[var(--fg-muted)]">
                Create your first sponsored creator brief using ready-made templates for YouTube, Instagram, X, or LinkedIn.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#143df5] px-5 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]"
              >
                <Plus className="h-4 w-4" /> Create First Campaign
              </button>
            </div>
          ) : campView === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCampaigns.map((c) => {
                const apps = c.applications ?? [];
                const cPending = apps.filter((a) => a.status === "PENDING").length;
                const cApproved = apps.filter((a) => a.status === "APPROVED").length;
                const isDirect = c.approvalMode === "DIRECT_APPROVED";
                const spent = getCampaignSpent(c.id);
                const remaining = Math.max(0, c.budgetCents - spent);
                const pctLeft = c.budgetCents > 0 ? Math.round((remaining / c.budgetCents) * 100) : 0;
                const netPayout = Math.round((c.budgetCents * (100 - feePct)) / 100);

                return (
                  <div
                    key={c.id}
                    className="overflow-hidden rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] flex flex-col shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/45 transition-all"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e1b4b]">
                      {c.bannerImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.bannerImage} alt={c.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-white/75">
                          <PlatformIcon platform={c.platform} sizePx={28} />
                          <span className="text-[11px] font-bold">{c.category || c.platform}</span>
                        </div>
                      )}
                      <span
                        className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-xs ${
                          c.status === "OPEN"
                            ? "bg-emerald-600/90 text-white"
                            : c.status === "IN_REVIEW"
                              ? "bg-amber-500/90 text-white"
                              : "bg-slate-800/90 text-white"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    <div className="p-4 space-y-3 flex-1 flex flex-col min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <PlatformIcon platform={c.platform} sizePx={18} className="shrink-0" />
                          <span className="truncate text-xs font-extrabold text-[var(--fg)]">
                            {c.brandName}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#e9efff] dark:bg-[#143df5]/20 px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-[#143df5] dark:text-[#86a8ff]">
                          {formatCampaignMoney(c.budgetCents, c.currency ?? "USD")}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        {isDirect ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <Zap className="h-2.5 w-2.5" /> Direct Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            <ShieldCheck className="h-2.5 w-2.5" /> Manual Review
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--fg-muted)]">
                          <CalendarDays className="h-3 w-3" /> Due {c.deadlineLabel}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-[var(--fg)] leading-snug line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="text-xs text-[var(--fg-muted)] mt-1 line-clamp-2">
                          {c.objective}
                        </p>
                      </div>

                      <div className="mt-auto space-y-2.5 pt-1">
                        <div className="flex items-center justify-between rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] px-2.5 py-1.5 text-[10.5px]">
                          <span className="font-semibold text-[var(--fg-muted)]">Creator Net ({100 - feePct}%)</span>
                          <strong className="font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {formatCampaignMoney(netPayout, c.currency ?? "USD")}
                          </strong>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[10.5px] text-[var(--fg-muted)]">
                            <span>Remaining</span>
                            <span className="font-extrabold tabular-nums text-[var(--fg)]">
                              {formatCampaignMoney(remaining, c.currency ?? "USD")} ({pctLeft}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6ebf5] dark:bg-[var(--surface-muted)]">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${pctLeft}%`,
                                backgroundColor: pctLeft > 40 ? "#10b981" : pctLeft > 15 ? "#f59e0b" : "#f43f5e",
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#edf1f9] dark:border-[var(--border)] pt-2 text-[10.5px] text-[var(--fg-muted)]">
                          <span>Pending: <strong className="text-amber-600">{cPending}</strong></span>
                          <span>Approved: <strong className="text-emerald-600">{cApproved}/{c.spotsTotal ?? 5}</strong></span>
                        </div>

                        <div className="grid grid-cols-5 gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit campaign"
                            className="col-span-2 inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#e9efff] dark:bg-[#143df5]/20 text-[11px] font-bold text-[#143df5] dark:text-[#86a8ff] cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewCampaign(c)}
                            title="Preview as Creator"
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateCampaign(c)}
                            title="Duplicate campaign"
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteBrandCampaign(c.id);
                              showToast("Campaign deleted.");
                            }}
                            title="Delete campaign"
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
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
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)]">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-[#edf1f9] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] text-[10.5px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  <tr>
                    <th className="p-3.5">Campaign</th>
                    <th className="p-3.5">Platform</th>
                    <th className="p-3.5">Budget</th>
                    <th className="p-3.5">Mode</th>
                    <th className="p-3.5">Apps</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f9] dark:divide-[var(--border)]">
                  {filteredCampaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-[#f9fbff] dark:hover:bg-[var(--bg)]/50">
                      <td className="p-3.5">
                        <p className="font-extrabold text-[var(--fg)]">{c.title}</p>
                        <p className="text-[11px] text-[var(--fg-muted)]">Due {c.deadlineLabel}</p>
                      </td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
                          <PlatformIcon platform={c.platform} sizePx={15} /> {c.platform}
                        </span>
                      </td>
                      <td className="p-3.5 font-extrabold tabular-nums text-[var(--fg)]">
                        {formatCampaignMoney(c.budgetCents, c.currency ?? "USD")}
                      </td>
                      <td className="p-3.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                        {c.approvalMode === "DIRECT_APPROVED" ? "Direct" : "Manual"}
                      </td>
                      <td className="p-3.5 tabular-nums font-bold text-[var(--fg)]">
                        {(c.applications ?? []).length}
                      </td>
                      <td className="p-3.5">
                        <span className="rounded-full bg-[#f4f6fc] dark:bg-[var(--bg)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg)]">
                          {c.status}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => setPreviewCampaign(c)} className="rounded-lg border border-[var(--border)] p-1.5 cursor-pointer" title="Preview">
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => openEditModal(c)} className="rounded-lg border border-[var(--border)] p-1.5 cursor-pointer" title="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => handleDuplicateCampaign(c)} className="rounded-lg border border-[var(--border)] p-1.5 cursor-pointer" title="Duplicate">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => deleteBrandCampaign(c.id)} className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 cursor-pointer" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* APPLICATIONS INBOX */}
      {tab === "applications" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "PENDING", "APPROVED", "DISAPPROVED"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setAppFilter(f)}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                    appFilter === f
                      ? "bg-[#143df5] text-white"
                      : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={appQuery}
                  onChange={(e) => setAppQuery(e.target.value)}
                  placeholder="Search creators or pitches..."
                  className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)]"
                />
              </div>
              {ecosystem.campaigns.length > 0 && (
                <select
                  value={appCampaignFilter}
                  onChange={(e) => setAppCampaignFilter(e.target.value)}
                  className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
                >
                  <option value="ALL">All Campaigns</option>
                  {ecosystem.campaigns.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => {
                  exportCsvFile(
                    "creator-applications.csv",
                    ["ID", "Creator", "Handle", "Platform", "Campaign", "Status", "Pitch", "Note"],
                    allApplications.map((a) => [
                      a.id,
                      a.creatorName,
                      a.creatorHandle ?? "",
                      a.platform,
                      a.campaignTitle,
                      a.status,
                      a.pitch,
                      a.brandNote ?? "",
                    ])
                  );
                  showToast("Exported applications CSV!");
                }}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2.5">
              <Inbox className="mx-auto h-7 w-7 text-slate-400" />
              <p className="text-sm font-extrabold text-[var(--fg)]">No creator applications yet</p>
              <p className="text-xs text-[var(--fg-muted)]">
                Invite verified creators directly from the{" "}
                <button
                  type="button"
                  onClick={() => setTab("creators")}
                  className="font-bold text-[#143df5] hover:underline cursor-pointer"
                >
                  Creators &amp; Compare
                </button>{" "}
                hub or publish a new brief.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApplications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-[var(--fg)]">{app.creatorName}</span>
                        {app.creatorHandle && <span className="text-xs text-[var(--fg-muted)]">{app.creatorHandle}</span>}
                        <span className="rounded-md bg-[var(--bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                          {app.platform}
                          {app.followersCount ? ` · ${app.followersCount}` : ""}
                        </span>
                        <span className="rounded-md bg-[#e9efff] dark:bg-[#143df5]/20 px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-[#143df5] dark:text-[#86a8ff]">
                          {formatCampaignMoney(app.campaignBudgetCents, app.campaignCurrency)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        Brief: <strong className="text-[var(--fg)]">{app.campaignTitle}</strong>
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

                  <p className="rounded-2xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-3.5 text-xs text-[var(--fg)] leading-relaxed">
                    {app.pitch}
                  </p>

                  {app.portfolioUrl && (
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#143df5] hover:underline"
                    >
                      View Creator Portfolio <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#edf1f9] dark:border-[var(--border)]">
                    <input
                      value={noteByApp[app.id] ?? app.brandNote ?? ""}
                      onChange={(e) => setNoteByApp((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      placeholder="Optional feedback note to creator..."
                      className="flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleDecision(app.campaignId, app.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Create Escrow
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(app.campaignId, app.id, "DISAPPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PAID ADS & CPC */}
      {tab === "ads" && (
        <BusinessAdsWorkspace
          businessName={brandName || user?.displayName || "Business Partner"}
          initialSubTab={adsInitialSubTab}
          onToast={(m) => showToast(m)}
          onSwitchToCampaigns={() => setTab("campaigns")}
        />
      )}

      {/* CREATORS & SIDE-BY-SIDE COMPARE (IN-PANEL) */}
      {tab === "creators" && (
        <BrandCreatorsHub
          creators={publicCreators}
          creatorMedia={platform.creatorMedia}
          listingVotes={engagement.listingVotes}
          campaigns={ecosystem.campaigns}
          shortlistedIds={shortlistedIds}
          initialSubTab={creatorHubSubTab}
          onToggleShortlist={handleToggleShortlist}
          onInviteCreator={handleInviteCreator}
          onToast={(m) => showToast(m)}
        />
      )}

      {/* LIVE MARKETPLACE PREVIEW (IN-PANEL) */}
      {tab === "marketplace" && (
        <BrandMarketplacePreview
          campaigns={ecosystem.campaigns}
          brandDeals={brandDeals}
          feePct={feePct}
          onCreateCampaign={() => setShowCreateModal(true)}
          onPreviewCampaign={(c) => setPreviewCampaign(c)}
          onEditCampaign={(c) => openEditModal(c)}
        />
      )}

      {/* ESCROW & PAYMENTS */}
      {tab === "orders" && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-emerald-500" />
                Protected Brand ↔ Creator Escrow Lifecycle
              </p>
              <button
                type="button"
                onClick={() => {
                  exportCsvFile(
                    "brand-escrow-ledger.csv",
                    ["Deal ID", "Campaign", "Creator", "Platform", "Currency", "Total", "Fee %", "Fee", "Creator Net", "Status", "Reference"],
                    brandDeals.map((d) => [
                      d.id,
                      d.campaignTitle,
                      d.creatorName,
                      d.platform,
                      d.currency,
                      (d.amountCents / 100).toFixed(2),
                      d.platformFeePct,
                      (d.platformFeeCents / 100).toFixed(2),
                      (d.creatorNetCents / 100).toFixed(2),
                      d.status,
                      d.paymentReference ?? "",
                    ])
                  );
                  showToast("Exported Escrow Ledger CSV!");
                }}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-bold text-[var(--fg)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export Ledger
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
              {[
                { step: "1. Approve Creator", desc: "Escrow deal created automatically on approval." },
                { step: "2. Fund Escrow", desc: "Deposit securely via UPI, Card, or Bank Wire." },
                { step: "3. Verify Proof", desc: "Review live promotion URL before approving payout." },
                { step: `4. Settlement (−${feePct}%)`, desc: "Admin verifies & releases net payout to creator." },
              ].map((item) => (
                <div key={item.step} className="rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3">
                  <p className="font-extrabold text-[var(--fg)]">{item.step}</p>
                  <p className="text-[var(--fg-muted)] mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "PENDING_FUNDING", "FUNDED_IN_ESCROW", "WORK_SUBMITTED", "APPROVED_PAYOUT_PENDING", "RELEASED_TO_CREATOR", "DISPUTED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setDealStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-[10.5px] font-bold cursor-pointer ${
                  dealStatusFilter === st
                    ? "bg-[#143df5] text-white"
                    : "border border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                }`}
              >
                {st === "ALL" ? "All Deals" : DEAL_STATUS_META[st].label}
              </button>
            ))}
          </div>

          {filteredDeals.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d7dfef] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-12 text-center space-y-2">
              <ShieldCheck className="mx-auto h-7 w-7 text-slate-400" />
              <p className="text-sm font-extrabold text-[var(--fg)]">No escrow deals yet</p>
              <p className="text-xs text-[var(--fg-muted)]">
                Approve a creator application to automatically open an escrow-protected transaction here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDeals.map((deal) => {
                const meta = DEAL_STATUS_META[deal.status];
                return (
                  <div
                    key={deal.id}
                    className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-[var(--fg-muted)]">{deal.id}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span className="rounded-md bg-[var(--bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                            {deal.platform} · {deal.currency}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[var(--fg)]">{deal.campaignTitle}</h3>
                        <p className="text-xs text-[var(--fg-muted)]">
                          Creator: <strong className="text-[var(--fg)]">{deal.creatorName}</strong>
                          {deal.creatorHandle ? ` (${deal.creatorHandle})` : ""}
                          {deal.paymentReference ? ` · Ref: ${deal.paymentReference}` : ""}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-2.5 text-center text-[11px] shrink-0">
                        <div className="px-2">
                          <p className="text-[10px] text-[var(--fg-muted)]">Total</p>
                          <p className="font-extrabold tabular-nums text-[var(--fg)]">{formatCampaignMoney(deal.amountCents, deal.currency)}</p>
                        </div>
                        <div className="px-2 border-x border-[var(--border)]">
                          <p className="text-[10px] text-[var(--fg-muted)]">Fee ({deal.platformFeePct}%)</p>
                          <p className="font-extrabold tabular-nums text-[#143df5]">{formatCampaignMoney(deal.platformFeeCents, deal.currency)}</p>
                        </div>
                        <div className="px-2">
                          <p className="text-[10px] text-[var(--fg-muted)]">Creator Net</p>
                          <p className="font-extrabold tabular-nums text-emerald-600">{formatCampaignMoney(deal.creatorNetCents, deal.currency)}</p>
                        </div>
                      </div>
                    </div>

                    {(deal.proofUrl || deal.proofNote || deal.disputeReason) && (
                      <div className="rounded-2xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-3 text-xs space-y-1">
                        {deal.proofUrl && (
                          <a href={deal.proofUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#143df5] hover:underline">
                            View Submitted Proof <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {deal.proofNote && <p className="text-[var(--fg-muted)]">{deal.proofNote}</p>}
                        {deal.disputeReason && <p className="text-rose-600 font-semibold">Dispute: {deal.disputeReason}</p>}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#edf1f9] dark:border-[var(--border)]">
                      {deal.status === "PENDING_FUNDING" && (
                        <button
                          type="button"
                          onClick={() => setFundingDeal(deal)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]"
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
                              showToast(`Work approved! ${formatCampaignMoney(deal.creatorNetCents, deal.currency)} queued for Admin release.`);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Release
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
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ANALYTICS & ROI */}
      {tab === "analytics" && (
        <BrandAnalyticsPanel
          campaigns={ecosystem.campaigns}
          brandDeals={brandDeals}
          adCampaigns={adCampaignsList}
          onToast={(m) => showToast(m)}
        />
      )}

      {/* BUSINESS PLANS */}
      {tab === "plans" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 sm:p-6">
            <RolePlansPanel
              category="BRAND"
              ownerEmail={ownerEmail}
              ownerName={user?.displayName}
            />
          </div>
          <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 sm:p-6">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold text-[var(--fg)]">
                Paid Ads &amp; Impression Add-on Packs
              </h3>
              <p className="text-xs text-[var(--fg-muted)]">
                Expand your banner slots and CPC reach inside the Business Control Center.
              </p>
            </div>
            <RolePlansPanel
              category="ADVERTISER"
              ownerEmail={ownerEmail}
              ownerName={user?.displayName}
            />
          </div>
        </div>
      )}

      {/* PROFILE & PASSWORD (Opened ONLY via top-right profile pic menu!) */}
      {tab === "profile" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveBrandProfile}
            className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1f9] dark:border-[var(--border)] pb-4">
              <div>
                <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#143df5]" />
                  Brand Profile &amp; Account Photo
                </h2>
                <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                  Upload your profile picture once — it updates immediately in the top-right header and across all panels.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified Account
              </span>
            </div>

            {/* Unified Real Profile Picture Uploader */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-4">
              <div className="relative shrink-0">
                <CreatorAvatar
                  name={brandName || user?.displayName || "Brand"}
                  src={resolvedAvatarSrc}
                  imageType={resolvedAvatarSrc ? "PHOTO" : "INITIALS"}
                  sizePx={88}
                  roundedClass="rounded-2xl"
                />
              </div>
              <div className="space-y-2 flex-1">
                <p className="text-xs font-extrabold text-[var(--fg)]">
                  Profile Picture / Brand Logo
                </p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Auto-compressed to sharp WebP, EXIF stripped, max 5 MB (JPG, PNG, WebP, AVIF). Saved to your account and synced everywhere.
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1] disabled:opacity-60"
                  >
                    {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                    {uploadingLogo ? "Optimizing & Uploading..." : "Upload Profile Photo"}
                  </button>
                  {resolvedAvatarSrc && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
                {logoStatus && (
                  <p className={`text-[11px] font-semibold ${logoStatus.ok ? "text-emerald-600" : "text-rose-600"}`}>
                    {logoStatus.msg}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Company / Brand Name</label>
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Enter your company name"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Tagline / Headline</label>
                <input
                  value={brandTagline}
                  onChange={(e) => setBrandTagline(e.target.value)}
                  placeholder="Brief positioning statement"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Globe className="h-3 w-3" /> Official Website</label>
                <input
                  value={brandWebsite}
                  onChange={(e) => setBrandWebsite(e.target.value)}
                  placeholder="https://yourcompany.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Industry / Category</label>
                <input
                  value={brandCategory}
                  onChange={(e) => setBrandCategory(e.target.value)}
                  placeholder="SaaS, Fintech, D2C, Sportswear..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Mail className="h-3 w-3" /> Business Email</label>
                <input
                  type="email"
                  value={brandContactEmail}
                  onChange={(e) => setBrandContactEmail(e.target.value)}
                  placeholder="partnerships@company.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><Phone className="h-3 w-3" /> Phone / WhatsApp</label>
                <input
                  value={brandPhone}
                  onChange={(e) => setBrandPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)] flex items-center gap-1"><MapPin className="h-3 w-3" /> Headquarters</label>
                <input
                  value={brandLocation}
                  onChange={(e) => setBrandLocation(e.target.value)}
                  placeholder="City, Country"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Default Currency</label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                  {(["USD", "INR"] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => setCurrency(cur)}
                      className={`rounded-lg py-1.5 text-xs font-extrabold cursor-pointer ${
                        currency === cur ? "bg-[#143df5] text-white" : "text-[var(--fg-muted)]"
                      }`}
                    >
                      {cur === "USD" ? "$ USD" : "₹ INR"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--fg-muted)]">About Brand</label>
              <textarea
                rows={3}
                value={brandBio}
                onChange={(e) => setBrandBio(e.target.value)}
                placeholder="Describe your company, flagship products, and what creators love about partnering with you..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input value={brandInstagram} onChange={(e) => setBrandInstagram(e.target.value)} placeholder="Instagram @handle" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <input value={brandYoutube} onChange={(e) => setBrandYoutube(e.target.value)} placeholder="YouTube channel URL" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <input value={brandTwitter} onChange={(e) => setBrandTwitter(e.target.value)} placeholder="X @handle" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <input value={brandLinkedin} onChange={(e) => setBrandLinkedin(e.target.value)} placeholder="LinkedIn company URL" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-6 py-2.5 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]"
              >
                <CheckCircle2 className="h-4 w-4" /> Save Brand Profile
              </button>
            </div>
          </form>

          {/* Change Password */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#143df5]" /> Change Password
              </h3>
              {passwordUpdatedAt && (
                <span className="text-[11px] text-[var(--fg-muted)]">
                  Last updated {new Date(passwordUpdatedAt).toLocaleDateString()}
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

      {/* SECURITY & 2FA (Opened ONLY via top-right profile pic menu!) */}
      {tab === "security" && (
        <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <div className="border-b border-[#edf1f9] dark:border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-500" /> Security &amp; Two-Factor Authentication
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Changes save immediately to your account preferences.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                id: "2fa" as const,
                icon: Smartphone,
                title: "Two-Factor Authentication (2FA)",
                desc: "Require a verification code for new logins and high-value escrow releases.",
                enabled: twoFactorEnabled,
              },
              {
                id: "alerts" as const,
                icon: Mail,
                title: "New Login Email Alerts",
                desc: `Notify ${ownerEmail || "your account email"} whenever a new device signs in.`,
                enabled: loginAlertsEnabled,
              },
              {
                id: "payoutLock" as const,
                icon: Lock,
                title: "Escrow Payout Confirmation Lock",
                desc: "Require explicit brand sign-off before funds are released to creators.",
                enabled: payoutLockEnabled,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-4"
                >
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
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                      item.enabled
                        ? "bg-emerald-600 text-white"
                        : "border border-[var(--border)] bg-white dark:bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {item.enabled ? "Enabled" : "Enable"}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-4 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-extrabold text-[var(--fg)]">Active Session</p>
              <p className="text-[var(--fg-muted)] mt-0.5">
                Signed in as <strong className="text-[var(--fg)]">{ownerEmail}</strong> · Role: {user?.role ?? "BRAND"}
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
              ● Active Now
            </span>
          </div>
        </div>
      )}

      {/* ECOSYSTEM HUB — ALL ACTIONS KEEP USER INSIDE /brand! */}
      {tab === "ecosystem" && (
        <div className="rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4">
          <div className="border-b border-[#edf1f9] dark:border-[var(--border)] pb-3">
            <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#143df5]" /> Connected Business Workspace
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Jump directly to any workflow inside your Business Control Center — without losing your session or leaving the panel.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[
              { title: "Creator Campaigns", desc: "Build briefs with deliverables, net payout preview & escrow.", icon: Briefcase, action: () => setTab("campaigns") },
              { title: "Live Briefs Preview", desc: "See exactly how your campaigns look to creators.", icon: Store, action: () => setTab("marketplace") },
              { title: "Creators & Shortlist", desc: "Browse verified creators, save shortlists & invite.", icon: Users, action: () => { setCreatorHubSubTab("discover"); setTab("creators"); } },
              { title: "Compare Creators", desc: "Side-by-side organic votes, clicks & verification.", icon: GitCompare, action: () => { setCreatorHubSubTab("compare"); setTab("creators"); } },
              { title: "Paid Ads & CPC", desc: "Launch featured cards, banners & sponsored arena ads.", icon: Megaphone, action: () => { setAdsInitialSubTab("campaigns"); setTab("ads"); } },
              { title: "Ad Placements & Rates", desc: "Inspect every ad slot size, CTR range & format.", icon: Layers, action: () => { setAdsInitialSubTab("placements"); setTab("ads"); } },
              { title: "Escrow & Payments", desc: "Fund deals, inspect live proofs & export ledger CSV.", icon: Lock, action: () => setTab("orders") },
              { title: "Analytics & ROI", desc: "Real campaign funnel, escrow volume & ad metrics.", icon: BarChart3, action: () => setTab("analytics") },
              { title: "Plans & Credits", desc: "Manage Business plans & CPC credit add-on packs.", icon: Zap, action: () => setTab("plans") },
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
        </div>
      )}

      {/* CREATE CAMPAIGN MODAL */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleLaunch}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#edf1f9] dark:border-[var(--border)] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Create Brand Campaign</h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Start from a creator-friendly template or customize deliverables &amp; escrow terms.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Templates */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mr-1">
                Templates:
              </span>
              {DELIVERABLE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setPlatformName(tpl.platform);
                    setDeliverables(tpl.deliverables);
                    setRequirements(tpl.requirements);
                  }}
                  className="rounded-full border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-1 text-[11px] font-bold text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            {/* Banner + Live Escrow Calculator */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-3 space-y-2">
                <label className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-[#143df5]" /> Banner Image (16:9 optional)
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
                  <div className="relative aspect-[16/9] max-h-40 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0f172a]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={bannerImage || bannerUrlInput.trim()} alt="Banner preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setBannerImage("");
                        setBannerUrlInput("");
                      }}
                      className="absolute right-2 top-2 rounded-lg bg-black/70 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingBanner}
                    className="flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] py-6 hover:border-[#143df5] cursor-pointer"
                  >
                    {uploadingBanner ? <Loader2 className="h-5 w-5 animate-spin text-[#143df5]" /> : <UploadCloud className="h-5 w-5 text-[#143df5]" />}
                    <span className="text-xs font-bold text-[var(--fg)]">
                      {uploadingBanner ? "Optimizing..." : "Upload banner (JPG, PNG, WebP)"}
                    </span>
                  </button>
                )}
                {uploadError && <p className="text-[11px] font-semibold text-rose-600">{uploadError}</p>}
                <input
                  value={bannerUrlInput}
                  onChange={(e) => {
                    setBannerUrlInput(e.target.value);
                    if (e.target.value.trim()) setBannerImage("");
                  }}
                  placeholder="Or paste HTTPS image URL"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>

              <div className="lg:col-span-2 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-emerald-500" /> Transparent Payout Split
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)] mt-1">
                    Creators see exact take-home pay before applying.
                  </p>
                </div>
                <div className="space-y-1.5 border-t border-[var(--border)] pt-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--fg-muted)]">Budget</span>
                    <strong className="tabular-nums text-[var(--fg)]">{formatCampaignMoney(budgetAmount * 100, currency)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--fg-muted)]">Escrow Fee ({feePct}%)</span>
                    <strong className="tabular-nums text-[#143df5]">{formatCampaignMoney(estimatedFee * 100, currency)}</strong>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-1.5">
                    <span className="font-bold text-[var(--fg)]">Creator Net</span>
                    <strong className="tabular-nums text-emerald-600">{formatCampaignMoney(estimatedNet * 100, currency)}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Campaign Title *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Q1 Product Launch Review" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Category</label>
                <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Tech & SaaS, Beauty, Fitness..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Platform</label>
                <select value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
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
                    <button key={cur} type="button" onClick={() => setCurrency(cur)} className={`rounded-lg py-1 text-[10.5px] font-extrabold cursor-pointer ${currency === cur ? "bg-[#143df5] text-white" : "text-[var(--fg-muted)]"}`}>
                      {cur}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Budget ({currency === "INR" ? "₹" : "$"})</label>
                <input type="number" min={100} value={budgetAmount} onChange={(e) => setBudgetAmount(Number(e.target.value) || 0)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-extrabold tabular-nums text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Spots</label>
                <input type="number" min={1} value={spotsTotal} onChange={(e) => setSpotsTotal(Number(e.target.value) || 1)} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Deadline</label>
                <input value={deadlineLabel} onChange={(e) => setDeadlineLabel(e.target.value)} placeholder="e.g. Mar 30, 2027" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[var(--fg-muted)]">Approval Mode</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => setApprovalMode("MANUAL")} className={`rounded-xl border py-2 text-[11px] font-bold cursor-pointer ${approvalMode === "MANUAL" ? "border-[#143df5] bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff]" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"}`}>
                    Manual Review
                  </button>
                  <button type="button" onClick={() => setApprovalMode("DIRECT_APPROVED")} className={`rounded-xl border py-2 text-[11px] font-bold cursor-pointer ${approvalMode === "DIRECT_APPROVED" ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"}`}>
                    Direct Approved
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <textarea rows={3} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} placeholder="Deliverables (one per line)..." className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <textarea rows={3} value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="Creator requirements (one per line)..." className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            </div>

            <textarea rows={2} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Campaign objective & #sponsored / #ad disclosure guidelines..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />

            <div className="flex justify-end gap-2 border-t border-[#edf1f9] dark:border-[var(--border)] pt-3">
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-5 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]">
                <Plus className="h-3.5 w-3.5" /> Publish Campaign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PREVIEW AS CREATOR MODAL */}
      {previewCampaign && (
        <BrandCampaignPreviewModal
          campaign={previewCampaign}
          feePct={feePct}
          spentCents={getCampaignSpent(previewCampaign.id)}
          onClose={() => setPreviewCampaign(null)}
          onEdit={() => openEditModal(previewCampaign)}
        />
      )}

      {/* DEPOSIT TO ESCROW MODAL */}
      {fundingDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmDeposit}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Deposit Funds to Escrow</h3>
                <p className="text-xs text-[var(--fg-muted)]">{fundingDeal.campaignTitle}</p>
              </div>
              <button type="button" onClick={() => setFundingDeal(null)} className="rounded-lg p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Amount Held</span>
                <strong className="tabular-nums text-[var(--fg)]">{formatCampaignMoney(fundingDeal.amountCents, fundingDeal.currency)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Platform Fee ({fundingDeal.platformFeePct}%)</span>
                <span className="tabular-nums text-[var(--fg-muted)]">{formatCampaignMoney(fundingDeal.platformFeeCents, fundingDeal.currency)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-1.5">
                <span className="font-bold text-[var(--fg)]">Creator Payout</span>
                <strong className="tabular-nums text-emerald-600">{formatCampaignMoney(fundingDeal.creatorNetCents, fundingDeal.currency)}</strong>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: "RAZORPAY_UPI", label: "UPI / Razorpay" },
                { id: "STRIPE_CARD", label: "Card / Stripe" },
                { id: "BANK_ESCROW", label: "Bank Wire" },
              ] as const).map((m) => (
                <button key={m.id} type="button" onClick={() => setPaymentMethod(m.id)} className={`rounded-xl border py-2 text-[11px] font-bold cursor-pointer ${paymentMethod === m.id ? "border-[#143df5] bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff]" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"}`}>
                  {m.label}
                </button>
              ))}
            </div>
            <input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="Transaction / UTR Reference (optional)" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <button type="submit" className="w-full rounded-xl bg-[#143df5] py-2.5 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]">
              Confirm Deposit ({formatCampaignMoney(fundingDeal.amountCents, fundingDeal.currency)})
            </button>
          </form>
        </div>
      )}

      {/* DISPUTE MODAL */}
      {disputingDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleConfirmDispute} className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-[var(--fg)]">Raise Escrow Dispute</h3>
            <p className="text-xs text-[var(--fg-muted)]">
              Funds remain safely frozen until Admin reviews both parties.
            </p>
            <textarea required rows={3} value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="Describe what deliverable requirement was missed..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDisputingDeal(null)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white cursor-pointer">Submit Dispute</button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT CAMPAIGN MODAL */}
      {editingCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleSaveEdit} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-white dark:bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  <Pencil className="h-4 w-4 text-[#143df5]" /> Edit Campaign
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">Updates apply live across your entire workspace.</p>
              </div>
              <button type="button" onClick={() => setEditingCampaign(null)} className="rounded-lg p-1.5 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <input ref={editFileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleEditBannerFile(f); }} />
              {(editBannerImage || editBannerUrl.trim()) && (
                <div className="relative aspect-[16/9] max-h-40 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0f172a]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={editBannerImage || editBannerUrl.trim()} alt="Banner" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => { setEditBannerImage(""); setEditBannerUrl(""); }} className="absolute right-2 top-2 rounded-lg bg-rose-600/90 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer">Remove</button>
                </div>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => editFileInputRef.current?.click()} disabled={editUploadingBanner} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#143df5] px-4 py-2 text-xs font-bold text-white cursor-pointer">
                  {editUploadingBanner ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />} Upload Banner
                </button>
                <input value={editBannerUrl} onChange={(e) => { setEditBannerUrl(e.target.value); if (e.target.value.trim()) setEditBannerImage(""); }} placeholder="Or paste image URL" className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              </div>
              {editUploadError && <p className="text-[11px] font-semibold text-rose-600">{editUploadError}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={editBrandName} onChange={(e) => setEditBrandName(e.target.value)} placeholder="Brand name" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]" />
              <input value={editBrandWebsite} onChange={(e) => setEditBrandWebsite(e.target.value)} placeholder="Website" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} placeholder="Category" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input required value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]" />
              <select value={editPlatform} onChange={(e) => setEditPlatform(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
                <option>YouTube</option><option>Instagram</option><option>TikTok</option><option>X</option><option>LinkedIn</option><option>Website</option>
              </select>
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as "OPEN" | "IN_REVIEW" | "CLOSED")} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]">
                <option value="OPEN">OPEN</option><option value="IN_REVIEW">IN_REVIEW</option><option value="CLOSED">CLOSED</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                {(["USD", "INR"] as const).map((cur) => (
                  <button key={cur} type="button" onClick={() => setEditCurrency(cur)} className={`rounded-lg py-1 text-[10.5px] font-extrabold cursor-pointer ${editCurrency === cur ? "bg-[#143df5] text-white" : "text-[var(--fg-muted)]"}`}>{cur}</button>
                ))}
              </div>
              <input type="number" min={100} value={editBudget} onChange={(e) => setEditBudget(Number(e.target.value) || 0)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-extrabold tabular-nums text-[var(--fg)]" />
              <input value={editDeadline} onChange={(e) => setEditDeadline(e.target.value)} placeholder="Deadline" className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
              <input type="number" min={1} value={editSpots} onChange={(e) => setEditSpots(Number(e.target.value) || 1)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setEditApprovalMode("MANUAL")} className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${editApprovalMode === "MANUAL" ? "border-[#143df5] bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff]" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"}`}>Manual Review</button>
              <button type="button" onClick={() => setEditApprovalMode("DIRECT_APPROVED")} className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${editApprovalMode === "DIRECT_APPROVED" ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"}`}>Direct Approved</button>
            </div>

            <textarea rows={2} value={editDeliverables} onChange={(e) => setEditDeliverables(e.target.value)} placeholder="Deliverables..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <textarea rows={2} value={editRequirements} onChange={(e) => setEditRequirements(e.target.value)} placeholder="Requirements..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />
            <textarea rows={2} value={editObjective} onChange={(e) => setEditObjective(e.target.value)} placeholder="Objective..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]" />

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
              <button type="button" onClick={() => setEditingCampaign(null)} className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer">Cancel</button>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#143df5] px-5 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </PanelShell>
  );
}
