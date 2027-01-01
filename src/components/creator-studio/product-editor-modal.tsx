"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  ImagePlus,
  Lock,
  Paperclip,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import {
  calculateStudioOrderBreakdown,
  formatStudioMoney,
} from "@/services/creator-studio/pricing";
import { resolveCleanCreatorName } from "@/services/creator-studio/store";
import {
  ACCEPTED_DELIVERABLE_TYPES,
  ACCEPTED_IMAGE_TYPES,
  formatBytesLabel,
  getFileBadgeLabel,
  processDeliverableUpload,
  processImageUpload,
  triggerFileDownload,
} from "@/services/creator-studio/file-upload";
import type {
  StudioCurrency,
  StudioOffer,
  StudioOfferAboutMe,
  StudioOfferFaq,
  StudioOfferStatus,
  StudioOfferTestimonial,
  StudioStore,
  StudioUploadedFile,
} from "@/services/creator-studio/types";
import { cn } from "@/lib/utils";
import { OfferExtrasBuilder } from "./offer-extras-builder";

type AllowedSellType = "DIGITAL_DOWNLOAD" | "COURSE";
type EditorStep = "basics" | "sections" | "pricing" | "delivery";

const STEPS: Array<{ id: EditorStep; num: number; label: string; short: string }> = [
  { id: "basics", num: 1, label: "Basics", short: "Title & Cover" },
  { id: "sections", num: 2, label: "Files & Sections", short: "FAQs, Image & More" },
  { id: "pricing", num: 3, label: "Pricing & Gateway", short: "Degepee Checkout" },
  { id: "delivery", num: 4, label: "Delivery & Publish", short: "Rules & Launch" },
];

export function ProductEditorModal({
  store,
  editing,
  defaultType,
  otherOffers = [],
  platformFeeBps = 500,
  autoApprove,
  onClose,
  onSave,
}: {
  store: StudioStore;
  editing: StudioOffer | null;
  defaultType: AllowedSellType;
  otherOffers?: StudioOffer[];
  defaultPaymentLink?: string;
  platformFeeBps?: number;
  autoApprove: boolean;
  onClose: () => void;
  onSave: (offer: StudioOffer) => void;
}) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<EditorStep>("basics");
  const [type, setType] = useState<AllowedSellType>(editing?.type === "COURSE" ? "COURSE" : defaultType);
  const [status, setStatus] = useState<StudioOfferStatus>(editing?.status ?? (autoApprove ? "LIVE" : "DRAFT"));
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [slugInput, setSlugInput] = useState(editing?.slug ?? "");
  const [sku, setSku] = useState(editing?.sku ?? "");
  const [tagsInput, setTagsInput] = useState((editing?.tags ?? []).join(", "));
  const [highlights, setHighlights] = useState<string[]>(
    editing?.highlights && editing.highlights.length > 0
      ? editing.highlights
      : ["Instant protected digital download", "Lifetime future updates included"]
  );
  const [newHighlight, setNewHighlight] = useState("");
  const [isFeatured, setIsFeatured] = useState(Boolean(editing?.isFeatured));
  const [currency, setCurrency] = useState<StudioCurrency>(editing?.currency ?? store.currency ?? "INR");
  const [priceMajor, setPriceMajor] = useState(editing ? String(editing.priceMinor / 100) : "499");
  const [compareAtMajor, setCompareAtMajor] = useState(
    editing?.compareAtPriceMinor ? String(editing.compareAtPriceMinor / 100) : ""
  );
  const [maxSales, setMaxSales] = useState(editing?.maxSales ? String(editing.maxSales) : "");
  const [allowCoupons, setAllowCoupons] = useState(editing?.allowCoupons ?? true);

  // No default cover image — completely optional
  const [coverUrl, setCoverUrl] = useState(editing?.coverUrl ?? "");
  const [galleryUrls, setGalleryUrls] = useState<string[]>(editing?.galleryUrls ?? []);
  const [uploadedFiles, setUploadedFiles] = useState<StudioUploadedFile[]>(editing?.uploadedFiles ?? []);
  const [deliveryUrl, setDeliveryUrl] = useState(editing?.deliveryUrl ?? "");

  // New screenshot sections state
  const [faqs, setFaqs] = useState<StudioOfferFaq[]>(editing?.faqs ?? []);
  const [testimonials, setTestimonials] = useState<StudioOfferTestimonial[]>(editing?.testimonials ?? []);
  const [aboutMe, setAboutMe] = useState<StudioOfferAboutMe>(
    editing?.aboutMe ?? { enabled: false, heading: `About ${store.displayName}`, bio: store.bio ?? "", imageUrl: store.avatarUrl }
  );
  const [showcaseProductIds, setShowcaseProductIds] = useState<string[]>(editing?.showcaseProductIds ?? []);

  const [accessDuration, setAccessDuration] = useState(editing?.accessDuration ?? "Lifetime access");
  const [licenseType, setLicenseType] = useState(editing?.licenseType ?? "Personal Use License");
  const [fulfillmentNote, setFulfillmentNote] = useState(
    editing?.fulfillmentNote ?? "Instant protected access delivered immediately after checkout."
  );
  const [refundPolicy, setRefundPolicy] = useState(
    editing?.refundPolicy ?? "Digital goods: refund available if file fails to deliver or is materially defective."
  );
  const [supportEmail, setSupportEmail] = useState(editing?.supportEmail ?? "support@degepe.com");
  const [seoTitle, setSeoTitle] = useState(editing?.seoTitle ?? "");
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const priceMinor = Math.max(0, Math.round((Number(priceMajor) || 0) * 100));
  const compareMinor = compareAtMajor.trim()
    ? Math.max(0, Math.round((Number(compareAtMajor) || 0) * 100))
    : undefined;
  const discountPct =
    compareMinor && compareMinor > priceMinor && priceMinor > 0
      ? Math.round(((compareMinor - priceMinor) / compareMinor) * 100)
      : 0;

  const breakdown = calculateStudioOrderBreakdown({
    itemsSubtotalMinor: priceMinor,
    platformFeeBps,
    providerFeeBps: 200,
  });

  // Step completion checks for auto-ready UX
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const isBasicsDone = title.trim().length >= 2;
  const isSectionsDone =
    uploadedFiles.length > 0 ||
    deliveryUrl.trim().length > 0 ||
    faqs.length > 0 ||
    galleryUrls.length > 0 ||
    testimonials.length > 0 ||
    aboutMe.enabled ||
    showcaseProductIds.length > 0;
  const isPricingDone = Number.isFinite(Number(priceMajor)) && Number(priceMajor) >= 0;
  const isDeliveryDone = accessDuration.trim().length > 0 && supportEmail.trim().length > 0;

  const stepDoneMap: Record<EditorStep, boolean> = {
    basics: isBasicsDone,
    sections: isSectionsDone,
    pricing: isPricingDone,
    delivery: isDeliveryDone,
  };
  const completedCount = Object.values(stepDoneMap).filter(Boolean).length;
  const progressPct = Math.round(((stepIndex + (stepDoneMap[step] ? 1 : 0.35)) / STEPS.length) * 100);

  const extrasCount =
    faqs.length +
    galleryUrls.length +
    testimonials.length +
    (aboutMe.enabled ? 1 : 0) +
    showcaseProductIds.length;

  async function handleCoverUpload(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const res = await processImageUpload(file);
      if (!res.ok) return setError(res.error);
      setCoverUrl(res.dataUrl);
    } finally {
      setUploading(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  }

  async function handleDeliverableUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const next: StudioUploadedFile[] = [];
      for (const file of Array.from(fileList).slice(0, 10)) {
        const res = await processDeliverableUpload(file);
        if (!res.ok) {
          setError(res.error);
          break;
        }
        next.push(res.asset);
      }
      if (next.length > 0) setUploadedFiles((prev) => [...prev, ...next]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addHighlight() {
    const val = newHighlight.trim();
    if (!val) return;
    setHighlights((prev) => [...prev, val].slice(0, 10));
    setNewHighlight("");
  }

  function goNextStep() {
    setError(null);
    if (step === "basics" && !title.trim()) {
      return setError("Please enter a product title to continue.");
    }
    const next = STEPS[stepIndex + 1];
    if (next) setStep(next.id);
  }

  function goPrevStep() {
    setError(null);
    const prev = STEPS[stepIndex - 1];
    if (prev) setStep(prev.id);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setStep("basics");
      return setError("Please enter a product title.");
    }

    const now = new Date().toISOString();
    const rawSlug = slugInput.trim() || title.trim();
    const slug =
      rawSlug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 56) || `item-${Date.now().toString(36)}`;

    const totalBytes = uploadedFiles.reduce((s, f) => s + f.sizeBytes, 0);
    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    onSave({
      ...(editing ?? {
        id: `offer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        storeId: store.id,
        salesCount: 0,
        priceVersion: 1,
        createdAt: now,
      }),
      slug,
      type,
      title: title.trim(),
      subtitle: subtitle.trim() || (type === "COURSE" ? "Online Course" : "Digital Download"),
      description:
        description.trim() ||
        `By ${resolveCleanCreatorName(
          [store.displayName, store.publishedSnapshot?.displayName],
          store.handle,
          [store.handle, store.ownerEmail?.split("@")[0]]
        )}.`,
      coverUrl: coverUrl.trim() || undefined,
      galleryUrls,
      uploadedFiles,
      faqs,
      testimonials,
      aboutMe: aboutMe.enabled ? aboutMe : undefined,
      showcaseProductIds,
      privateAssetName: uploadedFiles[0]?.name ?? editing?.privateAssetName,
      privateAssetSizeLabel:
        uploadedFiles.length > 0
          ? `${uploadedFiles.length} file${uploadedFiles.length === 1 ? "" : "s"} · ${formatBytesLabel(totalBytes)}`
          : editing?.privateAssetSizeLabel,
      currency,
      priceMinor,
      compareAtPriceMinor: compareMinor && compareMinor > priceMinor ? compareMinor : undefined,
      maxSales: maxSales.trim() ? Math.max(1, Math.trunc(Number(maxSales))) : null,
      allowCoupons,
      isFeatured,
      sku: sku.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      highlights: highlights.filter((h) => h.trim().length > 0),
      status,
      // Payment Mode strictly set to Degepee Payment Gateway
      paymentMode: "DEGEPE_CHECKOUT",
      paymentLinkUrl: undefined,
      paymentLinkLabel: undefined,
      deliveryUrl: deliveryUrl.trim() || undefined,
      accessDuration: accessDuration.trim() || "Lifetime access",
      licenseType,
      fulfillmentNote: fulfillmentNote.trim() || "Instant protected delivery after checkout.",
      refundPolicy: refundPolicy.trim() || "Digital goods policy applies.",
      supportEmail: supportEmail.trim() || "support@degepe.com",
      seoTitle: seoTitle.trim() || undefined,
      adminApproved: autoApprove ? true : editing?.adminApproved,
      updatedAt: now,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 sm:p-4 overflow-y-auto backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit Digital Product" : "Create Digital Product"}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5 bg-[var(--surface)]">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">
                {editing ? `Edit: ${editing.title}` : "Create Digital Product"}
              </h2>
              <p className="text-[11px] text-[var(--fg-muted)]">
                Step {stepIndex + 1} of {STEPS.length} · {completedCount}/{STEPS.length} steps ready · Degepee Payment Gateway
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Progress Bar */}
        <div className="h-1 w-full bg-[var(--bg)] shrink-0">
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{ width: `${Math.min(100, progressPct)}%`, backgroundColor: "var(--accent)" }}
          />
        </div>

        {/* Interactive Stepper */}
        <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-4 sm:px-5 py-2.5">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = stepDoneMap[s.id];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setError(null);
                  setStep(s.id);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer",
                  active
                    ? "border-transparent text-white shadow-sm"
                    : done
                      ? "border-emerald-500/40 bg-emerald-500/8 text-[var(--fg)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/60"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black",
                    active
                      ? "bg-white/25 text-white"
                      : done
                        ? "bg-emerald-500 text-white"
                        : "bg-[var(--bg)] text-[var(--fg-muted)]"
                  )}
                >
                  {done && !active ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-extrabold leading-tight">{s.label}</span>
                  <span
                    className={cn(
                      "block truncate text-[9.5px] leading-tight mt-0.5",
                      active ? "text-white/85" : "text-[var(--fg-muted)]"
                    )}
                  >
                    {done && !active ? "Ready ✓" : s.short}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Main 2-column Body */}
        <div className="flex-1 overflow-y-auto grid lg:grid-cols-[1fr_290px]">
          {/* Left Column: Step Form */}
          <div className="p-5 space-y-4">
            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}

            {/* STEP 1: BASICS */}
            {step === "basics" && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Offer Type</span>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value as AllowedSellType)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    >
                      <option value="DIGITAL_DOWNLOAD">Digital Product (PDF / ZIP / Pack)</option>
                      <option value="COURSE">Online Course</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Visibility Status</span>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as StudioOfferStatus)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    >
                      <option value="LIVE">Published (Live in Bio Store)</option>
                      <option value="DRAFT">Draft (Hidden)</option>
                      <option value="PAUSED">Unpublished</option>
                    </select>
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-xs font-bold text-[var(--fg-secondary)]">Product Title *</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Ultimate Creators Reels Editing Pack 2026"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-medium focus:border-[var(--accent)] focus:outline-none"
                  />
                </label>

                {/* Optional Cover Image (NO default preset!) */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                        <ImagePlus className="h-4 w-4" style={{ color: "var(--accent)" }} />
                        Cover Image <span className="text-[10.5px] font-medium text-[var(--fg-muted)]">(Optional)</span>
                      </span>
                      <p className="text-[10.5px] text-[var(--fg-muted)]">Upload your own cover image or leave blank.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {coverUrl && (
                        <button
                          type="button"
                          onClick={() => setCoverUrl("")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 text-[11px] font-bold text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => coverInputRef.current?.click()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading…" : coverUrl ? "Change Image" : "Upload Cover"}
                      </button>
                    </div>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept={ACCEPTED_IMAGE_TYPES}
                      onChange={(e) => void handleCoverUpload(e.target.files)}
                      className="hidden"
                    />
                  </div>

                  {coverUrl && (
                    <div className="relative aspect-[16/9] max-w-xs overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverUrl} alt="Cover preview" className="h-full w-full object-cover" />
                    </div>
                  )}

                  <input
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Or paste an image URL (https://...) — optional"
                    className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Short Subtitle</span>
                    <input
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="e.g. 50 LUTs + SFX + PDF Guide"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Custom URL Slug (optional)</span>
                    <input
                      value={slugInput}
                      onChange={(e) => setSlugInput(e.target.value)}
                      placeholder="auto-generated-from-title"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-mono"
                    />
                  </label>
                </div>

                <label className="space-y-1 block">
                  <span className="text-xs font-bold text-[var(--fg-secondary)]">Full Description</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explain what's included, who it's for, and what outcomes buyers get…"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Tags (comma separated)</span>
                    <input
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="e.g. presets, reels, pdf, template"
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">SKU / Code (optional)</span>
                    <input
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="e.g. DGP-LUT-01"
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-mono"
                    />
                  </label>
                </div>

                {/* Highlights Builder */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                    Key Highlights (What&apos;s Included)
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addHighlight();
                        }
                      }}
                      placeholder="e.g. Works on CapCut, Premiere & DaVinci"
                      className="h-9 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addHighlight}
                      className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  {highlights.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {highlights.map((h, i) => (
                        <span
                          key={`${h}-${i}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium"
                        >
                          <Check className="h-3 w-3 text-emerald-500" />
                          {h}
                          <button
                            type="button"
                            onClick={() => setHighlights((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                            aria-label="Remove highlight"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Pin as Featured Product at the top of my Bio Store
                </label>

                {isBasicsDone && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                    <span className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      Step 1 complete — ready for Step 2 (Files &amp; Sections)!
                    </span>
                    <button
                      type="button"
                      onClick={goNextStep}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white cursor-pointer hover:bg-emerald-700"
                    >
                      Continue <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: FILES & SCREENSHOT SECTIONS (FAQs, Gallery, Testimonials, About Me, Showcase Products) */}
            {step === "sections" && (
              <div className="space-y-4">
                {/* Deliverable Files Upload */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                        <Paperclip className="h-4 w-4" style={{ color: "var(--accent)" }} />
                        Digital Deliverable Files
                      </span>
                      <p className="text-[10.5px] text-[var(--fg-muted)]">
                        Upload PDFs, ZIPs, EPUB, DOC, XLS, PPT, Audio, or Images (up to 10 MB each).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading…" : "Upload Files"}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept={ACCEPTED_DELIVERABLE_TYPES}
                      onChange={(e) => void handleDeliverableUpload(e.target.files)}
                      className="hidden"
                    />
                  </div>

                  {uploadedFiles.length > 0 && (
                    <div className="space-y-2">
                      {uploadedFiles.map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="inline-flex h-7 w-11 shrink-0 items-center justify-center rounded-md text-[10px] font-black text-white"
                              style={{ backgroundColor: "var(--accent)" }}
                            >
                              {getFileBadgeLabel(f.name, f.mimeType)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-bold text-[var(--fg)]">{f.name}</p>
                              <p className="text-[10.5px] text-[var(--fg-muted)]">{formatBytesLabel(f.sizeBytes)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => triggerFileDownload(f)}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] px-2 text-[10.5px] font-bold hover:border-[var(--accent)] cursor-pointer"
                            >
                              <Download className="h-3 w-3" /> Test
                            </button>
                            <button
                              type="button"
                              onClick={() => setUploadedFiles((prev) => prev.filter((x) => x.id !== f.id))}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
                              aria-label="Remove file"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="space-y-1 block pt-1">
                    <span className="text-[11px] font-bold text-[var(--fg-secondary)] flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" /> External Delivery URL (optional — Drive, Notion, Loom)
                    </span>
                    <input
                      value={deliveryUrl}
                      onChange={(e) => setDeliveryUrl(e.target.value)}
                      placeholder="https://drive.google.com/... or https://notion.so/..."
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                    />
                  </label>
                </div>

                {/* Screenshot Sections: + Add FAQs, Gallery, Testimonials, About Me, Showcase Products */}
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-[var(--fg)]">Page Sections (Boost Conversions)</p>
                  <OfferExtrasBuilder
                    store={store}
                    currentOfferId={editing?.id}
                    otherOffers={otherOffers}
                    faqs={faqs}
                    onChangeFaqs={setFaqs}
                    galleryUrls={galleryUrls}
                    onChangeGalleryUrls={setGalleryUrls}
                    testimonials={testimonials}
                    onChangeTestimonials={setTestimonials}
                    aboutMe={aboutMe}
                    onChangeAboutMe={setAboutMe}
                    showcaseProductIds={showcaseProductIds}
                    onChangeShowcaseProductIds={setShowcaseProductIds}
                    onError={setError}
                  />
                </div>
              </div>
            )}

            {/* STEP 3: PRICING & DEGEPEE PAYMENT GATEWAY */}
            {step === "pricing" && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Currency</span>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as StudioCurrency)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Sale Price (0 = Free)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={priceMajor}
                      onChange={(e) => setPriceMajor(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-bold tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Compare-At / MRP</span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={compareAtMajor}
                      onChange={(e) => setCompareAtMajor(e.target.value)}
                      placeholder="Optional"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm tabular-nums"
                    />
                  </label>
                </div>

                {/* Live Earnings Breakdown */}
                {priceMinor > 0 && (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-4 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Buyer Pays</p>
                      <p className="font-black text-sm tabular-nums text-[var(--fg)]">
                        {formatStudioMoney(breakdown.totalPayableMinor, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">
                        Degepee Fee ({platformFeeBps / 100}%)
                      </p>
                      <p className="font-bold text-sm tabular-nums text-amber-600">
                        {formatStudioMoney(breakdown.platformFeeMinor, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Est. You Keep</p>
                      <p className="font-black text-sm tabular-nums text-emerald-600">
                        {formatStudioMoney(breakdown.sellerNetMinor, currency)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Max Sales / Stock Limit (optional)</span>
                    <input
                      type="number"
                      min={1}
                      value={maxSales}
                      onChange={(e) => setMaxSales(e.target.value)}
                      placeholder="Unlimited"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)] pt-5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allowCoupons}
                      onChange={(e) => setAllowCoupons(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Allow discount coupons at checkout
                  </label>
                </div>

                {/* Payment Mode: Degepee Payment Gateway ONLY */}
                <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)]/35 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold flex items-center gap-1.5 text-[var(--fg)]">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      Payment Mode
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Zap className="h-3 w-3" /> Degepee Payment Gateway
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--fg-secondary)] leading-relaxed">
                    All payments are securely collected via the built-in <strong>Degepee Payment Gateway</strong> (UPI, Cards, NetBanking &amp; Wallets) with automatic order confirmation and instant digital delivery.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 4: DELIVERY & PUBLISH */}
            {step === "delivery" && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Access Duration</span>
                    <input
                      value={accessDuration}
                      onChange={(e) => setAccessDuration(e.target.value)}
                      placeholder="Lifetime access"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">License Type</span>
                    <select
                      value={licenseType}
                      onChange={(e) => setLicenseType(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    >
                      <option value="Personal Use License">Personal Use License</option>
                      <option value="Commercial License">Commercial License</option>
                      <option value="Single Seat Access">Single Seat Access</option>
                      <option value="Team / Agency License">Team / Agency License</option>
                    </select>
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="text-xs font-bold text-[var(--fg-secondary)]">Fulfillment / Buyer Note</span>
                  <textarea
                    rows={2}
                    value={fulfillmentNote}
                    onChange={(e) => setFulfillmentNote(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-xs font-bold text-[var(--fg-secondary)]">Refund &amp; Cancellation Policy</span>
                  <textarea
                    rows={2}
                    value={refundPolicy}
                    onChange={(e) => setRefundPolicy(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Buyer Support Email</span>
                    <input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">SEO Page Title (optional)</span>
                    <input
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder={title || "Optimized product title"}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </label>
                </div>

                {/* Readiness Summary */}
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-4 space-y-2 text-xs">
                  <p className="font-extrabold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Ready to Publish
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-[var(--fg-secondary)]">
                    <span>• Gateway: <strong>Degepee</strong></span>
                    <span>• Files: <strong>{uploadedFiles.length}</strong></span>
                    <span>• FAQs: <strong>{faqs.length}</strong></span>
                    <span>• Image: <strong>{galleryUrls.length}</strong></span>
                    <span>• Words: <strong>{testimonials.length}</strong></span>
                    <span>• Related: <strong>{showcaseProductIds.length}</strong></span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Buyer Card Preview */}
          <aside className="hidden lg:flex flex-col border-l border-[var(--border)] bg-[var(--bg)] p-5 space-y-3">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              Live Buyer Preview
            </p>
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
              {coverUrl ? (
                <div className="relative aspect-[16/10] bg-[var(--surface-muted)] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverUrl} alt="" className="h-full w-full object-cover" />
                  <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                    <span className="rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                      {type === "COURSE" ? "Course" : "Digital Product"}
                    </span>
                    {isFeatured && (
                      <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        Featured
                      </span>
                    )}
                  </div>
                  {discountPct > 0 && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between px-4 pt-4">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                    {type === "COURSE" ? "Course" : "Digital Product"}
                  </span>
                  {discountPct > 0 && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
              )}

              <div className="p-4 space-y-2.5">
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)] line-clamp-2">
                    {title || "Your Product Title"}
                  </h3>
                  <p className="text-[11px] text-[var(--fg-muted)] line-clamp-1 mt-0.5">
                    {subtitle || "PDF / ZIP / Instant Download"}
                  </p>
                </div>

                {highlights.length > 0 && (
                  <ul className="space-y-1 text-[10.5px] text-[var(--fg-secondary)]">
                    {highlights.slice(0, 3).map((h, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="h-3 w-3 shrink-0 text-emerald-500 mt-0.5" />
                        <span className="line-clamp-1">{h}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {extrasCount > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {faqs.length > 0 && <span className="rounded-md bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--fg-muted)]">{faqs.length} FAQ</span>}
                    {aboutMe.enabled && <span className="rounded-md bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--fg-muted)]">Know Me</span>}
                    {galleryUrls.length > 0 && <span className="rounded-md bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--fg-muted)]">{galleryUrls.length} Image</span>}
                    {testimonials.length > 0 && <span className="rounded-md bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--fg-muted)]">{testimonials.length} Words</span>}
                    {showcaseProductIds.length > 0 && <span className="rounded-md bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--fg-muted)]">{showcaseProductIds.length} Related</span>}
                  </div>
                )}

                <div className="flex items-baseline justify-between border-t border-[var(--border)] pt-2.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-black tabular-nums" style={{ color: "var(--accent)" }}>
                      {priceMinor === 0 ? "Free" : formatStudioMoney(priceMinor, currency, { compact: true })}
                    </span>
                    {compareMinor && compareMinor > priceMinor && (
                      <span className="text-xs line-through text-[var(--fg-muted)] tabular-nums">
                        {formatStudioMoney(compareMinor, currency, { compact: true })}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-[var(--fg-muted)]">
                    {uploadedFiles.length > 0 ? `${uploadedFiles.length} file(s)` : accessDuration}
                  </span>
                </div>

                <div
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Lock className="h-3 w-3" /> {priceMinor === 0 ? "Get Free Access" : "Pay via Degepee"}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[10.5px] text-[var(--fg-muted)] space-y-1">
              <p className="flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Degepee Payment Gateway
              </p>
              <p>Instant electronic delivery with automatic confirmation.</p>
            </div>
          </aside>
        </div>

        {/* Footer Navigation */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
          <button
            type="button"
            onClick={stepIndex === 0 ? onClose : goPrevStep}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 text-xs font-semibold cursor-pointer hover:bg-[var(--surface-muted)]"
          >
            {stepIndex === 0 ? "Cancel" : <><ArrowLeft className="h-3.5 w-3.5" /> Back</>}
          </button>

          <div className="flex items-center gap-2">
            {step !== "delivery" ? (
              <button
                type="button"
                onClick={goNextStep}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer transition-all hover:opacity-90",
                  stepDoneMap[step] && "ring-2 ring-emerald-500/40"
                )}
                style={{ backgroundColor: "var(--accent)" }}
              >
                Next Step <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-6 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Check className="h-3.5 w-3.5" />
                {editing ? "Save Changes" : "Publish & Sync to Bio"}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
