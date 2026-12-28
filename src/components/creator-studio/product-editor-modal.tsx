"use client";

import { useRef, useState } from "react";
import {
  Check,
  Download,
  FileText,
  ImagePlus,
  Link2,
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
import { sanitizePaymentLinkUrl } from "@/services/creator-studio/security";
import {
  calculateStudioOrderBreakdown,
  formatStudioMoney,
} from "@/services/creator-studio/pricing";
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
  StudioOfferStatus,
  StudioPaymentMode,
  StudioStore,
  StudioUploadedFile,
} from "@/services/creator-studio/types";
import { cn } from "@/lib/utils";

type AllowedSellType = "DIGITAL_DOWNLOAD" | "COURSE";
type EditorTab = "details" | "media" | "pricing" | "delivery";

const COVER_PRESETS = [
  { label: "Coastal", url: "/dev-fixture/offer-travel-presets.jpg" },
  { label: "Studio", url: "/dev-fixture/offer-photo-call.jpg" },
  { label: "Mountain", url: "/dev-fixture/offer-travel-guide.jpg" },
];

export function ProductEditorModal({
  store,
  editing,
  defaultType,
  defaultPaymentLink,
  platformFeeBps = 500,
  autoApprove,
  onClose,
  onSave,
}: {
  store: StudioStore;
  editing: StudioOffer | null;
  defaultType: AllowedSellType;
  defaultPaymentLink: string;
  platformFeeBps?: number;
  autoApprove: boolean;
  onClose: () => void;
  onSave: (offer: StudioOffer) => void;
}) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<EditorTab>("details");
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
  const [paymentMode, setPaymentMode] = useState<StudioPaymentMode>(editing?.paymentMode ?? "BOTH");
  const [paymentLinkUrl, setPaymentLinkUrl] = useState(editing?.paymentLinkUrl ?? defaultPaymentLink);
  const [coverUrl, setCoverUrl] = useState(editing?.coverUrl ?? COVER_PRESETS[0].url);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(editing?.galleryUrls ?? []);
  const [uploadedFiles, setUploadedFiles] = useState<StudioUploadedFile[]>(editing?.uploadedFiles ?? []);
  const [deliveryUrl, setDeliveryUrl] = useState(editing?.deliveryUrl ?? "");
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
    providerFeeBps: 200, // approx 2% gateway preview
  });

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

  async function handleGalleryUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(fileList).slice(0, 6)) {
        const res = await processImageUpload(file);
        if (!res.ok) {
          setError(res.error);
          break;
        }
        added.push(res.dataUrl);
      }
      if (added.length > 0) setGalleryUrls((prev) => [...prev, ...added].slice(0, 8));
    } finally {
      setUploading(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setTab("details");
      return setError("Please enter a product title.");
    }

    let validatedPayLink: string | undefined;
    if (paymentLinkUrl.trim() && priceMinor > 0 && paymentMode !== "DEGEPE_CHECKOUT") {
      const check = sanitizePaymentLinkUrl(paymentLinkUrl);
      if (!check.valid || !check.url) {
        setTab("pricing");
        return setError(check.reason ?? "Invalid payment link URL.");
      }
      validatedPayLink = check.url;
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
        id: `offer-${Date.now().toString(36)}`,
        storeId: store.id,
        salesCount: 0,
        priceVersion: 1,
        createdAt: now,
      }),
      slug,
      type,
      title: title.trim(),
      subtitle: subtitle.trim() || (type === "COURSE" ? "Online Course" : "Digital Download"),
      description: description.trim() || `By ${store.displayName}.`,
      coverUrl: coverUrl.trim() || COVER_PRESETS[0].url,
      galleryUrls,
      uploadedFiles,
      privateAssetName: uploadedFiles[0]?.name ?? editing?.privateAssetName,
      privateAssetSizeLabel:
        uploadedFiles.length > 0
          ? `${uploadedFiles.length} file${uploadedFiles.length === 1 ? "" : "s"} · ${formatBytesLabel(totalBytes)}`
          : editing?.privateAssetSizeLabel,
      currency,
      priceMinor,
      compareAtPriceMinor: compareMinor && compareMinor > priceMinor ? compareMinor : undefined,
      status,
      sku: sku.trim() || undefined,
      tags: parsedTags,
      highlights: highlights.filter((h) => h.trim().length > 0),
      maxSales: maxSales.trim() ? Math.max(1, Math.trunc(Number(maxSales))) : null,
      licenseType: licenseType.trim() || "Personal Use License",
      allowCoupons,
      isFeatured,
      supportEmail: supportEmail.trim() || "support@degepe.com",
      seoTitle: seoTitle.trim() || undefined,
      paymentMode: priceMinor === 0 ? "DEGEPE_CHECKOUT" : paymentMode,
      paymentLinkUrl: validatedPayLink,
      paymentLinkLabel: validatedPayLink?.startsWith("upi://") ? "Pay via UPI App" : "Pay via Payment Link",
      deliveryUrl: deliveryUrl.trim() || undefined,
      fulfillmentNote:
        fulfillmentNote.trim() || "Instant protected access delivered after checkout.",
      accessDuration: accessDuration.trim() || "Lifetime access",
      refundPolicy: refundPolicy.trim() || "See seller terms.",
      adminApproved: autoApprove ? true : editing?.adminApproved,
      updatedAt: now,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit Digital Product" : "Create Digital Product"}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden flex flex-col max-h-[94vh] my-auto"
      >
        {/* Top Header */}
        <div
          className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4"
          style={{ background: "linear-gradient(90deg, var(--accent-soft) 0%, var(--surface) 65%)" }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--fg)] truncate">
                {editing ? `Edit: ${editing.title}` : "Create Digital Product"}
              </h2>
              <p className="text-[11px] text-[var(--fg-muted)] truncate">
                Upload images, PDFs &amp; ZIP files manually · Edit anytime · Live sync to /bio/{store.handle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 flex gap-1.5 overflow-x-auto border-b border-[var(--border)] bg-[var(--bg)] px-5 py-2.5">
          {[
            { id: "details" as const, label: "1. Details & Highlights" },
            { id: "media" as const, label: `2. Images & PDFs (${uploadedFiles.length})` },
            { id: "pricing" as const, label: "3. Pricing & Checkout" },
            { id: "delivery" as const, label: "4. Delivery & Rules" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "h-8 shrink-0 rounded-lg px-3.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap",
                tab === t.id ? "text-white" : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
              )}
              style={tab === t.id ? { backgroundColor: "var(--accent)" } : undefined}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px]">
          {/* Left Form Column */}
          <div className="p-5 sm:p-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
                {error}
              </div>
            )}

            {/* TAB 1: DETAILS */}
            {tab === "details" && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Category</span>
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
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Status</span>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as StudioOfferStatus)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    >
                      <option value="LIVE">Published (Live)</option>
                      <option value="DRAFT">Draft (Hidden)</option>
                      <option value="PAUSED">Unpublished</option>
                      <option value="SOLD_OUT">Sold Out</option>
                    </select>
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Product Title *</span>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Complete Creator Growth eBook + Notion Kit"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">Short Subtitle</span>
                    <input
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="e.g. 120-page PDF + 15 templates"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">URL Slug (editable)</span>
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
                    placeholder="Explain what buyers get, who it's for, and the outcome it delivers…"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                  />
                </label>

                {/* Bullet Highlights */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2.5">
                  <span className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                    Key Highlights (shown in Checkout)
                  </span>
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
                      placeholder="e.g. Includes printable PDF checklist"
                      className="h-9 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addHighlight}
                      className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {highlights.map((h, i) => (
                      <div key={`${h}-${i}`} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5 text-xs">
                        <span className="flex items-center gap-1.5 text-[var(--fg)]">
                          <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> {h}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHighlights((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)] flex items-center gap-1"><Tag className="h-3 w-3" /> Tags (comma separated)</span>
                    <input
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="ebook, notion, finance, reels"
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-[var(--fg-secondary)]">SKU / Product Code (optional)</span>
                    <input
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="DG-PRD-001"
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-mono"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Pin as <strong>Featured</strong> product at the top of my Bio Store
                </label>
              </div>
            )}

            {/* TAB 2: MEDIA & DELIVERABLE PDF/FILE UPLOADS */}
            {tab === "media" && (
              <div className="space-y-5">
                {/* Cover Image Manual Upload */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                        <ImagePlus className="h-4 w-4" style={{ color: "var(--accent)" }} />
                        Cover Image (Manual Upload or URL)
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)]">PNG, JPG, WebP, GIF, AVIF · Max 4 MB · Replace anytime.</p>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading…" : "Upload Cover Image"}
                    </button>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept={ACCEPTED_IMAGE_TYPES}
                      onChange={(e) => void handleCoverUpload(e.target.files)}
                      className="hidden"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {COVER_PRESETS.map((p) => (
                      <button
                        key={p.url}
                        type="button"
                        onClick={() => setCoverUrl(p.url)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg border p-1 pr-2.5 text-[11px] font-semibold cursor-pointer",
                          coverUrl === p.url ? "border-[var(--accent)] bg-[var(--accent-soft)]/50" : "border-[var(--border)] bg-[var(--surface)]"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt="" className="h-6 w-8 rounded object-cover" />
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <input
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Or paste cover image URL (https://...)"
                    className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                  />
                </div>

                {/* Extra Gallery Screenshots */}
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[var(--fg)]">Preview Gallery Images ({galleryUrls.length}/8)</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">Add mockups, sample pages, or screenshots buyers can inspect.</p>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold cursor-pointer hover:border-[var(--accent)]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Gallery Images
                    </button>
                    <input
                      ref={galleryInputRef}
                      type="file"
                      multiple
                      accept={ACCEPTED_IMAGE_TYPES}
                      onChange={(e) => void handleGalleryUpload(e.target.files)}
                      className="hidden"
                    />
                  </div>
                  {galleryUrls.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {galleryUrls.map((url, idx) => (
                        <div key={`${url.slice(0, 32)}-${idx}`} className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove gallery image"
                            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Manual Deliverable Files (PDF, ZIP, ePub, DOCX, Audio, Video) */}
                <div className="rounded-2xl border border-dashed border-[var(--accent)]/50 bg-[var(--accent-soft)]/25 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                        <Paperclip className="h-4 w-4" style={{ color: "var(--accent)" }} />
                        Upload Product Files (PDF, ZIP, ePub, Docs, Audio, Video)
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        Max 10 MB per file · Update, replace, or remove files anytime even after publishing.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Upload className="h-3.5 w-3.5" /> Add PDF / File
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

                  {uploadedFiles.length === 0 ? (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-center text-xs text-[var(--fg-muted)]">
                      No files attached yet. Upload a PDF, ZIP, guide, or paste an external download link below.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {uploadedFiles.map((f) => (
                        <div key={f.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-lg text-[10px] font-black text-white"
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
                              title="Test Download"
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] px-2 text-[10.5px] font-bold hover:border-[var(--accent)] cursor-pointer"
                            >
                              <Download className="h-3 w-3" /> Test
                            </button>
                            <button
                              type="button"
                              onClick={() => setUploadedFiles((prev) => prev.filter((x) => x.id !== f.id))}
                              title="Remove File"
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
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
                      <FileText className="h-3.5 w-3.5" /> External Delivery URL (optional — Google Drive, Notion, Loom, etc.)
                    </span>
                    <input
                      value={deliveryUrl}
                      onChange={(e) => setDeliveryUrl(e.target.value)}
                      placeholder="https://drive.google.com/... or https://notion.so/..."
                      className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 3: PRICING & CHECKOUT */}
            {tab === "pricing" && (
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
                      <p className="font-black text-sm tabular-nums text-[var(--fg)]">{formatStudioMoney(breakdown.totalPayableMinor, currency)}</p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Degepe Fee ({platformFeeBps / 100}%)</p>
                      <p className="font-bold text-sm tabular-nums text-amber-600">{formatStudioMoney(breakdown.platformFeeMinor, currency)}</p>
                    </div>
                    <div>
                      <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Est. You Keep</p>
                      <p className="font-black text-sm tabular-nums text-emerald-600">{formatStudioMoney(breakdown.sellerNetMinor, currency)}</p>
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

                {priceMinor > 0 && (
                  <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/35 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1.5 text-[var(--fg)]">
                        <Link2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
                        Payment Mode &amp; Direct Link
                      </span>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value as StudioPaymentMode)}
                        className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold"
                      >
                        <option value="BOTH">Payment Link + Degepe Checkout</option>
                        <option value="PAYMENT_LINK">Payment Link Only</option>
                        <option value="DEGEPE_CHECKOUT">Degepe Checkout Only</option>
                      </select>
                    </div>
                    {paymentMode !== "DEGEPE_CHECKOUT" && (
                      <input
                        value={paymentLinkUrl}
                        onChange={(e) => setPaymentLinkUrl(e.target.value)}
                        placeholder="https://rzp.io/l/... or Cashfree link or upi://pay?pa=name@upi&am=499"
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                      />
                    )}
                    <p className="text-[10.5px] text-[var(--fg-muted)]">
                      Supports Razorpay Payment Links, Cashfree Payment Links, Stripe, PayPal.me, and UPI deep links.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: DELIVERY & RULES */}
            {tab === "delivery" && (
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
              </div>
            )}
          </div>

          {/* Right Column: Live Buyer Card Preview */}
          <aside className="hidden lg:flex flex-col border-l border-[var(--border)] bg-[var(--bg)] p-5 space-y-3">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              Live Buyer Preview
            </p>
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
              <div className="relative aspect-[16/10] bg-[var(--surface-muted)] overflow-hidden">
                {coverUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={coverUrl} alt="" className="h-full w-full object-cover" />
                )}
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
                  <Lock className="h-3 w-3" /> {priceMinor === 0 ? "Get Free Access" : "Buy Now"}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[10.5px] text-[var(--fg-muted)] space-y-1">
              <p className="flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Safe Electronic Delivery
              </p>
              <p>Images &amp; PDFs attached here can be replaced or removed anytime.</p>
            </div>
          </aside>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
          <div className="text-[11px] text-[var(--fg-muted)]">
            {uploadedFiles.length > 0
              ? `${uploadedFiles.length} deliverable file(s) attached`
              : "Tip: Attach PDF/ZIP files in Tab 2"}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-[var(--border)] px-4 text-xs font-semibold cursor-pointer hover:bg-[var(--surface-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="h-10 rounded-xl px-6 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {editing ? "Save Changes" : "Publish & Sync to Bio"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
