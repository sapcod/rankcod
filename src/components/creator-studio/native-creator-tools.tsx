"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Store,
  ShoppingBag,
  GraduationCap,
  Wallet,
  Gift,
  Plus,
  Search,
  Download,
  LayoutList,
  LayoutGrid,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Pencil,
  Trash2,
  CopyPlus,
  Eye,
  EyeOff,
  Play,
  ArrowUp,
  ArrowDown,
  QrCode,
  Link2,
  ShieldCheck,
  X,
  Info,
  MousePointerClick,
  UserPlus,
  TrendingUp,
} from "lucide-react";
import {
  comparePlanSavingsMinor,
  formatStudioMoney,
  resolveActiveStudioPlan,
} from "@/services/creator-studio/pricing";
import { sanitizePaymentLinkUrl } from "@/services/creator-studio/security";
import {
  DEFAULT_REFERRAL_SETTINGS,
  canRequestReferralPayout,
  computeReferralFunnelMetrics,
  resolveReferralTier,
} from "@/services/creator-studio/referrals";
import {
  resolveStoreForOwner,
  useCreatorStudioStore,
} from "@/services/creator-studio/store";
import { isDevFixtureEnabled } from "@/services/creator-studio/fixture";
import type {
  StudioBlock,
  StudioOffer,
  StudioOfferStatus,
  StudioPaymentMode,
  StudioState,
  StudioStore,
} from "@/services/creator-studio/types";
import {
  AdminStyleFullScreenShell,
  type SidebarNavGroup,
} from "@/components/creator-studio/admin-layout-shell";
import { QrShareModal } from "@/components/creator-studio/studio-brand";
import {
  CourseBuilderModal,
  CourseStudentPreviewModal,
} from "@/components/creator-studio/course-builder-modal";
import { ProductEditorModal } from "@/components/creator-studio/product-editor-modal";
import { StorePaymentsHub } from "@/components/creator-studio/store-payments-hub";
import {
  useUnifiedPlans,
  readActiveRolePlanId,
} from "@/lib/use-unified-plans";
import {
  checkBioSellingLimit,
  resolveBioPlanFromCatalog,
} from "@/lib/unified-plans";
import { resolveActiveBioPage, usePlatformStore } from "@/lib/platform-store";
import { cn } from "@/lib/utils";

export type CreatorToolTab =
  | "digital-products"
  | "courses"
  | "store"
  | "payments"
  | "refer";

type AllowedSellType = "DIGITAL_DOWNLOAD" | "COURSE";

const ALLOWED_TYPE_LABELS: Record<AllowedSellType, string> = {
  DIGITAL_DOWNLOAD: "Digital Product",
  COURSE: "Course",
};

function offerStatusBucket(status: StudioOfferStatus): "PUBLISHED" | "UNPUBLISHED" | "DRAFT" {
  if (status === "LIVE" || status === "READY" || status === "SOLD_OUT") return "PUBLISHED";
  if (status === "PAUSED" || status === "ARCHIVED") return "UNPUBLISHED";
  return "DRAFT";
}

function isAllowedOffer(offer: StudioOffer): boolean {
  return offer.type === "DIGITAL_DOWNLOAD" || offer.type === "COURSE";
}

function formatPaymentStatusBadge(offer: StudioOffer): { label: string; cls: string } {
  if (offer.priceMinor === 0) {
    return { label: "Free", cls: "bg-sky-500/12 text-sky-700 dark:text-sky-300" };
  }
  if (offer.paymentLinkUrl) {
    return { label: "Link Ready", cls: "bg-emerald-500/14 text-emerald-700 dark:text-emerald-300" };
  }
  return { label: "Sandbox", cls: "bg-amber-500/14 text-amber-700 dark:text-amber-300" };
}

/**
 * Unified Creator Studio — strictly Digital Products & Courses only,
 * rendered in the exact same full-screen Left-Sidebar / Right-Content layout as /admin.
 */
export function NativeCreatorToolkit({
  initialTab = "digital-products",
  ownerEmail,
  compact = false,
  hideNav = false,
  onNavigateTab,
}: {
  initialTab?: CreatorToolTab;
  ownerEmail: string;
  compact?: boolean;
  hideNav?: boolean;
  onNavigateTab?: (tab: CreatorToolTab) => void;
}) {
  const {
    studio,
    hydrated,
    saveBlocks,
    createOrUpdateStore,
    publishStore,
    unpublishStore,
    upsertOffer,
    deleteOffer,
    duplicateOffer,
    setOfferStatus,
    switchStudioPlan,
    upsertCoupon,
    deleteCoupon,
    toggleCouponActive,
    updateAutomationConfig,
    requestReferralPayout,
    trackReferralEvent,
  } = useCreatorStudioStore();

  const [activeTab, setActiveTab] = useState<CreatorToolTab>(initialTab);
  const { plans: bioPlans } = useUnifiedPlans("BIO");
  const { platform } = usePlatformStore();
  const currentTab: CreatorToolTab = hideNav ? initialTab : activeTab;
  const goTab = (next: CreatorToolTab) => {
    if (onNavigateTab) {
      onNavigateTab(next);
      return;
    }
    setActiveTab(next);
  };
  const [modalOffer, setModalOffer] = useState<{ open: boolean; editing: StudioOffer | null; defaultType: AllowedSellType }>({
    open: false,
    editing: null,
    defaultType: "DIGITAL_DOWNLOAD",
  });
  const [previewCourse, setPreviewCourse] = useState<StudioOffer | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  const store = useMemo(() => {
    const own = resolveStoreForOwner(studio, ownerEmail);
    if (own) return own;
    if (isDevFixtureEnabled()) return Object.values(studio.stores)[0];
    return undefined;
  }, [studio, ownerEmail]);

  const matchedBioForSync = useMemo(
    () => (store ? resolveActiveBioPage(platform.bioPages, ownerEmail, store.legacyBioUsername) : undefined),
    [platform.bioPages, ownerEmail, store]
  );

  // Permanently sync auto-generated store handles (e.g. "sapcodcom") to the creator's single canonical Bio username ("sanjeev")
  const didAutoSyncHandleRef = useRef<string | null>(null);
  useEffect(() => {
    if (!hydrated || !store || !matchedBioForSync?.username) return;
    const bioHandle = matchedBioForSync.username.trim().toLowerCase();
    const syncKey = `${store.id}:${bioHandle}`;
    if (didAutoSyncHandleRef.current === syncKey) return;
    if (
      store.handle.toLowerCase() !== bioHandle ||
      (store.legacyBioUsername ?? "").toLowerCase() !== bioHandle
    ) {
      didAutoSyncHandleRef.current = syncKey;
      createOrUpdateStore({
        storeId: store.id,
        ownerEmail: store.ownerEmail,
        handle: bioHandle,
        legacyBioUsername: bioHandle,
        displayName:
          matchedBioForSync.displayName && matchedBioForSync.displayName.toLowerCase() !== "my creator bio"
            ? matchedBioForSync.displayName
            : store.displayName,
      });
    }
  }, [hydrated, store, matchedBioForSync, createOrUpdateStore]);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  if (!hydrated) {
    return (
      <div className="p-8 text-center text-sm text-[var(--fg-muted)]">
        Loading Creator Studio…
      </div>
    );
  }

  if (!store) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)]" style={{ color: "var(--accent)" }}>
          <Store className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-[var(--fg)]">Create your Creator Store</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          Sell Digital Products and Courses directly from your Degepe Bio page. Just paste your payment link to start receiving payments.
        </p>
        <button
          type="button"
          onClick={() => {
            const existingBio = resolveActiveBioPage(platform.bioPages, ownerEmail);
            const fallbackHandle = ownerEmail.split("@")[0].replace(/[^a-z0-9]/gi, "").toLowerCase() || "creator";
            const handle = existingBio?.username || fallbackHandle;
            const res = createOrUpdateStore({
              ownerEmail,
              handle,
              legacyBioUsername: existingBio?.username,
              displayName: existingBio?.displayName || handle,
              bio: existingBio?.bio || existingBio?.headline || "",
              avatarUrl: existingBio?.avatarUrl,
              coverUrl: existingBio?.bannerUrl,
              onboardingCompleted: true,
            });
            if (res.ok && res.storeId) {
              setTimeout(() => publishStore(res.storeId!, ownerEmail), 80);
              notify(`Your Store is now live on /bio/${handle}!`);
            }
          }}
          className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white cursor-pointer"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Plus className="h-4 w-4" /> Create My Store
        </button>
      </div>
    );
  }

  const storeOffers = studio.offers.filter((o) => o.storeId === store.id && isAllowedOffer(o));
  const digitalProducts = storeOffers.filter((o) => o.type === "DIGITAL_DOWNLOAD");
  const courses = storeOffers.filter((o) => o.type === "COURSE");
  const matchedBioPage = resolveActiveBioPage(platform.bioPages, ownerEmail, store.legacyBioUsername);
  const publicBioHandle =
    matchedBioPage?.username ||
    (store.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()
      ? store.legacyBioUsername || store.handle
      : store.handle);
  const publicBaseUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/bio/${publicBioHandle}`
      : `https://www.degepe.com/bio/${publicBioHandle}`;

  const sidebarGroups: SidebarNavGroup[] = [
    {
      label: "Sell",
      items: [
        { id: "digital-products", label: "Digital Products", icon: ShoppingBag, badge: String(digitalProducts.length) },
        { id: "courses", label: "Courses", icon: GraduationCap, badge: String(courses.length) },
      ],
    },
    {
      label: "Storefront",
      items: [
        { id: "store", label: "Store & Bio Page", icon: Store, badge: store.status === "LIVE" ? "Live" : "Draft" },
      ],
    },
    {
      label: "Revenue & Growth",
      items: [
        { id: "payments", label: "Payments & Plans", icon: Wallet },
        { id: "refer", label: "Refer & Earn", icon: Gift },
      ],
    },
  ];

  const studioSubPlan =
    studio.subscriptions[store.ownerEmail]?.planCode ||
    Object.values(studio.subscriptions).find((s) => s.coveredStoreIds?.includes(store.id))?.planCode;
  const activeBioPlanSlug =
    (typeof window !== "undefined"
      ? readActiveRolePlanId("BIO", ownerEmail)?.replace(/^bio-/i, "").toUpperCase()
      : null) ||
    studioSubPlan ||
    "FREE";
  const activeBioPlan = resolveBioPlanFromCatalog(activeBioPlanSlug, bioPlans);
  const productLimitCheck = checkBioSellingLimit({
    planTierOrSlug: activeBioPlan.slug,
    offerType: "DIGITAL_DOWNLOAD",
    currentProductCount: digitalProducts.length,
    currentCourseCount: courses.length,
    plans: bioPlans,
  });
  const courseLimitCheck = checkBioSellingLimit({
    planTierOrSlug: activeBioPlan.slug,
    offerType: "COURSE",
    currentProductCount: digitalProducts.length,
    currentCourseCount: courses.length,
    plans: bioPlans,
  });

  const panelContent = (
    <>
      {toast && (
        <div role="status" className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {(currentTab === "digital-products" || currentTab === "courses") && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="font-bold text-[var(--fg)]">
              Plan: <span style={{ color: "var(--accent)" }}>{activeBioPlan.name}</span>
            </span>
            <span className={cn("font-semibold", !productLimitCheck.allowed && "text-rose-600")}>
              Digital Products:{" "}
              <strong>
                {digitalProducts.length} / {productLimitCheck.limit === null ? "∞" : productLimitCheck.limit}
              </strong>
            </span>
            <span className={cn("font-semibold", !courseLimitCheck.allowed && "text-rose-600")}>
              Courses:{" "}
              <strong>
                {courses.length} / {courseLimitCheck.limit === null ? "∞" : courseLimitCheck.limit}
              </strong>
            </span>
            <span className="text-[var(--fg-muted)]">
              Fee: <strong className="text-[var(--fg)]">{activeBioPlan.limits.platformFeePercent ?? 0}%</strong>
            </span>
            {activeBioPlan.limits.maxFileSizeMb && (
              <span className="text-[var(--fg-muted)]">
                Max Upload: <strong className="text-[var(--fg)]">{activeBioPlan.limits.maxFileSizeMb} MB</strong>
              </span>
            )}
          </div>
          <Link
            href="/dashboard/plans"
            className="inline-flex h-8 items-center rounded-lg px-3 text-[11px] font-bold text-white hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Upgrade Bio Plan →
          </Link>
        </div>
      )}

      {currentTab === "digital-products" && (
        <DigitalProductsHub
          store={store}
          publicBioHandle={publicBioHandle}
          offers={storeOffers}
          hasDefaultPayLink={Boolean(studio.automationConfig?.defaultPaymentLinkUrl || studio.automationConfig?.defaultUpiId)}
          onOpenPayments={() => goTab("payments")}
          onOpenStore={() => goTab("store")}
          onCreate={() => {
            if (!productLimitCheck.allowed) {
              notify(productLimitCheck.reason || "Digital product limit reached for your Bio Plan. Upgrade to add more.");
              return;
            }
            setModalOffer({ open: true, editing: null, defaultType: "DIGITAL_DOWNLOAD" });
          }}
          onEdit={(o) => setModalOffer({ open: true, editing: o, defaultType: o.type === "COURSE" ? "COURSE" : "DIGITAL_DOWNLOAD" })}
          onToggleStatus={(o) => {
            const next = offerStatusBucket(o.status) === "PUBLISHED" ? "PAUSED" : "LIVE";
            setOfferStatus(o.id, next, ownerEmail);
            notify(next === "LIVE" ? `Published "${o.title}"` : `Moved "${o.title}" to Unpublished`);
          }}
          onDuplicate={(id) => {
            const target = storeOffers.find((o) => o.id === id);
            const check = target?.type === "COURSE" ? courseLimitCheck : productLimitCheck;
            if (!check.allowed) {
              notify(check.reason || "Plan limit reached. Upgrade your Bio Plan to duplicate.");
              return;
            }
            duplicateOffer(id);
            notify("Duplicated as Draft.");
          }}
          onDelete={(id) => {
            deleteOffer(id, ownerEmail);
            notify("Deleted.");
          }}
          onNotify={notify}
        />
      )}

      {currentTab === "courses" && (
        <CoursesPanel
          offers={courses}
          storeHandle={publicBioHandle}
          onCreate={() => {
            if (!courseLimitCheck.allowed) {
              notify(courseLimitCheck.reason || "Course limit reached for your Bio Plan. Upgrade to create more courses.");
              return;
            }
            setModalOffer({ open: true, editing: null, defaultType: "COURSE" });
          }}
          onEdit={(o) => setModalOffer({ open: true, editing: o, defaultType: "COURSE" })}
          onPreview={(o) => setPreviewCourse(o)}
          onDelete={(id) => {
            deleteOffer(id, ownerEmail);
            notify("Course deleted.");
          }}
          onNotify={notify}
        />
      )}

      {currentTab === "store" && (
        <MergedStorePanel
          store={store}
          publicBioHandle={publicBioHandle}
          offers={storeOffers}
          publicBaseUrl={publicBaseUrl}
          onUpdateProfile={(patch) => {
            createOrUpdateStore({
              storeId: store.id,
              ownerEmail: store.ownerEmail,
              handle: patch.handle ?? publicBioHandle,
              legacyBioUsername: matchedBioPage?.username ?? store.legacyBioUsername,
              displayName: patch.displayName ?? store.displayName,
              bio: patch.bio ?? store.bio,
              avatarUrl: patch.avatarUrl ?? store.avatarUrl,
              coverUrl: patch.coverUrl ?? store.coverUrl,
              socialLinks: patch.socialLinks ?? store.socialLinks,
              showStoreTabOnBio:
                patch.showStoreTabOnBio !== undefined
                  ? patch.showStoreTabOnBio
                  : store.showStoreTabOnBio,
              storeHeadline:
                patch.storeHeadline !== undefined
                  ? patch.storeHeadline
                  : store.storeHeadline,
            });
            notify("Store & Bio settings saved!");
          }}
          onSaveBlocks={(blocks) => saveBlocks(store.id, blocks)}
          onPublish={() => {
            publishStore(store.id, ownerEmail);
            notify("Merged Store & Bio is now live!");
          }}
          onUnpublish={() => {
            unpublishStore(store.id, ownerEmail);
            notify("Store unpublished.");
          }}
          onAddProduct={() => setModalOffer({ open: true, editing: null, defaultType: "DIGITAL_DOWNLOAD" })}
          onAddCourse={() => setModalOffer({ open: true, editing: null, defaultType: "COURSE" })}
          onShowQr={() => setShowQr(true)}
          onNotify={notify}
        />
      )}

      {currentTab === "payments" && (
        <StorePaymentsHub
          store={store}
          studio={studio}
          publicBioHandle={publicBioHandle}
          onSwitchPlan={(code) => {
            switchStudioPlan(ownerEmail, code, "MONTHLY");
            notify(`Switched plan to ${code}.`);
          }}
          onSaveDefaults={(upi, link) => {
            updateAutomationConfig({ defaultUpiId: upi, defaultPaymentLinkUrl: link }, ownerEmail);
            notify("Default payment link saved.");
          }}
          onUpsertCoupon={upsertCoupon}
          onDeleteCoupon={deleteCoupon}
          onToggleCoupon={toggleCouponActive}
          onNotify={notify}
        />
      )}

      {currentTab === "refer" && (
        <CreatorReferAndEarnPanel
          store={store}
          studio={studio}
          onRequestPayout={(req) => {
            requestReferralPayout(req);
            notify("Payout request submitted to Admin!");
          }}
          onTestTrack={(type) => {
            trackReferralEvent({
              code: store.handle,
              type,
              source: "creator_preview",
              referrerEmail: store.ownerEmail,
              referrerName: store.displayName,
            });
            notify(`Tracked +1 ${type.toLowerCase()}!`);
          }}
          onNotify={notify}
        />
      )}

      {modalOffer.open && modalOffer.defaultType === "COURSE" && (
        <CourseBuilderModal
          store={store}
          editing={modalOffer.editing}
          otherOffers={storeOffers}
          autoApprove={studio.automationConfig?.autoApproveOffers ?? true}
          onClose={() => setModalOffer({ open: false, editing: null, defaultType: "DIGITAL_DOWNLOAD" })}
          onSave={(offer) => {
            upsertOffer(offer, true);
            if (offer.status === "LIVE" && store.status === "DRAFT") {
              window.setTimeout(() => publishStore(store.id, ownerEmail), 60);
            }
            setModalOffer({ open: false, editing: null, defaultType: "DIGITAL_DOWNLOAD" });
            notify(`Saved course "${offer.title}" & synced to /bio/${publicBioHandle}!`);
          }}
        />
      )}

      {modalOffer.open && modalOffer.defaultType !== "COURSE" && (
        <ProductEditorModal
          store={store}
          editing={modalOffer.editing}
          defaultType={modalOffer.defaultType}
          otherOffers={storeOffers}
          platformFeeBps={
            resolveActiveStudioPlan(
              studio.subscriptions[store.ownerEmail.toLowerCase()]?.planCode ?? "FREE",
              studio.planVersions
            ).platformFeeBps
          }
          autoApprove={studio.automationConfig?.autoApproveOffers ?? true}
          onClose={() => setModalOffer({ open: false, editing: null, defaultType: "DIGITAL_DOWNLOAD" })}
          onSave={(offer) => {
            upsertOffer(offer, true);
            if (offer.status === "LIVE" && store.status === "DRAFT") {
              window.setTimeout(() => publishStore(store.id, ownerEmail), 60);
            }
            setModalOffer({ open: false, editing: null, defaultType: "DIGITAL_DOWNLOAD" });
            notify(`Saved "${offer.title}" & synced to /bio/${publicBioHandle}!`);
          }}
        />
      )}

      {previewCourse && (
        <CourseStudentPreviewModal course={previewCourse} onClose={() => setPreviewCourse(null)} />
      )}

      {showQr && <QrShareModal url={publicBaseUrl} title={store.displayName} onClose={() => setShowQr(false)} />}
    </>
  );

  // Embedded compact mode inside /dashboard (Creator Panel)
  if (compact && hideNav) {
    return <div className="space-y-4">{panelContent}</div>;
  }

  if (compact) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {sidebarGroups.flatMap((g) => g.items).map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTab(item.id as CreatorToolTab)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer",
                  active
                    ? "border-transparent text-white"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
        {panelContent}
      </div>
    );
  }

  // Full-screen left-sidebar layout matching /admin identically
  return (
    <AdminStyleFullScreenShell
      eyebrow="Degepe Creator Studio"
      title={
        activeTab === "digital-products"
          ? "Digital Products"
          : activeTab === "courses"
            ? "Courses"
            : activeTab === "store"
              ? "Store & Bio Page"
              : activeTab === "payments"
                ? "Payments & Plans"
                : "Refer & Earn"
      }
      subtitle="Only Digital Products & Courses — all merged right into your single Degepe Bio Store."
      groups={sidebarGroups}
      activeId={activeTab}
      onSelect={(id) => setActiveTab(id as CreatorToolTab)}
      headerActions={
        <>
          <Link
            href={`/bio/${publicBioHandle}`}
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold hover:border-[var(--accent)]"
          >
            View Live Bio Store <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setModalOffer({ open: true, editing: null, defaultType: activeTab === "courses" ? "COURSE" : "DIGITAL_DOWNLOAD" })}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-3.5 w-3.5" /> {activeTab === "courses" ? "Add Course" : "Add Product"}
          </button>
        </>
      }
      sidebarFooter={
        <>
          <Link href="/dashboard" className="flex h-9 items-center justify-center rounded-xl border border-[var(--border)] text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)]">
            ← Back to Dashboard
          </Link>
          <Link href="/admin/studio" className="flex h-9 items-center justify-center rounded-xl bg-[var(--bg)] text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]">
            Admin Studio Panel →
          </Link>
        </>
      }
    >
      {panelContent}
    </AdminStyleFullScreenShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. DIGITAL PRODUCTS HUB                                                    */
/* -------------------------------------------------------------------------- */
function DigitalProductsHub({
  store,
  publicBioHandle,
  offers,
  hasDefaultPayLink,
  onOpenPayments,
  onOpenStore,
  onCreate,
  onEdit,
  onToggleStatus,
  onDuplicate,
  onDelete,
  onNotify,
}: {
  store: StudioStore;
  publicBioHandle: string;
  offers: StudioOffer[];
  hasDefaultPayLink: boolean;
  onOpenPayments: () => void;
  onOpenStore: () => void;
  onCreate: () => void;
  onEdit: (o: StudioOffer) => void;
  onToggleStatus: (o: StudioOffer) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onNotify: (m: string) => void;
}) {
  const [bucket, setBucket] = useState<"PUBLISHED" | "UNPUBLISHED" | "DRAFT">("PUBLISHED");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "DIGITAL_DOWNLOAD" | "COURSE">("ALL");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const counts = useMemo(
    () => ({
      PUBLISHED: offers.filter((o) => offerStatusBucket(o.status) === "PUBLISHED").length,
      UNPUBLISHED: offers.filter((o) => offerStatusBucket(o.status) === "UNPUBLISHED").length,
      DRAFT: offers.filter((o) => offerStatusBucket(o.status) === "DRAFT").length,
    }),
    [offers]
  );

  const totalSales = offers.reduce((s, o) => s + o.salesCount, 0);
  const totalRevenueMinor = offers.reduce((s, o) => s + o.salesCount * o.priceMinor, 0);
  const convRate = store.lifetimeVisits > 0 ? ((totalSales / store.lifetimeVisits) * 100).toFixed(1) : "0.0";

  const filtered = useMemo(
    () =>
      offers
        .filter((o) => offerStatusBucket(o.status) === bucket)
        .filter((o) => typeFilter === "ALL" || o.type === typeFilter)
        .filter((o) => !query.trim() || o.title.toLowerCase().includes(query.trim().toLowerCase())),
    [offers, bucket, typeFilter, query]
  );

  function copyShareLink(o: StudioOffer) {
    const url = `${window.location.origin}/bio/${publicBioHandle}?buy=${encodeURIComponent(o.slug)}`;
    void navigator.clipboard?.writeText(url);
    onNotify("Product Bio link copied!");
  }

  return (
    <div className="space-y-5">
      <div
        className="rounded-2xl px-6 py-6 text-white flex flex-wrap items-center justify-between gap-4"
        style={{ background: "linear-gradient(120deg, var(--accent) 0%, #4F46E5 55%, #0EA5E9 100%)" }}
      >
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold tracking-tight">Payment Pages — Digital Products &amp; Courses</h2>
          <p className="text-xs sm:text-sm text-white/85">
            Sirf payment link lagao (Razorpay / Stripe / PayPal / UPI) aur apni same Bio page se instant orders receive karo.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0B1221] px-5 text-xs font-bold text-white cursor-pointer hover:bg-black/90"
        >
          <Plus className="h-4 w-4" /> Create Product / Course
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {[
          { label: "TOTAL SALE", value: totalSales.toLocaleString("en-IN") },
          { label: "TOTAL REVENUE", value: formatStudioMoney(totalRevenueMinor, "INR", { compact: true }) },
          { label: "CONVERSION RATE", value: `${convRate}%` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
              {kpi.label} <Info className="h-3.5 w-3.5 opacity-60" />
            </p>
            <p className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--fg)]">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* 3-Step Quick-Start Checklist for Creators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          { done: hasDefaultPayLink || offers.some((o) => Boolean(o.paymentLinkUrl)), label: "1. Add Payment Link / UPI", action: onOpenPayments },
          { done: offers.length > 0, label: "2. Add Product or Course", action: onCreate },
          { done: store.status === "LIVE", label: `3. Share /bio/${publicBioHandle}`, action: onOpenStore },
        ].map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={s.action}
            className={cn(
              "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors",
              s.done
                ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)]"
            )}
          >
            <span className="truncate">{s.done ? `✓ ${s.label}` : s.label}</span>
            <span className="text-[10px] opacity-75">{s.done ? "Done" : "Set up →"}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["PUBLISHED", "UNPUBLISHED", "DRAFT"] as const).map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBucket(b)}
            className={cn(
              "h-9 rounded-full px-4 text-xs font-bold cursor-pointer border",
              bucket === b
                ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]"
            )}
          >
            {b === "PUBLISHED" ? "Published" : b === "UNPUBLISHED" ? "Unpublished" : "Draft"} ({counts[b]})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search digital products or courses…"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <select
          aria-label="Filter type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold"
        >
          <option value="ALL">All (Products &amp; Courses)</option>
          <option value="DIGITAL_DOWNLOAD">Digital Products</option>
          <option value="COURSE">Courses</option>
        </select>
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
          <button type="button" aria-label="List view" onClick={() => setViewMode("list")} className={cn("h-8 w-8 flex items-center justify-center rounded-lg cursor-pointer", viewMode === "list" ? "bg-[var(--bg)] text-[var(--fg)]" : "text-[var(--fg-muted)]")}><LayoutList className="h-4 w-4" /></button>
          <button type="button" aria-label="Grid view" onClick={() => setViewMode("grid")} className={cn("h-8 w-8 flex items-center justify-center rounded-lg cursor-pointer", viewMode === "grid" ? "bg-[var(--bg)] text-[var(--fg)]" : "text-[var(--fg-muted)]")}><LayoutGrid className="h-4 w-4" /></button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-12 text-center text-sm text-[var(--fg-muted)]">
          No {bucket.toLowerCase()} products yet.
        </div>
      ) : viewMode === "list" ? (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <th className="px-4 py-3">Item ({filtered.length})</th>
                <th className="px-3 py-3">Price</th>
                <th className="px-3 py-3">Sale</th>
                <th className="px-3 py-3">Revenue</th>
                <th className="px-3 py-3">Payments</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((offer) => {
                const badge = formatPaymentStatusBadge(offer);
                return (
                  <tr key={offer.id} className="hover:bg-[var(--bg)]/50">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                          {offer.coverUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={offer.coverUrl} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/bio/${publicBioHandle}?buy=${encodeURIComponent(offer.slug)}`} target="_blank" className="font-bold text-[var(--fg)] hover:text-[var(--accent)] truncate block max-w-[260px]">
                            {offer.title}
                          </Link>
                          <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5">
                            <span>{offer.type === "COURSE" ? "Course" : "Digital Product"}</span>
                            {offer.paymentLinkUrl && <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold"><Link2 className="h-3 w-3" /> Link</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 font-bold tabular-nums">{offer.priceMinor === 0 ? "Free" : formatStudioMoney(offer.priceMinor, offer.currency, { compact: true })}</td>
                    <td className="px-3 py-3.5 font-semibold tabular-nums text-[var(--fg-secondary)]">{offer.salesCount}</td>
                    <td className="px-3 py-3.5 font-bold tabular-nums">{formatStudioMoney(offer.salesCount * offer.priceMinor, offer.currency, { compact: true })}</td>
                    <td className="px-3 py-3.5"><span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold", badge.cls)}>{badge.label}</span></td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => copyShareLink(offer)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-xs font-semibold hover:border-[var(--accent)] cursor-pointer"><Share2 className="h-3.5 w-3.5" /> Share</button>
                        <button type="button" onClick={() => onEdit(offer)} title="Edit" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => onToggleStatus(offer)} title="Toggle status" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] cursor-pointer">{bucket === "PUBLISHED" ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                        <button type="button" onClick={() => onDuplicate(offer.id)} title="Duplicate" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] cursor-pointer"><CopyPlus className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => onDelete(offer.id)} title="Delete" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-rose-500 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((offer) => (
            <div key={offer.id} className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex flex-col">
              <div className="aspect-[16/9] bg-[var(--bg)] overflow-hidden">
                {offer.coverUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={offer.coverUrl} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[11px] font-semibold text-[var(--fg-muted)]">{offer.type === "COURSE" ? "Course" : "Digital Product"}</span>
                  <h3 className="font-bold text-[var(--fg)] line-clamp-1">{offer.title}</h3>
                  <p className="text-xs text-[var(--fg-muted)]">{offer.priceMinor === 0 ? "Free" : formatStudioMoney(offer.priceMinor, offer.currency, { compact: true })} · {offer.salesCount} sales</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => copyShareLink(offer)} className="h-9 flex-1 rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer">Share</button>
                  <button type="button" onClick={() => onEdit(offer)} className="h-9 rounded-xl px-4 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Edit</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. COURSES PANEL                                                           */
/* -------------------------------------------------------------------------- */
function CoursesPanel({
  offers,
  storeHandle,
  onCreate,
  onEdit,
  onPreview,
  onDelete,
  onNotify,
}: {
  offers: StudioOffer[];
  storeHandle: string;
  onCreate: () => void;
  onEdit: (o: StudioOffer) => void;
  onPreview: (o: StudioOffer) => void;
  onDelete: (id: string) => void;
  onNotify: (m: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">Your Courses ({offers.length})</h2>
          <p className="text-xs text-[var(--fg-muted)]">3-step builder with Modules, Lessons, Free Previews &amp; direct Payment Links — synced live to /bio/{storeHandle}.</p>
        </div>
        <button type="button" onClick={onCreate} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
          <Plus className="h-4 w-4" /> Create Course
        </button>
      </div>

      {offers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-12 text-center space-y-3">
          <GraduationCap className="h-8 w-8 mx-auto text-[var(--fg-muted)]" />
          <p className="text-sm font-bold text-[var(--fg)]">No courses yet</p>
          <p className="text-xs text-[var(--fg-muted)]">Launch your first course with free preview lessons in under 2 minutes.</p>
          <button type="button" onClick={onCreate} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
            <Plus className="h-4 w-4" /> Launch First Course
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {offers.map((o) => {
            const lessonCount = o.lessons?.length ?? 0;
            const sampleCount = (o.lessons ?? []).filter((l) => l.isSample).length;
            return (
              <div key={o.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex flex-col">
                {o.coverUrl && (
                  <div className="aspect-[16/9] bg-[var(--bg)] overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={o.coverUrl} alt="" className="h-full w-full object-cover" />
                    <span className={cn("absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm", o.status === "LIVE" ? "bg-emerald-600 text-white" : "bg-black/70 text-white")}>
                      {o.status}
                    </span>
                  </div>
                )}
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-[var(--fg)]">{o.title}</h3>
                      <span className="font-extrabold text-sm tabular-nums shrink-0" style={{ color: "var(--accent)" }}>{o.priceMinor === 0 ? "Free" : formatStudioMoney(o.priceMinor, o.currency, { compact: true })}</span>
                    </div>
                    <p className="text-xs text-[var(--fg-muted)]">{lessonCount} lessons · {sampleCount} free preview · {o.salesCount} enrolled</p>
                    {o.lessons && o.lessons.length > 0 && (
                      <div className="rounded-xl bg-[var(--bg)] p-3 text-xs text-[var(--fg-secondary)] space-y-1">
                        {o.lessons.slice(0, 4).map((l) => (
                          <p key={l.id} className="truncate">• {l.title} {l.isSample ? <span className="text-emerald-600 font-semibold">(Preview)</span> : ""}</p>
                        ))}
                        {o.lessons.length > 4 && <p className="text-[11px] text-[var(--fg-muted)]">+{o.lessons.length - 4} more lessons</p>}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => onEdit(o)} className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs font-semibold cursor-pointer hover:border-[var(--accent)]">Edit Curriculum</button>
                    <button type="button" onClick={() => onPreview(o)} className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] px-3 text-xs font-semibold cursor-pointer hover:border-[var(--accent)]"><Eye className="h-3.5 w-3.5" /> Student View</button>
                    <button type="button" onClick={() => { void navigator.clipboard?.writeText(`${window.location.origin}/bio/${storeHandle}?buy=${encodeURIComponent(o.slug)}`); onNotify("Course Bio link copied!"); }} className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs font-semibold cursor-pointer">Copy Link</button>
                    <button type="button" onClick={() => onDelete(o.id)} className="h-9 rounded-xl border border-rose-500/30 px-3 text-xs font-semibold text-rose-500 cursor-pointer">Delete</button>
                    <Link href={`/bio/${storeHandle}?buy=${encodeURIComponent(o.slug)}`} target="_blank" className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>Open in Bio <ExternalLink className="h-3 w-3" /></Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. MERGED STORE & BIO PANEL                                                */
/* -------------------------------------------------------------------------- */
function MergedStorePanel({
  store,
  publicBioHandle,
  offers,
  publicBaseUrl,
  onUpdateProfile,
  onSaveBlocks,
  onPublish,
  onUnpublish,
  onAddProduct,
  onAddCourse,
  onShowQr,
  onNotify,
}: {
  store: StudioStore;
  publicBioHandle: string;
  offers: StudioOffer[];
  publicBaseUrl: string;
  onUpdateProfile: (patch: Partial<Pick<StudioStore, "handle" | "displayName" | "bio" | "avatarUrl" | "coverUrl" | "socialLinks" | "showStoreTabOnBio" | "storeHeadline">>) => void;
  onSaveBlocks: (blocks: StudioBlock[]) => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onAddProduct: () => void;
  onAddCourse: () => void;
  onShowQr: () => void;
  onNotify: (m: string) => void;
}) {
  const sorted = [...store.blocks]
    .filter((b) => !b.offerId || offers.some((o) => o.id === b.offerId))
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const [copied, setCopied] = useState(false);
  const [copiedStore, setCopiedStore] = useState(false);
  const [name, setName] = useState(store.displayName);
  const [bio, setBio] = useState(store.bio);
  const [storeHeadline, setStoreHeadline] = useState(store.storeHeadline ?? "Digital Products & Online Courses");
  const [showStoreTabOnBio, setShowStoreTabOnBio] = useState(store.showStoreTabOnBio !== false);
  const [avatarUrl, setAvatarUrl] = useState(store.avatarUrl ?? "");
  const [coverUrl, setCoverUrl] = useState(store.coverUrl ?? "");
  const [ig, setIg] = useState(store.socialLinks.instagram ?? "");
  const [yt, setYt] = useState(store.socialLinks.youtube ?? "");
  const [email, setEmail] = useState(store.socialLinks.email ?? "");

  const origin = typeof window !== "undefined" ? window.location.origin : "https://www.degepe.com";
  const dedicatedStoreUrl = `${origin}/store/${publicBioHandle}`;

  function move(idx: number, delta: -1 | 1) {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= sorted.length) return;
    const copy = [...sorted];
    const [m] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, m);
    onSaveBlocks(copy);
  }

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    onUpdateProfile({
      handle: publicBioHandle,
      displayName: name.trim() || store.displayName,
      bio: bio.trim(),
      storeHeadline: storeHeadline.trim() || "Digital Products & Online Courses",
      showStoreTabOnBio,
      avatarUrl: avatarUrl.trim() || undefined,
      coverUrl: coverUrl.trim() || undefined,
      socialLinks: {
        ...store.socialLinks,
        instagram: ig.trim() || undefined,
        youtube: yt.trim() || undefined,
        email: email.trim() || undefined,
      },
    });
  }

  const liveOffers = offers.filter((o) => o.status === "LIVE");

  return (
    <div className="space-y-4">
      {/* SEPARATE BIO & DEDICATED STORE URL CARDS — Zero Confusion! */}
      <div className="grid gap-3 md:grid-cols-2">
        {/* Card 1: Single Canonical Bio Page */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-300">
                <Link2 className="h-3 w-3" /> 1 · Bio Page (Social Links)
              </span>
              <p className="mt-1.5 text-sm font-extrabold text-[var(--fg)] font-mono break-all">
                /bio/{publicBioHandle}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                Single unique handle for your creator profile &amp; social links.
              </p>
            </div>
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold", store.status === "LIVE" ? "bg-emerald-500/14 text-emerald-700" : "bg-amber-500/14 text-amber-700")}>
              {store.status}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(publicBaseUrl);
                setCopied(true);
                onNotify("Bio page link copied!");
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-bold cursor-pointer hover:border-[var(--accent)]"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />} Copy Bio URL
            </button>
            <Link
              href={`/bio/${publicBioHandle}`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-bold hover:border-[var(--accent)]"
            >
              Open Bio <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={onShowQr}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-bold cursor-pointer"
            >
              <QrCode className="h-3 w-3" /> QR
            </button>
          </div>
        </div>

        {/* Card 2: Dedicated Separate Store Page */}
        <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface)] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                <ShoppingBag className="h-3 w-3" /> 2 · Dedicated Store Page
              </span>
              <p className="mt-1.5 text-sm font-extrabold text-[var(--fg)] font-mono break-all">
                /store/{publicBioHandle}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                Pure storefront with all {liveOffers.length} live product{liveOffers.length === 1 ? "" : "s"} &amp; courses.
              </p>
            </div>
            <button
              type="button"
              onClick={store.status === "LIVE" && !store.hasUnpublishedChanges ? onUnpublish : onPublish}
              className="inline-flex h-7 shrink-0 items-center rounded-lg px-2.5 text-[10px] font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {store.hasUnpublishedChanges ? "Publish" : store.status === "LIVE" ? "Live · Hide" : "Publish"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(dedicatedStoreUrl);
                setCopiedStore(true);
                onNotify("Dedicated Store URL copied!");
                setTimeout(() => setCopiedStore(false), 1800);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 text-[11px] font-bold cursor-pointer"
              style={{ color: "var(--accent)" }}
            >
              {copiedStore ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />} Copy Store URL
            </button>
            <Link
              href={`/store/${publicBioHandle}`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-[11px] font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Store <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Clear Bio vs Store Separation Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-[var(--fg)]">Show Store tab inside my Bio page?</p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            {showStoreTabOnBio
              ? `Currently BOTH: visitors see Bio & Store tabs on /bio/${publicBioHandle}, plus the dedicated /store/${publicBioHandle} page.`
              : `Currently SEPARATE: /bio/${publicBioHandle} shows only Bio & Links (with a Visit Store button); products live cleanly on /store/${publicBioHandle}.`}
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--fg)] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={showStoreTabOnBio}
            onChange={(e) => {
              const nextVal = e.target.checked;
              setShowStoreTabOnBio(nextVal);
              onUpdateProfile({ handle: publicBioHandle, showStoreTabOnBio: nextVal });
            }}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          {showStoreTabOnBio ? "Shown on Bio" : "Keep Separate"}
        </label>
      </div>

      {/* 2-Column Editor + Live Preview */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div className="space-y-4">
          {/* Profile & Branding Editor */}
          <form onSubmit={saveProfile} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--fg)]">Storefront Branding &amp; Profile</h3>
              <button type="submit" className="h-8 rounded-lg px-3.5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Save Changes</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Dedicated Store Headline (shown on /store/{publicBioHandle})</span>
                <input value={storeHeadline} onChange={(e) => setStoreHeadline(e.target.value)} placeholder="Digital Products & Online Courses" className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Display Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Short Bio</span>
                <input value={bio} onChange={(e) => setBio(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Avatar Image URL</span>
                <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="/dev-fixture/avatar-ananya.jpg" className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Banner Cover URL</span>
                <input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="/dev-fixture/cover-sunset-mountains.jpg" className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Instagram URL</span>
                <input value={ig} onChange={(e) => setIg(e.target.value)} placeholder="https://instagram.com/..." className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">YouTube URL</span>
                <input value={yt} onChange={(e) => setYt(e.target.value)} placeholder="https://youtube.com/@..." className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Public Contact Email (optional)</span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="hello@yourdomain.com" className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>
            </div>
          </form>

          {/* Block Order */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5">
              <h3 className="text-sm font-bold text-[var(--fg)]">Display Order on /bio/{publicBioHandle}</h3>
              <div className="flex gap-2">
                <button type="button" onClick={onAddProduct} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-3 text-xs font-semibold cursor-pointer">+ Product</button>
                <button type="button" onClick={onAddCourse} className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>+ Course</button>
              </div>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {sorted.map((blk, i) => {
                const linked = blk.offerId ? offers.find((o) => o.id === blk.offerId) : undefined;
                return (
                  <div key={blk.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex flex-col gap-0.5">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-0.5 text-[var(--fg-muted)] disabled:opacity-30 cursor-pointer"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === sorted.length - 1} className="p-0.5 text-[var(--fg-muted)] disabled:opacity-30 cursor-pointer"><ArrowDown className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[var(--fg)] truncate">{linked?.title ?? blk.title}</p>
                      <p className="text-xs text-[var(--fg-muted)]">{linked ? `${linked.type === "COURSE" ? "Course" : "Digital Product"} · ${linked.priceMinor === 0 ? "Free" : formatStudioMoney(linked.priceMinor, linked.currency, { compact: true })}` : blk.subtitle}</p>
                    </div>
                    <button type="button" onClick={() => onSaveBlocks(sorted.map((b) => (b.id === blk.id ? { ...b, isVisible: !b.isVisible } : b)))} className={cn("inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-bold cursor-pointer", blk.isVisible ? "bg-emerald-500/14 text-emerald-700" : "bg-[var(--bg)] text-[var(--fg-muted)]")}>
                      {blk.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />} {blk.isVisible ? "Visible" : "Hidden"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Store Phone Preview */}
        <div className="rounded-3xl border-[6px] border-[#0B1221] dark:border-slate-700 bg-[var(--bg)] overflow-hidden shadow-xl xl:sticky xl:top-20">
          <div className="h-24 bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#0EA5E9] overflow-hidden">
            {coverUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={coverUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="px-4 pb-5 text-center -mt-10 relative">
            <div className="mx-auto h-20 w-20 rounded-full border-4 border-[var(--bg)] bg-[var(--surface)] overflow-hidden shadow-sm">
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-bold text-lg" style={{ color: "var(--accent)" }}>
                  {(name || "CR").slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <h4 className="mt-2 font-extrabold text-[var(--fg)] text-base">{name || store.displayName}</h4>
            <p className="text-[11px] text-[var(--fg-muted)] line-clamp-2">{bio || "Your creator bio appears here"}</p>
            <div className="mt-4 space-y-2 text-left">
              {liveOffers.slice(0, 4).map((o) => (
                <div key={o.id} className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2">
                  <div className="h-9 w-10 shrink-0 rounded-lg bg-[var(--bg)] overflow-hidden">
                    {o.coverUrl && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={o.coverUrl} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[var(--fg)] truncate">{o.title}</p>
                    <p className="text-[10px] text-[var(--fg-muted)]">{o.type === "COURSE" ? "Course" : "Product"}</p>
                  </div>
                  <span className="text-[11px] font-extrabold tabular-nums shrink-0" style={{ color: "var(--accent)" }}>
                    {o.priceMinor === 0 ? "Free" : formatStudioMoney(o.priceMinor, o.currency, { compact: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. PAYMENTS & PLANS                                                        */
/* -------------------------------------------------------------------------- */
function PaymentsPanel({
  store,
  studio,
  onSwitchPlan,
  onSaveDefaults,
}: {
  store: StudioStore;
  studio: StudioState;
  onSwitchPlan: (code: "FREE" | "PRO" | "AGENCY") => void;
  onSaveDefaults: (upi: string, link: string) => void;
}) {
  const [upi, setUpi] = useState(studio.automationConfig?.defaultUpiId ?? "");
  const [link, setLink] = useState(studio.automationConfig?.defaultPaymentLinkUrl ?? "");
  const [salesRs, setSalesRs] = useState("10000");
  const sub = studio.subscriptions[store.ownerEmail.toLowerCase()];
  const activePlan = resolveActiveStudioPlan(sub?.planCode ?? "FREE", studio.planVersions);
  const savings = comparePlanSavingsMinor(Math.max(0, Math.round((Number(salesRs) || 0) * 100)));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-base font-extrabold text-[var(--fg)]">Default Payment Link / UPI Setup</h2>
        <p className="text-xs text-[var(--fg-muted)]">Save once — auto-fills on every new Digital Product &amp; Course.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="UPI ID (e.g. yourname@okicici)" className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Default Payment Link (https://rzp.io/l/...)" className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
        </div>
        <button type="button" onClick={() => onSaveDefaults(upi, link)} className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Save Defaults</button>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--fg)]">Studio Plans &amp; Fee Calculator (INR)</h3>
          <label className="text-xs font-semibold text-[var(--fg-muted)] flex items-center gap-2">
            Monthly sales (₹)
            <input type="number" value={salesRs} onChange={(e) => setSalesRs(e.target.value)} className="h-8 w-24 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-xs text-[var(--fg)] tabular-nums" />
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {studio.planVersions.filter((p) => p.isActive).map((p) => {
            const current = activePlan.code === p.code;
            return (
              <div key={`${p.code}-${p.version}`} className={cn("rounded-xl border p-4 space-y-2.5", current ? "border-[var(--accent)] bg-[var(--accent-soft)]/30" : "border-[var(--border)] bg-[var(--bg)]")}>
                <div className="flex justify-between">
                  <span className="font-bold text-sm">{p.name}</span>
                  <span className="text-xs font-bold" style={{ color: "var(--accent)" }}>{p.platformFeeBps / 100}% fee</span>
                </div>
                <p className="text-xl font-extrabold tabular-nums">{formatStudioMoney(p.priceMonthlyMinor, "INR", { compact: true })}/mo</p>
                <button type="button" disabled={current} onClick={() => onSwitchPlan(p.code)} className={cn("h-9 w-full rounded-lg text-xs font-bold cursor-pointer", current ? "bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border)]" : "text-white")} style={!current ? { backgroundColor: "var(--accent)" } : undefined}>
                  {current ? "Active Plan" : `Switch to ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-[var(--fg-muted)]">
          At ₹{(Number(salesRs) || 0).toLocaleString("en-IN")}/mo sales: Free fee = {formatStudioMoney(savings.freeFeeMinor, "INR")}, Pro fee = {formatStudioMoney(savings.proFeeMinor, "INR")} (save {formatStudioMoney(savings.feeSavingsMinor, "INR")} vs ₹299/mo Pro).
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. CREATOR REFER & EARN PANEL (Impressions, Clicks, Conversions, Payouts)  */
/* -------------------------------------------------------------------------- */
function CreatorReferAndEarnPanel({
  store,
  studio,
  onRequestPayout,
  onTestTrack,
  onNotify,
}: {
  store: StudioStore;
  studio: StudioState;
  onRequestPayout: (input: { campaignId: string; referrerHandle: string; referrerEmail: string; amountMinor: number; payoutDestination: string }) => void;
  onTestTrack: (type: "IMPRESSION" | "CLICK" | "CONVERSION") => void;
  onNotify: (m: string) => void;
}) {
  const settings = studio.referralSettings ?? DEFAULT_REFERRAL_SETTINGS;
  const campaign = (studio.referralCampaigns ?? []).find((c) => c.referrerHandle === store.handle) ?? {
    id: `refc-${store.handle}`,
    code: store.handle,
    referrerHandle: store.handle,
    referrerEmail: store.ownerEmail,
    referrerName: store.displayName,
    impressions: 0,
    clicks: 0,
    uniqueClicks: 0,
    signups: 0,
    conversions: 0,
    revenueMinor: 0,
    earnedMinor: 0,
    pendingMinor: 0,
    paidMinor: 0,
    status: "ACTIVE" as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const metrics = computeReferralFunnelMetrics(campaign);
  const tier = resolveReferralTier(campaign.conversions, settings);
  const refUrl = `${typeof window !== "undefined" ? window.location.origin : "https://www.degepe.com"}/register?ref=${store.handle}`;
  const [payoutDest, setPayoutDest] = useState(studio.automationConfig?.defaultUpiId ?? "");
  const [payoutErr, setPayoutErr] = useState<string | null>(null);

  function submitPayout(e: React.FormEvent) {
    e.preventDefault();
    setPayoutErr(null);
    const check = canRequestReferralPayout({
      availableMinor: metrics.availableToWithdrawMinor,
      requestedMinor: metrics.availableToWithdrawMinor,
      settings,
    });
    if (!check.allowed) return setPayoutErr(check.reason ?? "Cannot request payout yet.");
    if (!payoutDest.trim()) return setPayoutErr("Enter your UPI ID or payment link.");
    onRequestPayout({
      campaignId: campaign.id,
      referrerHandle: store.handle,
      referrerEmail: store.ownerEmail,
      amountMinor: metrics.availableToWithdrawMinor,
      payoutDestination: payoutDest.trim(),
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
              <Gift className="h-5 w-5" style={{ color: "var(--accent)" }} /> Refer &amp; Earn ({tier.name} · {tier.commissionPercent}%)
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">Earn {tier.commissionPercent}% commission + ₹{(settings.flatBonusMinor / 100).toFixed(0)} bonus on every converted referral.</p>
          </div>
          <span className={cn("rounded-full px-3 py-1 text-xs font-bold", settings.enabled ? "bg-emerald-500/14 text-emerald-700" : "bg-rose-500/14 text-rose-600")}>
            {settings.enabled ? "Active Program" : "Paused by Admin"}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <input readOnly value={refUrl} className="h-10 flex-1 min-w-[220px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold" />
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(refUrl); onNotify("Referral link copied!"); }} className="h-10 rounded-xl px-4 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Copy Link</button>
          <button type="button" onClick={() => onTestTrack("CLICK")} className="h-10 rounded-xl border border-[var(--border)] px-3.5 text-xs font-semibold cursor-pointer hover:border-[var(--accent)]">Test +1 Click</button>
        </div>
      </div>

      {/* Live Funnel */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: "Impressions", value: campaign.impressions.toLocaleString("en-IN"), icon: Eye },
          { label: "Clicks", value: campaign.clicks.toLocaleString("en-IN"), sub: `${metrics.ctrPct}% CTR`, icon: MousePointerClick },
          { label: "Signups", value: campaign.signups.toLocaleString("en-IN"), sub: `${metrics.signupRatePct}% rate`, icon: UserPlus },
          { label: "Conversions", value: campaign.conversions.toLocaleString("en-IN"), sub: `${metrics.conversionRatePct}% conv.`, icon: TrendingUp },
          { label: "Total Earned", value: formatStudioMoney(campaign.earnedMinor, "INR", { compact: true }), icon: Gift },
          { label: "Available", value: formatStudioMoney(metrics.availableToWithdrawMinor, "INR", { compact: true }), sub: `Paid ${formatStudioMoney(campaign.paidMinor, "INR", { compact: true })}`, icon: Wallet },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="text-[11px] font-semibold text-[var(--fg-muted)] flex items-center justify-between">{k.label} <Icon className="h-3.5 w-3.5 opacity-70" /></p>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[var(--fg)]">{k.value}</p>
              {k.sub && <p className="text-[10px] font-semibold text-[var(--fg-muted)]">{k.sub}</p>}
            </div>
          );
        })}
      </div>

      <form onSubmit={submitPayout} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h3 className="text-sm font-bold text-[var(--fg)]">Request Payout (Min ₹{(settings.minPayoutMinor / 100).toFixed(0)})</h3>
        {payoutErr && <p className="text-xs font-semibold text-rose-500">{payoutErr}</p>}
        <div className="flex flex-wrap gap-2">
          <input value={payoutDest} onChange={(e) => setPayoutDest(e.target.value)} placeholder="Your UPI ID or Payment Link" className="h-10 flex-1 min-w-[200px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
          <button type="submit" className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
            Withdraw {formatStudioMoney(metrics.availableToWithdrawMinor, "INR", { compact: true })}
          </button>
        </div>
        <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Admin approves &amp; settles payouts directly to your UPI/link. Self-referrals are auto-blocked.</p>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CREATE / EDIT MODAL (STRICTLY DIGITAL PRODUCT OR COURSE + PAYMENT LINK)    */
/* -------------------------------------------------------------------------- */
function ProductOrCourseModal({
  store,
  editing,
  defaultType,
  defaultPaymentLink,
  autoApprove,
  onClose,
  onSave,
}: {
  store: StudioStore;
  editing: StudioOffer | null;
  defaultType: AllowedSellType;
  defaultPaymentLink: string;
  autoApprove: boolean;
  onClose: () => void;
  onSave: (offer: StudioOffer) => void;
}) {
  const [type, setType] = useState<AllowedSellType>(editing?.type === "COURSE" ? "COURSE" : defaultType);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [priceRs, setPriceRs] = useState(editing ? String(editing.priceMinor / 100) : "499");
  const [coverUrl, setCoverUrl] = useState(editing?.coverUrl ?? "");
  const [paymentMode, setPaymentMode] = useState<StudioPaymentMode>(editing?.paymentMode ?? "BOTH");
  const [paymentLinkUrl, setPaymentLinkUrl] = useState(editing?.paymentLinkUrl ?? defaultPaymentLink);
  const [deliveryUrl, setDeliveryUrl] = useState(editing?.deliveryUrl ?? "");
  const [status, setStatus] = useState<StudioOfferStatus>(editing?.status ?? (autoApprove ? "LIVE" : "DRAFT"));
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Enter a title.");
    const priceMinor = Math.max(0, Math.round((Number(priceRs) || 0) * 100));

    let validatedPayLink: string | undefined;
    if (paymentLinkUrl.trim() && priceMinor > 0 && paymentMode !== "DEGEPE_CHECKOUT") {
      const check = sanitizePaymentLinkUrl(paymentLinkUrl);
      if (!check.valid || !check.url) return setError(check.reason ?? "Invalid payment link.");
      validatedPayLink = check.url;
    }

    const now = new Date().toISOString();
    const slug =
      editing?.slug ??
      (title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56) || `item-${Date.now().toString(36)}`);

    onSave({
      ...(editing ?? {
        id: `offer-${Date.now().toString(36)}`,
        storeId: store.id,
        salesCount: 0,
        priceVersion: 1,
        createdAt: now,
      }),
      slug,
      type,
      title: title.trim(),
      subtitle: subtitle.trim() || ALLOWED_TYPE_LABELS[type],
      description: description.trim() || `By ${store.displayName}.`,
      coverUrl: coverUrl.trim() || "/dev-fixture/offer-travel-presets.jpg",
      currency: "INR",
      priceMinor,
      status,
      paymentMode: priceMinor === 0 ? "DEGEPE_CHECKOUT" : paymentMode,
      paymentLinkUrl: validatedPayLink,
      paymentLinkLabel: validatedPayLink?.startsWith("upi://") ? "Pay via UPI App" : "Pay via Payment Link",
      deliveryUrl: deliveryUrl.trim() || undefined,
      fulfillmentNote: deliveryUrl.trim() ? "Instant access link delivered after payment." : "Instant access inside My Purchases.",
      accessDuration: editing?.accessDuration ?? "Lifetime access",
      refundPolicy: editing?.refundPolicy ?? "See seller terms.",
      adminApproved: autoApprove ? true : editing?.adminApproved,
      updatedAt: now,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto" role="dialog" aria-modal="true" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 shadow-2xl my-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--fg)]">{editing ? "Edit" : "Create"} {type === "COURSE" ? "Course" : "Digital Product"}</h2>
          <button type="button" onClick={onClose} className="p-1.5 text-[var(--fg-muted)] cursor-pointer"><X className="h-5 w-5" /></button>
        </div>

        {error && <p className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-600">{error}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Category</span>
            <select value={type} onChange={(e) => setType(e.target.value as AllowedSellType)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm">
              <option value="DIGITAL_DOWNLOAD">Digital Product</option>
              <option value="COURSE">Course</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as StudioOfferStatus)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm">
              <option value="LIVE">Published (Live)</option>
              <option value="DRAFT">Draft</option>
              <option value="PAUSED">Unpublished</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Title</span>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Travel Lightroom Presets Pack" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Short Subtitle</span>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="e.g. PDF / ZIP / 6 video lessons" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Price (INR, 0 = Free)</span>
            <input type="number" min={0} value={priceRs} onChange={(e) => setPriceRs(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm" />
          </label>
        </div>

        {Number(priceRs) > 0 && (
          <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/40 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5"><Link2 className="h-4 w-4" style={{ color: "var(--accent)" }} /> Direct Payment Link</span>
              <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as StudioPaymentMode)} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold">
                <option value="PAYMENT_LINK">Payment Link Only</option>
                <option value="BOTH">Payment Link + Degepe Checkout</option>
                <option value="DEGEPE_CHECKOUT">Degepe Checkout Only</option>
              </select>
            </div>
            {paymentMode !== "DEGEPE_CHECKOUT" && (
              <input value={paymentLinkUrl} onChange={(e) => setPaymentLinkUrl(e.target.value)} placeholder="https://rzp.io/l/... or upi://pay?pa=yourname@upi&am=499" className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs" />
            )}
          </div>
        )}

        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-[var(--fg-muted)] block">Cover Image (quick presets or paste URL)</span>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Coastal", url: "/dev-fixture/offer-travel-presets.jpg" },
              { label: "Studio", url: "/dev-fixture/offer-photo-call.jpg" },
              { label: "Mountain", url: "/dev-fixture/offer-travel-guide.jpg" },
            ].map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setCoverUrl(p.url)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border p-1 pr-2.5 text-[11px] font-semibold cursor-pointer",
                  coverUrl === p.url ? "border-[var(--accent)] bg-[var(--accent-soft)]/50" : "border-[var(--border)] bg-[var(--bg)]"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className="h-6 w-8 rounded object-cover" />
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="Cover image URL (optional)" className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
          <input value={deliveryUrl} onChange={(e) => setDeliveryUrl(e.target.value)} placeholder="Delivery / download URL (optional)" className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
        </div>
        <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description shown inside your Bio Store checkout…" className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm" />

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border border-[var(--border)] px-4 text-xs font-semibold cursor-pointer">Cancel</button>
          <button type="submit" className="h-10 rounded-xl px-5 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Save &amp; Sync to Bio</button>
        </div>
      </form>
    </div>
  );
}
