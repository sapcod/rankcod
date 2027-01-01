"use client";

import { useState, useMemo, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Megaphone,
  ClipboardCheck,
  Swords,
  CreditCard,
  Settings,
  Palette,
  FileText,
  RotateCcw,
  CheckCircle2,
  XCircle,
  PauseCircle,
  ShieldCheck,
  ExternalLink,
  Search,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  Pencil,
  Save,
  Crown,
  MousePointerClick,
  TrendingUp,
  Image as ImageIcon,
  Link2,
  Mail,
  Send,
  Activity,
  DollarSign,
  Gift,
  GraduationCap,
  ShoppingBag,
  Sliders,
  Store,
  ToggleRight,
  Zap,
  Bell,
  Images,
  MessageSquareHeart,
  Sparkles,
} from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import { fetchVerifiedAccountAvatar } from "@/lib/auto-avatar";
import { THEME_PRESETS, DAILY_ROTATION_ORDER, getThemePresetById, getTodayRotatedThemeId } from "@/config/themes";
import { loadGlobalThemeConfig, saveGlobalThemeConfig, type CustomThemeColors } from "@/components/global-theme-applier";
import { showGlobalNotice } from "@/lib/global-notice";
import { AuthGuard } from "@/components/auth-guard";
import { AdminCpcTab, AdminPlatformSettingsTab, AdminBioPagesTab } from "@/components/admin-platform-tabs";
import { AdminTrustSafetyTab, AdminMediaManagerTab } from "@/components/admin-trust-media-tabs";
import { AdminEmailSettingsTab } from "@/components/admin-email-tab";
import { AdminTelegramSettingsTab } from "@/components/admin-telegram-tab";
import { AdminPushNotificationsTab } from "@/components/admin-push-tab";
import { AdminRazorpayConfigPanel, AdminRazorpayTransactionsPanel } from "@/components/admin-razorpay-panel";
import { AdminCouponsPanel } from "@/components/admin-coupons-panel";
import { AdminNativeStudioTab, type AdminStudioSection } from "@/components/creator-studio/native-admin-studio";
import { AdminReferralsPanel } from "@/components/creator-studio/admin-referrals-panel";
import { AdminEcosystemPanel, type EcosystemSection } from "@/components/creator-studio/admin-ecosystem-panel";
import { AdminBrandEscrowPanel } from "@/components/admin-brand-escrow-panel";
import { AdminPromoPopupsTab } from "@/components/admin-promo-popups-tab";
import { AdminGalleryTab } from "@/components/admin-gallery-tab";
import { AdminCommunityTab } from "@/components/admin-community-tab";
import { AdminBackgroundTab } from "@/components/admin-background-tab";
import { usePromoPopupsStore, getBannerScheduleStatus } from "@/lib/promo-popups-store";
import { useGalleryStore } from "@/lib/gallery-store";
import { useCommunityStore } from "@/lib/community-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import {
  AdminStyleFullScreenShell,
  type SidebarNavGroup,
} from "@/components/creator-studio/admin-layout-shell";
import { AdminPaymentsGatewayManager } from "@/components/creator-studio/admin-payments-manager";
import { PanelAreaChart, PanelBarChart, PanelDonutChart, PanelKpiCard } from "@/components/panel-charts";
import { AdminDashboardUpgrade } from "@/components/admin-dashboard-upgrade";
import {
  isListingActivelySponsored,
  isListingSponsorshipExpired,
  getRemainingSponsorshipDays,
  formatShortDate,
} from "@/config/sponsorship";
import type { DemoListing } from "@/data/demo-data";
import { formatUsdCents, cn } from "@/lib/utils";

type AdminTab =
  | "overview"
  | "studio"
  | "studio-products"
  | "studio-courses"
  | "studio-stores"
  | "studio-orders"
  | "studio-automation"
  | "studio-plans"
  | "referrals"
  | "eco-overview"
  | "eco-branding"
  | "eco-flags"
  | "eco-growth"
  | "eco-revenue"
  | "eco-health"
  | "ads"
  | "promo-popups"
  | "gallery"
  | "community"
  | "listings"
  | "bios"
  | "battles"
  | "cpc"
  | "platform"
  | "background"
  | "safety"
  | "media"
  | "transactions"
  | "brand-escrow"
  | "gateways"
  | "coupons"
  | "email"
  | "telegram"
  | "push"
  | "theme"
  | "audit";

const GRADIENT_OPTIONS = [
  { label: "Navy → Electric Blue", value: "from-[#0B1221] via-[#172554] to-[#2563EB]" },
  { label: "Violet → Purple", value: "from-[#2E1065] via-[#4C1D95] to-[#7C3AED]" },
  { label: "Emerald → Teal", value: "from-[#064E3B] via-[#065F46] to-[#10B981]" },
  { label: "Blue → Indigo", value: "from-blue-600 to-indigo-600" },
  { label: "Rose → Orange", value: "from-rose-500 to-orange-500" },
];

function AdminPanelContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as AdminTab) || "overview";

  const {
    state,
    updateAdBanner,
    setPlacementAdsActive,
    setListingStatus,
    toggleListingVerified,
    expireSponsorshipToFree,
    extendSponsorship,
    deleteListing,
    refundTransaction,
    setRequirePaymentApproval,
    approvePendingTransaction,
    rejectPendingTransaction,
    toggleGateway,
    resetDemoData,
  } = useDemoStore();
  const {
    engagement,
    updateBattle,
    addBattle,
    deleteBattle,
    updateNominationStatus,
    updateChallengeStatus,
    removeEngagementForListings,
  } = useEngagementStore();
  const {
    platform,
    setCreatorMedia,
    saveBioPage,
    removeLinkedChannelData,
    changeSubscriptionPlan,
    approveCpcCampaign,
    rejectCpcCampaign,
  } = usePlatformStore();

  const attemptedAvatarBackfillRef = useRef<Set<string>>(new Set());

  async function autoFetchAvatarForListing(listing: DemoListing, force = false) {
    if (!listing.publicUrl || !listing.slug) return;
    const existing = platform.creatorMedia[listing.slug];
    if (
      !force &&
      existing?.src &&
      existing.imageType !== "INITIALS"
    ) {
      return;
    }
    // Never overwrite a user's manually uploaded custom image
    if (
      existing?.src &&
      existing.imageType !== "INITIALS" &&
      existing.imageType !== "SOCIAL_IMAGE"
    ) {
      return;
    }
    const avatar = await fetchVerifiedAccountAvatar(listing.publicUrl, listing.platform);
    if (avatar.ok && avatar.src) {
      const nowIso = new Date().toISOString();
      const imageType = avatar.imageType ?? "SOCIAL_IMAGE";
      setCreatorMedia(listing.slug, {
        imageType,
        src: avatar.src,
        updatedAt: nowIso,
      });

      // Also sync the healed avatar into any Bio Page owned by this verified creator
      const normUrl = (listing.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "");
      const ownerLower = (listing.ownerEmail || "").toLowerCase();
      for (const bp of Object.values(platform.bioPages)) {
        if (!bp) continue;
        if (ownerLower && bp.ownerEmail.toLowerCase() !== ownerLower) continue;
        let changed = false;
        const nextLinks = bp.links.map((l) => {
          const lNorm = (l.url || "").trim().toLowerCase().replace(/\/+$/, "");
          if (normUrl && lNorm === normUrl && !l.avatarUrl) {
            changed = true;
            return { ...l, avatarUrl: avatar.src };
          }
          return l;
        });
        const shouldSetBioHero = !bp.avatarUrl && bp.useProfileAvatar !== false;
        if (changed || shouldSetBioHero) {
          saveBioPage({
            ...bp,
            avatarUrl: shouldSetBioHero ? avatar.src : bp.avatarUrl,
            avatarType: shouldSetBioHero ? imageType : bp.avatarType,
            linkedProfileSlug: bp.linkedProfileSlug ?? listing.slug,
            links: nextLinks,
            updatedAt: nowIso,
          });
        }
      }
    }
  }

  // Automatic backfill: fetch avatars/icons for ALL already-verified listings missing an image
  useEffect(() => {
    let cancelled = false;
    const candidates = state.listings.filter((l) => {
      if (!l.isVerified || !l.publicUrl || !l.slug) return false;
      if (attemptedAvatarBackfillRef.current.has(l.id)) return false;
      const media = platform.creatorMedia[l.slug];
      return !media?.src || media.imageType === "INITIALS";
    });
    if (candidates.length === 0) return;

    (async () => {
      for (const item of candidates) {
        if (cancelled) break;
        attemptedAvatarBackfillRef.current.add(item.id);
        await autoFetchAvatarForListing(item, false);
        await new Promise((r) => setTimeout(r, 250));
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.listings.length]);

  const [tab, setTab] = useState<AdminTab>(
    [
      "overview",
      "ads",
      "promo-popups",
      "gallery",
      "community",
      "listings",
      "bios",
      "battles",
      "cpc",
      "platform",
      "background",
      "safety",
      "media",
      "transactions",
      "gateways",
      "email",
      "telegram",
      "push",
      "theme",
      "audit",
    ].includes(initialTab)
      ? initialTab
      : "overview"
  );

  // Keep active tab in sync whenever URL ?tab=... changes
  useEffect(() => {
    const param = searchParams.get("tab") as AdminTab | null;
    if (!param) return;
    const validTabs: AdminTab[] = [
      "overview",
      "studio",
      "studio-products",
      "studio-courses",
      "studio-stores",
      "studio-orders",
      "studio-automation",
      "studio-plans",
      "referrals",
      "eco-overview",
      "eco-branding",
      "eco-flags",
      "eco-growth",
      "eco-revenue",
      "eco-health",
      "ads",
      "promo-popups",
      "gallery",
      "community",
      "listings",
      "bios",
      "battles",
      "cpc",
      "platform",
      "background",
      "safety",
      "media",
      "transactions",
      "brand-escrow",
      "gateways",
      "coupons",
      "email",
      "telegram",
      "push",
      "theme",
      "audit",
    ];
    if (validTabs.includes(param)) {
      setTab(param);
    }
  }, [searchParams]);
  const [listingSearch, setListingSearch] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState<string>("ALL");
  const [listingToDelete, setListingToDelete] = useState<DemoListing | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);
  const [txSearch, setTxSearch] = useState("");
  const [editingBattleId, setEditingBattleId] = useState<string | null>(null);
  const [battleSubTab, setBattleSubTab] = useState<"ALL" | "CHALLENGES" | "NOMINATIONS">("ALL");
  const [battleSectionFilter, setBattleSectionFilter] = useState<string>("ALL");
  const [newBattleTitle, setNewBattleTitle] = useState("");
  const [newBattleA, setNewBattleA] = useState("");
  const [newBattleB, setNewBattleB] = useState("");
  const [newBattleType, setNewBattleType] = useState("24-Hour Battle");
  const [newBattleSection, setNewBattleSection] = useState<"LIVE" | "UPCOMING" | "TRENDING" | "TOURNAMENT" | "CROWN">("LIVE");
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [gwSavedId, setGwSavedId] = useState<string | null>(null);
  const [themeCfg, setThemeCfg] = useState(() => loadGlobalThemeConfig());

  function compressDataUrl(rawUrl: string, maxWidth = 960, quality = 0.78): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        let compressed = canvas.toDataURL("image/webp", quality);
        if (!compressed.startsWith("data:image/webp")) {
          compressed = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(compressed.length < rawUrl.length ? compressed : rawUrl);
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    });
  }

  async function uploadBannerToServer(dataUrl: string, prefix: string): Promise<string> {
    try {
      const res = await fetch("/api/v1/media/banner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl, prefix }),
      });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; url?: string };
        if (json?.ok && json.url) return json.url;
      }
    } catch {
      // fall back to compressed data URL
    }
    return dataUrl;
  }

  function handleImageUpload(
    file: File | undefined,
    onLoaded: (url: string) => void,
    maxWidth = 1200,
    prefix = "banner"
  ) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      window.alert("Image too large. Please upload an image under 8 MB (PNG, JPG, or WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      const compressed = await compressDataUrl(reader.result, maxWidth, 0.82);
      const savedUrl = await uploadBannerToServer(compressed, prefix);
      onLoaded(savedUrl);
    };
    reader.readAsDataURL(file);
  }

  // One-time automatic migration: move any heavy base64 banners in localStorage to /api/v1/media/banner
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const b of engagement.battles) {
        if (b.bannerUrl && b.bannerUrl.startsWith("data:image/")) {
          const smaller = await compressDataUrl(b.bannerUrl, 1200, 0.8);
          const url = await uploadBannerToServer(smaller, `battle-${b.id}`);
          if (!cancelled && url !== b.bannerUrl) {
            updateBattle(b.id, { bannerUrl: url });
          }
        }
      }
      for (const ad of state.ads) {
        if (ad.imageUrl && ad.imageUrl.startsWith("data:image/")) {
          const smaller = await compressDataUrl(ad.imageUrl, 1200, 0.8);
          const url = await uploadBannerToServer(smaller, `ad-${ad.id}`);
          if (!cancelled && url !== ad.imageUrl) {
            updateAdBanner(ad.id, { imageUrl: url });
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const syncTheme = () => setThemeCfg(loadGlobalThemeConfig());
    syncTheme();
    window.addEventListener("crestrank-theme-updated", syncTheme);
    window.addEventListener("storage", syncTheme);
    return () => {
      window.removeEventListener("crestrank-theme-updated", syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, []);

  function selectThemePreset(id: string) {
    const preset = getThemePresetById(id);
    const next = { activeThemeId: id, autoRotateDaily: false, customColors: undefined };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
    showGlobalNotice("success", `Global theme switched to ${preset.name} (${preset.primary}).`, "Theme Updated");
  }

  function updateCustomThemeColor(field: keyof CustomThemeColors, value: string) {
    const baseId = themeCfg.autoRotateDaily ? getTodayRotatedThemeId() : themeCfg.activeThemeId;
    const next = {
      activeThemeId: baseId,
      autoRotateDaily: false,
      customColors: {
        ...(themeCfg.customColors ?? {}),
        [field]: value,
      },
    };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
    showGlobalNotice("success", `Custom color "${field}" updated to ${value.toUpperCase()}.`, "Theme Color Updated", 2500);
  }

  function resetCustomThemeColors() {
    const base = getThemePresetById(themeCfg.activeThemeId);
    const next = {
      activeThemeId: themeCfg.activeThemeId,
      autoRotateDaily: false,
      customColors: undefined,
    };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
    showGlobalNotice("success", `Reset custom colors back to ${base.name}.`, "Theme Reset");
  }

  function toggleDailyRotation() {
    const turningOn = !themeCfg.autoRotateDaily;
    const todayPreset = getThemePresetById(getTodayRotatedThemeId());
    const next = {
      activeThemeId: turningOn ? todayPreset.id : themeCfg.activeThemeId,
      autoRotateDaily: turningOn,
      // Clear stale custom color overrides when enabling Daily Rotation so every day rotates cleanly
      customColors: turningOn ? undefined : themeCfg.customColors,
    };
    setThemeCfg(next);
    saveGlobalThemeConfig(next);
    showGlobalNotice(
      "success",
      turningOn
        ? `Daily Auto-Rotation ON! Today's active theme is ${todayPreset.name}.`
        : `Daily Auto-Rotation OFF. Fixed theme is ${getThemePresetById(next.activeThemeId).name}.`,
      "Daily Rotation Updated"
    );
  }

  const grossCents = state.transactions
    .filter((t) => t.status === "SUCCEEDED")
    .reduce((sum, t) => sum + t.amountUsdCents, 0);
  const refundedCents = state.transactions
    .filter((t) => t.status === "REFUNDED")
    .reduce((sum, t) => sum + t.amountUsdCents, 0);
  const pendingCount = state.listings.filter((l) => l.status === "PENDING_REVIEW").length;
  const activeAdsCount = state.ads.filter((a) => a.isActive).length;
  const totalVotes = Object.values(engagement.listingVotes).reduce((a, b) => a + b, 0);
  const totalBattleVotes = engagement.battles.reduce((s, b) => s + b.votesA + b.votesB, 0);
  const totalAdViews = state.ads.reduce((s, a) => s + a.impressions, 0);
  const totalAdClicks = state.ads.reduce((s, a) => s + a.clicks, 0);
  const avgAdCtr = totalAdViews > 0 ? ((totalAdClicks / totalAdViews) * 100).toFixed(2) : "0.00";
  const activeListingsCount = state.listings.filter((l) => l.status === "ACTIVE" || l.status === "APPROVED").length;
  const suspendedListingsCount = state.listings.filter((l) => l.status === "SUSPENDED" || l.status === "REJECTED").length;
  const enabledGatewaysCount = state.gateways.filter((g) => g.enabled).length;

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return state.listings.filter((l) => {
      if (listingStatusFilter !== "ALL" && l.status !== listingStatusFilter) return false;
      if (!q) return true;
      return (
        l.displayName.toLowerCase().includes(q) ||
        l.platform.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.ownerEmail.toLowerCase().includes(q) ||
        l.handle.toLowerCase().includes(q)
      );
    });
  }, [state.listings, listingSearch, listingStatusFilter]);

  const filteredTx = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    if (!q) return state.transactions;
    return state.transactions.filter(
      (t) =>
        t.invoiceNumber.toLowerCase().includes(q) ||
        t.listingName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.gateway.toLowerCase().includes(q)
    );
  }, [state.transactions, txSearch]);

  function handleApproveTx(txId: string) {
    const approved = approvePendingTransaction(txId);
    if (!approved) return;

    if (approved.platform === "Bio Plan" && approved.listingId.startsWith("plan-")) {
      const tier = approved.listingId.replace("plan-", "").toUpperCase();
      if (["FREE", "STARTER", "PRO", "UNLIMITED"].includes(tier)) {
        changeSubscriptionPlan(
          approved.userEmail.trim().toLowerCase(),
          tier as "FREE" | "STARTER" | "PRO" | "UNLIMITED"
        );
      }
    }

    const matchingCampaign = platform.cpcCampaigns.find(
      (c) => c.invoiceNumber === approved.invoiceNumber && c.status === "PENDING_REVIEW"
    );
    if (matchingCampaign) {
      approveCpcCampaign(
        matchingCampaign.id,
        "admin@degepe.com",
        "Approved with payment verification."
      );
    }

    if (approved.userEmail.includes("@")) {
      void fetch("/api/v1/payments/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "APPROVED",
          to: approved.userEmail,
          invoiceNumber: approved.invoiceNumber,
          listingName: approved.listingName,
          arena: approved.arena,
          amountUsd: (approved.amountUsdCents / 100).toFixed(2),
          gateway: approved.gateway,
        }),
      }).catch(() => {});
    }

    setAdminNotice(`Approved ${approved.invoiceNumber}! ${approved.listingName} is now active.`);
    showGlobalNotice("success", `Approved ${approved.invoiceNumber}! ${approved.listingName} is now active.`, "Order Approved");
    setTimeout(() => setAdminNotice(null), 4000);
  }

  function handleRejectTx(txId: string) {
    const reason =
      window.prompt("Optional rejection reason:", "Payment reference could not be verified.") ||
      "Payment reference could not be verified.";
    const rejected = rejectPendingTransaction(txId, reason);
    if (!rejected) return;

    const matchingCampaign = platform.cpcCampaigns.find(
      (c) => c.invoiceNumber === rejected.invoiceNumber && c.status === "PENDING_REVIEW"
    );
    if (matchingCampaign) {
      rejectCpcCampaign(matchingCampaign.id, reason);
    }

    if (rejected.userEmail.includes("@")) {
      void fetch("/api/v1/payments/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "REJECTED",
          to: rejected.userEmail,
          invoiceNumber: rejected.invoiceNumber,
          listingName: rejected.listingName,
          arena: rejected.arena,
          amountUsd: (rejected.amountUsdCents / 100).toFixed(2),
          gateway: rejected.gateway,
          reason,
        }),
      }).catch(() => {});
    }

    setAdminNotice(`Rejected ${rejected.invoiceNumber}. No plan/bid/campaign credit was applied.`);
    showGlobalNotice("error", `Rejected ${rejected.invoiceNumber}. No credit was applied.`, "Order Rejected");
    setTimeout(() => setAdminNotice(null), 4000);
  }

  const { ecosystem } = useEcosystemStore();
  const { promoState } = usePromoPopupsStore();
  const { gallery } = useGalleryStore();
  const { community } = useCommunityStore();
  const activePromoCount = promoState.banners.filter(
    (b) => getBannerScheduleStatus(b) === "ACTIVE"
  ).length;
  const openCommunityAlerts =
    community.reports.filter((r) => r.status === "OPEN").length +
    community.posts.filter((p) => p.status === "PENDING_REVIEW").length;
  const pendingEscrowBadge = (ecosystem.brandDeals ?? []).filter(
    (d) => d.status === "APPROVED_PAYOUT_PENDING" || d.status === "DISPUTED"
  ).length;
  const pendingTxCount = state.transactions.filter((t) => t.status === "PENDING").length;
  const adminSidebarGroups: SidebarNavGroup[] = [
    {
      label: "Dashboard",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "referrals", label: "Refer & Earn", icon: Gift },
      ],
    },
    {
      label: "Site & Design (Quick)",
      items: [
        { id: "background", label: "Site Background", icon: ImageIcon },
        { id: "platform", label: "Plans, Hero & Icons", icon: Settings },
        { id: "theme", label: "Themes", icon: Palette },
        { id: "media", label: "Media Manager", icon: ImageIcon },
        { id: "email", label: "Email / SMTP", icon: Mail },
        { id: "telegram", label: "Telegram Alerts", icon: Send },
        { id: "push", label: "Push Notifications", icon: Bell },
      ],
    },
    {
      label: "Content & Community",
      items: [
        {
          id: "promo-popups",
          label: "Promo Popups",
          icon: Sparkles,
          badge: `${activePromoCount}/${promoState.banners.length}`,
        },
        {
          id: "gallery",
          label: "Gallery Manager",
          icon: Images,
          badge: String(gallery.items.length),
        },
        {
          id: "community",
          label: "Community Hub",
          icon: MessageSquareHeart,
          badge: openCommunityAlerts > 0 ? `${openCommunityAlerts}!` : String(community.posts.length),
        },
      ],
    },
    {
      label: "Finance & Transactions",
      items: [
        { id: "transactions", label: "Payments History", icon: CreditCard, badge: pendingTxCount > 0 ? `${pendingTxCount}!` : String(state.transactions.length) },
        { id: "brand-escrow", label: "Unified Ops Hub", icon: ShieldCheck, badge: pendingEscrowBadge > 0 ? `${pendingEscrowBadge}!` : String((ecosystem.brandDeals ?? []).length + (ecosystem.agencyDeals ?? []).length + (ecosystem.adCampaigns ?? []).length) },
        { id: "gateways", label: "Payment Gateways", icon: Settings },
        { id: "coupons", label: "Coupons & Promos", icon: Gift },
      ],
    },
    {
      label: "Creator Studio (Sell)",
      items: [
        { id: "studio", label: "Studio Overview", icon: Store },
        { id: "studio-products", label: "Digital Products", icon: ShoppingBag },
        { id: "studio-courses", label: "Courses", icon: GraduationCap },
        { id: "studio-stores", label: "Bio Stores", icon: Link2 },
        { id: "studio-orders", label: "Orders & Fees", icon: CreditCard },
        { id: "studio-automation", label: "Automation Engine", icon: Zap },
        { id: "studio-plans", label: "Studio Plans & Flags", icon: Settings },
      ],
    },
    {
      label: "Growth, Ads & Arena",
      items: [
        { id: "ads", label: "Ads & Banners", icon: Megaphone, badge: `${activeAdsCount}/${state.ads.length}` },
        { id: "cpc", label: "CPC & Fraud Shield", icon: ShieldCheck },
        { id: "listings", label: "Listings", icon: ClipboardCheck, badge: String(state.listings.length) },
        { id: "battles", label: "Battles", icon: Swords, badge: String(engagement.battles.length) },
        { id: "bios", label: "Legacy Bio Pages", icon: Link2, badge: String(Object.keys(platform.bioPages).length) },
      ],
    },
    {
      label: "Ecosystem & Safety",
      items: [
        { id: "eco-overview", label: "Ecosystem Overview", icon: LayoutDashboard },
        { id: "eco-flags", label: "Feature Flags", icon: ToggleRight },
        { id: "eco-growth", label: "Growth Weights", icon: Sliders },
        { id: "eco-revenue", label: "Revenue Streams", icon: DollarSign },
        { id: "eco-branding", label: "White-Label Branding", icon: Palette },
        { id: "eco-health", label: "System Health", icon: Activity },
        { id: "safety", label: "Trust & Safety", icon: ShieldCheck },
        { id: "audit", label: "Audit Logs", icon: FileText, badge: String(state.auditLogs.length) },
      ],
    },
  ];

  const studioSectionMap: Partial<Record<AdminTab, AdminStudioSection>> = {
    studio: "overview",
    "studio-products": "products",
    "studio-courses": "courses",
    "studio-stores": "stores",
    "studio-orders": "orders",
    "studio-automation": "automation",
    "studio-plans": "plans",
  };
  const activeStudioSection = studioSectionMap[tab];

  const ecosystemSectionMap: Partial<Record<AdminTab, EcosystemSection>> = {
    "eco-overview": "overview",
    "eco-branding": "branding",
    "eco-flags": "flags",
    "eco-growth": "growth",
    "eco-revenue": "revenue",
    "eco-health": "health",
  };
  const activeEcosystemSection = ecosystemSectionMap[tab];

  return (
    <AdminStyleFullScreenShell
      eyebrow="Master Admin Control Center"
      title="Manage Everything"
      subtitle="All Admin, Creator Studio, Refer & Earn & Ecosystem controls unified in one full-screen menu."
      groups={adminSidebarGroups}
      activeId={tab}
      onSelect={(id) => setTab(id as AdminTab)}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("background")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Site Background
          </button>
          <button
            type="button"
            onClick={() => setTab("promo-popups")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Promo Popups
          </button>
          <Link
            href="/admin/plans"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)]"
          >
            All Plans Manager
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            View Live Site <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {/* UNIFIED CREATOR STUDIO SECTIONS */}
      {activeStudioSection && (
        <AdminNativeStudioTab
          actorEmail="admin@degepe.com"
          section={activeStudioSection}
          onSectionChange={(s) => {
            const reverse: Record<AdminStudioSection, AdminTab> = {
              overview: "studio",
              referrals: "referrals",
              products: "studio-products",
              courses: "studio-courses",
              stores: "studio-stores",
              orders: "studio-orders",
              automation: "studio-automation",
              plans: "studio-plans",
            };
            setTab(reverse[s]);
          }}
        />
      )}

      {/* UNIFIED ECOSYSTEM SECTIONS */}
      {activeEcosystemSection && (
        <AdminEcosystemPanel
          section={activeEcosystemSection}
          onSectionChange={(s) => {
            const reverse: Record<EcosystemSection, AdminTab> = {
              overview: "eco-overview",
              branding: "eco-branding",
              flags: "eco-flags",
              growth: "eco-growth",
              revenue: "eco-revenue",
              health: "eco-health",
            };
            setTab(reverse[s]);
          }}
        />
      )}

      {/* BRAND ESCROW MANAGEMENT */}
      {tab === "brand-escrow" && <AdminBrandEscrowPanel />}

      {/* PROMOTIONAL POPUPS MANAGER */}
      {tab === "promo-popups" && <AdminPromoPopupsTab />}

      {/* PINTEREST GALLERY MANAGER */}
      {tab === "gallery" && <AdminGalleryTab />}

      {/* CREATOR COMMUNITY MODERATION CENTER */}
      {tab === "community" && <AdminCommunityTab />}

      {/* REFER & EARN FULL MANAGEMENT */}
      {tab === "referrals" && (
        <AdminReferralsPanel actorEmail="admin@degepe.com" />
      )}

      {tab === "overview" && (
        <div className="space-y-5">
          {/* Executive Control Center, Priority Action Queue & Pain-Point Resolution Scorecard */}
          <AdminDashboardUpgrade
            pendingListings={pendingCount}
            pendingTx={pendingTxCount}
            activeListings={activeListingsCount}
            verifiedListings={state.listings.filter((l) => l.isVerified).length}
            totalVotes={totalVotes}
            totalBattleVotes={totalBattleVotes}
            battleCount={engagement.battles.length}
            bioCount={Object.keys(platform.bioPages).length}
            cpcCount={platform.cpcCampaigns.length}
            onJump={(next) => setTab(next as AdminTab)}
          />

          {/* Top 4 KPI Stat Cards — Matching Super Admin / Admin Mockup */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-4">
            <PanelKpiCard
              label="Gross Revenue"
              value={formatUsdCents(grossCents, { compact: true })}
              icon={DollarSign}
              iconTone="emerald"
              delta={`Net ${formatUsdCents(grossCents - refundedCents, { compact: true })}`}
              deltaPositive
              onClick={() => setTab("transactions")}
            />
            <PanelKpiCard
              label="Ad Clicks"
              value={totalAdClicks.toLocaleString("en-US")}
              icon={MousePointerClick}
              iconTone="blue"
              delta={`${avgAdCtr}% CTR`}
              deltaPositive
              sub={`${totalAdViews.toLocaleString("en-US")} views`}
              onClick={() => setTab("ads")}
            />
            <PanelKpiCard
              label="Pending Listings"
              value={pendingCount}
              icon={ClipboardCheck}
              iconTone="violet"
              statusDot={pendingCount > 0 ? "#f59e0b" : "#10b981"}
              statusLabel={pendingCount > 0 ? "Needs review" : "All clear"}
              onClick={() => setTab("listings")}
            />
            <PanelKpiCard
              label="Community Votes"
              value={(totalVotes + totalBattleVotes).toLocaleString("en-US")}
              icon={Swords}
              iconTone="rose"
              sub={`${engagement.battles.length} battles · ${enabledGatewaysCount}/${state.gateways.length} gateways`}
              onClick={() => setTab("battles")}
            />
          </div>

          {/* Primary Charts Row: Growth Area Chart + System Health Card */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <PanelAreaChart
                title="Platform activity & growth"
                subtitle={`${activeListingsCount} live listings · ${Object.keys(platform.bioPages).length} bio pages`}
                timeframes={["7D", "30D", "90D", "1Y"]}
                defaultTimeframe="30D"
                badgeLabel={`${(totalVotes + totalBattleVotes).toLocaleString("en-US")}`}
                data={[
                  { label: "W1", value: Math.max(120, Math.round((totalVotes + totalBattleVotes) * 0.48)) },
                  { label: "W2", value: Math.max(180, Math.round((totalVotes + totalBattleVotes) * 0.56)) },
                  { label: "W3", value: Math.max(240, Math.round((totalVotes + totalBattleVotes) * 0.64)) },
                  { label: "W4", value: Math.max(290, Math.round((totalVotes + totalBattleVotes) * 0.72)) },
                  { label: "W5", value: Math.max(360, Math.round((totalVotes + totalBattleVotes) * 0.85)) },
                  { label: "W6", value: Math.max(410, Math.round((totalVotes + totalBattleVotes) * 0.93)) },
                  { label: "Now", value: Math.max(450, totalVotes + totalBattleVotes) },
                ]}
              />
            </div>

            <div className="xl:col-span-4 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                  System health
                </h3>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Operational
                </span>
              </div>
              <div className="divide-y divide-[#edf1f9] dark:divide-[var(--border)]">
                {[
                  {
                    name: "Payments",
                    desc: `${enabledGatewaysCount} of ${state.gateways.length} gateways active`,
                    icon: CreditCard,
                    ok: enabledGatewaysCount > 0,
                    target: "gateways" as const,
                  },
                  {
                    name: "Email SMTP",
                    desc: "Transactional & platform mail",
                    icon: Mail,
                    ok: true,
                    target: "email" as const,
                  },
                  {
                    name: "Telegram Bot",
                    desc: "Alerts & admin notifications",
                    icon: Send,
                    ok: true,
                    target: "telegram" as const,
                  },
                  {
                    name: "Trust & Safety",
                    desc: "Moderation & fraud protection",
                    icon: ShieldCheck,
                    ok: true,
                    target: "safety" as const,
                  },
                ].map((svc) => {
                  const Icon = svc.icon;
                  return (
                    <button
                      key={svc.name}
                      type="button"
                      onClick={() => setTab(svc.target)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left hover:opacity-85 transition-opacity cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3f6fc] dark:bg-[var(--bg)] text-slate-600 dark:text-[var(--fg-muted)]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-[var(--fg)] truncate">
                            {svc.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)] truncate">
                            {svc.desc}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-[11px] font-bold shrink-0",
                          svc.ok ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600"
                        )}
                      >
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            svc.ok ? "bg-emerald-500" : "bg-amber-500"
                          )}
                        />
                        {svc.ok ? "Operational" : "Check"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pending Approvals + Review Workload Donut */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)]">
                    Pending approvals
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[var(--fg-muted)]">
                    Listings awaiting review or recently submitted.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("listings")}
                  className="text-xs font-bold text-[#143df5] hover:underline cursor-pointer shrink-0"
                >
                  View all ({state.listings.length}) →
                </button>
              </div>
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left text-xs min-w-[520px]">
                  <thead>
                    <tr className="border-b border-[#edf1f9] dark:border-[var(--border)] text-[11px] font-bold text-slate-400 dark:text-[var(--fg-muted)]">
                      <th className="pb-2.5 pr-3">Creator / Listing</th>
                      <th className="pb-2.5 px-3">Platform</th>
                      <th className="pb-2.5 px-3">Status</th>
                      <th className="pb-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1f9] dark:divide-[var(--border)]">
                    {[
                      ...state.listings.filter((l) => l.status === "PENDING_REVIEW"),
                      ...state.listings.filter((l) => l.status !== "PENDING_REVIEW"),
                    ]
                      .slice(0, 5)
                      .map((l) => (
                        <tr key={l.id} className="hover:bg-[#f8faff] dark:hover:bg-[var(--bg)]/50">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CreatorAvatar name={l.displayName} sizePx={34} roundedClass="rounded-full" />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-[var(--fg)] truncate max-w-[200px]">
                                  {l.displayName}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)] truncate max-w-[200px]">
                                  {l.handle}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-[var(--fg-secondary)]">
                              <PlatformIcon platform={l.platform} sizePx={16} className="rounded-md" />
                              {l.platform}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold",
                                l.status === "PENDING_REVIEW"
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : l.status === "ACTIVE" || l.status === "APPROVED"
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  l.status === "PENDING_REVIEW"
                                    ? "bg-amber-500"
                                    : l.status === "ACTIVE" || l.status === "APPROVED"
                                      ? "bg-emerald-500"
                                      : "bg-rose-500"
                                )}
                              />
                              {l.status === "PENDING_REVIEW" ? "PENDING" : l.status}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => setTab("listings")}
                              className="inline-flex h-8 items-center rounded-xl bg-[#143df5] px-3.5 text-[11px] font-bold text-white hover:bg-[#0f31d1] transition-colors cursor-pointer"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-4">
              <PanelDonutChart
                title="Listing distribution"
                subtitle="Breakdown by moderation status."
                centerValue={String(state.listings.length)}
                centerLabel="Listings"
                segments={[
                  { label: "Active / Live", value: activeListingsCount, color: "#143df5" },
                  { label: "Pending Review", value: pendingCount, color: "#8b5cf6" },
                  { label: "Restricted", value: suspendedListingsCount, color: "#e2e8f0" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <PanelBarChart
              title="Platform activity breakdown"
              subtitle="Live counts across listings, battles, ads & bio pages."
              items={[
                { label: "Listings", value: activeListingsCount, color: "var(--accent, #143df5)" },
                { label: "Pending", value: pendingCount, color: "#f59e0b" },
                { label: "Battles", value: engagement.battles.length, color: "#e11d48" },
                { label: "Bio Pages", value: Object.keys(platform.bioPages).length, color: "#8b5cf6" },
                { label: "Gateways", value: enabledGatewaysCount, color: "#10b981" },
              ]}
            />
            <PanelBarChart
              title="Traffic & voting funnel"
              subtitle="Views, ad clicks & community votes at a glance."
              items={[
                { label: "Ad Views", value: totalAdViews, color: "#0284c7" },
                { label: "Ad Clicks", value: totalAdClicks, color: "var(--accent, #143df5)" },
                { label: "List Votes", value: totalVotes, color: "#10b981" },
                { label: "Battle Votes", value: totalBattleVotes, color: "#e11d48" },
              ]}
            />
          </div>

          {/* Premium Sponsorship Term & Gateway Readiness Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {(() => {
              const nowMs = Date.now();
              const activeSponsored = state.listings.filter((l) => isListingActivelySponsored(l, nowMs));
              const shiftedFree = state.listings.filter((l) => isListingSponsorshipExpired(l, nowMs));
              const expiringSoon = activeSponsored.filter((l) => getRemainingSponsorshipDays(l, nowMs) <= 30);
              const pendingTxCount = state.transactions.filter((t) => t.status === "PENDING").length;
              return [
                {
                  label: "Active Sponsored",
                  value: activeSponsored.length,
                  sub: "Excluded from Free People's Choice",
                  icon: Crown,
                  tone: "amber" as const,
                },
                {
                  label: "Auto-Shifted to Free",
                  value: shiftedFree.length,
                  sub: "Expired 6-mo / 1-yr terms",
                  icon: RotateCcw,
                  tone: "emerald" as const,
                },
                {
                  label: "Expiring ≤ 30 Days",
                  value: expiringSoon.length,
                  sub: "Renewal outreach window",
                  icon: Activity,
                  tone: "rose" as const,
                },
                {
                  label: "Pending Approvals",
                  value: pendingTxCount,
                  sub: "Razorpay / Cashfree / Stripe / PayPal",
                  icon: CreditCard,
                  tone: "blue" as const,
                },
              ];
            })().map((kpi) => (
              <PanelKpiCard
                key={kpi.label}
                label={kpi.label}
                value={kpi.value}
                icon={kpi.icon}
                iconTone={kpi.tone}
                sub={kpi.sub}
              />
            ))}
          </div>

          {/* Quick Access to ALL Promotion Options */}
          <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-4 sm:p-5 space-y-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[var(--fg-muted)]">
              All Promotion Controls (Admin Full Access)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setTab("ads")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                Ads &amp; Banners ({state.ads.length})
              </button>
              <button type="button" onClick={() => setTab("cpc")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                CPC Packs (6/row)
              </button>
              <button type="button" onClick={() => setTab("platform")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                Bio Plans &amp; Hero
              </button>
              <button type="button" onClick={() => setTab("battles")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                Battle Sponsors
              </button>
              <button type="button" onClick={() => setTab("listings")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                Sponsored Listings
              </button>
              <button type="button" onClick={() => setTab("bios")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                Bio Pages ({Object.keys(platform.bioPages).length})
              </button>
              <button type="button" onClick={() => setTab("gateways")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-2 text-xs font-semibold hover:border-[#143df5] cursor-pointer">
                Gateways →
              </button>
              <button type="button" onClick={() => setTab("studio")} className="shrink-0 whitespace-nowrap rounded-xl border border-[#EB5000]/35 bg-[#FFF1E8] dark:bg-[#EB5000]/15 px-3 py-2 text-xs font-semibold text-[#EB5000] hover:bg-[#EB5000] hover:text-white transition-colors cursor-pointer">
                Studio Ops →
              </button>
              <button type="button" onClick={() => setTab("studio-plans")} className="shrink-0 whitespace-nowrap rounded-xl bg-[#143df5] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0f31d1] cursor-pointer">
                Plans Center →
              </button>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: `Manage All ${state.ads.length} Ads`, tab: "ads" as const, desc: "Upload image banners & edit CTAs" },
              { label: "Approve Pending Listings", tab: "listings" as const, desc: `${pendingCount} waiting · 6m/1y & →Free controls` },
              { label: "Razorpay, Cashfree & Global", tab: "gateways" as const, desc: `${enabledGatewaysCount} active · Keys, modes & compliance` },
              { label: "Support SMTP (support@degepe.com)", tab: "email" as const, desc: "Global alerts & transactional mail" },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => setTab(card.tab)}
                className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-5 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-colors cursor-pointer"
              >
                <p className="text-sm font-bold text-slate-950 dark:text-[var(--fg)]">{card.label}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-[var(--fg-muted)]">{card.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ADS MANAGER */}
      {tab === "ads" && (
        <div className="space-y-6">
          {(["BOTTOM_BANNER", "SIDEBAR", "INLINE_FEED"] as const).map((placement) => {
            const ads = state.ads
              .filter((a) => a.placement === placement)
              .sort((a, b) => a.slotIndex - b.slotIndex);
            const activeInPlacement = ads.filter((a) => a.isActive).length;
            const allActive = ads.length > 0 && activeInPlacement === ads.length;
            const allPaused = ads.length > 0 && activeInPlacement === 0;
            return (
              <div key={placement} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      {placement === "BOTTOM_BANNER"
                        ? "Bottom Display Banners (3 Responsive Slots)"
                        : placement === "SIDEBAR"
                          ? "Right Sidebar Ads (3 Responsive Slots)"
                          : "Inline Feed Promo Spaces (After Every 10 Listings — #10, #20, #30, #40, #50)"}
                    </h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                        activeInPlacement > 0
                          ? "bg-emerald-500/10 text-[#10B981]"
                          : "bg-amber-500/10 text-amber-600"
                      )}
                    >
                      {activeInPlacement}/{ads.length} Active
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={allActive}
                      onClick={() => setPlacementAdsActive(placement, true)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[10.5px] font-bold text-[#10B981] hover:bg-emerald-500/20 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Activate All
                    </button>
                    <button
                      type="button"
                      disabled={allPaused}
                      onClick={() => setPlacementAdsActive(placement, false)}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[10.5px] font-bold text-amber-600 hover:bg-amber-500/20 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <PauseCircle className="h-3 w-3" /> Pause All
                    </button>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fg-muted)]">
                      <ImageIcon className="h-3 w-3" style={{ color: "var(--accent)" }} />
                      Recommended:{" "}
                      <strong className="text-[var(--fg)]">
                        {placement === "BOTTOM_BANNER"
                          ? "1200 × 600 px (2:1)"
                          : placement === "SIDEBAR"
                            ? "600 × 500 px (6:5)"
                            : "1200 × 300 px (4:1)"}
                      </strong>{" "}
                      · PNG/JPG/WebP (max 2 MB)
                    </span>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  {ads.map((ad) => (
                    <div
                      key={ad.id}
                      className={cn(
                        "rounded-2xl border bg-[var(--surface)] p-4 space-y-3 transition-opacity",
                        ad.isActive
                          ? "border-[var(--border)]"
                          : "border-amber-500/30 opacity-80"
                      )}
                    >
                      {ad.imageUrl ? (
                        <div
                          className={cn(
                            "w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]",
                            placement === "BOTTOM_BANNER"
                              ? "aspect-[2/1]"
                              : placement === "SIDEBAR"
                                ? "aspect-[6/5]"
                                : "aspect-[4/1]"
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={ad.imageUrl} alt={ad.title} className="block h-full w-full object-cover" />
                        </div>
                      ) : (
                        <div
                          className={cn(
                            "flex flex-col justify-between rounded-xl bg-gradient-to-br p-3 text-white text-xs",
                            placement === "BOTTOM_BANNER"
                              ? "aspect-[2/1]"
                              : placement === "SIDEBAR"
                                ? "aspect-[6/5]"
                                : "aspect-[4/1]",
                            ad.gradient
                          )}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold opacity-90">{ad.badge}</span>
                            <span className="text-[10px] opacity-80">{ad.clicks} clicks</span>
                          </div>
                          <p className="font-bold truncate">{ad.title}</p>
                        </div>
                      )}

                      {/* Direct Banner Image Upload */}
                      <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-bold text-[var(--fg)]">
                            {ad.imageUrl ? "Custom Banner Uploaded" : "Upload Promotional Image"}
                          </p>
                          <p className="text-[9.5px] text-[var(--fg-muted)]">
                            {placement === "BOTTOM_BANNER" ? "1200 × 600 px" : placement === "SIDEBAR" ? "600 × 500 px" : "1200 × 300 px"} · max 2 MB
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold text-white hover:opacity-90" style={{ backgroundColor: "var(--accent)" }}>
                            <Upload className="h-3 w-3" /> {ad.imageUrl ? "Replace" : "Upload"}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                handleImageUpload(e.target.files?.[0], (dataUrl) => updateAdBanner(ad.id, { imageUrl: dataUrl }));
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {ad.imageUrl && (
                            <button
                              type="button"
                              onClick={() => updateAdBanner(ad.id, { imageUrl: undefined })}
                              title="Remove banner image"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <label htmlFor={`${ad.id}-title`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Headline</label>
                          <input
                            id={`${ad.id}-title`}
                            name={`${ad.id}-title`}
                            type="text"
                            value={ad.title}
                            onChange={(e) => updateAdBanner(ad.id, { title: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor={`${ad.id}-subtitle`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Subtitle</label>
                          <textarea
                            id={`${ad.id}-subtitle`}
                            name={`${ad.id}-subtitle`}
                            rows={2}
                            value={ad.subtitle}
                            onChange={(e) => updateAdBanner(ad.id, { subtitle: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label htmlFor={`${ad.id}-cta`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">CTA</label>
                            <input
                              id={`${ad.id}-cta`}
                              name={`${ad.id}-cta`}
                              type="text"
                              value={ad.ctaLabel}
                              onChange={(e) => updateAdBanner(ad.id, { ctaLabel: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label htmlFor={`${ad.id}-url`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Target URL</label>
                            <input
                              id={`${ad.id}-url`}
                              name={`${ad.id}-url`}
                              type="text"
                              value={ad.targetUrl}
                              onChange={(e) => updateAdBanner(ad.id, { targetUrl: e.target.value })}
                              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor={`${ad.id}-gradient`} className="block text-[11px] font-semibold text-[var(--fg-muted)]">Theme</label>
                          <select
                            id={`${ad.id}-gradient`}
                            name={`${ad.id}-gradient`}
                            value={ad.gradient}
                            onChange={(e) => updateAdBanner(ad.id, { gradient: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          >
                            {GRADIENT_OPTIONS.map((g) => (
                              <option key={g.value} value={g.value}>{g.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          Slot #{ad.slotIndex} · {ad.impressions.toLocaleString()} views
                        </span>
                        <button
                          type="button"
                          onClick={() => updateAdBanner(ad.id, { isActive: !ad.isActive })}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors",
                            ad.isActive
                              ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981] hover:bg-emerald-500/20"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                          )}
                        >
                          {ad.isActive ? (
                            <><CheckCircle2 className="h-3 w-3" /> Active (Click to Pause)</>
                          ) : (
                            <><PauseCircle className="h-3 w-3" /> Paused (Click to Activate)</>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADVANCED LISTINGS MANAGER */}
      {tab === "listings" && (
        <div className="space-y-4">
          {adminNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[#10B981]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {adminNotice}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                aria-label="Search listings"
                placeholder="Search name, handle, platform, owner..."
                value={listingSearch}
                onChange={(e) => setListingSearch(e.target.value)}
                className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "ACTIVE", "APPROVED", "PENDING_REVIEW", "SUSPENDED", "REJECTED"].map((st) => {
                const count = st === "ALL" ? state.listings.length : state.listings.filter((l) => l.status === st).length;
                const active = listingStatusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setListingStatusFilter(st)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap",
                      active ? "text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    )}
                    style={active ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    {st.replace("_", " ")} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Profile &amp; Logo</th>
                    <th className="px-4 py-3 font-semibold">Owner &amp; Country</th>
                    <th className="px-4 py-3 font-semibold">Status &amp; Board</th>
                    <th className="px-4 py-3 font-semibold text-right">Clicks / Votes</th>
                    <th className="px-4 py-3 font-semibold text-right">6 Mo / 1 Yr Bid</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredListings.map((l) => {
                    const activeSponsored = isListingActivelySponsored(l);
                    const wasExpired = isListingSponsorshipExpired(l);
                    const daysLeft = getRemainingSponsorshipDays(l);
                    return (
                    <tr key={l.id} className="hover:bg-[var(--surface-muted)]/35 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <CreatorAvatar name={l.displayName} imageType="INITIALS" sizePx={38} roundedClass="rounded-xl" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-bold text-[var(--fg)]">
                              <span className="truncate">{l.displayName}</span>
                              {l.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                              <PlatformIcon platform={l.platform} sizePx={14} className="rounded-sm" />
                              <span>{l.platform}</span>
                              <span>·</span>
                              <span className="truncate max-w-[120px]">{l.handle}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[var(--fg)] font-medium">{l.ownerEmail}</p>
                        <p className="text-[10.5px] text-[var(--fg-muted)]">{l.category} · {l.countryCode}</p>
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <span
                          className={cn(
                            "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap",
                            l.status === "ACTIVE" || l.status === "APPROVED"
                              ? "bg-emerald-500/10 text-[#10B981]"
                              : l.status === "PENDING_REVIEW"
                                ? "bg-amber-500/10 text-amber-600"
                                : "bg-rose-500/10 text-rose-600"
                          )}
                        >
                          {l.status.replace("_", " ")}
                        </span>
                        <div className="text-[10px] font-semibold">
                          {activeSponsored ? (
                            <span className="text-amber-600 dark:text-amber-400">
                              Sponsored · {daysLeft}d left ({formatShortDate(l.sponsoredExpiresAt)})
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              Free Board{wasExpired ? " (auto-shifted)" : ""}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--fg-muted)]">
                        <p className="font-bold text-[var(--fg)]">{l.outboundClicks.toLocaleString()} clicks</p>
                        <p className="text-[10.5px]">{(engagement.listingVotes[l.id] ?? 0).toLocaleString()} votes</p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <p className="font-extrabold" style={{ color: "var(--accent)" }}>
                          3m: {formatUsdCents(l.bids.QUARTERLY ?? 0, { compact: true })}
                        </p>
                        <p className="text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
                          1m: {formatUsdCents(l.bids.MONTHLY ?? 0, { compact: true })}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => extendSponsorship(l.id, "QUARTERLY", "support@degepe.com")}
                            title="Extend Sponsorship +3 Months"
                            className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-1.5 py-1 text-[10px] font-bold text-blue-600 cursor-pointer"
                          >
                            +3m
                          </button>
                          {activeSponsored && (
                            <button
                              type="button"
                              onClick={() => expireSponsorshipToFree(l.id, "support@degepe.com")}
                              title="End sponsorship & shift to Free board"
                              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-1 text-[10px] font-bold text-emerald-600 cursor-pointer"
                            >
                              →Free
                            </button>
                          )}
                          <a href={l.publicUrl} target="_blank" rel="noopener noreferrer" title="Open Public URL" className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)]">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              const willVerify = !l.isVerified;
                              toggleListingVerified(l.id);
                              if (willVerify) {
                                void autoFetchAvatarForListing(l, false);
                              }
                            }}
                            title="Toggle Verified Badge"
                            className="rounded-lg border border-[var(--border)] p-1.5 cursor-pointer"
                          >
                            <ShieldCheck className={cn("h-3.5 w-3.5", l.isVerified ? "text-[#10B981]" : "text-[var(--fg-muted)]")} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setListingStatus(l.id, "APPROVED", "Approved by admin");
                              void autoFetchAvatarForListing(l, false);
                            }}
                            title="Approve"
                            className="rounded-lg border border-emerald-500/30 p-1.5 text-[#10B981] cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setListingStatus(l.id, "SUSPENDED", "Suspended by admin")} title="Suspend" className="rounded-lg border border-amber-500/30 p-1.5 text-amber-600 cursor-pointer">
                            <PauseCircle className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setListingStatus(l.id, "REJECTED", "Policy violation")} title="Reject" className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 cursor-pointer">
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setListingToDelete(l)} title="Delete Listing Permanently" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-1.5 text-rose-600 hover:bg-rose-500/20 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                  {filteredListings.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-[var(--fg-muted)]">
                        {state.listings.length === 0
                          ? "No listings have been submitted yet."
                          : "No listings match your search or status filter."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PROFESSIONAL BATTLES MANAGER (All 7 Battle Arena Tabs) */}
      {tab === "battles" && (
        <div className="space-y-4">
          {/* Quick Links to Every Battle Arena Tab */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL" as const, label: `All Battles (${engagement.battles.length})` },
                  { id: "CHALLENGES" as const, label: `Challenges (${(engagement.challenges ?? []).length})` },
                  { id: "NOMINATIONS" as const, label: `Nominations (${(engagement.nominations ?? []).length})` },
                ]
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setBattleSubTab(st.id)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap",
                    battleSubTab === st.id ? "text-white" : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={battleSubTab === st.id ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-[var(--fg-muted)]">
              <Link href="/battles" className="hover:underline" style={{ color: "var(--accent)" }}>Live</Link>
              <Link href="/battles/calendar" className="hover:underline" style={{ color: "var(--accent)" }}>Upcoming</Link>
              <Link href="/trending" className="hover:underline" style={{ color: "var(--accent)" }}>Trending</Link>
              <Link href="/battles/tournaments" className="hover:underline" style={{ color: "var(--accent)" }}>Tournaments</Link>
              <Link href="/battles/crown" className="hover:underline" style={{ color: "var(--accent)" }}>Crown</Link>
              <Link href="/battles/challenge" className="hover:underline" style={{ color: "var(--accent)" }}>Challenge</Link>
              <Link href="/battles/nominate" className="hover:underline" style={{ color: "var(--accent)" }}>Nominate</Link>
            </div>
          </div>

          {battleSubTab === "ALL" && (
            <>
              {/* Create New Battle Form */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <p className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                  <Swords className="h-4 w-4 text-rose-500" /> Create New Battle (Assign to Any Arena Tab)
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                  <input
                    type="text"
                    placeholder="Battle Title"
                    value={newBattleTitle}
                    onChange={(e) => setNewBattleTitle(e.target.value)}
                    className="lg:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Creator A Name"
                    value={newBattleA}
                    onChange={(e) => setNewBattleA(e.target.value)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Creator B Name"
                    value={newBattleB}
                    onChange={(e) => setNewBattleB(e.target.value)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={newBattleSection}
                    onChange={(e) => setNewBattleSection(e.target.value as typeof newBattleSection)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                  >
                    <option value="LIVE">Live Battles</option>
                    <option value="UPCOMING">Upcoming</option>
                    <option value="TRENDING">Trending</option>
                    <option value="TOURNAMENT">Tournaments</option>
                    <option value="CROWN">Defend Crown</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newBattleTitle.trim() || !newBattleA.trim() || !newBattleB.trim()) return;
                      addBattle({
                        title: newBattleTitle.trim(),
                        creatorAName: newBattleA.trim(),
                        creatorBName: newBattleB.trim(),
                        typeLabel: newBattleType,
                        arenaSection: newBattleSection,
                        status: newBattleSection === "UPCOMING" ? "PAUSED" : "LIVE",
                      });
                      setNewBattleTitle("");
                      setNewBattleA("");
                      setNewBattleB("");
                    }}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    + Create Battle
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {["ALL", "LIVE", "UPCOMING", "TRENDING", "TOURNAMENT", "CROWN"].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setBattleSectionFilter(sec)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer",
                        battleSectionFilter === sec ? "bg-[#0B1221] text-white dark:bg-white dark:text-[#0B1221]" : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      )}
                    >
                      {sec}
                    </button>
                  ))}
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[10px] font-semibold text-[var(--fg-muted)]">
                    <ImageIcon className="h-3 w-3" style={{ color: "var(--accent)" }} />
                    Banner: <strong className="text-[var(--fg)]">1200 × 500 px</strong> · max 2 MB
                  </span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {engagement.battles
                  .filter((b) => battleSectionFilter === "ALL" || (b.arenaSection ?? "LIVE") === battleSectionFilter)
                  .map((b) => {
              const total = Math.max(1, b.votesA + b.votesB);
              const pctA = Math.round((b.votesA / total) * 100);
              const pctB = 100 - pctA;
              const isEditing = editingBattleId === b.id;
              const status = b.status ?? "LIVE";
              const leader = b.votesA >= b.votesB ? b.creatorAName : b.creatorBName;

              return (
                <div key={b.id} className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-col">
                  {/* Battle Banner Preview — full uncropped image when uploaded */}
                  {b.bannerUrl ? (
                    <div className="w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b.bannerUrl} alt={b.title} className="block w-full h-auto object-contain" />
                    </div>
                  ) : (
                    <div className="relative h-28 w-full bg-gradient-to-br from-[#0B1221] via-[#1E293B] to-[var(--accent)]/70 flex items-end p-4 text-white">
                      <div className="flex w-full items-end justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur px-2 py-0.5 text-[10px] font-bold">
                            <Crown className="h-3 w-3 text-amber-300" /> Leading: {leader}
                          </span>
                          <h2 className="mt-1 text-sm font-extrabold truncate">{b.title}</h2>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase",
                            status === "LIVE" ? "bg-emerald-500 text-white" : status === "PAUSED" ? "bg-amber-500 text-white" : "bg-slate-600 text-white"
                          )}
                        >
                          {status}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-4 space-y-3 flex-1 flex flex-col">
                    {b.bannerUrl && (
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--border)]">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
                            <Crown className="h-3 w-3 text-amber-500" /> Leading: {leader}
                          </span>
                          <h2 className="mt-1 text-sm font-extrabold text-[var(--fg)] truncate">{b.title}</h2>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase",
                            status === "LIVE" ? "bg-emerald-500 text-white" : status === "PAUSED" ? "bg-amber-500 text-white" : "bg-slate-600 text-white"
                          )}
                        >
                          {status}
                        </span>
                      </div>
                    )}
                    {/* Vote Split Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--fg)]">{b.creatorAName} <span className="font-normal text-[var(--fg-muted)]">({b.votesA} · {pctA}%)</span></span>
                        <span className="font-bold text-[var(--fg)]">{b.creatorBName} <span className="font-normal text-[var(--fg-muted)]">({b.votesB} · {pctB}%)</span></span>
                      </div>
                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div className="h-full transition-all" style={{ width: `${pctA}%`, backgroundColor: "var(--accent)" }} />
                        <div className="h-full bg-rose-500 transition-all" style={{ width: `${pctB}%` }} />
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)] flex items-center justify-between">
                        <span>{b.typeLabel}</span>
                        <span>{b.votesA + b.votesB} total free votes</span>
                      </p>
                    </div>

                    {/* Inline Banner Upload */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                      <span className="text-[10.5px] font-semibold text-[var(--fg-muted)]">
                        {b.bannerUrl ? "Custom banner active" : "Add battle banner (1200×500)"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-bold text-white hover:opacity-90" style={{ backgroundColor: "var(--accent)" }}>
                          <Upload className="h-3 w-3" /> {b.bannerUrl ? "Change" : "Upload"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              handleImageUpload(e.target.files?.[0], (dataUrl) => updateBattle(b.id, { bannerUrl: dataUrl }));
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {b.bannerUrl && (
                          <button
                            type="button"
                            onClick={() => updateBattle(b.id, { bannerUrl: undefined })}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 cursor-pointer"
                            title="Remove banner"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Inline Edit Form */}
                    {isEditing && (
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2 text-xs">
                        <div>
                          <label className="block text-[10px] font-bold text-[var(--fg-muted)]">Battle Title</label>
                          <input
                            type="text"
                            value={b.title}
                            onChange={(e) => updateBattle(b.id, { title: e.target.value })}
                            className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-[var(--fg-muted)]">Type Label</label>
                            <input
                              type="text"
                              value={b.typeLabel}
                              onChange={(e) => updateBattle(b.id, { typeLabel: e.target.value })}
                              className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-[var(--fg-muted)]">Status</label>
                            <select
                              value={status}
                              onChange={(e) => updateBattle(b.id, { status: e.target.value as "LIVE" | "PAUSED" | "ENDED" })}
                              className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                            >
                              <option value="LIVE">LIVE</option>
                              <option value="PAUSED">PAUSED</option>
                              <option value="ENDED">ENDED</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-[var(--fg-muted)]">Creator A</label>
                            <input
                              type="text"
                              value={b.creatorAName}
                              onChange={(e) => updateBattle(b.id, { creatorAName: e.target.value })}
                              className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-[var(--fg-muted)]">Creator B</label>
                            <input
                              type="text"
                              value={b.creatorBName}
                              onChange={(e) => updateBattle(b.id, { creatorBName: e.target.value })}
                              className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[var(--fg-muted)]">Arena Tab</label>
                          <select
                            value={b.arenaSection ?? "LIVE"}
                            onChange={(e) => updateBattle(b.id, { arenaSection: e.target.value as "LIVE" | "UPCOMING" | "TRENDING" | "TOURNAMENT" | "CROWN" })}
                            className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                          >
                            <option value="LIVE">Live Battles</option>
                            <option value="UPCOMING">Upcoming</option>
                            <option value="TRENDING">Trending</option>
                            <option value="TOURNAMENT">Tournaments</option>
                            <option value="CROWN">Defend Crown</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingBattleId(isEditing ? null : b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-[11px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" /> {isEditing ? "Done" : "Edit"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBattle(b.id)}
                          title="Delete Battle"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <Link href="/battles" className="text-xs font-semibold hover:underline" style={{ color: "var(--accent)" }}>
                        View →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
              </div>
            </>
          )}

          {/* Challenges Queue */}
          {battleSubTab === "CHALLENGES" && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg)]">Creator Challenge Requests</h2>
              {(engagement.challenges ?? []).length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)]">No pending challenges yet. Creators can submit challenges on <Link href="/battles/challenge" className="underline" style={{ color: "var(--accent)" }}>/battles/challenge</Link>.</p>
              ) : (
                <div className="divide-y divide-[var(--border)] text-xs">
                  {(engagement.challenges ?? []).map((c) => (
                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-bold text-[var(--fg)]">{c.challengerName} vs {c.opponentName}</p>
                        <p className="text-[11px] text-[var(--fg-muted)]">Duration: {c.duration} · Status: {c.status}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateChallengeStatus(c.id, "APPROVED");
                            addBattle({
                              title: `Challenge: ${c.challengerName} vs ${c.opponentName}`,
                              creatorAName: c.challengerName,
                              creatorBName: c.opponentName,
                              typeLabel: `${c.duration} Battle`,
                              arenaSection: "LIVE",
                              status: "LIVE",
                            });
                          }}
                          className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-[#10B981] cursor-pointer"
                        >
                          Approve → Live
                        </button>
                        <button
                          type="button"
                          onClick={() => updateChallengeStatus(c.id, "DECLINED")}
                          className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-[11px] font-bold text-rose-600 cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Nominations Queue */}
          {battleSubTab === "NOMINATIONS" && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--fg)]">Public Demand Nominations</h2>
              {(engagement.nominations ?? []).length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)]">No nominations submitted yet. Users can nominate matchups on <Link href="/battles/nominate" className="underline" style={{ color: "var(--accent)" }}>/battles/nominate</Link>.</p>
              ) : (
                <div className="divide-y divide-[var(--border)] text-xs">
                  {(engagement.nominations ?? []).map((n) => (
                    <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-bold text-[var(--fg)]">{n.matchup}</p>
                        <p className="text-[11px] text-[var(--fg-muted)]">{n.category} · {n.supports}/{n.threshold} supports · {n.status}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateNominationStatus(n.id, "APPROVED")}
                          className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-[#10B981] cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => updateNominationStatus(n.id, "DISMISSED")}
                          className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-[11px] font-bold text-rose-600 cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TRANSACTIONS + PAYMENT APPROVAL SYSTEM */}
      {tab === "transactions" && (
        <div className="space-y-4">
          {adminNotice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[#10B981]">
              {adminNotice}
            </div>
          )}

          {/* Payment Approval Toggle Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="space-y-0.5 text-xs">
              <p className="font-bold text-[var(--fg)] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" style={{ color: "var(--accent)" }} />
                Admin Payment Approval System
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                    state.requirePaymentApproval !== false
                      ? "bg-emerald-500/15 text-[#10B981]"
                      : "bg-amber-500/15 text-amber-600"
                  )}
                >
                  {state.requirePaymentApproval !== false ? "ON (Recommended)" : "OFF (Auto-Confirm)"}
                </span>
              </p>
              <p className="text-[var(--fg-muted)]">
                When ON, Promotional Checkout payments stay <strong>PENDING</strong> and do <strong>not</strong> update leaderboard rankings until an admin approves them below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRequirePaymentApproval(!(state.requirePaymentApproval !== false))}
              className={cn(
                "rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer transition-colors",
                state.requirePaymentApproval !== false ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700"
              )}
            >
              {state.requirePaymentApproval !== false ? "Turn Approval OFF" : "Turn Approval ON"}
            </button>
          </div>

          {/* Real DB-backed Razorpay Transactions & Invoices */}
          <AdminRazorpayTransactionsPanel />

          {/* Pending Payment Approvals Queue */}
          {state.transactions.some((t) => t.status === "PENDING") && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
                Pending Payment Approvals ({state.transactions.filter((t) => t.status === "PENDING").length})
              </h3>
              <div className="divide-y divide-[var(--border)]">
                {state.transactions
                  .filter((t) => t.status === "PENDING")
                  .map((tx) => (
                    <div key={tx.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-bold text-[var(--fg)]">
                          {tx.invoiceNumber} · {tx.listingName} ({tx.platform}) — {tx.arena.replace("_", " ")}
                        </p>
                        <p className="text-[11px] text-[var(--fg-muted)]">
                          {tx.userEmail} · Bid: {formatUsdCents(tx.previousBidCents)} → <strong>{formatUsdCents(tx.newBidCents)}</strong> · Increment: <strong>{formatUsdCents(tx.amountUsdCents)}</strong> via {tx.gateway}
                        </p>
                        {(tx.paymentRef || tx.payerName) && (
                          <p className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
                            {tx.payerName ? `Payer: ${tx.payerName} · ` : ""}
                            {tx.paymentRef ? `Ref: ${tx.paymentRef}` : ""}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApproveTx(tx.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white cursor-pointer hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Activate
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectTx(tx.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-[11px] font-bold text-rose-600 cursor-pointer hover:bg-rose-500/20"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              aria-label="Search payments"
              placeholder="Search invoice, gateway, user..."
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs"
            />
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Invoice</th>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Listing</th>
                    <th className="px-4 py-3 font-semibold">Gateway</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredTx.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 font-mono font-semibold">{tx.invoiceNumber}</td>
                      <td className="px-4 py-3 text-[var(--fg-muted)]">{tx.userEmail}</td>
                      <td className="px-4 py-3 font-semibold">
                        <div>{tx.listingName}</div>
                        {tx.paymentRef && (
                          <div className="text-[10px] font-mono text-[var(--fg-muted)]">Ref: {tx.paymentRef}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold text-white",
                            tx.gateway === "RAZORPAY"
                              ? "bg-[#0C63E7]"
                              : tx.gateway === "CASHFREE"
                                ? "bg-[#6938EF]"
                                : tx.gateway === "STRIPE"
                                  ? "bg-[#635BFF]"
                                  : tx.gateway === "SKRILL"
                                    ? "bg-[#811E68]"
                                    : "bg-[#0070BA]"
                          )}
                        >
                          {tx.gateway}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatUsdCents(tx.amountUsdCents)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            tx.status === "SUCCEEDED"
                              ? "bg-emerald-500/10 text-[#10B981]"
                              : tx.status === "PENDING"
                                ? "bg-amber-500/15 text-amber-600"
                                : "bg-rose-500/10 text-rose-600"
                          )}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {tx.status === "SUCCEEDED" ? (
                          <button type="button" onClick={() => refundTransaction(tx.id)} className="rounded-full border border-rose-500/30 px-2.5 py-1 text-[10px] font-bold text-rose-600 cursor-pointer">
                            Refund
                          </button>
                        ) : tx.status === "PENDING" ? (
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => handleApproveTx(tx.id)}
                              className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectTx(tx.id)}
                              className="rounded-full border border-rose-500/30 px-2.5 py-1 text-[10px] font-bold text-rose-600 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === "coupons" && <AdminCouponsPanel />}

      {/* EMAIL / SMTP SETTINGS */}
      {tab === "email" && <AdminEmailSettingsTab />}

      {/* TELEGRAM ALERTS SETTINGS */}
      {tab === "telegram" && <AdminTelegramSettingsTab />}

      {/* PUSH NOTIFICATIONS (WEB + ANDROID) */}
      {tab === "push" && <AdminPushNotificationsTab />}

      {/* GATEWAYS (All 5 Gateways rendered directly inside Admin Panel) */}
      {tab === "gateways" && (
        <div className="space-y-6">
          <AdminRazorpayConfigPanel />
          <AdminPaymentsGatewayManager />
          <div className="grid gap-4 lg:grid-cols-3">
            {state.gateways.map((gw) => {
              const revealed = Boolean(showSecrets[gw.id]);
              const isSkrill = gw.id === "SKRILL";
              const isPayPal = gw.id === "PAYPAL";
              const isRazorpay = gw.id === "RAZORPAY";
              const isCashfree = gw.id === "CASHFREE";
              const hasCreds = isSkrill
                ? Boolean(gw.merchantEmail && gw.secretKey)
                : Boolean(gw.publishableKey && gw.secretKey);

              return (
                <div key={gw.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--fg)]">{gw.name}</h2>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{gw.description}</p>
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase", gw.enabled ? "bg-emerald-500/10 text-[#10B981]" : "bg-rose-500/10 text-rose-600")}>
                      {gw.enabled ? "ENABLED" : "DISABLED"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs rounded-xl bg-[var(--surface-muted)]/60 p-3">
                    <div><p className="text-[var(--fg-muted)]">Mode</p><p className="font-bold">{gw.mode}</p></div>
                    <div><p className="text-[var(--fg-muted)]">Fee</p><p className="font-bold">{gw.feePercent}</p></div>
                    <div>
                      <p className="text-[var(--fg-muted)]">Credentials</p>
                      <p className={cn("font-bold", hasCreds ? "text-[#10B981]" : "text-amber-600")}>
                        {hasCreds ? "CONFIGURED" : "ADD KEYS"}
                      </p>
                    </div>
                    <div><p className="text-[var(--fg-muted)]">Currencies</p><p className="font-bold truncate">{gw.supportedCurrencies.join(", ")}</p></div>
                  </div>

                  {/* Direct API Key & Credential Fields */}
                  <div className="space-y-2.5 text-xs">
                    {isSkrill ? (
                      <>
                        <div>
                          <label className="block text-[10.5px] font-bold text-[var(--fg-muted)]">Skrill Merchant / Pay-to Email</label>
                          <input
                            type="email"
                            placeholder="merchant@yourdomain.com"
                            value={gw.merchantEmail ?? ""}
                            onChange={(e) => toggleGateway(gw.id, { merchantEmail: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-[var(--fg-muted)]">MQI / Secret Word</label>
                          <input
                            type={revealed ? "text" : "password"}
                            placeholder="Enter Skrill Secret Word"
                            value={gw.secretKey ?? ""}
                            onChange={(e) => toggleGateway(gw.id, { secretKey: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-[var(--fg-muted)]">Status Webhook Secret (Optional)</label>
                          <input
                            type={revealed ? "text" : "password"}
                            placeholder="MQI API Password / Webhook Secret"
                            value={gw.webhookSecret ?? ""}
                            onChange={(e) => toggleGateway(gw.id, { webhookSecret: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[10.5px] font-bold text-[var(--fg-muted)]">
                            {isRazorpay
                              ? "Razorpay Key ID"
                              : isCashfree
                                ? "Cashfree App ID"
                                : isPayPal
                                  ? "PayPal Client ID"
                                  : "Stripe Publishable Key"}
                          </label>
                          <input
                            type="text"
                            placeholder={
                              isRazorpay
                                ? "rzp_live_... or rzp_test_..."
                                : isCashfree
                                  ? "TEST... or PROD..."
                                  : isPayPal
                                    ? "AX..."
                                    : "pk_live_... or pk_test_..."
                            }
                            value={gw.publishableKey ?? ""}
                            onChange={(e) => toggleGateway(gw.id, { publishableKey: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-[var(--fg-muted)]">
                            {isPayPal ? "PayPal Client Secret" : "Stripe Secret Key"}
                          </label>
                          <input
                            type={revealed ? "text" : "password"}
                            placeholder={isPayPal ? "EL..." : "sk_live_... or sk_test_..."}
                            value={gw.secretKey ?? ""}
                            onChange={(e) => toggleGateway(gw.id, { secretKey: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-bold text-[var(--fg-muted)]">
                            {isPayPal ? "PayPal Webhook ID" : "Stripe Webhook Signing Secret"}
                          </label>
                          <input
                            type={revealed ? "text" : "password"}
                            placeholder={isPayPal ? "Webhook ID" : "whsec_..."}
                            value={gw.webhookSecret ?? ""}
                            onChange={(e) => toggleGateway(gw.id, { webhookSecret: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-mono"
                          />
                        </div>
                      </>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setShowSecrets((prev) => ({ ...prev, [gw.id]: !prev[gw.id] }))}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {revealed ? "Hide keys" : "Show keys"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleGateway(gw.id, { webhookStatus: hasCreds ? "CONNECTED" : "PENDING" });
                          setGwSavedId(gw.id);
                          window.setTimeout(() => setGwSavedId(null), 2000);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        <Save className="h-3 w-3" /> {gwSavedId === gw.id ? "Saved!" : "Save Keys"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap gap-2 pt-3 border-t border-[var(--border)]">
                    <button type="button" onClick={() => toggleGateway(gw.id, { enabled: !gw.enabled })} className="rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-3.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer">
                      {gw.enabled ? "Disable" : "Enable"}
                    </button>
                    <button type="button" onClick={() => toggleGateway(gw.id, { mode: gw.mode === "SANDBOX" ? "LIVE" : "SANDBOX" })} className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[11px] font-semibold cursor-pointer">
                      {gw.mode === "SANDBOX" ? "Switch to LIVE" : "Switch to SANDBOX"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* THEME MANAGER */}
      {tab === "theme" && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <h2 className="text-base font-bold text-[var(--fg)]">Global Color Theme &amp; Daily Rotation</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Switch between 12 lightweight CSS-variable presets instantly — zero rebuild, zero flicker.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleDailyRotation}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap",
                themeCfg.autoRotateDaily ? "bg-emerald-500/15 text-[#10B981]" : "border border-[var(--border)] text-[var(--fg-muted)]"
              )}
            >
              Daily Auto-Rotation: {themeCfg.autoRotateDaily ? "ON" : "OFF"}
            </button>
          </div>
          {themeCfg.autoRotateDaily && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Today&apos;s Rotated Theme: {getThemePresetById(getTodayRotatedThemeId()).name}
                </span>
                <span className="text-[11px] text-[var(--fg-muted)]">
                  Cycles automatically every day (Mon–Sun UTC) across Web &amp; Android.
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((dayLabel, idx) => {
                  const id = DAILY_ROTATION_ORDER[idx];
                  const p = getThemePresetById(id);
                  const isToday = id === getTodayRotatedThemeId();
                  return (
                    <div
                      key={dayLabel}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl border p-2 text-center",
                        isToday
                          ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                          : "border-[var(--border)] bg-[var(--surface)]"
                      )}
                    >
                      <span className="text-[10px] font-bold text-[var(--fg-muted)]">{dayLabel}</span>
                      <span className="h-4 w-4 rounded-full" style={{ backgroundColor: p.primary }} />
                      <span className="truncate w-full text-[9px] font-semibold text-[var(--fg)]">
                        {p.name.split(" ")[0]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {THEME_PRESETS.map((preset) => {
              const resolvedId = themeCfg.autoRotateDaily ? getTodayRotatedThemeId() : themeCfg.activeThemeId;
              const isActive = preset.id === resolvedId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectThemePreset(preset.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    isActive ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20 bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)]"
                  )}
                >
                  <span className="h-9 w-9 shrink-0 rounded-xl" style={{ backgroundColor: preset.primary }} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--fg)]">{preset.name}</p>
                    <p className="font-mono text-[10px] text-[var(--fg-muted)]">{preset.primary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Admin Custom Theme Layout Color Controls */}
          {(() => {
            const effectiveId = themeCfg.autoRotateDaily ? getTodayRotatedThemeId() : themeCfg.activeThemeId;
            const base = getThemePresetById(effectiveId);
            const activeColors = themeCfg.autoRotateDaily ? base : { ...base, ...(themeCfg.customColors ?? {}) };
            const fields: Array<{ key: keyof CustomThemeColors; label: string; group: string }> = [
              { key: "primary", label: "Primary Accent", group: "Brand" },
              { key: "hover", label: "Accent Hover", group: "Brand" },
              { key: "pageBgLight", label: "Light Page Background", group: "Light Mode" },
              { key: "surfaceMutedLight", label: "Light Muted Surface", group: "Light Mode" },
              { key: "softLight", label: "Light Badge Tint", group: "Light Mode" },
              { key: "borderLight", label: "Light Border", group: "Light Mode" },
              { key: "pageBgDark", label: "Dark Page Background", group: "Dark Mode" },
              { key: "surfaceDark", label: "Dark Card Surface", group: "Dark Mode" },
              { key: "softDark", label: "Dark Badge Tint", group: "Dark Mode" },
              { key: "borderDark", label: "Dark Border", group: "Dark Mode" },
            ];
            return (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--fg)]">Custom Layout Colors (Synced Globally)</h3>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Fine-tune exact background, surface, border &amp; accent colors across both light and dark modes. Changes save to MySQL for Web &amp; Android.
                    </p>
                  </div>
                  {themeCfg.customColors && Object.keys(themeCfg.customColors).length > 0 && (
                    <button
                      type="button"
                      onClick={resetCustomThemeColors}
                      className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      Reset to {base.name}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
                  {fields.map((f) => {
                    const hex = activeColors[f.key] ?? "#2563EB";
                    return (
                      <label
                        key={f.key}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-1.5 cursor-pointer"
                      >
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                          {f.group}
                        </span>
                        <span className="block text-xs font-bold text-[var(--fg)] truncate">
                          {f.label}
                        </span>
                        <div className="flex items-center gap-2 pt-0.5">
                          <input
                            id={`theme-${f.key}`}
                            name={`theme-${f.key}`}
                            type="color"
                            value={hex}
                            onChange={(e) => updateCustomThemeColor(f.key, e.target.value)}
                            className="h-8 w-10 shrink-0 rounded-lg border border-[var(--border)] bg-transparent cursor-pointer"
                          />
                          <input
                            type="text"
                            readOnly
                            aria-label={`${f.label} hex color`}
                            value={hex.toUpperCase()}
                            className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 font-mono text-[11px] text-[var(--fg)] select-all"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* BIO PAGES MANAGER */}
      {tab === "bios" && <AdminBioPagesTab />}

      {/* CPC CAMPAIGNS & FRAUD REVIEW */}
      {tab === "cpc" && <AdminCpcTab />}

      {/* TRUST & SAFETY CENTER */}
      {tab === "safety" && <AdminTrustSafetyTab />}

      {/* OPTIMIZED MEDIA MANAGER */}
      {tab === "media" && <AdminMediaManagerTab />}

      {/* PLANS, HERO SETTINGS & CATEGORY ICON PICKER */}
      {tab === "platform" && <AdminPlatformSettingsTab />}

      {/* WEBSITE BACKGROUND IMAGE & OPACITY MANAGER */}
      {tab === "background" && <AdminBackgroundTab />}

      {/* AUDIT & SYSTEM */}
      {tab === "audit" && (
        <div className="space-y-4">
          {adminNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[#10B981]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {adminNotice}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
            <span className="text-[var(--fg-muted)]">
              Fresh production state active — zero dummy data seeded. Login accounts remain untouched.
            </span>
            {process.env.NODE_ENV !== "production" && (
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-1.5 font-semibold hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Local Data
              </button>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <div>
                  <span className="rounded bg-[var(--surface-muted)] px-2 py-0.5 font-mono font-bold mr-2" style={{ color: "var(--accent)" }}>
                    {log.action}
                  </span>
                  <strong className="text-[var(--fg)]">{log.target}</strong>
                  <p className="mt-1 text-[var(--fg-muted)]">{log.details}</p>
                </div>
                <div className="text-[11px] text-[var(--fg-muted)] whitespace-nowrap">
                  {log.actor} · {new Date(log.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Admin Listing Delete Confirmation Modal */}
      {listingToDelete && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setListingToDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-rose-600">
              Delete Listing &ldquo;{listingToDelete.displayName}&rdquo;?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              This permanently removes <strong>{listingToDelete.platform}</strong> (<code>{listingToDelete.handle}</code>) owned by <strong>{listingToDelete.ownerEmail}</strong>, along with its matching Bio Page link, uploaded media, CPC campaigns, votes, and follows.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setListingToDelete(null)}
                className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = listingToDelete;
                  deleteListing(target.id);
                  removeLinkedChannelData({
                    listingId: target.id,
                    slug: target.slug,
                    publicUrl: target.publicUrl,
                  });
                  removeEngagementForListings([target.id]);
                  setListingToDelete(null);
                  setAdminNotice(`Deleted "${target.displayName}" (${target.platform}) and cascaded all linked data.`);
                  showGlobalNotice("success", `Deleted "${target.displayName}" (${target.platform}).`, "Listing Deleted");
                  setTimeout(() => setAdminNotice(null), 3500);
                }}
                className="h-10 flex-1 rounded-xl bg-rose-600 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
              >
                Yes, Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminStyleFullScreenShell>
  );
}

export default function AdminPage() {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
      <Suspense fallback={<div className="mx-auto max-w-[1360px] px-4 py-12 text-sm text-[var(--fg-muted)]">Loading Admin Panel…</div>}>
        <AdminPanelContent />
      </Suspense>
    </AuthGuard>
  );
}
