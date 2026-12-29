"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Link2,
  Plus,
  ExternalLink,
  Eye,
  EyeOff,
  Check,
  Sparkles,
  Megaphone,
  Pause,
  Play,
  Download,
  CreditCard,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  MousePointerClick,
  Activity,
  BarChart3,
  Trash2,
  UploadCloud,
  Image as ImageIcon,
  Loader2,
  UserCheck,
  Bell,
  FileText,
  Search,
} from "lucide-react";
import {
  PackageCheckoutModal,
  InvoiceViewerModal,
  type CheckoutPackageItem,
} from "@/components/package-checkout-modal";
import { UsernamePicker } from "@/components/username-picker";
import { useEngagementStore } from "@/lib/engagement-store";
import type { DemoTransaction } from "@/data/demo-data";
import {
  usePlatformStore,
  resolveActiveBioPage,
  type BioTemplateId,
  type BioLinkItem,
  type CreatorBioPageState,
} from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import {
  useLocalAuth,
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
} from "@/lib/client-auth";
import { normalizeUsername } from "@/services/username";
import {
  SUBSCRIPTION_PLANS,
  getEffectiveAccountLimit,
  getPlanByTier,
  type SubscriptionTier,
} from "@/services/subscriptions";
import {
  computeCpcAdvancedMetrics,
  computeCampaignPacing,
  computeEffectiveCpcCents,
} from "@/services/cpc";
import { PLATFORM_GROUPS } from "@/data/catalog";
import { CreatorAvatar, PlatformIcon, SocialLinkAvatar } from "@/components/creator-media";
import {
  BIO_COVER_GRADIENTS,
  BIO_MEDIA_SPECS,
  DEFAULT_BIO_BANNERS,
  formatBytes,
  resolveBioAvatar,
  resolveBioBanner,
  type CreatorImageType,
  type MediaPurpose,
} from "@/services/media";
import { formatUsdCents, cn } from "@/lib/utils";

const ALL_PLATFORMS = Array.from(new Set(PLATFORM_GROUPS.flatMap((g) => g.items)));

const CPC_PACKAGE_DETAILS: Record<
  string,
  { placement: string; targeting: string; support: string; features: string[] }
> = {
  "cpc-starter": {
    placement: "Discovery Feed (Standard)",
    targeting: "Platform + Country",
    support: "Standard Email",
    features: [
      "1,000 verified human click credits",
      "Labeled 'Sponsored' card in Creators Directory",
      "Signed impression token verification",
      "Automatic bot & crawler exclusion",
      "Duplicate click dedup window protection",
      "Live pause / resume campaign control",
    ],
  },
  "cpc-growth": {
    placement: "Top Discovery Rotation",
    targeting: "Category + Platform + Region",
    support: "Priority Queue",
    features: [
      "2,500 verified human click credits",
      "Priority rotation in featured discovery slots",
      "Real-time CTR & valid vs rejected analytics",
      "Self-click exclusion (zero owner charges)",
      "CSV campaign & click-ledger export",
      "Automatic credit restoration on fraud",
    ],
  },
  "cpc-creator": {
    placement: "Inline + Top Discovery",
    targeting: "Multi-Category + Global",
    support: "Priority + Review",
    features: [
      "6,000 verified human click credits",
      "High-visibility inline feed & top card placements",
      "5-layer click fraud shield audit log",
      "Impression-to-click conversion tracking",
      "Custom destination profile routing",
      "Detailed invoice & spend breakdown",
    ],
  },
  "cpc-pro": {
    placement: "Max Share of Voice",
    targeting: "Full Global + All Arenas",
    support: "Dedicated Support",
    features: [
      "20,000 verified human click credits",
      "Maximum share-of-voice across all categories",
      "Full granular visitor fraud audit log",
      "Auto credit refund on invalidated clicks",
      "Multi-campaign budget tracking dashboard",
      "Priority review & campaign optimization tips",
    ],
  },
};

export function CreatorBioBuilderTab() {
  const { user } = useLocalAuth();
  const { state: demoState, deleteListingsByIds } = useDemoStore();
  const { removeEngagementForListings } = useEngagementStore();
  const {
    platform,
    getSubscription,
    saveBioPage,
    renameBioPage,
    deleteBioPage,
    addBioLink,
    setCreatorMedia,
    addMediaRecord,
  } = usePlatformStore();
  const ownerEmail = user?.email ?? "";
  const sub = getSubscription(ownerEmail);
  const plan = getPlanByTier(sub.tier);
  const accountLimit = getEffectiveAccountLimit(sub.tier);

  const safeSlugBase = normalizeUsername(
    user?.displayName || ownerEmail.split("@")[0] || "my-bio"
  ) || "my-bio";
  const profileSlug = ownerEmail
    ? `acct-${normalizeUsername(ownerEmail.replace("@", "-"))}`
    : "guest-profile";
  const profileMedia = platform.creatorMedia[profileSlug];

  const myListings = useMemo(
    () =>
      ownerEmail
        ? demoState.listings.filter(
            (l) => l.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()
          )
        : [],
    [demoState.listings, ownerEmail]
  );

  const [preferredUsername, setPreferredUsername] = useState<string | undefined>(() =>
    readAccountProfilePrefs(ownerEmail).username
  );

  useEffect(() => {
    const syncPrefs = () => {
      setPreferredUsername(readAccountProfilePrefs(ownerEmail).username);
    };
    syncPrefs();
    window.addEventListener("crestrank-auth-updated", syncPrefs);
    window.addEventListener("storage", syncPrefs);
    return () => {
      window.removeEventListener("crestrank-auth-updated", syncPrefs);
      window.removeEventListener("storage", syncPrefs);
    };
  }, [ownerEmail]);

  const existingPage = ownerEmail
    ? resolveActiveBioPage(platform.bioPages, ownerEmail, preferredUsername)
    : undefined;

  const isGenericBioName = (val?: string | null) =>
    !val || !val.trim() || val.trim().toLowerCase() === "my creator bio";
  const formatHandleAsName = (slug: string) =>
    slug
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
  const fallbackCreatorName =
    myListings[0]?.displayName?.trim() ||
    user?.displayName?.trim() ||
    formatHandleAsName(safeSlugBase) ||
    "Creator";

  const [username, setUsername] = useState(existingPage?.username ?? safeSlugBase);
  const [displayName, setDisplayName] = useState(
    !isGenericBioName(existingPage?.displayName)
      ? existingPage!.displayName
      : fallbackCreatorName
  );
  const [headline, setHeadline] = useState(existingPage?.headline ?? "All my channels in one link");
  const [bioText, setBioText] = useState(existingPage?.bio ?? "");
  const [template, setTemplate] = useState<BioTemplateId>(existingPage?.template ?? "MINIMAL");
  const [published, setPublished] = useState(existingPage?.published ?? true);
  const [hideBranding, setHideBranding] = useState(existingPage?.hideBranding ?? false);

  const [newPlatform, setNewPlatform] = useState("YouTube");
  const [newLabel, setNewLabel] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [autoSyncedCount, setAutoSyncedCount] = useState(0);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [uploadingKind, setUploadingKind] = useState<"avatar" | "banner" | null>(null);
  const [bannerDragActive, setBannerDragActive] = useState(false);
  const [avatarMode, setAvatarMode] = useState<"PHOTO" | "LOGO">(
    existingPage?.avatarType === "LOGO" ? "LOGO" : "PHOTO"
  );
  const [syncWithProfilePhoto, setSyncWithProfilePhoto] = useState(true);
  const [bannerStats, setBannerStats] = useState<string | null>(null);
  const [avatarStats, setAvatarStats] = useState<string | null>(null);
  const [draftUsername, setDraftUsername] = useState(existingPage?.username ?? safeSlugBase);
  const [usernameAvailable, setUsernameAvailable] = useState(true);
  const [showDeleteBioModal, setShowDeleteBioModal] = useState(false);

  const myListingSlugs = useMemo(
    () => new Set(myListings.map((l) => normalizeUsername(l.slug))),
    [myListings]
  );

  const takenUsernamesLocal = useMemo(
    () => [
      ...Object.keys(platform.bioPages),
      ...demoState.listings
        .filter((l) => !myListingSlugs.has(normalizeUsername(l.slug)))
        .map((l) => l.slug),
    ],
    [platform.bioPages, demoState.listings, myListingSlugs]
  );

  // Hydrate editor when stored Bio page loads on refresh/login
  useEffect(() => {
    if (!existingPage) return;
    setUsername(existingPage.username);
    setDraftUsername(existingPage.username);
    setDisplayName(
      !isGenericBioName(existingPage.displayName)
        ? existingPage.displayName
        : fallbackCreatorName
    );
    setHeadline(existingPage.headline);
    setBioText(existingPage.bio);
    setTemplate(existingPage.template);
    setPublished(existingPage.published);
    setHideBranding(existingPage.hideBranding);
    if (existingPage.avatarType === "LOGO" || existingPage.avatarType === "PHOTO") {
      setAvatarMode(existingPage.avatarType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingPage?.username]);

  const activeBio = existingPage;
  const resolvedAvatar = resolveBioAvatar(activeBio, platform.creatorMedia, profileSlug);
  const rawBannerUrl = resolveBioBanner(activeBio, platform.bioPages);
  const activeBannerFit = activeBio?.bannerFit ?? "cover";
  const activeCoverGradient = activeBio?.coverGradient ?? BIO_COVER_GRADIENTS[0].cls;
  const links = useMemo(() => activeBio?.links ?? [], [activeBio?.links]);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [fetchedLinkAvatars, setFetchedLinkAvatars] = useState<Record<string, string>>({});
  useEffect(() => {
    setBannerImgFailed(false);
  }, [rawBannerUrl]);
  const activeBannerUrl =
    bannerImgFailed && rawBannerUrl?.startsWith("/api/v1/media/banner")
      ? (DEFAULT_BIO_BANNERS[activeBio?.username ?? username] ?? undefined)
      : rawBannerUrl;
  const showBannerImg = Boolean(activeBannerUrl);
  const visibleCount = links.filter((l) => l.isVisible).length;
  const hiddenCount = links.length - visibleCount;
  const totalBioClicks = links.reduce((sum, l) => sum + l.clicks, 0);

  function flash(ok: boolean, text: string) {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 3500);
  }

  // Instant live auto-save helper for any field edit
  function livePersist(patch: Partial<CreatorBioPageState>) {
    setSaveState("saving");
    const targetSlug = normalizeUsername(patch.username ?? username) || safeSlugBase;

    const nextDisplay = patch.displayName ?? displayName;
    const nextPage: CreatorBioPageState = {
      username: targetSlug,
      ownerEmail,
      displayName: nextDisplay.trim() || "Creator",
      headline: patch.headline ?? headline,
      bio: patch.bio ?? bioText,
      initials: (nextDisplay.trim() || "CR").slice(0, 2).toUpperCase(),
      accentColor: activeBio?.accentColor ?? "from-emerald-500 to-teal-600",
      coverGradient: "coverGradient" in patch
        ? (patch.coverGradient ?? BIO_COVER_GRADIENTS[0].cls)
        : (activeBio?.coverGradient ?? BIO_COVER_GRADIENTS[0].cls),
      avatarUrl: "avatarUrl" in patch ? patch.avatarUrl : activeBio?.avatarUrl,
      avatarType: "avatarType" in patch ? patch.avatarType : activeBio?.avatarType,
      useProfileAvatar: "useProfileAvatar" in patch ? patch.useProfileAvatar : activeBio?.useProfileAvatar,
      linkedProfileSlug: "linkedProfileSlug" in patch
        ? patch.linkedProfileSlug
        : (activeBio?.linkedProfileSlug ?? profileSlug),
      bannerUrl: "bannerUrl" in patch ? patch.bannerUrl : activeBio?.bannerUrl,
      bannerFit: "bannerFit" in patch ? (patch.bannerFit ?? "cover") : (activeBio?.bannerFit ?? "cover"),
      template: plan.allowsCustomTemplate ? (patch.template ?? template) : "MINIMAL",
      hideBranding: plan.allowsRemoveBranding ? (patch.hideBranding ?? hideBranding) : false,
      published: patch.published ?? published,
      categorySlug: activeBio?.categorySlug ?? "technology-developers",
      countryCode: activeBio?.countryCode ?? "IN",
      links: patch.links ?? links,
      updatedAt: new Date().toISOString(),
    };
    saveBioPage(nextPage);
    setTimeout(() => setSaveState("saved"), 220);
  }

  /**
   * Re-compresses an already-optimized WebP data URL on canvas only if it exceeds
   * 130 KB so it persists directly inside MySQL `app_state_snapshots` + `localStorage`
   * and NEVER disappears after Hostinger container redeploys/restarts.
   */
  function compressDataUrlForPersistence(rawUrl: string, maxWidth = 1280, quality = 0.76): Promise<string> {
    if (rawUrl.length <= 130_000 || typeof document === "undefined") {
      return Promise.resolve(rawUrl);
    }
    return new Promise((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / Math.max(1, img.width));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/webp", quality);
        resolve(compressed.length < rawUrl.length ? compressed : rawUrl);
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    });
  }

  function handleSaveUsername() {
    const clean = normalizeUsername(draftUsername);
    if (!usernameAvailable || !clean) {
      flash(false, "Please choose an available unique username first.");
      return;
    }
    setPreferredUsername(clean);
    setUsername(clean);
    setDraftUsername(clean);
    if (activeBio) {
      const oldName = activeBio.username;
      const nextPage: CreatorBioPageState = {
        ...activeBio,
        username: clean,
        updatedAt: new Date().toISOString(),
      };
      renameBioPage(oldName, clean, nextPage);
    } else {
      livePersist({ username: clean });
    }
    saveAccountProfilePrefs(ownerEmail, { username: clean });
    flash(true, `Username saved as @${clean}! Your live bio URL is now /bio/${clean}.`);
  }

  function handleConfirmDeleteBio() {
    if (!activeBio) return;
    const myIds = myListings.map((l) => l.id);
    const mySlugs = myListings.map((l) => l.slug);
    deleteBioPage(activeBio.username, {
      ownerEmail,
      channelListingIds: myIds,
      channelSlugs: mySlugs,
    });
    if (myIds.length > 0) {
      deleteListingsByIds(myIds);
      removeEngagementForListings(myIds);
    }
    saveAccountProfilePrefs(ownerEmail, { username: undefined });
    setPreferredUsername(undefined);
    setShowDeleteBioModal(false);
    flash(true, `Deleted Bio Page @${activeBio.username} and ${myIds.length} connected social channel(s).`);
  }

  async function handleBioMediaUpload(file: File, kind: "avatar" | "banner") {
    const spec = BIO_MEDIA_SPECS[kind];
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      flash(false, "Only JPEG, PNG, WebP, or AVIF images are allowed (SVG blocked for security).");
      return;
    }
    if (file.size > spec.maxInputBytes) {
      const maxMb = Math.round(spec.maxInputBytes / (1024 * 1024));
      flash(false, `Image exceeds the ${maxMb} MB upload limit for Bio ${kind === "banner" ? "Banner" : "Pic"}.`);
      return;
    }

    const purpose: MediaPurpose =
      kind === "banner" ? "COVER" : avatarMode === "LOGO" ? "LOGO" : "AVATAR";

    setUploadingKind(kind);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", purpose);

      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.asset) {
        flash(false, data?.error || "Image failed validation.");
        return;
      }

      const asset = data.asset as {
        filename: string;
        originalBytes: number;
        optimizedBytes: number;
        savedPercent: number;
        width: number;
        height: number;
        outputFormat: string;
        orientation: "square" | "horizontal" | "vertical";
        dataUrl: string;
        thumbnailDataUrl: string;
      };

      // Persist compact WebP directly in DB-synced state so banners NEVER disappear on redeploy/restart!
      const storedUrl = await compressDataUrlForPersistence(
        asset.dataUrl,
        kind === "banner" ? 1280 : 512,
        kind === "banner" ? 0.76 : 0.82
      );
      const statSummary = `${asset.width}×${asset.height}px · ${formatBytes(asset.originalBytes)} → ${formatBytes(asset.optimizedBytes)} WebP (saved ${asset.savedPercent}%) · DB-Persisted`;

      addMediaRecord({
        id: `med-${Date.now()}`,
        filename: asset.filename,
        ownerEmail,
        purpose,
        originalBytes: asset.originalBytes,
        optimizedBytes: asset.optimizedBytes,
        savedPercent: asset.savedPercent,
        width: asset.width,
        height: asset.height,
        outputFormat: asset.outputFormat,
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      });

      if (kind === "banner") {
        setBannerStats(statSummary);
        livePersist({
          bannerUrl: storedUrl,
          bannerFit: activeBannerFit,
        });
        flash(true, `Bio Banner uploaded & optimized (${formatBytes(asset.optimizedBytes)} WebP).`);
      } else {
        const nextType: CreatorImageType = avatarMode;
        setAvatarStats(statSummary);

        // Always keep channel media slug in sync for public creator/directory cards
        const mediaPayload = {
          imageType: nextType,
          src: storedUrl,
          thumbnailSrc: asset.thumbnailDataUrl,
          cropZoom: 1,
          cropX: 50,
          cropY: 50,
          rotation: 0,
          orientation: asset.orientation,
          updatedAt: new Date().toISOString(),
        };
        setCreatorMedia(activeBio?.username ?? username, mediaPayload);

        if (syncWithProfilePhoto) {
          setCreatorMedia(profileSlug, mediaPayload);
          livePersist({
            avatarUrl: storedUrl,
            avatarType: nextType,
            useProfileAvatar: true,
            linkedProfileSlug: profileSlug,
          });
          flash(true, "Bio Pic uploaded and synced with your account Profile Image!");
        } else {
          livePersist({
            avatarUrl: storedUrl,
            avatarType: nextType,
            useProfileAvatar: false,
            linkedProfileSlug: profileSlug,
          });
          flash(true, "Custom Bio Pic uploaded for your Bio Page only.");
        }
      }
    } catch {
      flash(false, "Could not upload image. Please try again.");
    } finally {
      setUploadingKind(null);
    }
  }

  function handleUseProfileImage() {
    if (!profileMedia?.src) {
      flash(false, "No account Profile Image found yet. Upload one above or in Profile Settings.");
      return;
    }
    setAvatarStats(null);
    livePersist({
      avatarUrl: undefined,
      avatarType: profileMedia.imageType,
      useProfileAvatar: true,
      linkedProfileSlug: profileSlug,
    });
    flash(true, "Bio Pic is now synced with your account Profile Image.");
  }

  function handleResetAvatarToInitials() {
    setAvatarStats(null);
    livePersist({
      avatarUrl: undefined,
      avatarType: "INITIALS",
      useProfileAvatar: false,
    });
    flash(true, "Bio Pic reset to automatic initials.");
  }

  function handleRemoveBanner() {
    setBannerStats(null);
    livePersist({ bannerUrl: "" });
    flash(true, "Custom Bio Banner removed — using gradient cover.");
  }

  function resolveLinkAvatar(link: BioLinkItem): string | undefined {
    if (link.avatarUrl) return link.avatarUrl;
    if (fetchedLinkAvatars[link.id]) return fetchedLinkAvatars[link.id];
    const norm = (link.url || "").trim().toLowerCase().replace(/\/+$/, "");
    const match = demoState.listings.find(
      (acc) => (acc.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "") === norm
    );
    if (match) return platform.creatorMedia[match.slug]?.src;
    return undefined;
  }

  // Automatically fetch social media profile pics for Bio links missing an avatarUrl
  useEffect(() => {
    if (typeof window === "undefined" || !activeBio || links.length === 0) return;

    // 1. Instantly hydrate any link matching an already-known listing media
    const updatesFromStore: Record<string, string> = {};
    for (const link of links) {
      if (link.avatarUrl) continue;
      const norm = (link.url || "").trim().toLowerCase().replace(/\/+$/, "");
      const match = demoState.listings.find(
        (acc) => (acc.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "") === norm
      );
      const cachedSrc = match ? platform.creatorMedia[match.slug]?.src : undefined;
      if (cachedSrc) updatesFromStore[link.id] = cachedSrc;
    }
    if (Object.keys(updatesFromStore).length > 0) {
      saveBioPage({
        ...activeBio,
        links: activeBio.links.map((l) =>
          updatesFromStore[l.id] ? { ...l, avatarUrl: updatesFromStore[l.id] } : l
        ),
        updatedAt: new Date().toISOString(),
      });
    }

    // 2. Fetch missing avatars via /api/v1/social/avatar and persist to bio page (batched safely)
    const missing = links.filter(
      (l) => !l.avatarUrl && !updatesFromStore[l.id] && !fetchedLinkAvatars[l.id] && /^https?:\/\//i.test(l.url)
    );
    if (missing.length > 0) {
      let cancelled = false;
      const batch = missing.slice(0, 12);
      void Promise.all(
        batch.map(async (link) => {
          try {
            const r = await fetch(
              `/api/v1/social/avatar?url=${encodeURIComponent(link.url)}`,
              { cache: "no-store" }
            );
            if (!r.ok) return null;
            const data = (await r.json()) as { ok?: boolean; avatarUrl?: string };
            if (data?.ok && data.avatarUrl) {
              return { id: link.id, avatarUrl: data.avatarUrl };
            }
          } catch {
            // ignore individual link errors
          }
          return null;
        })
      ).then((results) => {
        if (cancelled) return;
        const resolvedMap: Record<string, string> = {};
        for (const item of results) {
          if (item) resolvedMap[item.id] = item.avatarUrl;
        }
        if (Object.keys(resolvedMap).length === 0) return;
        setFetchedLinkAvatars((prev) => ({ ...prev, ...resolvedMap }));
        saveBioPage({
          ...activeBio,
          links: activeBio.links.map((l) =>
            resolvedMap[l.id] ? { ...l, avatarUrl: resolvedMap[l.id] } : l
          ),
          updatedAt: new Date().toISOString(),
        });
      });
      return () => {
        cancelled = true;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBio?.username, links.length, demoState.listings.length]);

  // Automatically fetch & sync all connected Social Channels into Bio Page links
  function syncConnectedProfiles(silent = false) {
    if (!activeBio || myListings.length === 0) {
      if (!silent) flash(false, "No connected Social Channels found to sync.");
      return;
    }
    const existingUrls = new Set(links.map((l) => l.url.trim().toLowerCase().replace(/\/+$/, "")));
    const added: BioLinkItem[] = [];
    let currentVisible = visibleCount;

    for (const acc of myListings) {
      const normalized = (acc.publicUrl || "").trim().toLowerCase().replace(/\/+$/, "");
      if (!normalized || existingUrls.has(normalized)) continue;
      const canShow = currentVisible < accountLimit;
      if (canShow) currentVisible++;
      added.push({
        id: `bl-auto-${acc.id}-${Date.now()}`,
        platform: acc.platform,
        label: `${acc.displayName} (${acc.platform})`,
        url: acc.publicUrl,
        avatarUrl: platform.creatorMedia[acc.slug]?.src,
        clicks: 0,
        order: links.length + added.length,
        isVisible: canShow,
      });
      existingUrls.add(normalized);
    }

    if (added.length > 0) {
      const mergedLinks = [...links, ...added];
      saveBioPage({
        ...activeBio,
        links: mergedLinks,
        updatedAt: new Date().toISOString(),
      });
      setAutoSyncedCount((n) => n + added.length);
      flash(true, `Auto-fetched ${added.length} connected profile(s) into your Bio Page!`);
    } else if (!silent) {
      flash(true, "All connected Social Channels are already synced.");
    }
  }

  // Auto-sync on mount/when listings change so new profiles automatically appear in Bio Page
  useEffect(() => {
    if (activeBio && myListings.length > 0) {
      const existingUrls = new Set(
        (activeBio.links ?? []).map((l) => l.url.trim().toLowerCase().replace(/\/+$/, ""))
      );
      const missing = myListings.some(
        (acc) => acc.publicUrl && !existingUrls.has(acc.publicUrl.trim().toLowerCase().replace(/\/+$/, ""))
      );
      if (missing) {
        syncConnectedProfiles(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myListings.length, activeBio?.username]);

  function handleAddLink(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim() || !newUrl.trim()) {
      flash(false, "Please enter a link label and valid https:// URL.");
      return;
    }
    if (!/^https?:\/\//i.test(newUrl.trim())) {
      flash(false, "Only http:// or https:// links are permitted.");
      return;
    }
    const targetSlug = activeBio?.username ?? (normalizeUsername(draftUsername || username) || safeSlugBase);
    if (!activeBio) {
      livePersist({ username: targetSlug });
    }
    const res = addBioLink(targetSlug, ownerEmail, {
      platform: newPlatform,
      label: newLabel.trim(),
      url: newUrl.trim(),
    });
    if (!res.ok) {
      flash(false, res.error ?? "Plan limit reached.");
      return;
    }
    setNewLabel("");
    setNewUrl("");
    flash(true, "Added social link to Bio Page — live preview updated!");
  }

  function toggleLinkVisibility(linkId: string) {
    if (!activeBio) return;
    const target = activeBio.links.find((l) => l.id === linkId);
    if (!target) return;
    if (!target.isVisible && visibleCount >= accountLimit) {
      flash(false, `Your ${plan.name} plan allows up to ${accountLimit} visible links.`);
      return;
    }
    saveBioPage({
      ...activeBio,
      links: activeBio.links.map((l) =>
        l.id === linkId ? { ...l, isVisible: !l.isVisible } : l
      ),
      updatedAt: new Date().toISOString(),
    });
  }

  function removeLink(linkId: string) {
    if (!activeBio) return;
    saveBioPage({
      ...activeBio,
      links: activeBio.links.filter((l) => l.id !== linkId),
      updatedAt: new Date().toISOString(),
    });
    flash(true, "Link removed from Bio Page.");
  }

  return (
    <div className="space-y-5">
      {/* Live Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {saveState === "saving" ? "Syncing live…" : "Instant Live Save Active"}
          </span>
          <span className="text-[var(--fg-muted)]">
            <strong className="text-[var(--fg)]">{visibleCount}</strong> / {plan.maxSocialAccounts ?? "∞"} visible links ·{" "}
            <strong className="text-[var(--fg)]">{totalBioClicks}</strong> total clicks
            {autoSyncedCount > 0 && ` · ${autoSyncedCount} auto-fetched`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => syncConnectedProfiles(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Auto-Fetch Profiles ({myListings.length})
          </button>
          <Link
            href={`/bio/${activeBio?.username ?? username}`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-white hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Open Live Bio <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {msg && (
        <div
          role="status"
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold",
            msg.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
              : "border-rose-500/30 bg-rose-500/10 text-rose-500"
          )}
        >
          {msg.ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Editor */}
        <div className="lg:col-span-3 space-y-5">
          {/* Bio Pic & Bio Banner Uploader */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" style={{ color: "var(--accent)" }} />
                  Bio Pic &amp; Bio Banner
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Auto-optimized WebP with EXIF stripping. Uses your Profile Image by default or upload custom media.
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold"
                style={{ color: "var(--accent)" }}
              >
                <Sparkles className="h-3 w-3" /> Live Synced
              </span>
            </div>

            {/* 1. Bio Banner Upload */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[var(--fg)]">Bio Banner (Cover Image)</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Recommended: <strong className="text-[var(--fg)]">{BIO_MEDIA_SPECS.banner.recText}</strong> ({BIO_MEDIA_SPECS.banner.aspectLabel}) · Safe zone {BIO_MEDIA_SPECS.banner.safeZoneText} · Max 8 MB
                  </p>
                </div>
                {activeBannerUrl && (
                  <div className="flex items-center gap-1.5">
                    {(["cover", "contain"] as const).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        onClick={() => livePersist({ bannerFit: fit })}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors",
                          activeBannerFit === fit
                            ? "border-transparent text-white"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                        )}
                        style={activeBannerFit === fit ? { backgroundColor: "var(--accent)" } : undefined}
                      >
                        {fit === "cover" ? "Fill" : "Fit"}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setBannerDragActive(true);
                }}
                onDragLeave={() => setBannerDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setBannerDragActive(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void handleBioMediaUpload(f, "banner");
                }}
                onClick={() => bannerInputRef.current?.click()}
                className={cn(
                  "group relative aspect-[3/1] w-full overflow-hidden rounded-2xl border-2 border-dashed cursor-pointer transition-all",
                  bannerDragActive
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/30"
                    : "border-[var(--border)] hover:border-[var(--accent)]/70"
                )}
              >
                <div className={cn("absolute inset-0 bg-gradient-to-r", activeCoverGradient)} />
                {showBannerImg && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={activeBannerUrl!}
                    alt={`${displayName || "Creator"} bio banner`}
                    onError={() => setBannerImgFailed(true)}
                    className={cn(
                      "absolute inset-0 h-full w-full",
                      activeBannerFit === "contain" ? "object-contain p-1.5" : "object-cover"
                    )}
                  />
                )}
                <div
                  className={cn(
                    "absolute inset-0 flex flex-col items-center justify-center gap-1 text-center text-white transition-opacity px-4",
                    activeBannerUrl ? "bg-black/35 opacity-0 group-hover:opacity-100" : "bg-black/20"
                  )}
                >
                  {uploadingKind === "banner" ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <UploadCloud className="h-6 w-6" />
                  )}
                  <span className="text-xs font-bold">
                    {uploadingKind === "banner"
                      ? "Optimizing Bio Banner..."
                      : activeBannerUrl
                        ? "Click or drag to replace banner"
                        : "Click or drag & drop Bio Banner"}
                  </span>
                  <span className="text-[10px] text-white/85">
                    {BIO_MEDIA_SPECS.banner.recText} · JPG, PNG, WebP, AVIF
                  </span>
                </div>
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleBioMediaUpload(f, "banner");
                    e.target.value = "";
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingKind === "banner"}
                    onClick={() => bannerInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer disabled:opacity-50"
                  >
                    <UploadCloud className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                    {activeBannerUrl ? "Change Banner" : "Upload Banner"}
                  </button>
                  {activeBannerUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveBanner}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Use Gradient
                    </button>
                  )}
                </div>

                {/* Cover Gradient Presets */}
                <div className="flex items-center gap-1.5" aria-label="Cover gradient presets">
                  <span className="text-[10px] font-semibold text-[var(--fg-muted)] mr-0.5">Gradient:</span>
                  {BIO_COVER_GRADIENTS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.label}
                      aria-label={`Gradient ${preset.label}`}
                      onClick={() => livePersist({ coverGradient: preset.cls })}
                      className={cn(
                        "h-5 w-5 rounded-full bg-gradient-to-r cursor-pointer transition-transform hover:scale-110",
                        preset.cls,
                        activeCoverGradient === preset.cls
                          ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]"
                          : "border border-white/25"
                      )}
                    />
                  ))}
                </div>
              </div>

              {bannerStats && (
                <p className="text-[11px] text-[var(--fg-muted)] tabular-nums">{bannerStats}</p>
              )}
            </div>

            <div className="border-t border-[var(--border)]" />

            {/* 2. Bio Pic Upload & Profile Image Integration */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[var(--fg)]">Bio Pic (Avatar / Logo)</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    Recommended: <strong className="text-[var(--fg)]">{BIO_MEDIA_SPECS.avatar.recText}</strong> ({BIO_MEDIA_SPECS.avatar.aspectLabel}) · Min {BIO_MEDIA_SPECS.avatar.minWidth}×{BIO_MEDIA_SPECS.avatar.minHeight} px · Max 5 MB
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                    resolvedAvatar.source === "profile"
                      ? "bg-emerald-500/15 text-emerald-600"
                      : resolvedAvatar.source === "bio" || resolvedAvatar.source === "channel"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                  )}
                >
                  {resolvedAvatar.source === "profile" && <UserCheck className="h-3 w-3" />}
                  {resolvedAvatar.source === "profile"
                    ? "Synced with Profile Image"
                    : resolvedAvatar.source === "bio"
                      ? "Custom Bio Pic"
                      : resolvedAvatar.source === "channel"
                        ? "Channel Image"
                        : "Auto Initials"}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                <CreatorAvatar
                  name={displayName || "Creator"}
                  initials={(displayName || "CR").slice(0, 2).toUpperCase()}
                  src={resolvedAvatar.src}
                  imageType={resolvedAvatar.imageType}
                  accentGradient={activeBio?.accentColor ?? "from-emerald-500 to-teal-600"}
                  sizePx={72}
                  roundedClass="rounded-2xl"
                  cropZoom={resolvedAvatar.cropZoom}
                  cropX={resolvedAvatar.cropX}
                  cropY={resolvedAvatar.cropY}
                  rotation={resolvedAvatar.rotation}
                />

                <div className="flex-1 space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingKind === "avatar"}
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-[11px] font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      {uploadingKind === "avatar" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="h-3.5 w-3.5" />
                      )}
                      {uploadingKind === "avatar" ? "Optimizing..." : "Upload Bio Pic"}
                    </button>

                    {profileMedia?.src && resolvedAvatar.source !== "profile" && (
                      <button
                        type="button"
                        onClick={handleUseProfileImage}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5 text-emerald-500" /> Use Profile Photo
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleResetAvatarToInitials}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                    >
                      Initials
                    </button>

                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleBioMediaUpload(f, "avatar");
                        e.target.value = "";
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                    <div className="inline-flex items-center gap-1">
                      {(
                        [
                          { id: "PHOTO" as const, label: "Photo (Cover)" },
                          { id: "LOGO" as const, label: "Logo (Contain)" },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setAvatarMode(opt.id);
                            if (activeBio?.avatarUrl) {
                              livePersist({ avatarType: opt.id });
                            }
                          }}
                          className={cn(
                            "rounded-lg border px-2 py-0.5 font-semibold cursor-pointer",
                            avatarMode === opt.id
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "border-[var(--border)] text-[var(--fg-muted)]"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <label className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={syncWithProfilePhoto}
                        onChange={(e) => setSyncWithProfilePhoto(e.target.checked)}
                        className="rounded accent-[var(--accent)]"
                      />
                      Also update my Profile Image
                    </label>
                  </div>

                  {avatarStats && (
                    <p className="text-[11px] text-[var(--fg-muted)] tabular-nums">{avatarStats}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--fg)]">Bio Page Builder (Live Update)</h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Every edit saves instantly and updates your live preview &amp; public `/bio/{activeBio?.username ?? username}` page.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <UsernamePicker
                id="bio-username"
                label="Username (Unique — replaces Bio URL Slug)"
                value={draftUsername}
                currentUsername={activeBio?.username ?? username}
                takenLocal={takenUsernamesLocal}
                onChange={setDraftUsername}
                onAvailabilityChange={(avail) => setUsernameAvailable(avail)}
              />
              {draftUsername !== (activeBio?.username ?? username) && (
                <button
                  type="button"
                  disabled={!usernameAvailable}
                  onClick={handleSaveUsername}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Check className="h-3.5 w-3.5" /> Save Username (@{draftUsername})
                </button>
              )}
              <div>
                <label htmlFor="bio-display" className="text-xs font-semibold text-[var(--fg-muted)]">
                  Display Name
                </label>
                <input
                  id="bio-display"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    livePersist({ displayName: e.target.value });
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bio-headline" className="text-xs font-semibold text-[var(--fg-muted)]">
                Headline
              </label>
              <input
                id="bio-headline"
                value={headline}
                onChange={(e) => {
                  setHeadline(e.target.value);
                  livePersist({ headline: e.target.value });
                }}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
            </div>

            <div>
              <label htmlFor="bio-desc" className="text-xs font-semibold text-[var(--fg-muted)]">
                Short Bio
              </label>
              <textarea
                id="bio-desc"
                rows={2}
                value={bioText}
                onChange={(e) => {
                  setBioText(e.target.value);
                  livePersist({ bio: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--fg)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-[var(--fg)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => {
                    setPublished(e.target.checked);
                    livePersist({ published: e.target.checked });
                  }}
                  className="rounded"
                />
                Published (Live)
              </label>
              <label
                className={cn(
                  "inline-flex items-center gap-2 font-medium",
                  plan.allowsRemoveBranding ? "text-[var(--fg)] cursor-pointer" : "text-[var(--fg-muted)] opacity-60"
                )}
              >
                <input
                  type="checkbox"
                  disabled={!plan.allowsRemoveBranding}
                  checked={plan.allowsRemoveBranding && hideBranding}
                  onChange={(e) => {
                    setHideBranding(e.target.checked);
                    livePersist({ hideBranding: e.target.checked });
                  }}
                  className="rounded"
                />
                Hide Degepe footer (Pro+)
              </label>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-[var(--fg-muted)]">
                Template {plan.allowsCustomTemplate ? "" : "(Upgrade to Pro to unlock all)"}
              </p>
              <div className="flex flex-wrap gap-2">
                {(["MINIMAL", "EDITORIAL", "GRID", "ACCENT"] as BioTemplateId[]).map((tpl) => {
                  const locked = !plan.allowsCustomTemplate && tpl !== "MINIMAL";
                  return (
                    <button
                      key={tpl}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setTemplate(tpl);
                        livePersist({ template: tpl });
                      }}
                      className={cn(
                        "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45",
                        template === tpl
                          ? "border-transparent text-white"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                      )}
                      style={template === tpl ? { backgroundColor: "var(--accent)" } : undefined}
                    >
                      {tpl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Add Custom Social Link */}
          <form
            onSubmit={handleAddLink}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--fg)]">Add Custom Link</h3>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                aria-label="Social platform"
                value={newPlatform}
                onChange={(e) => setNewPlatform(e.target.value)}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium text-[var(--fg)]"
              >
                {ALL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                placeholder="Label (e.g. YouTube)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
              <input
                placeholder="https://..."
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-3.5 w-3.5" /> Add Link
            </button>
            {hiddenCount > 0 && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                {hiddenCount} extra link(s) are safely preserved &amp; hidden by your current plan limit. Upgrade anytime to restore them.
              </p>
            )}
          </form>

          {/* Auto-Synced & Custom Link List */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
            <div className="px-4 py-3 text-xs font-bold text-[var(--fg-muted)] flex items-center justify-between">
              <span>Connected Bio Links ({links.length})</span>
              <span>Auto-persisted</span>
            </div>
            {links.map((link) => (
              <div key={link.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <SocialLinkAvatar
                    platform={link.platform}
                    label={link.label}
                    src={resolveLinkAvatar(link)}
                    sizePx={34}
                  />
                  <div className="min-w-0">
                    <p className={cn("font-bold truncate", link.isVisible ? "text-[var(--fg)]" : "text-[var(--fg-muted)] line-through")}>
                      {link.label}
                    </p>
                    <p className="truncate text-[var(--fg-muted)]">
                      {link.platform} · {link.clicks} clicks
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleLinkVisibility(link.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--fg)] cursor-pointer"
                  >
                    {link.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {link.isVisible ? "Visible" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLink(link.id)}
                    aria-label={`Remove ${link.label}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Danger Zone: Delete Entire Bio Page & Connected Social Channels */}
          {activeBio && (
            <div className="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                  Delete Bio Page &amp; Connected Social Channels
                </h3>
                <p className="text-xs text-[var(--fg-muted)]">
                  Permanently deletes @{activeBio.username}, its banner/avatar, {links.length} bio link(s), and {myListings.length} connected social channel(s).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteBioModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Bio Page
              </button>
            </div>
          )}

          {showDeleteBioModal && activeBio && (
            <div
              className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              onClick={() => setShowDeleteBioModal(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
              >
                <h3 className="text-lg font-extrabold text-rose-600">
                  Delete Bio Page @{activeBio.username}?
                </h3>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  This action cannot be undone. It will permanently remove:
                </p>
                <ul className="list-disc pl-5 text-xs text-[var(--fg)] space-y-1 font-medium">
                  <li>Public Bio Page (<code>/bio/{activeBio.username}</code>), banner &amp; avatar</li>
                  <li>All <strong>{links.length}</strong> bio links</li>
                  <li>All <strong>{myListings.length}</strong> connected social channels / websites &amp; their campaigns</li>
                </ul>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteBioModal(false)}
                    className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteBio}
                    className="h-10 flex-1 rounded-xl bg-rose-600 text-xs font-bold text-white cursor-pointer hover:bg-rose-700"
                  >
                    Yes, Delete Everything
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Instant Live Preview */}
        <div className="lg:col-span-2">
          <div className="sticky top-20 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-4 shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--fg-muted)]">
                <Link2 className="h-3 w-3" /> Live Preview · {template}
              </span>
              <span className={cn("rounded-full px-2 py-0.5", published ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>
                {published ? "LIVE" : "DRAFT"}
              </span>
            </div>
            <div className={cn("relative aspect-[3/1] w-full overflow-hidden rounded-2xl bg-gradient-to-r", activeCoverGradient)}>
              {showBannerImg && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activeBannerUrl!}
                  alt={`${displayName || "Creator"} banner`}
                  onError={() => setBannerImgFailed(true)}
                  className={cn(
                    "absolute inset-0 h-full w-full",
                    activeBannerFit === "contain" ? "object-contain p-1" : "object-cover"
                  )}
                />
              )}
            </div>
            <div className="relative z-10 -mt-10 mx-auto w-fit rounded-2xl border-4 border-[var(--surface)] shadow-sm">
              <CreatorAvatar
                name={displayName || "Creator"}
                initials={(displayName || "CR").slice(0, 2).toUpperCase()}
                src={resolvedAvatar.src}
                imageType={resolvedAvatar.imageType}
                accentGradient={activeBio?.accentColor ?? "from-emerald-500 to-teal-600"}
                sizePx={68}
                roundedClass="rounded-xl"
                cropZoom={resolvedAvatar.cropZoom}
                cropX={resolvedAvatar.cropX}
                cropY={resolvedAvatar.cropY}
                rotation={resolvedAvatar.rotation}
              />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-[var(--fg)]">{displayName || "Your Name"}</p>
              <p className="text-xs font-medium text-[var(--fg-muted)]">{headline}</p>
              {bioText && (
                <p className="text-[11px] text-[var(--fg-muted)]/90 leading-relaxed line-clamp-3 px-2">{bioText}</p>
              )}
            </div>
            <div className={cn(template === "GRID" ? "grid grid-cols-2 gap-2" : "space-y-2")}>
              {links
                .filter((l) => l.isVisible)
                .map((l) => (
                  <div
                    key={l.id}
                    className={cn(
                      "flex items-center justify-start gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold min-w-0",
                      template === "ACCENT"
                        ? "border-transparent text-white"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                    )}
                    style={template === "ACCENT" ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    <SocialLinkAvatar
                      platform={l.platform}
                      label={l.label}
                      src={resolveLinkAvatar(l)}
                      sizePx={26}
                    />
                    <span className="truncate">{l.label}</span>
                  </div>
                ))}
            </div>
            {!hideBranding && (
              <p className="text-[10px] text-[var(--fg-muted)]">Powered by Degepe</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CreatorSubscriptionTab() {
  const { user } = useLocalAuth();
  const { state } = useDemoStore();
  const { getSubscription, changeSubscriptionPlan, cancelSubscription } = usePlatformStore();
  const ownerEmail = user?.email ?? "";
  const sub = getSubscription(ownerEmail);
  const currentPlan = getPlanByTier(sub.tier);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutPackageItem | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<DemoTransaction | null>(null);

  const planInvoices = useMemo(
    () =>
      state.transactions.filter(
        (t) =>
          t.userEmail.toLowerCase() === ownerEmail.toLowerCase() &&
          (t.platform === "Bio Plan" || (t.note ?? "").toLowerCase().includes("bio"))
      ),
    [state.transactions, ownerEmail]
  );

  function pick(tier: SubscriptionTier) {
    const plan = getPlanByTier(tier);
    if (plan.priceMonthlyUsdCents === 0) {
      changeSubscriptionPlan(ownerEmail, tier);
      setNotice(`Switched to ${plan.name}. Excess links are safely preserved & persisted.`);
      setTimeout(() => setNotice(null), 2800);
      return;
    }
    setCheckoutItem({
      kind: "BIO_PLAN",
      id: `plan-${plan.id}`,
      tier: plan.id,
      name: plan.name,
      priceUsdCents: plan.priceMonthlyUsdCents,
      billingLabel: "Monthly",
      description: `${plan.maxSocialAccounts === null ? "Unlimited" : `Up to ${plan.maxSocialAccounts}`} social links · ${plan.allowsCustomTemplate ? "All 4 templates" : "Minimal template"}${plan.allowsRemoveBranding ? " · No Degepe badge" : ""}`,
      features: plan.features,
    });
  }

  return (
    <div className="space-y-6">
      {checkoutItem && (
        <PackageCheckoutModal
          item={checkoutItem}
          onClose={() => setCheckoutItem(null)}
          onCompleted={({ tx }) => {
            setNotice(`Subscribed & activated! Invoice ${tx.invoiceNumber} is ready to download.`);
            setTimeout(() => setNotice(null), 4000);
          }}
        />
      )}
      {selectedInvoice && (
        <InvoiceViewerModal tx={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-[#10B981]">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" style={{ color: "var(--accent)" }} />
            <h2 className="text-base font-bold text-[var(--fg)]">Current Plan: {currentPlan.name}</h2>
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
              {sub.status}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            {formatUsdCents(currentPlan.priceMonthlyUsdCents, { compact: true })}/mo · Up to{" "}
            {currentPlan.maxSocialAccounts ?? "unlimited (fair usage)"} social accounts
          </p>
        </div>

        {sub.tier !== "FREE" && sub.status === "ACTIVE" && (
          <button
            type="button"
            onClick={() => {
              cancelSubscription(ownerEmail);
              setNotice("Subscription cancelled (local preview).");
            }}
            className="h-9 rounded-xl border border-rose-400/40 px-4 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
          >
            Cancel Plan
          </button>
        )}
      </div>

      {/* Premium Plan Cards with Bullet Benefits */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = sub.tier === plan.id && sub.status === "ACTIVE";
          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition-shadow hover:shadow-md",
                plan.recommended ? "border-[var(--accent)] bg-[var(--surface-tint-1)] shadow-sm" : "border-[var(--border)] bg-[var(--surface)]"
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-[var(--fg)]">{plan.name}</p>
                  {plan.recommended && (
                    <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
                      Popular
                    </span>
                  )}
                </div>
                <p className="text-3xl font-extrabold tabular-nums text-[var(--fg)]">
                  {plan.priceMonthlyUsdCents === 0 ? "$0" : formatUsdCents(plan.priceMonthlyUsdCents, { compact: true })}
                  <span className="text-xs font-normal text-[var(--fg-muted)]">/mo</span>
                </p>
                <p className="text-xs font-semibold text-[var(--fg-muted)]">
                  {plan.maxSocialAccounts === null ? "Unlimited accounts (fair usage)" : `Up to ${plan.maxSocialAccounts} social accounts`}
                </p>
                <ul className="space-y-1.5 pt-2.5 border-t border-[var(--border)] text-xs text-[var(--fg-muted)]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-1.5">
                      <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => pick(plan.id)}
                className={cn(
                  "h-10 w-full rounded-xl text-xs font-bold cursor-pointer disabled:cursor-default transition-opacity",
                  isCurrent
                    ? "bg-emerald-500/15 text-[#10B981]"
                    : "text-white hover:opacity-90"
                )}
                style={!isCurrent ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {isCurrent ? "Current Plan ✓" : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Side-by-Side Plan Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              <th className="p-4 font-bold text-[var(--fg-muted)]">Plan Feature</th>
              {SUBSCRIPTION_PLANS.map((p) => (
                <th key={p.id} className="p-4 font-extrabold text-[var(--fg)]">{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Monthly Price</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-extrabold tabular-nums text-[var(--fg)]">
                  {p.priceMonthlyUsdCents === 0 ? "$0" : formatUsdCents(p.priceMonthlyUsdCents)}/mo
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Social Accounts</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-semibold text-[var(--fg)]">
                  {p.maxSocialAccounts === null ? "Unlimited (fair usage)" : p.maxSocialAccounts}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Custom Templates</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-semibold">
                  {p.allowsCustomTemplate ? <span className="text-emerald-600">All 4 Templates</span> : <span className="text-[var(--fg-muted)]">Minimal Only</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Remove Degepe Badge</td>
              {SUBSCRIPTION_PLANS.map((p) => (
                <td key={p.id} className="p-4 font-semibold">
                  {p.allowsRemoveBranding ? <span className="text-emerald-600">Included ✓</span> : <span className="text-[var(--fg-muted)]">—</span>}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Subscription Billing & Invoices */}
      {planInvoices.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <FileText className="h-4 w-4" style={{ color: "var(--accent)" }} />
              Bio Plan Invoices ({planInvoices.length})
            </h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-bold">Invoice #</th>
                <th className="px-4 py-2.5 font-bold">Plan</th>
                <th className="px-4 py-2.5 font-bold">Gateway</th>
                <th className="px-4 py-2.5 font-bold text-right">Amount</th>
                <th className="px-4 py-2.5 font-bold">Status</th>
                <th className="px-4 py-2.5 font-bold text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {planInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-2.5 font-mono font-bold text-[var(--fg)]">{inv.invoiceNumber}</td>
                  <td className="px-4 py-2.5 text-[var(--fg)]">{inv.listingName}</td>
                  <td className="px-4 py-2.5 text-[var(--fg-muted)]">{inv.gateway}</td>
                  <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[var(--fg)]">
                    {formatUsdCents(inv.amountUsdCents)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      <Download className="h-3 w-3" /> Invoice
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* How to Use Bio Plans */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[var(--fg)]">How to Use Bio Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[var(--fg-muted)]">
          <p><strong className="text-[var(--fg)]">1. Compare &amp; Select:</strong> Pick Free ($0), Starter ($1/mo), Pro ($3/mo), or Unlimited ($10/mo) based on how many links &amp; templates you need.</p>
          <p><strong className="text-[var(--fg)]">2. Build Your Bio Page:</strong> Open the <strong>Bio Page</strong> tab — all edits save instantly and connected profiles auto-fetch.</p>
          <p><strong className="text-[var(--fg)]">3. Share One Link:</strong> Put your `/bio/username` link in every social bio. Downgrades preserve all extra links safely.</p>
        </div>
      </div>
    </div>
  );
}

export function CreatorCpcTab() {
  const { user } = useLocalAuth();
  const { state } = useDemoStore();
  const { platform, setCpcCampaignStatus, recordCpcClick, requestCampaignApproval } = usePlatformStore();
  const ownerEmail = user?.email ?? "";

  const [selectedListingId, setSelectedListingId] = useState(state.listings[0]?.id ?? "");
  const [selectedPkgId, setSelectedPkgId] = useState(platform.cpcPackages[1]?.id ?? "cpc-growth");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutPackageItem | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<DemoTransaction | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [campaignQuery, setCampaignQuery] = useState("");

  const myCampaigns = useMemo(
    () =>
      platform.cpcCampaigns.filter(
        (c) => user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || c.ownerEmail === ownerEmail
      ),
    [platform.cpcCampaigns, ownerEmail, user?.role]
  );

  const filteredCampaigns = useMemo(() => {
    const q = campaignQuery.trim().toLowerCase();
    return myCampaigns.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return `${c.displayName} ${c.packageName} ${c.platform} ${c.invoiceNumber ?? ""}`.toLowerCase().includes(q);
    });
  }, [myCampaigns, statusFilter, campaignQuery]);

  const myCampaignIds = useMemo(() => new Set(myCampaigns.map((c) => c.id)), [myCampaigns]);
  const myClickLogs = useMemo(
    () => platform.cpcClicks.filter((cl) => myCampaignIds.has(cl.campaignId)),
    [platform.cpcClicks, myCampaignIds]
  );

  const metrics = useMemo(
    () => computeCpcAdvancedMetrics(myCampaigns, myClickLogs),
    [myCampaigns, myClickLogs]
  );
  const activeCount = myCampaigns.filter((c) => c.status === "ACTIVE").length;
  const pendingCount = myCampaigns.filter((c) => c.status === "PENDING_REVIEW").length;

  function showNotice(ok: boolean, text: string) {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 4000);
  }

  function openCheckoutForPackage(pkgId: string, listingId?: string) {
    const pkg = platform.cpcPackages.find((p) => p.id === pkgId);
    if (!pkg) return;
    setCheckoutItem({
      kind: "CPC_CAMPAIGN",
      id: pkg.id,
      name: pkg.name,
      priceUsdCents: pkg.priceUsdCents,
      clickCredits: pkg.clickCredits,
      billingLabel: `${pkg.clickCredits.toLocaleString()} credits`,
      description: pkg.description,
      features: CPC_PACKAGE_DETAILS[pkg.id]?.features ?? [],
      initialListingId: listingId || selectedListingId,
    });
  }

  function handleLaunch(e: React.FormEvent) {
    e.preventDefault();
    openCheckoutForPackage(selectedPkgId, selectedListingId);
  }

  function handleOpenInvoice(invoiceNumber?: string) {
    if (!invoiceNumber) {
      showNotice(false, "Demo pre-seeded campaign — new purchases generate downloadable invoices.");
      return;
    }
    const found = state.transactions.find((t) => t.invoiceNumber === invoiceNumber);
    if (found) {
      setSelectedInvoice(found);
    } else {
      showNotice(false, `Invoice ${invoiceNumber} not found in local transaction ledger yet.`);
    }
  }

  function handleTestTrackedClick(campaignId: string) {
    const outcome = recordCpcClick(campaignId, null);
    if (outcome.billable) {
      showNotice(true, "Tracked Click Verified & Billable: 1 credit deducted & analytics updated live.");
    } else {
      showNotice(false, `Fraud Shield Blocked Click (${outcome.reason ?? "FILTERED"}): 0 credits deducted!`);
    }
  }

  function exportCpcCsv() {
    const header = "Campaign,Package,Impressions,ValidClicks,RejectedClicks,CTR%,TotalCredits,RemainingCredits,Invoice,Status\n";
    const rows = myCampaigns
      .map((c) => {
        const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
        return `"${c.displayName}","${c.packageName}",${c.impressions},${c.validClicks},${c.rejectedClicks},${ctr},${c.totalCredits},${c.remainingCredits},"${c.invoiceNumber ?? ""}",${c.status}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cpc-campaigns-tracking.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportClickAuditCsv() {
    const header = "Campaign,VisitorKey,Billable,Reason,AdminRefunded,Timestamp\n";
    const rows = myClickLogs
      .map(
        (cl) =>
          `"${cl.campaignName}","${cl.visitorKey}",${cl.billable},"${cl.reason ?? "VERIFIED"}",${Boolean(cl.invalidatedByAdmin)},"${cl.createdAt}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cpc-click-audit-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const activePackages = platform.cpcPackages.filter((p) => p.isActive);

  return (
    <div className="space-y-6">
      {checkoutItem && (
        <PackageCheckoutModal
          item={checkoutItem}
          onClose={() => setCheckoutItem(null)}
          onCompleted={({ tx, pendingApproval }) => {
            showNotice(
              !pendingApproval,
              pendingApproval
                ? `Payment confirmed (${tx.invoiceNumber}). Campaign sent to Admin Approval Queue.`
                : `Campaign activated live! Invoice ${tx.invoiceNumber} is ready to download.`
            );
          }}
        />
      )}
      {selectedInvoice && (
        <InvoiceViewerModal tx={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}

      {notice && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
              : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300"
          )}
        >
          {notice.ok ? <Check className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
          {notice.text}
        </div>
      )}

      {/* Advanced 8-Metric CPC & Fraud-Shield Analytics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Active / Pending", value: `${activeCount} / ${pendingCount}`, sub: `${myCampaigns.length} total campaigns`, color: "var(--fg)" },
          { label: "Impressions", value: metrics.impressions.toLocaleString(), sub: "Verified ad views", color: "var(--fg)" },
          { label: "Valid Clicks", value: metrics.validClicks.toLocaleString(), sub: "Human verified", color: "#10B981" },
          { label: "Average CTR", value: `${metrics.ctrPct.toFixed(2)}%`, sub: "Click-through rate", color: "var(--accent)" },
          { label: "Effective CPC", value: `${metrics.eCpcCents.toFixed(2)}¢`, sub: "Per valid click", color: "var(--fg)" },
          { label: "CPM (1k views)", value: `$${(metrics.cpmCents / 100).toFixed(2)}`, sub: "Cost per 1,000 impr.", color: "var(--fg)" },
          { label: "IVT / Fraud Rate", value: `${metrics.ivtPct.toFixed(1)}%`, sub: `${metrics.rejectedClicks} blocked (${formatUsdCents(metrics.fraudSavingsUsdCents)} saved)`, color: metrics.ivtPct > 15 ? "#F59E0B" : "#10B981" },
          { label: "Quality Score", value: `${metrics.qualityScore}/100`, sub: `${metrics.remainingCredits.toLocaleString()} credits left`, color: metrics.qualityScore >= 75 ? "#10B981" : "var(--accent)" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{kpi.label}</p>
            <p className="mt-1 text-xl font-black tabular-nums" style={{ color: kpi.color }}>
              {kpi.value}
            </p>
            <p className="text-[10px] font-medium text-[var(--fg-muted)] mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Advanced Tracking Charts: Delivery Comparison + 5-Layer Fraud Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4" style={{ color: "var(--accent)" }} />
                Campaign Delivery vs Fraud Shield
              </h3>
              <p className="text-[11px] text-[var(--fg-muted)]">Valid billed clicks (green) vs blocked invalid traffic (amber)</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 text-emerald-600"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Valid</span>
              <span className="inline-flex items-center gap-1 text-amber-600"><span className="h-2 w-2 rounded-full bg-amber-500" /> Blocked</span>
            </div>
          </div>
          {myCampaigns.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--fg-muted)]">Launch a campaign to visualize click delivery.</p>
          ) : (
            <svg viewBox="0 0 420 150" className="w-full h-auto" role="img" aria-label="Campaign valid vs blocked clicks chart">
              {(() => {
                const sample = myCampaigns.slice(0, 6);
                const maxVal = Math.max(10, ...sample.map((c) => Math.max(c.validClicks, c.rejectedClicks * 4)));
                const slot = 400 / Math.max(1, sample.length);
                return sample.map((c, idx) => {
                  const x = 16 + idx * slot;
                  const vh = Math.max(4, Math.round((c.validClicks / maxVal) * 105));
                  const bh = c.rejectedClicks > 0 ? Math.max(4, Math.round(((c.rejectedClicks * 4) / maxVal) * 105)) : 2;
                  return (
                    <g key={c.id} transform={`translate(${x}, 0)`}>
                      <rect x="0" y="10" width="18" height="105" rx="5" fill="#64748B" fillOpacity="0.1" />
                      <rect x="0" y={115 - vh} width="18" height={vh} rx="5" fill="#10B981" />
                      <rect x="22" y={115 - bh} width="10" height={bh} rx="4" fill="#F59E0B" />
                      <text x="16" y="132" textAnchor="middle" fill="#64748B" fontSize="9" fontWeight="700">
                        {c.displayName.slice(0, 7)}
                      </text>
                    </g>
                  );
                });
              })()}
            </svg>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              5-Layer Fraud Shield
            </h3>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
              {formatUsdCents(metrics.fraudSavingsUsdCents)} saved
            </span>
          </div>
          <div className="space-y-2.5 text-xs">
            {metrics.fraudBreakdown.map((row) => (
              <div key={row.key} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--fg)]">{row.label}</span>
                  <span className="font-bold tabular-nums text-[var(--fg-muted)]">{row.count} ({row.pct}%)</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.max(row.count > 0 ? 6 : 0, row.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Featured Creator CPC Campaigns (matching Bio Plan detail depth) */}
      <form
        onSubmit={handleLaunch}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Megaphone className="h-5 w-5" style={{ color: "var(--accent)" }} />
              Featured Creator CPC Campaigns
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Compare packages side-by-side just like Bio Plans. Clearly labeled &ldquo;Sponsored&rdquo; placements with 5-layer real-time click fraud protection.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCpcCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Tracking CSV
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activePackages.map((pkg) => {
            const active = selectedPkgId === pkg.id;
            const details = CPC_PACKAGE_DETAILS[pkg.id];
            const cpcCents = computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits);
            return (
              <div
                key={pkg.id}
                onClick={() => setSelectedPkgId(pkg.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setSelectedPkgId(pkg.id)}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-5 text-left transition-all cursor-pointer",
                  active
                    ? "border-[var(--accent)] bg-[var(--surface-tint-1)] shadow-sm ring-1 ring-[var(--accent)]/30"
                    : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/50"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[var(--fg)]">{pkg.name}</span>
                    {pkg.badge && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                      >
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-3xl font-black tabular-nums text-[var(--fg)]">
                      {formatUsdCents(pkg.priceUsdCents, { compact: true })}
                    </p>
                    <p className="text-xs font-bold text-emerald-600 mt-0.5">
                      {pkg.clickCredits.toLocaleString()} verified clicks (~{cpcCents}¢/click)
                    </p>
                  </div>
                  <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed">{pkg.description}</p>
                  <ul className="space-y-1.5 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--fg-muted)]">
                    {(details?.features ?? []).map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981] mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={cn(
                    "mt-4 rounded-xl py-2 text-center text-xs font-bold",
                    active ? "text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {active ? "Selected Package ✓" : `Choose ${pkg.name}`}
                </div>
              </div>
            );
          })}
        </div>

        {/* CPC Comparison Matrix (just like Bio Plans table) */}
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
                <th className="p-3.5 font-bold text-[var(--fg-muted)]">Campaign Spec</th>
                {activePackages.map((p) => (
                  <th key={p.id} className="p-3.5 font-extrabold text-[var(--fg)]">{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Click Credits</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 font-bold tabular-nums text-emerald-600">
                    {p.clickCredits.toLocaleString()}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Effective Cost / Click</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 font-bold tabular-nums text-[var(--fg)]">
                    ~{computeEffectiveCpcCents(p.priceUsdCents, p.clickCredits)}¢
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Ad Placement</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 text-[var(--fg-muted)]">
                    {CPC_PACKAGE_DETAILS[p.id]?.placement ?? "Discovery"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Targeting</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 text-[var(--fg-muted)]">
                    {CPC_PACKAGE_DETAILS[p.id]?.targeting ?? "Global"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-[var(--fg-muted)]">Fraud Shield</td>
                {activePackages.map((p) => (
                  <td key={p.id} className="p-3.5 font-semibold text-emerald-600">
                    5-Layer Included ✓
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center pt-1">
          <select
            aria-label="Select creator listing to boost"
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg)]"
          >
            {state.listings.slice(0, 25).map((l) => (
              <option key={l.id} value={l.id}>
                {l.displayName} ({l.platform})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-11 rounded-xl px-6 text-xs font-bold text-white cursor-pointer hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Sparkles className="inline h-3.5 w-3.5 mr-1.5" />
            Proceed to Payment &amp; Launch
          </button>
        </div>
      </form>

      {/* Active Campaigns with Pacing, Invoice & Approval Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Campaigns &amp; Pacing ({filteredCampaigns.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={campaignQuery}
                onChange={(e) => setCampaignQuery(e.target.value)}
                placeholder="Search campaign or invoice..."
                className="h-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)]"
              />
            </div>
            <select
              aria-label="Filter campaigns by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--fg)]"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_REVIEW">Pending Approval</option>
              <option value="PAUSED">Paused</option>
              <option value="EXHAUSTED">Exhausted</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
        {filteredCampaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--fg-muted)]">
            No matching CPC campaigns found. Select a package above to subscribe &amp; launch.
          </div>
        ) : (
          filteredCampaigns.map((c) => {
            const pacing = computeCampaignPacing(c);
            const used = c.totalCredits - c.remainingCredits;
            const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
            const unitCpc = computeEffectiveCpcCents(c.pricePaidUsdCents, c.totalCredits);
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformIcon platform={c.platform} sizePx={18} className="rounded" />
                      <p className="text-sm font-extrabold text-[var(--fg)]">{c.displayName}</p>
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                        {c.packageName}
                      </span>
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-bold",
                          c.status === "ACTIVE"
                            ? "bg-emerald-500/15 text-[#10B981]"
                            : c.status === "PENDING_REVIEW"
                              ? "bg-blue-500/15 text-blue-600"
                              : c.status === "REJECTED"
                                ? "bg-rose-500/15 text-rose-500"
                                : "bg-amber-500/15 text-amber-600"
                        )}
                      >
                        {c.status.replace("_", " ")}
                      </span>
                      {c.invoiceNumber && (
                        <span className="font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                          {c.invoiceNumber}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                      {c.impressions.toLocaleString()} impr. ·{" "}
                      <strong className="text-emerald-600">{c.validClicks} valid</strong> ·{" "}
                      <strong className="text-amber-600">{c.rejectedClicks} blocked</strong> ·{" "}
                      CTR <strong>{ctr}%</strong> · ~{unitCpc.toFixed(2)}¢/click
                      {pacing.estimatedDaysLeft !== null && pacing.estimatedDaysLeft > 0
                        ? ` · ~${pacing.estimatedDaysLeft}d left (${pacing.dailyVelocity}/day)`
                        : ""}
                    </p>
                    {c.approvalNote && (c.status === "PENDING_REVIEW" || c.status === "REJECTED") && (
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        Note: {c.approvalNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {c.status === "PENDING_REVIEW" && (
                      <button
                        type="button"
                        onClick={() => {
                          requestCampaignApproval(c.id, `Creator pinged admin for approval of ${c.displayName} (${c.packageName}).`);
                          showNotice(true, `Admin notified to review & approve ${c.displayName}!`);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white cursor-pointer hover:bg-blue-700"
                      >
                        <Bell className="h-3.5 w-3.5" /> Notify Admin
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenInvoice(c.invoiceNumber)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> Invoice
                    </button>
                    {c.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => handleTestTrackedClick(c.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        <MousePointerClick className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                        Test Click
                      </button>
                    )}
                    {(c.status === "ACTIVE" || c.status === "PAUSED") && (
                      <button
                        type="button"
                        onClick={() =>
                          setCpcCampaignStatus(c.id, c.status === "ACTIVE" ? "PAUSED" : "ACTIVE")
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] cursor-pointer"
                      >
                        {c.status === "ACTIVE" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {c.status === "ACTIVE" ? "Pause" : "Resume"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Credit Consumption & Pacing Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[var(--fg-muted)]">
                    <span>{used.toLocaleString()} credits used ({pacing.usedPct}%)</span>
                    <span className="text-[var(--fg)] font-bold">{c.remainingCredits.toLocaleString()} / {c.totalCredits.toLocaleString()} remaining</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(2, pacing.usedPct)}%`,
                        backgroundColor: c.status === "PENDING_REVIEW" ? "#2563EB" : c.status === "REJECTED" ? "#E11D48" : "var(--accent)",
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Real-Time Click Tracking & Fraud Shield Log */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-emerald-500" />
            Real-Time Click Tracking &amp; Fraud Shield Log ({myClickLogs.length})
          </h3>
          <button
            type="button"
            onClick={exportClickAuditCsv}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3 w-3" /> Audit CSV
          </button>
        </div>
        {myClickLogs.length === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--fg-muted)]">
            No tracked clicks recorded yet. Click &ldquo;Test Click&rdquo; on any active campaign to verify real-time logging &amp; dedup protection.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-[var(--fg-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-bold">Campaign</th>
                <th className="px-4 py-2.5 font-bold">Visitor ID</th>
                <th className="px-4 py-2.5 font-bold">Verification</th>
                <th className="px-4 py-2.5 font-bold">Reason</th>
                <th className="px-4 py-2.5 font-bold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {myClickLogs.slice(0, 20).map((cl) => (
                <tr key={cl.id}>
                  <td className="px-4 py-2.5 font-bold text-[var(--fg)]">{cl.campaignName}</td>
                  <td className="px-4 py-2.5 font-mono text-[var(--fg-muted)]">{cl.visitorKey}</td>
                  <td className="px-4 py-2.5">
                    <span className={cn("rounded-md px-2 py-0.5 text-[10px] font-bold", cl.billable ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>
                      {cl.billable ? "BILLABLE ✓" : "BLOCKED"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[var(--fg-muted)]">{cl.reason ?? "Verified human click"}</td>
                  <td className="px-4 py-2.5 text-[var(--fg-muted)] whitespace-nowrap">{new Date(cl.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
