"use client";

import { useState, useMemo, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  isListingActivelySponsored,
  isListingSponsorshipExpired,
  getRemainingSponsorshipDays,
  formatShortDate,
} from "@/config/sponsorship";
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
  Search,
  Check,
  Printer,
  TrendingUp,
  Globe2,
  Database,
  GraduationCap,
  Handshake,
  ShoppingBag,
  Gift,
  Wallet,
  Trophy,
  Eye,
  Leaf,
  ArrowRight,
} from "lucide-react";
import { PanelShell } from "@/components/panel-shell";
import { PanelAreaChart, PanelBarChart, PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import { CreatorDashboardUpgrade } from "@/components/creator-dashboard-upgrade";
import { CreatorCollabsTab, CreatorMarketplaceTab } from "@/components/creator-ecosystem-tabs";
import { NativeCreatorToolkit } from "@/components/creator-studio/native-creator-tools";
import { CreatorAffiliateTab } from "@/components/creator-studio/creator-affiliate-tab";
import {
  resolveStoreForOwner,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import { useEcosystemStore, type BrandCampaign } from "@/lib/ecosystem-store";
import { BrandDetailModal } from "@/components/brand-detail-modal";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore, resolveActiveBioPage } from "@/lib/platform-store";
import { fetchVerifiedAccountAvatar } from "@/lib/auto-avatar";
import { normalizeUsername } from "@/services/username";
import {
  detectOwnershipTarget,
  findDuplicateListingByUrl,
  generateBioVerificationCode,
  getVerificationMethodLabel,
  normalizeSocialUrlForLock,
} from "@/services/ownership";
import { getPlanByTier } from "@/services/subscriptions";
import { INITIAL_CATEGORIES, PLATFORM_GROUPS } from "@/data/catalog";
import {
  useLocalAuth,
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
} from "@/lib/client-auth";
import { AuthGuard } from "@/components/auth-guard";
import { CreatorAvatar, CreatorAvatarWithBadge, PlatformIcon } from "@/components/creator-media";
import { CategoryIcon } from "@/components/category-icon";
import {
  CreatorBioBuilderTab,
  CreatorSubscriptionTab,
  CreatorCpcTab,
} from "@/components/creator-platform-tabs";
import { ImageUploadWidget } from "@/components/image-upload-widget";
import { VerifyOwnershipModal } from "@/components/verify-ownership-modal";
import {
  PackageCheckoutModal,
  InvoiceViewerModal,
  type CheckoutPackageItem,
} from "@/components/package-checkout-modal";
import { UsernamePicker } from "@/components/username-picker";
import { downloadInvoiceFile } from "@/lib/invoice";
import { SUBSCRIPTION_PLANS } from "@/services/subscriptions";
import type { DemoListing, DemoTransaction } from "@/data/demo-data";
import { formatUsdCents, formatCurrencyMinor, cn } from "@/lib/utils";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) => g.items);

type DashTab =
  | "overview"
  | "digital-products"
  | "courses"
  | "bio"
  | "studio-payments"
  | "affiliate"
  | "accounts"
  | "collabs"
  | "marketplace"
  | "brands"
  | "subscription"
  | "cpc"
  | "plans"
  | "following"
  | "transactions"
  | "profile";

const VALID_DASH_TABS: DashTab[] = [
  "overview",
  "digital-products",
  "courses",
  "bio",
  "studio-payments",
  "affiliate",
  "accounts",
  "collabs",
  "marketplace",
  "subscription",
  "cpc",
  "plans",
  "following",
  "transactions",
  "profile",
];

function resolveInitialDashTab(raw: string | null): DashTab {
  if (!raw) return "overview";
  if (raw === "studio") return "digital-products";
  if (raw === "store") return "bio";
  if (raw === "payments") return "studio-payments";
  if (raw === "refer") return "affiliate";
  return VALID_DASH_TABS.includes(raw as DashTab) ? (raw as DashTab) : "overview";
}

export default function DashboardPage() {
  return (
    <AuthGuard allowedRoles={["CREATOR", "USER"]}>
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1360px] px-4 py-12 text-sm text-[var(--fg-muted)]">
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
  const initialTab = resolveInitialDashTab(searchParams.get("tab"));
  const { state, addListing, updateListing, deleteListing, deleteListingsByIds, setListingStatus } = useDemoStore();
  const { engagement, toggleFollow, removeEngagementForListings } = useEngagementStore();
  const { ecosystem } = useEcosystemStore();
  const { studio, createOrUpdateStore } = useCreatorStudioStore();
  const {
    platform,
    setCreatorMedia,
    saveBioPage,
    getSubscription,
    renameBioPage,
    deleteBioPage,
    removeLinkedChannelData,
  } = usePlatformStore();
  const { user } = useLocalAuth();

  const [tab, setTab] = useState<DashTab>(initialTab);
  const [bioSubTab, setBioSubTab] = useState<"bio" | "store">(
    searchParams.get("tab") === "store" ? "store" : "bio"
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingListing, setEditingListing] = useState<DemoListing | null>(null);
  const [editForm, setEditForm] = useState({ displayName: "", title: "", description: "", publicUrl: "" });
  const [followView, setFollowView] = useState<"grid" | "list">("grid");
  const [followQuery, setFollowQuery] = useState("");
  const [followPlatformFilter, setFollowPlatformFilter] = useState("ALL");

  const [txSearch, setTxSearch] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState("ALL");
  const [txGatewayFilter, setTxGatewayFilter] = useState("ALL");
  const [txStatusFilter, setTxStatusFilter] = useState("ALL");
  const [txSort, setTxSort] = useState<"NEWEST" | "OLDEST" | "HIGHEST" | "LOWEST">("NEWEST");
  const [selectedReceipt, setSelectedReceipt] = useState<DemoTransaction | null>(null);
  const [copiedBioUrl, setCopiedBioUrl] = useState(false);

  const [promoGoal, setPromoGoal] = useState<"bio" | "clicks" | "rank">("clicks");
  const [quickCheckoutItem, setQuickCheckoutItem] = useState<CheckoutPackageItem | null>(null);

  const [profileDisplayName, setProfileDisplayName] = useState("");
  const [profileUsername, setProfileUsername] = useState("");
  const [profileUsernameOk, setProfileUsernameOk] = useState(true);
  const [showProfileDeleteBioModal, setShowProfileDeleteBioModal] = useState(false);
  const [profileHeadline, setProfileHeadline] = useState("");
  const [profileBio, setProfileBio] = useState("");
  const [profileCountry, setProfileCountry] = useState("IN");
  const [profileCurrency, setProfileCurrency] = useState("USD");
  const [profileWebsite, setProfileWebsite] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileNotice, setProfileNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState<string | null>(null);

  const [verifyMsg, setVerifyMsg] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [verifyGuideListing, setVerifyGuideListing] = useState<DemoListing | null>(null);
  const [newAccIconPreview, setNewAccIconPreview] = useState<{ url: string; kind: "favicon" | "logo" } | null>(null);
  const [fetchingNewAccIcon, setFetchingNewAccIcon] = useState(false);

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

  const ownerEmail = user?.email ?? "";
  const sub = getSubscription(ownerEmail);
  const plan = getPlanByTier(sub.tier);
  const profileSlug = ownerEmail
    ? `acct-${normalizeUsername(ownerEmail.replace("@", "-"))}`
    : "guest-profile";
  const myMedia = platform.creatorMedia[profileSlug];

  const [prefsRev, setPrefsRev] = useState(0);

  useEffect(() => {
    const bump = () => setPrefsRev((n) => n + 1);
    window.addEventListener("crestrank-auth-updated", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("crestrank-auth-updated", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  // Hydrate persisted profile settings on refresh & re-login
  useEffect(() => {
    if (!ownerEmail) return;
    const prefs = readAccountProfilePrefs(ownerEmail);
    const bioMatch = resolveActiveBioPage(platform.bioPages, ownerEmail, prefs.username);
    setProfileDisplayName(prefs.displayName ?? user?.displayName ?? "");
    setProfileUsername(prefs.username ?? bioMatch?.username ?? "");
    setProfileHeadline(prefs.headline ?? "Creator & Digital Brand");
    setProfileBio(prefs.bio ?? "");
    setProfileCountry(prefs.country ?? "IN");
    setProfileCurrency(prefs.currency ?? "USD");
    setProfileWebsite(prefs.website ?? "");
    setTwoFactorEnabled(Boolean(prefs.twoFactorEnabled));
    setPasswordUpdatedAt(prefs.passwordUpdatedAt ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerEmail, user?.displayName, prefsRev]);

  const myListings = useMemo(
    () =>
      ownerEmail
        ? state.listings.filter(
            (l) => l.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()
          )
        : [],
    [state.listings, ownerEmail]
  );

  const attemptedDashAvatarsRef = useRef<Set<string>>(new Set());

  function syncAvatarToBioAndMedia(
    listing: { slug: string; publicUrl: string; platform: string },
    avatarSrc: string,
    imageType: "SOCIAL_IMAGE" | "LOGO" = "SOCIAL_IMAGE"
  ) {
    const nowIso = new Date().toISOString();
    setCreatorMedia(listing.slug, {
      imageType,
      src: avatarSrc,
      updatedAt: nowIso,
    });

    const normUrl = (listing.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "");
    const ownerLower = ownerEmail.toLowerCase();
    for (const bp of Object.values(platform.bioPages)) {
      if (!bp) continue;
      if (ownerLower && bp.ownerEmail.toLowerCase() !== ownerLower) continue;
      let changed = false;
      const nextLinks = bp.links.map((l) => {
        const lNorm = (l.url || "").trim().toLowerCase().replace(/\/+$/, "");
        if (normUrl && lNorm === normUrl && !l.avatarUrl) {
          changed = true;
          return { ...l, avatarUrl: avatarSrc };
        }
        return l;
      });
      const shouldSetBioHero =
        (!bp.avatarUrl && bp.useProfileAvatar !== false) ||
        (bp.linkedProfileSlug === listing.slug && !bp.avatarUrl);
      if (changed || shouldSetBioHero) {
        saveBioPage({
          ...bp,
          avatarUrl: shouldSetBioHero ? avatarSrc : bp.avatarUrl,
          avatarType: shouldSetBioHero ? imageType : bp.avatarType,
          linkedProfileSlug: bp.linkedProfileSlug ?? listing.slug,
          links: nextLinks,
          updatedAt: nowIso,
        });
      }
    }

    if (ownerLower) {
      const myStore = Object.values(studio.stores).find(
        (s) => s.ownerEmail.toLowerCase() === ownerLower
      );
      if (myStore && !myStore.avatarUrl) {
        createOrUpdateStore({
          storeId: myStore.id,
          ownerEmail: myStore.ownerEmail,
          handle: myStore.handle,
          displayName: myStore.displayName,
          avatarUrl: avatarSrc,
        });
      }
    }
  }

  // Auto-fetch social profile picture OR website favicon/logo for already-added/verified accounts
  useEffect(() => {
    if (typeof window === "undefined") return;
    const missing = myListings
      .filter((l) => {
        const media = platform.creatorMedia[l.slug];
        return !media?.src || media.imageType === "INITIALS";
      })
      .sort((a, b) => Number(Boolean(b.isVerified)) - Number(Boolean(a.isVerified)));
    if (missing.length === 0) return;

    for (const acc of missing.slice(0, 20)) {
      if (attemptedDashAvatarsRef.current.has(acc.slug)) continue;
      attemptedDashAvatarsRef.current.add(acc.slug);

      const isWebsite =
        acc.platform.toLowerCase() === "website" ||
        acc.categorySlug === "website" ||
        detectOwnershipTarget(acc.publicUrl).targetType === "WEBSITE";

      const endpoint = isWebsite
        ? `/api/v1/website/icon?url=${encodeURIComponent(acc.publicUrl)}`
        : `/api/v1/social/avatar?url=${encodeURIComponent(acc.publicUrl)}`;

      void fetch(endpoint, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const fetchedUrl = data?.iconUrl ?? data?.avatarUrl;
          if (data?.ok && fetchedUrl) {
            syncAvatarToBioAndMedia(
              acc,
              fetchedUrl,
              data.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE"
            );
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myListings, platform.creatorMedia, setCreatorMedia]);

  const myTransactions = useMemo(
    () =>
      ownerEmail
        ? state.transactions.filter(
            (t) => (t.userEmail || "").toLowerCase() === ownerEmail.toLowerCase()
          )
        : [],
    [state.transactions, ownerEmail]
  );

  function getTxType(t: DemoTransaction): "BIO_PLAN" | "CPC_CAMPAIGN" | "LEADERBOARD_BID" {
    const label = `${t.platform} ${t.note ?? ""}`.toLowerCase();
    if (label.includes("bio plan") || label.includes("bio subscription")) return "BIO_PLAN";
    if (label.includes("cpc") || label.includes("click credits")) return "CPC_CAMPAIGN";
    return "LEADERBOARD_BID";
  }

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    const list = myTransactions.filter((t) => {
      if (txTypeFilter !== "ALL" && getTxType(t) !== txTypeFilter) return false;
      if (txGatewayFilter !== "ALL" && t.gateway !== txGatewayFilter) return false;
      if (txStatusFilter !== "ALL" && t.status !== txStatusFilter) return false;
      if (!q) return true;
      return `${t.invoiceNumber} ${t.listingName} ${t.platform} ${t.arena} ${t.note ?? ""}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (txSort === "OLDEST") return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      if (txSort === "HIGHEST") return b.amountUsdCents - a.amountUsdCents;
      if (txSort === "LOWEST") return a.amountUsdCents - b.amountUsdCents;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [myTransactions, txTypeFilter, txGatewayFilter, txStatusFilter, txSearch, txSort]);

  const totalFeesCents = myTransactions.reduce((sum, t) => sum + (t.feeUsdCents || 0), 0);
  const pendingTxCount = myTransactions.filter((t) => t.status === "PENDING").length;
  const avgOrderCents =
    myTransactions.length > 0
      ? Math.round(myTransactions.reduce((sum, t) => sum + t.amountUsdCents, 0) / myTransactions.length)
      : 0;

  const followedListings = useMemo(
    () => state.listings.filter((l) => engagement.followedListingIds.includes(l.id)),
    [state.listings, engagement.followedListingIds]
  );

  const followPlatforms = useMemo(
    () => Array.from(new Set(followedListings.map((l) => l.platform))),
    [followedListings]
  );

  const filteredFollowed = useMemo(() => {
    const q = followQuery.trim().toLowerCase();
    return followedListings.filter((f) => {
      if (followPlatformFilter !== "ALL" && f.platform !== followPlatformFilter) return false;
      if (!q) return true;
      return `${f.displayName} ${f.platform} ${f.handle} ${f.category}`.toLowerCase().includes(q);
    });
  }, [followedListings, followQuery, followPlatformFilter]);

  const myCampaigns = useMemo(
    () =>
      platform.cpcCampaigns.filter(
        (c) => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || c.ownerEmail === ownerEmail
      ),
    [platform.cpcCampaigns, ownerEmail, user?.role]
  );

  const preferredBioUsername = useMemo(() => {
    void prefsRev;
    return readAccountProfilePrefs(ownerEmail).username;
  }, [ownerEmail, prefsRev]);

  const myBioPage = resolveActiveBioPage(
    platform.bioPages,
    ownerEmail,
    preferredBioUsername
  );
  const myListingSlugSet = useMemo(
    () => new Set(myListings.map((l) => normalizeUsername(l.slug))),
    [myListings]
  );
  const totalBioClicks = (myBioPage?.links ?? []).reduce((s, l) => s + l.clicks, 0);

  const totalSpendCents = myTransactions
    .filter((t) => t.status === "SUCCEEDED")
    .reduce((acc, t) => acc + t.amountUsdCents, 0);
  const succeededTxCount = myTransactions.filter((t) => t.status === "SUCCEEDED").length;
  const refundedTxCount = myTransactions.filter((t) => t.status === "REFUNDED").length;

  const totalVotesReceived = myListings.reduce(
    (sum, l) => sum + (engagement.listingVotes[l.id] ?? 0),
    0
  );
  const combinedFollowedVotes = followedListings.reduce(
    (sum, l) => sum + (engagement.listingVotes[l.id] ?? 0),
    0
  );

  const verifiedCount = myListings.filter((l) => l.isVerified).length;
  const totalCpcCreditsLeft = myCampaigns.reduce((s, c) => s + c.remainingCredits, 0);
  const totalCpcValidClicks = myCampaigns.reduce((s, c) => s + c.validClicks, 0);
  const hasPublishedBio = Boolean(myBioPage?.published);

  function flashProfile(ok: boolean, text: string) {
    setProfileNotice({ ok, text });
    setTimeout(() => setProfileNotice(null), 3200);
  }

  // Live preview website favicon/logo or social avatar inside Connect Modal
  useEffect(() => {
    if (!showAddModal) {
      setNewAccIconPreview(null);
      return;
    }
    const raw = newAcc.publicUrl.trim();
    if (!raw || raw.length < 8 || !raw.includes(".")) {
      setNewAccIconPreview(null);
      return;
    }
    const timer = setTimeout(() => {
      const detected = detectOwnershipTarget(raw);
      const endpoint =
        detected.targetType === "WEBSITE"
          ? `/api/v1/website/icon?url=${encodeURIComponent(raw)}`
          : `/api/v1/social/avatar?url=${encodeURIComponent(raw)}`;
      setFetchingNewAccIcon(true);
      void fetch(endpoint)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const iconUrl = data?.iconUrl ?? data?.avatarUrl;
          if (data?.ok && iconUrl) {
            setNewAccIconPreview({
              url: iconUrl,
              kind: data.kind === "logo" ? "logo" : "favicon",
            });
          } else {
            setNewAccIconPreview(null);
          }
        })
        .catch(() => setNewAccIconPreview(null))
        .finally(() => setFetchingNewAccIcon(false));
    }, 550);
    return () => clearTimeout(timer);
  }, [showAddModal, newAcc.publicUrl]);

  function detectPlatformFromUrl(url: string) {
    const detected = detectOwnershipTarget(url);
    if (url.trim().includes(".")) {
      setNewAcc((prev) => ({
        ...prev,
        publicUrl: url,
        platform: detected.platform,
        categorySlug: detected.categorySlug,
        handle: prev.handle || detected.handle,
      }));
      return;
    }
    setNewAcc((prev) => ({ ...prev, publicUrl: url }));
  }

  function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    const dup = findDuplicateListingByUrl(state.listings, newAcc.publicUrl);
    if (dup) return;

    const detected = detectOwnershipTarget(newAcc.publicUrl);
    const cat = INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug) ?? INITIAL_CATEGORIES[0];
    const created = addListing({
      displayName: newAcc.displayName,
      title: newAcc.title || `${newAcc.platform} ${detected.targetType === "WEBSITE" ? "official website" : "creator profile"}`,
      description: newAcc.description || `Promoted ${newAcc.platform} (${newAcc.handle || newAcc.publicUrl}).`,
      platform: newAcc.platform,
      handle: newAcc.handle || detected.handle || newAcc.publicUrl,
      category: cat.name,
      categorySlug: cat.slug,
      countryCode: newAcc.countryCode,
      publicUrl: newAcc.publicUrl,
      autoApprove: false,
      ownerEmail,
    });
    if (created?.slug && newAcc.publicUrl) {
      if (newAccIconPreview?.url) {
        setCreatorMedia(created.slug, {
          imageType: newAccIconPreview.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE",
          src: newAccIconPreview.url,
          updatedAt: new Date().toISOString(),
        });
      } else {
        const endpoint =
          detected.targetType === "WEBSITE"
            ? `/api/v1/website/icon?url=${encodeURIComponent(newAcc.publicUrl)}`
            : `/api/v1/social/avatar?url=${encodeURIComponent(newAcc.publicUrl)}`;
        void fetch(endpoint)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            const fetchedUrl = data?.iconUrl ?? data?.avatarUrl;
            if (data?.ok && fetchedUrl) {
              setCreatorMedia(created.slug, {
                imageType: data.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE",
                src: fetchedUrl,
                updatedAt: new Date().toISOString(),
              });
            }
          })
          .catch(() => {});
      }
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
    setNewAccIconPreview(null);
    setShowAddModal(false);
    setTab("accounts");
  }

  function exportCsv() {
    const header = "Invoice,Account,Platform,Arena,Gateway,Status,AmountUSD,Currency,Date\n";
    const rows = filteredTransactions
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

  const myStudioStore = useMemo(
    () => (ownerEmail ? resolveStoreForOwner(studio, ownerEmail) : undefined),
    [studio, ownerEmail]
  );
  const canonicalBioHandle =
    myBioPage?.username || myStudioStore?.legacyBioUsername || myStudioStore?.handle;
  const myDigitalProductsCount = useMemo(
    () =>
      myStudioStore
        ? studio.offers.filter(
            (o) => o.storeId === myStudioStore.id && o.type === "DIGITAL_DOWNLOAD"
          ).length
        : 0,
    [studio.offers, myStudioStore]
  );
  const myCoursesCount = useMemo(
    () =>
      myStudioStore
        ? studio.offers.filter(
            (o) => o.storeId === myStudioStore.id && o.type === "COURSE"
          ).length
        : 0,
    [studio.offers, myStudioStore]
  );

  const myCollabCount = (ecosystem.collabMemberships ?? []).filter(
    (m) => m.memberEmail.toLowerCase() === ownerEmail.toLowerCase()
  ).length;
  // All Creator Panel + Studio menus merged here with zero duplicates
  const navItems: Array<{ id: DashTab; label: string; icon: typeof LayoutDashboard; badge?: string }> = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "digital-products", label: "Digital Products", icon: ShoppingBag, badge: myDigitalProductsCount > 0 ? String(myDigitalProductsCount) : undefined },
    { id: "courses", label: "Courses", icon: GraduationCap, badge: myCoursesCount > 0 ? String(myCoursesCount) : undefined },
    { id: "bio", label: "Store & Bio Page", icon: Link2, badge: myBioPage?.published || myStudioStore?.status === "LIVE" ? "Live" : undefined },
    { id: "studio-payments", label: "Store Payments & Links", icon: Wallet },
    { id: "affiliate", label: "Affiliate & Refer", icon: Gift, badge: "EARN" },
    { id: "accounts", label: "Social Channels", icon: Users, badge: String(myListings.length) },
    { id: "collabs", label: "Collabs", icon: Handshake, badge: String(myCollabCount > 0 ? myCollabCount : ecosystem.collaborations.length) },
    { id: "marketplace", label: "Marketplace", icon: ShoppingBag, badge: String(ecosystem.services.length) },
    { id: "brands", label: "Business Deals", icon: Sparkles, badge: String(ecosystem.campaigns.filter((c) => c.status !== "CLOSED").length) },
    { id: "subscription", label: "Bio Plan", icon: CreditCard, badge: plan.name.replace("Creator ", "") },
    { id: "cpc", label: "CPC Campaigns", icon: Megaphone, badge: myCampaigns.length > 0 ? String(myCampaigns.length) : undefined },
    { id: "plans", label: "Plans & Promotions", icon: Sparkles },
    { id: "following", label: "Following & Votes", icon: Heart, badge: String(followedListings.length) },
    { id: "transactions", label: "Invoices & Billing", icon: Receipt, badge: String(myTransactions.length) },
  ];

  const checklist = [
    {
      done: myListings.length > 0,
      title: "Connect a social media channel",
      desc: "Auto-detects official platform logo & profile photo.",
      action: () => setShowAddModal(true),
      cta: "Connect",
    },
    {
      done: verifiedCount > 0,
      title: "Verify channel ownership (no password)",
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
      title: "Publish your live Bio Page",
      desc: "Auto-syncs all connected channels into one link.",
      action: () => setTab("bio"),
      cta: "Open Builder",
    },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  const readinessPct = Math.round((doneCount / checklist.length) * 100);
  const ringRadius = 32;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (readinessPct / 100) * ringCirc;

  return (
    <>
    <PanelShell<DashTab>
      roleLabel={user?.role === "USER" ? "Fan" : "Creator"}
      title={
        tab === "overview"
          ? `Welcome back, ${profileDisplayName || user?.displayName || "Creator"}`
          : navItems.find((n) => n.id === tab)?.label ?? "Creator Dashboard"
      }
      subtitle={`Plan: ${plan.name} · Manage social channels, Bio Page, CPC ads, collabs & earnings.`}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      onProfileClick={() => setTab("profile")}
      avatarSrc={myMedia?.src}
      primaryAction={
        <div className="space-y-2">
          {canonicalBioHandle && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const url = `${typeof window !== "undefined" ? window.location.origin : "https://www.degepe.com"}/bio/${canonicalBioHandle}`;
                  void navigator.clipboard?.writeText(url);
                  setCopiedBioUrl(true);
                  setTimeout(() => setCopiedBioUrl(false), 1800);
                }}
                className="w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] py-1.5 px-2 text-[10.5px] font-bold text-slate-700 dark:text-[var(--fg)] hover:border-[#143df5] cursor-pointer truncate"
                title={`Copy /bio/${canonicalBioHandle}`}
              >
                {copiedBioUrl ? "✓ Copied!" : "Copy Bio URL"}
              </button>
              <Link
                href={`/store/${canonicalBioHandle}`}
                target="_blank"
                className="inline-flex items-center justify-center rounded-xl border border-[#EB5000]/35 bg-[#FFF1E8] dark:bg-[var(--accent-soft)] py-1.5 px-2 text-[10.5px] font-bold text-[#EB5000] hover:bg-[#EB5000] hover:text-white transition-colors truncate"
                title={`Open /store/${canonicalBioHandle}`}
              >
                Open Store ↗
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-xl bg-[#143df5] px-3 text-xs font-bold text-white shadow-sm hover:bg-[#0f31d1] cursor-pointer transition-colors"
          >
            <Plus className="h-4 w-4" /> Connect Channel
          </button>
        </div>
      }
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          {tab === "transactions" && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] px-3.5 text-xs font-bold hover:border-[#143df5] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
          {tab === "accounts" ? (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-4 text-xs font-bold text-white hover:bg-[#0f31d1] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Social Channel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTab("plans")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#143df5] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#0f31d1] cursor-pointer"
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> Promote profile
            </button>
          )}
        </div>
      }
    >
      {/* MOCKUP-ALIGNED CREATOR OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-5">
          {/* Upgraded Creator Command Center & Real Pain-Point Rescue Hub */}
          <CreatorDashboardUpgrade
            displayName={user?.displayName || "Creator"}
            bioHandle={myBioPage?.username || myStudioStore?.handle}
            planName={plan.name}
            feePct={plan.id === "UNLIMITED" ? 1 : plan.id === "PRO" ? 2 : 5}
            totalVotesReceived={totalVotesReceived}
            totalBioClicks={totalBioClicks}
            digitalProductsCount={myDigitalProductsCount}
            coursesCount={myCoursesCount}
            listingsCount={myListings.length}
            onJump={(next) => setTab(next as DashTab)}
          />

          {/* Top 3 Primary KPI Cards — Exact Creator Mockup Style */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:grid-cols-3">
            <PanelKpiCard
              label="Bio Page clicks"
              value={totalBioClicks.toLocaleString("en-US")}
              icon={Eye}
              iconTone="violet"
              delta={hasPublishedBio ? "Live" : "Draft"}
              deltaPositive={hasPublishedBio}
              sub="total link clicks"
              onClick={() => setTab("bio")}
            />
            <PanelKpiCard
              label="Organic votes & score"
              value={`${readinessPct}/100`}
              icon={Leaf}
              iconTone="emerald"
              delta={`${totalVotesReceived.toLocaleString("en-US")} votes`}
              deltaPositive
              sub={`${doneCount}/${checklist.length} done`}
              onClick={() => setTab("following")}
            />
            <PanelKpiCard
              label="CPC credits left"
              value={totalCpcCreditsLeft.toLocaleString("en-US")}
              icon={Users}
              iconTone="blue"
              delta={`${totalCpcValidClicks} verified`}
              deltaPositive
              sub={`${myListings.length} channels`}
              onClick={() => setTab("cpc")}
            />
          </div>

          {/* Primary Chart + Iconic Blue Sponsored Rank Card */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <PanelAreaChart
                title="Engagement & views over 7 days"
                subtitle="Bio clicks, free community votes & CPC delivery momentum"
                timeframes={["7D", "30D", "90D"]}
                defaultTimeframe="7D"
                badgeLabel={`${Math.max(totalBioClicks + totalVotesReceived, 0).toLocaleString("en-US")}`}
                data={[
                  { label: "Mon", value: Math.max(20, Math.round((totalBioClicks + totalVotesReceived) * 0.42)) },
                  { label: "Tue", value: Math.max(35, Math.round((totalBioClicks + totalVotesReceived) * 0.56)) },
                  { label: "Wed", value: Math.max(30, Math.round((totalBioClicks + totalVotesReceived) * 0.52)) },
                  { label: "Thu", value: Math.max(48, Math.round((totalBioClicks + totalVotesReceived) * 0.72)) },
                  { label: "Fri", value: Math.max(55, Math.round((totalBioClicks + totalVotesReceived) * 0.80)) },
                  { label: "Sat", value: Math.max(62, Math.round((totalBioClicks + totalVotesReceived) * 0.91)) },
                  { label: "Sun", value: Math.max(70, totalBioClicks + totalVotesReceived) },
                ]}
              />
            </div>

            {/* Electric Blue Sponsored Rank Card — Matches 06-Creator.png & 13-Creator-Mobile-App.png */}
            <div className="xl:col-span-4 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#143df5] via-[#0f34e8] to-[#0b27c4] p-5 sm:p-6 text-white shadow-[0_12px_30px_rgba(20,61,245,0.28)] flex flex-col justify-between gap-5">
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
              <div className="space-y-3 relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-white/95">
                    <Trophy className="h-4 w-4 text-amber-300" /> Sponsored rank
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold">
                    {verifiedCount > 0 ? "Verified" : "Unverified"}
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5 pt-1">
                  <span className="text-sm font-semibold text-white/80">Plan</span>
                  <span className="text-3xl sm:text-4xl font-black tracking-tight">
                    {plan.name.replace("Creator ", "")}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-3.5 text-xs">
                  <div>
                    <p className="text-white/70 font-medium">Channels</p>
                    <p className="mt-0.5 text-xl font-extrabold tabular-nums">
                      {myListings.length}
                    </p>
                  </div>
                  <div className="border-l border-white/15 pl-3">
                    <p className="text-white/70 font-medium">Total Spend</p>
                    <p className="mt-0.5 text-xl font-extrabold tabular-nums">
                      {formatUsdCents(totalSpendCents, { compact: true })}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTab("plans")}
                className="relative inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs sm:text-sm font-extrabold text-[#143df5] shadow-md hover:bg-blue-50 transition-colors cursor-pointer"
              >
                Promote profile &amp; boost rank <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Secondary Quick KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: "Social Channels", value: String(myListings.length), sub: `${verifiedCount} ownership verified`, tabId: "accounts" as DashTab, color: "var(--fg)" },
              { label: "Active Bio Plan", value: plan.name.replace("Creator ", ""), sub: `${formatUsdCents(plan.priceMonthlyUsdCents, { compact: true })}/mo`, tabId: "subscription" as DashTab, color: "#6d28d9" },
              { label: "Total Spend (USD)", value: formatUsdCents(totalSpendCents, { compact: true }), sub: `${myTransactions.length} payment record(s)`, tabId: "transactions" as DashTab, color: "#059669" },
            ].map((kpi) => (
              <button
                key={kpi.label}
                type="button"
                onClick={() => setTab(kpi.tabId)}
                className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 cursor-pointer transition-colors"
              >
                <p className="text-xs font-semibold text-slate-500 dark:text-[var(--fg-muted)]">{kpi.label}</p>
                <p className="mt-1 text-2xl font-black tabular-nums" style={{ color: kpi.color }}>
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-[var(--fg-muted)]">{kpi.sub}</p>
              </button>
            ))}
          </div>

          {/* Creator Analytics: Bar Chart + Donut Chart */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <PanelBarChart
              title="Performance breakdown"
              subtitle="Bio clicks, community votes, CPC clicks & credits."
              items={[
                { label: "Bio Clicks", value: totalBioClicks, color: "#8b5cf6" },
                { label: "Votes", value: totalVotesReceived, color: "#10b981" },
                { label: "CPC Clicks", value: totalCpcValidClicks, color: "var(--accent, #143df5)" },
                { label: "Credits", value: totalCpcCreditsLeft, color: "#0284c7" },
                { label: "Channels", value: myListings.length, color: "#f59e0b" },
              ]}
            />
            <PanelDonutChart
              title="Profile & engagement mix"
              subtitle="Organic readiness vs verified channel distribution."
              centerValue={`${readinessPct}%`}
              centerLabel="Readiness"
              segments={[
                { label: "Bio Link Clicks", value: Math.max(totalBioClicks, 0), color: "#8b5cf6" },
                { label: "Organic Votes", value: Math.max(totalVotesReceived, 0), color: "#10b981" },
                { label: "Verified CPC", value: Math.max(totalCpcValidClicks, 0), color: "var(--accent, #143df5)" },
                { label: "Checklist Done", value: Math.max(doneCount, 1), color: "#f59e0b", displayValue: `${doneCount}/${checklist.length}` },
              ]}
            />
          </div>

          {/* Readiness Ring + Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950 dark:text-[var(--fg)]">Profile Health</h2>
                  <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">{doneCount} of {checklist.length} milestones complete</p>
                </div>
                <svg width="76" height="76" viewBox="0 0 80 80" aria-label={`Profile readiness ${readinessPct} percent`} className="shrink-0">
                  <circle cx="40" cy="40" r={ringRadius} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="8" />
                  <circle
                    cx="40"
                    cy="40"
                    r={ringRadius}
                    fill="none"
                    stroke="#143df5"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 40 40)"
                  />
                  <text x="40" y="45" textAnchor="middle" fill="currentColor" fontSize="15" fontWeight="900">
                    {readinessPct}%
                  </text>
                </svg>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setTab("bio")} className="rounded-xl bg-[#143df5] px-3.5 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0f31d1]">
                  Open Live Bio
                </button>
                <button type="button" onClick={() => setTab("cpc")} className="rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-[var(--fg)] hover:border-[#143df5] cursor-pointer">
                  Track CPC
                </button>
                <button type="button" onClick={() => setTab("collabs")} className="rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-[var(--fg)] hover:border-[#143df5] cursor-pointer">
                  Collabs
                </button>
              </div>
            </div>

            <div className="lg:col-span-3 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-950 dark:text-[var(--fg)]">Creator Readiness Checklist</h2>
                <span className="rounded-full bg-[#e9efff] px-3 py-0.5 text-[11px] font-bold text-[#143df5] tabular-nums">
                  {doneCount} / {checklist.length} done
                </span>
              </div>
              <div className="divide-y divide-[#edf1f9] dark:divide-[var(--border)]">
                {checklist.map((step) => (
                  <div key={step.title} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {step.done ? (
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#10B981] mt-0.5" />
                      ) : (
                        <Circle className="h-4.5 w-4.5 shrink-0 text-slate-400 mt-0.5" />
                      )}
                      <div>
                        <p className={cn("text-xs font-bold", step.done ? "text-slate-400 line-through" : "text-slate-900 dark:text-[var(--fg)]")}>
                          {step.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">{step.desc}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={step.action}
                      className="shrink-0 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-1 text-[11px] font-bold text-slate-800 dark:text-[var(--fg)] hover:border-[#143df5] cursor-pointer"
                    >
                      {step.done ? "Review" : step.cta}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Ecosystem Modules — Stay Inside Your Single Panel */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setTab("collabs")}
              className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-colors space-y-1 text-left cursor-pointer"
            >
              <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] flex items-center justify-between">
                Collabs <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">Joined &amp; available collabs</p>
            </button>
            <button
              type="button"
              onClick={() => setTab("marketplace")}
              className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-colors space-y-1 text-left cursor-pointer"
            >
              <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] flex items-center justify-between">
                Marketplace <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">Sell &amp; order creator services</p>
            </button>
            <button
              type="button"
              onClick={() => setTab("cpc")}
              className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-colors space-y-1 text-left cursor-pointer"
            >
              <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] flex items-center justify-between">
                CPC Campaigns <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">Buy verified click credits</p>
            </button>
            <Link
              href="/battles"
              className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-colors space-y-1"
            >
              <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] flex items-center justify-between">
                Creator Battles <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)]">Compete for community votes</p>
            </Link>
          </div>
        </div>
      )}

          {/* SOCIAL CHANNELS (renamed from My Profiles) */}
          {tab === "accounts" && (
            <div className="grid gap-4 md:grid-cols-2">
              {myListings.length === 0 ? (
                <div className="md:col-span-2 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
                  <p className="text-sm font-bold text-[var(--fg)]">No social channels connected yet</p>
                  <p className="text-xs text-[var(--fg-muted)]">Connect your YouTube, Instagram, X, or other channel to auto-sync into your Bio Page.</p>
                  <button type="button" onClick={() => setShowAddModal(true)} className="rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                    + Connect First Channel
                  </button>
                </div>
              ) : (
                myListings.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CreatorAvatarWithBadge
                          name={acc.displayName}
                          initials={acc.initials}
                          src={platform.creatorMedia[acc.slug]?.src}
                          imageType={platform.creatorMedia[acc.slug]?.imageType ?? "INITIALS"}
                          accentGradient={acc.accentColor}
                          sizePx={44}
                          platform={acc.platform}
                          badgeSizePx={16}
                          surfaceClassName="bg-[var(--surface)]"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h2 className="truncate text-sm font-bold text-[var(--fg)]">{acc.displayName}</h2>
                            {acc.isVerified && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-[#10B981]">
                                <ShieldCheck className="h-3 w-3" />
                                {acc.verificationMethod ? getVerificationMethodLabel(acc.verificationMethod) : "Verified"}
                              </span>
                            )}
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

                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 border-y border-[var(--border)] py-3 text-center">
                      {(
                        [
                          { key: "QUARTERLY" as const, label: "3 Months" },
                          { key: "MONTHLY" as const, label: "Monthly" },
                          { key: "WEEKLY" as const, label: "Weekly" },
                          { key: "DAILY" as const, label: "Daily" },
                        ]
                      ).map((arena) => (
                        <div key={arena.key}>
                          <p className="text-[10px] font-medium text-[var(--fg-muted)]">{arena.label}</p>
                          <p className="text-xs font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                            {formatUsdCents(acc.bids[arena.key] ?? 0, { compact: true })}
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

                    {/* Live Sponsorship Term & Auto-Shift Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[11px]">
                      {isListingActivelySponsored(acc) ? (
                        <>
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            Active Sponsored (3 Months · $1+) · {getRemainingSponsorshipDays(acc)}d left
                          </span>
                          <span className="text-[var(--fg-muted)]">
                            Auto-shifts to Free on {formatShortDate(acc.sponsoredExpiresAt)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            People&apos;s Choice — Free Board{isListingSponsorshipExpired(acc) ? " (Auto-shifted after expiry)" : ""}
                          </span>
                          <span className="text-[var(--fg-muted)]">
                            Sponsor: 3 mo ($1+)
                          </span>
                        </>
                      )}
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
                          title="Edit channel"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteListing(acc.id);
                            removeLinkedChannelData({
                              listingId: acc.id,
                              slug: acc.slug,
                              publicUrl: acc.publicUrl,
                            });
                            removeEngagementForListings([acc.id]);
                          }}
                          title="Delete channel and all linked bio links, campaigns & media"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/checkout?listing=${acc.id}&arena=3-months&plan=QUARTERLY&bid=${Math.max(1, Math.floor((acc.bids.QUARTERLY ?? 0) / 100) + 1)}`}
                          className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                          style={{ backgroundColor: "var(--accent)" }}
                        >
                          3m ($1+) <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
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
                ))
              )}
            </div>
          )}

          {/* ADVANCED PLANS & PROMOTIONS */}
          {tab === "plans" && (
            <div className="space-y-6">
              {/* Interactive Goal Recommender */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[var(--fg)]">Choose Your Growth Goal</h2>
                    <p className="text-xs text-[var(--fg-muted)]">Select what you want to achieve and we&apos;ll highlight the best fit.</p>
                  </div>
                  <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1 text-xs font-bold">
                    {[
                      { id: "bio" as const, label: "All Links Hub" },
                      { id: "clicks" as const, label: "Targeted Clicks" },
                      { id: "rank" as const, label: "Top Leaderboard" },
                    ].map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setPromoGoal(g.id)}
                        className={cn("rounded-lg px-3 py-1.5 cursor-pointer", promoGoal === g.id ? "text-white" : "text-[var(--fg-muted)]")}
                        style={promoGoal === g.id ? { backgroundColor: "var(--accent)" } : undefined}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className={cn("flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition-all", promoGoal === "bio" ? "border-[var(--accent)] bg-[var(--surface-tint-1)] ring-1 ring-[var(--accent)]/30" : "border-[var(--border)] bg-[var(--bg)]")}>
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>Bio Link Plans</p>
                      <h3 className="text-xl font-black text-[var(--fg)]">$0 – $10<span className="text-xs font-normal text-[var(--fg-muted)]">/mo</span></h3>
                      <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />1 to Unlimited social links</li>
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />Live instant auto-sync Bio Builder</li>
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />Remove Degepe badge (Pro+)</li>
                      </ul>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const pro = SUBSCRIPTION_PLANS.find((p) => p.id === "PRO")!;
                          setQuickCheckoutItem({
                            kind: "BIO_PLAN",
                            id: "plan-pro",
                            tier: "PRO",
                            name: pro.name,
                            priceUsdCents: pro.priceMonthlyUsdCents,
                            billingLabel: "Monthly",
                            description: "Popular creator tier with all 4 templates & no Degepe badge.",
                            features: pro.features,
                          });
                        }}
                        className="flex-1 rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        Subscribe Pro ($3)
                      </button>
                      <button type="button" onClick={() => setTab("subscription")} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-bold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]">
                        All
                      </button>
                    </div>
                  </div>

                  <div className={cn("flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition-all", promoGoal === "clicks" ? "border-[var(--accent)] bg-[var(--surface-tint-1)] ring-1 ring-[var(--accent)]/30" : "border-[var(--border)] bg-[var(--bg)]")}>
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">CPC Click Packages</p>
                      <h3 className="text-xl font-black text-[var(--fg)]">$5 · $10 · $20 · $50</h3>
                      <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />1,000 to 20,000 verified clicks</li>
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />5-layer fraud &amp; bot shield</li>
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />Real-time click log &amp; CSV export</li>
                      </ul>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const growth = platform.cpcPackages.find((p) => p.id === "cpc-growth") ?? platform.cpcPackages[0];
                          if (!growth) return;
                          setQuickCheckoutItem({
                            kind: "CPC_CAMPAIGN",
                            id: growth.id,
                            name: growth.name,
                            priceUsdCents: growth.priceUsdCents,
                            clickCredits: growth.clickCredits,
                            billingLabel: `${growth.clickCredits.toLocaleString()} credits`,
                            description: growth.description,
                            features: [],
                          });
                        }}
                        className="flex-1 rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        Buy Growth ($10)
                      </button>
                      <button type="button" onClick={() => setTab("cpc")} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-bold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]">
                        All
                      </button>
                    </div>
                  </div>

                  <div className={cn("flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition-all", promoGoal === "rank" ? "border-[var(--accent)] bg-[var(--surface-tint-1)] ring-1 ring-[var(--accent)]/30" : "border-[var(--border)] bg-[var(--bg)]")}>
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-violet-600">Sponsored Leaderboard</p>
                      <h3 className="text-xl font-black text-[var(--fg)]">From $1.00 USD</h3>
                      <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />3 Months, Monthly, Weekly &amp; Daily</li>
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />6 Mo ($1+ min) or 1 Yr ($2+ min) layout</li>
                        <li className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />Auto-shifts to Free board after expiry</li>
                      </ul>
                    </div>
                    <Link href="/promote" className="block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 text-center text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]">
                      Claim Leaderboard Rank →
                    </Link>
                  </div>
                </div>
              </div>

              {/* Comparison Table */}
              <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60 text-[var(--fg-muted)]">
                    <tr>
                      <th className="p-4 font-bold">Option</th>
                      <th className="p-4 font-bold">Best For</th>
                      <th className="p-4 font-bold">Billing</th>
                      <th className="p-4 font-bold">Tracking</th>
                      <th className="p-4 font-bold">Organic Votes Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    <tr><td className="p-4 font-bold text-[var(--fg)]">Bio Plans</td><td className="p-4 text-[var(--fg-muted)]">Link-in-bio hub</td><td className="p-4">Monthly ($0–$10)</td><td className="p-4 text-emerald-600 font-semibold">Live Link Clicks</td><td className="p-4">Independent</td></tr>
                    <tr><td className="p-4 font-bold text-[var(--fg)]">CPC Campaigns</td><td className="p-4 text-[var(--fg-muted)]">Targeted discovery traffic</td><td className="p-4">Prepaid Credits ($5+)</td><td className="p-4 text-emerald-600 font-semibold">5-Layer Click Log</td><td className="p-4">Independent</td></tr>
                    <tr><td className="p-4 font-bold text-[var(--fg)]">Leaderboard Bids</td><td className="p-4 text-[var(--fg-muted)]">Maximum top-fold visibility</td><td className="p-4">Incremental Bid ($1+)</td><td className="p-4 text-emerald-600 font-semibold">Rank &amp; Receipts</td><td className="p-4">Independent</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADVANCED PROFILE SETTINGS (Persisted across refresh & re-login) */}
          {tab === "profile" && (
            <div className="space-y-6">
              {profileNotice && (
                <div className={cn("rounded-xl border px-4 py-2.5 text-xs font-bold flex items-center gap-2", profileNotice.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-500")}>
                  <Check className="h-4 w-4 shrink-0" />
                  {profileNotice.text}
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[var(--fg)]">Account Profile Photo</h2>
                    <p className="text-xs text-[var(--fg-muted)]">Shown in the top header chip, sidebar, and creator workspace.</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-600">
                    <Database className="h-3 w-3" /> Persisted on refresh &amp; login
                  </span>
                </div>
                <ImageUploadWidget
                  slug={profileSlug}
                  displayName={profileDisplayName || user?.displayName || "Creator"}
                  initials={(profileDisplayName || user?.displayName || "CR").slice(0, 2).toUpperCase()}
                  accentColor="from-emerald-500 to-teal-600"
                />
              </div>

              {/* Extended Identity & Preferences Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleanUser = normalizeUsername(profileUsername);
                  if (cleanUser && !profileUsernameOk) {
                    flashProfile(false, "Please select an available unique username before saving.");
                    return;
                  }
                  if (cleanUser && myBioPage && cleanUser !== myBioPage.username) {
                    renameBioPage(myBioPage.username, cleanUser, {
                      ...myBioPage,
                      username: cleanUser,
                      displayName: profileDisplayName.trim() || myBioPage.displayName,
                    });
                  }
                  if (cleanUser && myStudioStore) {
                    createOrUpdateStore({
                      storeId: myStudioStore.id,
                      ownerEmail: myStudioStore.ownerEmail,
                      handle: cleanUser,
                      legacyBioUsername: cleanUser,
                      displayName: profileDisplayName.trim() || myStudioStore.displayName,
                    });
                  }
                  if (cleanUser) setProfileUsername(cleanUser);
                  saveAccountProfilePrefs(ownerEmail, {
                    displayName: profileDisplayName.trim() || user?.displayName || "Creator",
                    username: cleanUser || undefined,
                    headline: profileHeadline.trim(),
                    bio: profileBio.trim(),
                    country: profileCountry,
                    currency: profileCurrency,
                    website: profileWebsite.trim(),
                  });
                  flashProfile(true, `Profile & @${cleanUser || "username"} saved permanently across all pages!`);
                }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    <Globe2 className="h-4 w-4" style={{ color: "var(--accent)" }} /> Creator Identity &amp; Regional Preferences
                  </h3>
                  <span className="text-[11px] font-mono text-[var(--fg-muted)]">{ownerEmail}</span>
                </div>

                <UsernamePicker
                  id="profile-username"
                  label="Unique Username (used for your Bio Page & profile)"
                  value={profileUsername}
                  currentUsername={myBioPage?.username}
                  takenLocal={[
                    ...Object.keys(platform.bioPages),
                    ...state.listings
                      .filter((l) => !myListingSlugSet.has(normalizeUsername(l.slug)))
                      .map((l) => l.slug),
                  ]}
                  onChange={setProfileUsername}
                  onAvailabilityChange={(avail) => setProfileUsernameOk(avail)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-[var(--fg-muted)]">Display Name</label>
                    <input value={profileDisplayName} onChange={(e) => setProfileDisplayName(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]" />
                  </div>
                  <div>
                    <label className="font-semibold text-[var(--fg-muted)]">Headline</label>
                    <input value={profileHeadline} onChange={(e) => setProfileHeadline(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]" />
                  </div>
                  <div>
                    <label className="font-semibold text-[var(--fg-muted)]">Country</label>
                    <select value={profileCountry} onChange={(e) => setProfileCountry(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]">
                      {["IN", "US", "GB", "CA", "AU", "AE", "DE", "SG", "JP"].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[var(--fg-muted)]">Display Currency</label>
                    <select value={profileCurrency} onChange={(e) => setProfileCurrency(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]">
                      {["USD", "INR", "EUR", "GBP", "CAD", "AUD", "AED", "SGD"].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-semibold text-[var(--fg-muted)]">Website / Portfolio URL</label>
                    <input type="url" placeholder="https://yourdomain.com" value={profileWebsite} onChange={(e) => setProfileWebsite(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-semibold text-[var(--fg-muted)]">About / Bio</label>
                    <textarea rows={2} value={profileBio} onChange={(e) => setProfileBio(e.target.value)} placeholder="Tell brands and fans what you create..." className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--fg)]" />
                  </div>
                </div>

                <button type="submit" className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer hover:opacity-90" style={{ backgroundColor: "var(--accent)" }}>
                  Save Profile Settings
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newPassword.length < 8) {
                      flashProfile(false, "New password must be at least 8 characters.");
                      return;
                    }
                    if (newPassword !== confirmPassword) {
                      flashProfile(false, "New password and confirmation do not match.");
                      return;
                    }
                    const ts = new Date().toISOString();
                    saveAccountProfilePrefs(ownerEmail, { passwordOverride: newPassword, passwordUpdatedAt: ts });
                    setPasswordUpdatedAt(ts);
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                    flashProfile(true, "Password updated & saved across re-login!");
                  }}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[var(--fg)]">Change Password</h3>
                    {passwordUpdatedAt && (
                      <span className="text-[10px] text-emerald-600 font-semibold">
                        Updated {new Date(passwordUpdatedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" placeholder="Current password" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="New password (min 8 chars)" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" placeholder="Confirm new password" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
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
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    Protect your Creator Panel with two-factor verification. Your toggle preference persists across refresh and future logins.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !twoFactorEnabled;
                      setTwoFactorEnabled(next);
                      saveAccountProfilePrefs(ownerEmail, { twoFactorEnabled: next });
                      flashProfile(true, next ? "Two-Factor Authentication enabled & persisted." : "Two-Factor Authentication disabled.");
                    }}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    {twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
                  </button>
                </div>
              </div>

              {/* Danger Zone: Delete Bio Page & All Connected Social Channels */}
              <div className="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                    Danger Zone — Delete Bio Page &amp; Connected Social Channels
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Deleting your Bio Page also permanently deletes all <strong>{myListings.length}</strong> connected social channels/websites, their media, and campaigns.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileDeleteBioModal(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Bio &amp; Channels
                </button>
              </div>
            </div>
          )}

          {/* DIGITAL PRODUCTS (merged from Creator Studio) */}
          {tab === "digital-products" && (
            <NativeCreatorToolkit
              initialTab="digital-products"
              ownerEmail={ownerEmail}
              compact
              hideNav
              onNavigateTab={(next) => {
                if (next === "payments") setTab("studio-payments");
                else if (next === "store") {
                  setBioSubTab("store");
                  setTab("bio");
                } else if (next === "refer") setTab("affiliate");
                else setTab(next);
              }}
            />
          )}

          {/* COURSES (merged from Creator Studio) */}
          {tab === "courses" && (
            <NativeCreatorToolkit
              initialTab="courses"
              ownerEmail={ownerEmail}
              compact
              hideNav
              onNavigateTab={(next) => {
                if (next === "payments") setTab("studio-payments");
                else if (next === "store") {
                  setBioSubTab("store");
                  setTab("bio");
                } else if (next === "refer") setTab("affiliate");
                else setTab(next);
              }}
            />
          )}

          {/* STORE PAYMENTS & DIRECT PAYMENT LINKS (merged from Creator Studio) */}
          {tab === "studio-payments" && (
            <NativeCreatorToolkit
              initialTab="payments"
              ownerEmail={ownerEmail}
              compact
              hideNav
              onNavigateTab={(next) => {
                if (next === "payments") setTab("studio-payments");
                else if (next === "store") {
                  setBioSubTab("store");
                  setTab("bio");
                } else if (next === "refer") setTab("affiliate");
                else setTab(next);
              }}
            />
          )}

          {tab === "affiliate" && (
            <CreatorAffiliateTab
              ownerEmail={ownerEmail}
              displayName={user?.displayName || profileDisplayName || "Creator"}
              handleHint={profileUsername || myBioPage?.username}
            />
          )}

          {tab === "bio" && (
            <div className="space-y-4">
              {/* Unified 2-Tab Switcher matching the public Bio & Store page */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2">
                <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setBioSubTab("bio")}
                    className={cn(
                      "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors cursor-pointer",
                      bioSubTab === "bio"
                        ? "text-white shadow-xs"
                        : "text-[var(--fg-muted)] hover:bg-[var(--bg)] hover:text-[var(--fg)]"
                    )}
                    style={bioSubTab === "bio" ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    <Link2 className="h-4 w-4" />
                    <span>Bio Page (/bio)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBioSubTab("store")}
                    className={cn(
                      "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors cursor-pointer",
                      bioSubTab === "store"
                        ? "text-white shadow-xs"
                        : "text-[var(--fg-muted)] hover:bg-[var(--bg)] hover:text-[var(--fg)]"
                    )}
                    style={bioSubTab === "store" ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Dedicated Store (/store)</span>
                  </button>
                </div>
                {canonicalBioHandle && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/bio/${canonicalBioHandle}`}
                      target="_blank"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)]"
                    >
                      Open Bio <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/store/${canonicalBioHandle}`}
                      target="_blank"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      Open Store <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>

              {bioSubTab === "bio" ? (
                <CreatorBioBuilderTab />
              ) : (
                <NativeCreatorToolkit
                  initialTab="store"
                  ownerEmail={ownerEmail}
                  compact
                  hideNav
                  onNavigateTab={(next) => {
                    if (next === "payments") setTab("studio-payments");
                    else if (next === "refer") setTab("affiliate");
                    else if (next === "store") setBioSubTab("store");
                    else setTab(next);
                  }}
                />
              )}
            </div>
          )}

          {/* COLLABORATIONS (In-Panel Workspace) */}
          {tab === "collabs" && <CreatorCollabsTab />}

          {/* MARKETPLACE (In-Panel Services & Orders) */}
          {tab === "marketplace" && <CreatorMarketplaceTab />}
          {tab === "brands" && <CreatorBrandDealsTab />}

          {/* SUBSCRIPTION */}
          {tab === "subscription" && <CreatorSubscriptionTab />}

          {/* CPC CAMPAIGNS */}
          {tab === "cpc" && <CreatorCpcTab />}

          {/* ADVANCED FOLLOWING & VOTES */}
          {tab === "following" && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Creators Followed</p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-[var(--fg)]">{followedListings.length}</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Combined Free Votes</p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-emerald-600">{combinedFollowedVotes.toLocaleString()}</p>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Daily Vote Limit</p>
                  <p className="mt-1 text-2xl font-black tabular-nums" style={{ color: "var(--accent)" }}>1 / category</p>
                </div>
              </div>

              {/* Search, Filter & View Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={followQuery}
                      onChange={(e) => setFollowQuery(e.target.value)}
                      placeholder="Filter followed creators..."
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)]"
                    />
                  </div>
                  <select
                    aria-label="Filter by platform"
                    value={followPlatformFilter}
                    onChange={(e) => setFollowPlatformFilter(e.target.value)}
                    className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]"
                  >
                    <option value="ALL">All Platforms</option>
                    {followPlatforms.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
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

              {filteredFollowed.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--fg-muted)]">
                  No followed creators match your filter.
                </div>
              ) : (
                <div className={cn(followView === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" : "space-y-3")}>
                  {filteredFollowed.map((f) => (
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
                Free daily voting: 1 vote per social category per day. Your follows and votes persist across refresh &amp; re-login.
              </p>
            </div>
          )}

          {/* ADVANCED PAYMENTS & INVOICES */}
          {tab === "transactions" && (
            <div className="space-y-4">
              {/* Advanced 6-Metric Payment KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Total Spend</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-emerald-600">{formatUsdCents(totalSpendCents)}</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Succeeded</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-[#10B981]">{succeededTxCount}</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Pending</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-blue-600">{pendingTxCount}</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Refunded</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-amber-600">{refundedTxCount}</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Gateway Fees</p>
                  <p className="mt-1 text-xl font-black tabular-nums text-[var(--fg)]">{formatUsdCents(totalFeesCents)}</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Avg Order</p>
                  <p className="mt-1 text-xl font-black tabular-nums" style={{ color: "var(--accent)" }}>{formatUsdCents(avgOrderCents)}</p>
                </div>
              </div>

              {/* Advanced Filters & Sort */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Search invoice #, gateway ref, account..."
                    className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)]"
                  />
                </div>
                <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value)} className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]">
                  <option value="ALL">All Types</option>
                  <option value="BIO_PLAN">Bio Plans</option>
                  <option value="CPC_CAMPAIGN">CPC Campaigns</option>
                  <option value="LEADERBOARD_BID">Leaderboard Bids</option>
                </select>
                <select value={txGatewayFilter} onChange={(e) => setTxGatewayFilter(e.target.value)} className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]">
                  <option value="ALL">All Gateways</option>
                  <option value="STRIPE">Stripe</option>
                  <option value="PAYPAL">PayPal</option>
                  <option value="SKRILL">Skrill</option>
                </select>
                <select value={txStatusFilter} onChange={(e) => setTxStatusFilter(e.target.value)} className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]">
                  <option value="ALL">All Statuses</option>
                  <option value="SUCCEEDED">Succeeded</option>
                  <option value="PENDING">Pending</option>
                  <option value="FAILED">Failed</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
                <select value={txSort} onChange={(e) => setTxSort(e.target.value as typeof txSort)} className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]">
                  <option value="NEWEST">Newest First</option>
                  <option value="OLDEST">Oldest First</option>
                  <option value="HIGHEST">Highest Amount</option>
                  <option value="LOWEST">Lowest Amount</option>
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-[var(--fg-muted)]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Invoice</th>
                      <th className="px-4 py-3 font-bold">Account</th>
                      <th className="px-4 py-3 font-bold">Arena</th>
                      <th className="px-4 py-3 font-bold">Gateway</th>
                      <th className="px-4 py-3 font-bold text-right">Amount</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold">Date</th>
                      <th className="px-4 py-3 font-bold text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredTransactions.map((tx) => (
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
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedReceipt(tx)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                            >
                              <Printer className="h-3 w-3" /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadInvoiceFile(tx, ownerEmail)}
                              title="Download Invoice"
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
    </PanelShell>

      {/* Direct Package Checkout Modal from Plans & Promotions */}
      {quickCheckoutItem && (
        <PackageCheckoutModal
          item={quickCheckoutItem}
          onClose={() => setQuickCheckoutItem(null)}
        />
      )}

      {/* Profile Delete Bio & Connected Social Channels Confirmation Modal */}
      {showProfileDeleteBioModal && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setShowProfileDeleteBioModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-rose-600">
              Delete Bio Page &amp; All Connected Channels?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This permanently removes your Bio Page ({myBioPage ? `@${myBioPage.username}` : "if created"}), banner, avatar, all bio links, <strong>{myListings.length}</strong> connected social channel(s)/website(s), and linked CPC campaigns.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowProfileDeleteBioModal(false)}
                className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const ids = myListings.map((l) => l.id);
                  const slugs = myListings.map((l) => l.slug);
                  deleteBioPage(myBioPage?.username ?? profileUsername, {
                    ownerEmail,
                    channelListingIds: ids,
                    channelSlugs: slugs,
                  });
                  if (ids.length > 0) {
                    deleteListingsByIds(ids);
                    removeEngagementForListings(ids);
                  }
                  saveAccountProfilePrefs(ownerEmail, { username: undefined });
                  setProfileUsername("");
                  setShowProfileDeleteBioModal(false);
                  flashProfile(true, `Bio Page and ${ids.length} connected channel(s) permanently deleted.`);
                }}
                className="h-10 flex-1 rounded-xl bg-rose-600 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
              >
                Yes, Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable & Downloadable Invoice Modal */}
      {selectedReceipt && (
        <InvoiceViewerModal
          tx={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}

      {/* Step-by-Step Ownership Verification Guide Popup */}
      {verifyGuideListing && (
        <VerifyOwnershipModal
          listing={verifyGuideListing}
          onClose={() => setVerifyGuideListing(null)}
          onVerified={(listingId, meta) => {
            updateListing(listingId, {
              isVerified: true,
              verificationMethod: meta?.method,
              verifiedAt: meta?.verifiedAt ?? new Date().toISOString(),
              verifiedHost: meta?.host,
              detectedType: meta?.targetType,
            });
            setListingStatus(listingId, "APPROVED");
            setVerifyMsg((m) => ({
              ...m,
              [listingId]: {
                ok: true,
                text: `Ownership verified (${meta?.methodLabel ?? "Verified"}) & approved! Fetching profile image...`,
              },
            }));

            // Automatically fetch & persist the verified account's profile picture / website icon
            const target = state.listings.find((l) => l.id === listingId) ?? verifyGuideListing;
            const existingMedia = platform.creatorMedia[target.slug];
            const hasCustomUpload =
              existingMedia?.src &&
              existingMedia.imageType !== "INITIALS" &&
              existingMedia.imageType !== "SOCIAL_IMAGE";
            if (!hasCustomUpload && target.publicUrl) {
              if (meta?.avatarUrl) {
                const imgType = meta.avatarKind === "logo" ? "LOGO" : "SOCIAL_IMAGE";
                syncAvatarToBioAndMedia(target, meta.avatarUrl, imgType);
                setVerifyMsg((m) => ({
                  ...m,
                  [listingId]: {
                    ok: true,
                    text: `Ownership verified (${meta?.methodLabel ?? "Verified"}) & profile image synced to your bio!`,
                  },
                }));
              } else {
                void fetchVerifiedAccountAvatar(target.publicUrl, target.platform).then((avatar) => {
                  if (avatar.ok && avatar.src) {
                    syncAvatarToBioAndMedia(target, avatar.src, avatar.imageType ?? "SOCIAL_IMAGE");
                    setVerifyMsg((m) => ({
                      ...m,
                      [listingId]: {
                        ok: true,
                        text: `Ownership verified (${meta?.methodLabel ?? "Verified"}) & profile image synced to your bio!`,
                      },
                    }));
                  }
                });
              }
            }
          }}
        />
      )}

      {/* Connect Social Channel Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PlatformIcon platform={newAcc.platform} sizePx={24} />
                <h2 className="text-lg font-bold text-[var(--fg)]">Connect Social Channel</h2>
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
                <CreatorAvatarWithBadge
                  name={newAcc.displayName || newAcc.platform}
                  src={newAccIconPreview?.url}
                  imageType={newAccIconPreview ? (newAccIconPreview.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE") : "INITIALS"}
                  sizePx={42}
                  platform={newAcc.platform}
                  badgeSizePx={16}
                  surfaceClassName="bg-[var(--bg)]"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--fg)]">
                    {newAcc.displayName || (newAcc.platform === "Website" ? (newAcc.handle || "Your Website") : `Your ${newAcc.platform} Channel`)}
                  </p>
                  <p className="truncate text-xs text-[var(--fg-muted)]">
                    {newAcc.platform} · {INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug)?.name ?? "Website"}
                    {fetchingNewAccIcon ? " · Fetching icon..." : newAccIconPreview ? ` · Auto ${newAccIconPreview.kind}` : ""}
                  </p>
                </div>
              </div>
              <CategoryIcon
                name={INITIAL_CATEGORIES.find((c) => c.slug === newAcc.categorySlug)?.icon ?? "Globe"}
                slug={newAcc.categorySlug}
                className="h-6 w-6"
              />
            </div>

            <form onSubmit={handleAddAccount} className="space-y-3">
              <div>
                <label htmlFor="add-url" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                  Social Channel or Website URL (auto-detects platform, favicon/logo &amp; verification guide)
                </label>
                <input
                  id="add-url"
                  type="url"
                  required
                  placeholder="https://yourwebsite.com or https://instagram.com/yourbrand"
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
                    const detected = detectOwnershipTarget(newAcc.publicUrl);
                    const code = generateBioVerificationCode(
                      normalizeSocialUrlForLock(newAcc.publicUrl) ?? newAcc.publicUrl
                    );
                    return (
                      <div className="mt-1.5 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] text-[var(--fg)]">
                        Auto-detected:{" "}
                        <strong style={{ color: "var(--accent)" }}>
                          {detected.targetType === "WEBSITE" ? `Website (${detected.domain})` : `${detected.platform}`}
                        </strong>{" "}
                        · Token: <strong className="font-mono" style={{ color: "var(--accent)" }}>{code}</strong>{" "}
                        {detected.targetType === "WEBSITE"
                          ? "(verify via DNS TXT, Meta Tag, or File after saving)"
                          : "(verify via Bio / About guide after saving)"}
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
                Save Social Channel
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Channel Modal */}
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
              <h3 className="text-base font-bold text-[var(--fg)]">Edit Social Channel</h3>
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
                placeholder="Public Channel URL"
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
    </>
  );
}


function CreatorBrandDealsTab() {
  const { user } = useLocalAuth();
  const { ecosystem, applyToBrandCampaign, submitBrandDealProof, respondToAgencyInvite } = useEcosystemStore();
  const [detailCampaign, setDetailCampaign] = useState<BrandCampaign | null>(null);
  const [applyCampaign, setApplyCampaign] = useState<BrandCampaign | null>(null);
  const [proofDealId, setProofDealId] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofNote, setProofNote] = useState("");
  const [pitch, setPitch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const openCampaigns = ecosystem.campaigns.filter((c) => c.status !== "CLOSED");
  const allDeals = ecosystem.brandDeals ?? [];
  const proofDeal = allDeals.find((d) => d.id === proofDealId) ?? null;
  const myAgencyInvites = (ecosystem.agencyRoster ?? []).filter((m) => {
    if (!user) return false;
    const matchEmail = m.email && m.email.toLowerCase() === user.email.toLowerCase();
    const matchHandle =
      user.displayName &&
      m.handle.toLowerCase().includes(user.displayName.toLowerCase().replace(/\s+/g, ""));
    return matchEmail || matchHandle;
  });

  function formatDealMoney(cents: number, currency: "USD" | "INR" = "USD") {
    const whole = Math.round(cents / 100);
    return currency === "INR"
      ? `₹${whole.toLocaleString("en-IN")}`
      : `$${whole.toLocaleString("en-US")}`;
  }

  function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!applyCampaign || !user) return;
    const created = applyToBrandCampaign(applyCampaign.id, {
      creatorName: user.displayName,
      creatorEmail: user.email,
      creatorHandle: `@${user.displayName.toLowerCase().replace(/\s+/g, "")}`,
      platform: applyCampaign.platform,
      pitch: pitch.trim() || "Interested in collaborating on this brand campaign.",
    });
    const isDirect = applyCampaign.approvalMode === "DIRECT_APPROVED";
    setApplyCampaign(null);
    setPitch("");
    setToast(
      isDirect && created?.status === "APPROVED"
        ? `Directly Approved for "${applyCampaign.title}"!`
        : `Application sent to ${applyCampaign.brandName} for review.`
    );
    setTimeout(() => setToast(null), 4000);
  }

  function handleSubmitProof(e: React.FormEvent) {
    e.preventDefault();
    if (!proofDeal || !proofUrl.trim()) return;
    submitBrandDealProof(proofDeal.id, proofUrl.trim(), proofNote.trim());
    setToast(`Proof submitted for "${proofDeal.campaignTitle}". Brand will review & queue payout.`);
    setProofDealId(null);
    setProofUrl("");
    setProofNote("");
    setTimeout(() => setToast(null), 4500);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[var(--fg)]">
            Brand Deals &amp; Sponsorships ({openCampaigns.length})
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Apply to verified brands, track escrow deposits, submit promotion proof, and receive net payouts.
          </p>
        </div>
        <Link
          href="/brands"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)]"
        >
          Open /brands Page
        </Link>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {toast}
        </div>
      )}

      {/* CONSENT-FIRST AGENCY REPRESENTATION INVITES */}
      {myAgencyInvites.length > 0 && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">
              Agency Representation Requests ({myAgencyInvites.length})
            </h3>
            <span className="text-[10.5px] font-bold text-emerald-600">
              Consent-First Protected
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {myAgencyInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[var(--fg)]">
                    {inv.creatorName} · {inv.platform}
                  </p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Proposed Split: <strong>{inv.commissionPct}% Agency</strong> · Status:{" "}
                    <strong>{inv.consentStatus}</strong>
                  </p>
                </div>
                {inv.consentStatus === "PENDING_CONSENT" ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        respondToAgencyInvite(inv.id, "AUTHORIZED");
                        setToast("Agency representation authorized!");
                        setTimeout(() => setToast(null), 3500);
                      }}
                      className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Authorize
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        respondToAgencyInvite(inv.id, "DECLINED");
                        setToast("Agency invitation declined.");
                        setTimeout(() => setToast(null), 3500);
                      }}
                      className="rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-bold text-rose-600 cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    Authorized ✓
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MY ESCROW DEALS & PAYOUTS */}
      {allDeals.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-[var(--fg)]">
            Escrow Deals &amp; Payout Status ({allDeals.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allDeals.map((deal) => (
              <div
                key={deal.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-bold text-[var(--fg-muted)]">
                      {deal.brandName} · {deal.platform} · {deal.currency}
                    </p>
                    <h4 className="text-sm font-extrabold text-[var(--fg)] truncate">
                      {deal.campaignTitle}
                    </h4>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      deal.status === "RELEASED_TO_CREATOR"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : deal.status === "DISPUTED"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : deal.status === "APPROVED_PAYOUT_PENDING"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                    }`}
                  >
                    {deal.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg)] px-3 py-2 text-[11px]">
                  <span className="text-[var(--fg-muted)]">
                    Total: <strong className="text-[var(--fg)]">{formatDealMoney(deal.amountCents, deal.currency)}</strong>
                  </span>
                  <span className="text-[var(--fg-muted)]">
                    Fee ({deal.platformFeePct}%): <strong>{formatDealMoney(deal.platformFeeCents, deal.currency)}</strong>
                  </span>
                  <span className="font-extrabold text-emerald-600">
                    Your Payout: {formatDealMoney(deal.creatorNetCents, deal.currency)}
                  </span>
                </div>

                {deal.status === "FUNDED_IN_ESCROW" && (
                  <button
                    type="button"
                    onClick={() => setProofDealId(deal.id)}
                    className="w-full rounded-xl py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Submit Live Promotion Proof
                  </button>
                )}
                {deal.status === "PENDING_FUNDING" && (
                  <p className="text-[11px] font-semibold text-amber-600">
                    Waiting for {deal.brandName} to deposit funds into Escrow before you start.
                  </p>
                )}
                {deal.status === "WORK_SUBMITTED" && (
                  <p className="text-[11px] font-semibold text-indigo-600">
                    Proof submitted — awaiting {deal.brandName} approval.
                  </p>
                )}
                {deal.status === "APPROVED_PAYOUT_PENDING" && (
                  <p className="text-[11px] font-semibold text-amber-600">
                    Approved by brand! Admin is releasing your net payout.
                  </p>
                )}
                {deal.status === "RELEASED_TO_CREATOR" && (
                  <p className="text-[11px] font-bold text-emerald-600">
                    Payout released to creator{deal.adminNote ? ` · ${deal.adminNote}` : ""}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OPEN BRAND CAMPAIGNS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {openCampaigns.map((c, idx) => {
          const isDirect = c.approvalMode === "DIRECT_APPROVED";
          const myApp = user?.email
            ? (c.applications ?? []).find(
                (a) => a.creatorEmail?.toLowerCase() === user.email.toLowerCase()
              )
            : undefined;

          return (
            <div
              key={c.id}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-col justify-between"
            >
              <div className="flex aspect-[16/9] w-full items-center justify-center overflow-hidden border-b border-[var(--border)] bg-gradient-to-br from-[#0B1221] via-[#172554] to-[#2563EB]">
                {c.bannerImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={c.bannerImage} alt={c.title} className="h-full w-full object-cover" />
                ) : (
                  <span className="font-display-hero text-2xl text-white/80">
                    {(c.brandName || "BR").slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[var(--fg-muted)]">
                      {c.brandName} · {c.platform}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isDirect
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                      }`}
                    >
                      {isDirect ? "Direct Approved" : "Manual Review"}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)]">{c.title}</h3>
                  <p className="text-xs text-[var(--fg-muted)] line-clamp-2">{c.objective}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                  <span className="text-xs font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    Budget {formatDealMoney(c.budgetCents, c.currency ?? "USD")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailCampaign(c)}
                      className="rounded-xl border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] cursor-pointer"
                    >
                      Details
                    </button>
                    {myApp ? (
                      <span className="rounded-xl bg-[var(--surface-muted)] px-2.5 py-1.5 text-[10px] font-extrabold text-[var(--fg)]">
                        {myApp.status}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setApplyCampaign(c)}
                        className="rounded-xl px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        style={{ backgroundColor: isDirect ? "#059669" : "var(--accent)" }}
                      >
                        {isDirect ? "Instant Join" : "Apply"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <BrandDetailModal
        campaign={detailCampaign}
        onClose={() => setDetailCampaign(null)}
        onApply={(c) => setApplyCampaign(c)}
        userEmail={user?.email}
      />

      {proofDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitProof}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-[var(--fg)]">
              Submit Promotion Proof
            </h3>
            <p className="text-xs text-[var(--fg-muted)]">
              {proofDeal.brandName} · {proofDeal.campaignTitle} (Your Payout:{" "}
              <strong className="text-emerald-600">
                {formatDealMoney(proofDeal.creatorNetCents, proofDeal.currency)}
              </strong>
              )
            </p>
            <input
              type="url"
              required
              value={proofUrl}
              onChange={(e) => setProofUrl(e.target.value)}
              placeholder="Live YouTube / Reel / Post URL (https://...)"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
            />
            <textarea
              rows={3}
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="Optional delivery note (#sponsored included, link pinned, etc.)"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProofDealId(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Submit Proof for Payout
              </button>
            </div>
          </form>
        </div>
      )}

      {applyCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleApply}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-[var(--fg)]">
              Apply to {applyCampaign.brandName}
            </h3>
            <p className="text-xs text-[var(--fg-muted)]">{applyCampaign.title}</p>
            <textarea
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              required
              rows={3}
              placeholder="Write your pitch for this brand..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApplyCampaign(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{
                  backgroundColor:
                    applyCampaign.approvalMode === "DIRECT_APPROVED" ? "#059669" : "var(--accent)",
                }}
              >
                {applyCampaign.approvalMode === "DIRECT_APPROVED"
                  ? "Join Now"
                  : "Submit Application"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
