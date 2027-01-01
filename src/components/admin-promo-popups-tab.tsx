"use client";

import { useState, useRef, useMemo } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  UploadCloud,
  Loader2,
  Clock,
  Sparkles,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  SlidersHorizontal,
  MousePointerClick,
  BarChart3,
  X,
} from "lucide-react";
import {
  usePromoPopupsStore,
  getBannerScheduleStatus,
  type PromoPopupBanner,
  type PromoRotationMode,
} from "@/lib/promo-popups-store";
import { PromoPopupView } from "@/components/promo-popup-modal";
import { uploadAndPersistImage, isSafeLinkUrl } from "@/lib/media-persist";
import { showGlobalNotice } from "@/lib/global-notice";
import { cn } from "@/lib/utils";

function isoToDatetimeLocal(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function datetimeLocalToIso(val: string): string | undefined {
  if (!val.trim()) return undefined;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

function defaultExpiryLocal(): string {
  const d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  return isoToDatetimeLocal(d.toISOString());
}

interface BannerFormState {
  id?: string;
  title: string;
  subtitle: string;
  badgeText: string;
  imageUrl: string;
  imageAlt: string;
  imageWidth?: number;
  imageHeight?: number;
  ctaLabel: string;
  ctaUrl: string;
  openInNewTab: boolean;
  startsAtLocal: string;
  expiresAtLocal: string;
  priority: number;
  isActive: boolean;
  showCountdown: boolean;
  accentColor: string;
}

const EMPTY_FORM: BannerFormState = {
  title: "",
  subtitle: "",
  badgeText: "LIMITED OFFER",
  imageUrl: "",
  imageAlt: "",
  ctaLabel: "Explore Now",
  ctaUrl: "/promote",
  openInNewTab: false,
  startsAtLocal: "",
  expiresAtLocal: defaultExpiryLocal(),
  priority: 10,
  isActive: true,
  showCountdown: true,
  accentColor: "#2563EB",
};

const STATUS_STYLE = {
  ACTIVE: "border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  SCHEDULED: "border-sky-500/35 bg-sky-500/12 text-sky-600 dark:text-sky-400",
  EXPIRED: "border-rose-500/35 bg-rose-500/12 text-rose-600 dark:text-rose-400",
  PAUSED: "border-slate-500/35 bg-slate-500/12 text-slate-600 dark:text-slate-400",
} as const;

export function AdminPromoPopupsTab() {
  const { promoState, updateSettings, addBanner, updateBanner, deleteBanner } =
    usePromoPopupsStore();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewBanner, setPreviewBanner] = useState<PromoPopupBanner | null>(null);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED">("ALL");
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const now = Date.now();
    let active = 0;
    let scheduled = 0;
    let expired = 0;
    let views = 0;
    let clicks = 0;
    for (const b of promoState.banners) {
      const st = getBannerScheduleStatus(b, now);
      if (st === "ACTIVE") active += 1;
      else if (st === "SCHEDULED") scheduled += 1;
      else if (st === "EXPIRED") expired += 1;
      views += b.impressions ?? 0;
      clicks += b.clicks ?? 0;
    }
    const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : "0.0";
    return { active, scheduled, expired, views, clicks, ctr };
  }, [promoState.banners]);

  const filtered = useMemo(() => {
    const now = Date.now();
    return promoState.banners.filter((b) =>
      filterStatus === "ALL" ? true : getBannerScheduleStatus(b, now) === filterStatus
    );
  }, [promoState.banners, filterStatus]);

  function openCreate() {
    setForm({ ...EMPTY_FORM, expiresAtLocal: defaultExpiryLocal() });
    setUploadError(null);
    setFormOpen(true);
  }

  function openEdit(banner: PromoPopupBanner) {
    setForm({
      id: banner.id,
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      badgeText: banner.badgeText ?? "",
      imageUrl: banner.imageUrl,
      imageAlt: banner.imageAlt ?? "",
      imageWidth: banner.imageWidth,
      imageHeight: banner.imageHeight,
      ctaLabel: banner.ctaLabel ?? "",
      ctaUrl: banner.ctaUrl ?? "",
      openInNewTab: Boolean(banner.openInNewTab),
      startsAtLocal: isoToDatetimeLocal(banner.startsAt),
      expiresAtLocal: isoToDatetimeLocal(banner.expiresAt),
      priority: banner.priority ?? 10,
      isActive: banner.isActive,
      showCountdown: banner.showCountdown !== false,
      accentColor: banner.accentColor || "#2563EB",
    });
    setUploadError(null);
    setFormOpen(true);
  }

  function duplicateBanner(banner: PromoPopupBanner) {
    addBanner({
      title: `${banner.title || "Promo"} (Copy)`,
      subtitle: banner.subtitle,
      badgeText: banner.badgeText,
      imageUrl: banner.imageUrl,
      imageAlt: banner.imageAlt,
      imageWidth: banner.imageWidth,
      imageHeight: banner.imageHeight,
      ctaLabel: banner.ctaLabel,
      ctaUrl: banner.ctaUrl,
      openInNewTab: banner.openInNewTab,
      startsAt: banner.startsAt,
      expiresAt: banner.expiresAt,
      priority: banner.priority,
      isActive: false,
      showCountdown: banner.showCountdown,
      accentColor: banner.accentColor,
    });
    showGlobalNotice("success", "Duplicated promotional banner (paused by default).", "Banner Duplicated");
  }

  async function handleFileSelect(file: File) {
    setUploadError(null);
    setUploading(true);
    const res = await uploadAndPersistImage(file, "BANNER", "promo");
    setUploading(false);
    if (!res.ok) {
      setUploadError(res.error);
      return;
    }
    setForm((prev) => ({
      ...prev,
      imageUrl: res.asset.url,
      imageWidth: res.asset.width,
      imageHeight: res.asset.height,
    }));
    showGlobalNotice(
      "success",
      `Banner uploaded & optimized (${res.asset.width}×${res.asset.height}px, saved ${res.asset.savedPercent}%).`,
      "Image Uploaded"
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.imageUrl.trim()) {
      setUploadError("Please upload a promotional banner image before saving.");
      return;
    }
    if (form.ctaUrl.trim() && !isSafeLinkUrl(form.ctaUrl)) {
      setUploadError("CTA URL must start with /, https://, or http://");
      return;
    }
    const startsAt = datetimeLocalToIso(form.startsAtLocal);
    const expiresAt = datetimeLocalToIso(form.expiresAtLocal);
    if (startsAt && expiresAt && Date.parse(expiresAt) <= Date.parse(startsAt)) {
      setUploadError("Expiry timing must be after the start date/time.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || undefined,
      badgeText: form.badgeText.trim() || undefined,
      imageUrl: form.imageUrl.trim(),
      imageAlt: form.imageAlt.trim() || form.title.trim() || "Degepe Promotional Banner",
      imageWidth: form.imageWidth,
      imageHeight: form.imageHeight,
      ctaLabel: form.ctaLabel.trim() || undefined,
      ctaUrl: form.ctaUrl.trim() || undefined,
      openInNewTab: form.openInNewTab,
      startsAt,
      expiresAt,
      priority: Number(form.priority) || 0,
      isActive: form.isActive,
      showCountdown: form.showCountdown,
      accentColor: form.accentColor || "#2563EB",
    };

    if (form.id) {
      updateBanner(form.id, payload);
      showGlobalNotice("success", "Promotional popup updated and synced.", "Popup Updated");
    } else {
      addBanner(payload);
      showGlobalNotice("success", "New promotional popup added to dynamic rotation.", "Popup Created");
    }
    setFormOpen(false);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold" style={{ color: "var(--accent)" }}>
            <Sparkles className="h-3 w-3" /> Dynamic Popup Rotator
          </div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            Promotional Popups &amp; Expiry Banners
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Upload multiple promotional banners with expiry timers. Visitors automatically see a different active banner each time.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-white shadow-sm hover:opacity-92 cursor-pointer"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Plus className="h-4 w-4" />
          Add Promo Popup
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: "Active Now", val: stats.active, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "Scheduled", val: stats.scheduled, color: "text-sky-600 dark:text-sky-400" },
          { label: "Expired", val: stats.expired, color: "text-rose-600 dark:text-rose-400" },
          { label: "Impressions", val: stats.views.toLocaleString(), color: "text-[var(--fg)]" },
          { label: "Clicks (CTR)", val: `${stats.clicks.toLocaleString()} (${stats.ctr}%)`, color: "text-[var(--accent)]" },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{k.label}</p>
            <p className={cn("mt-1 text-xl font-extrabold tabular-nums", k.color)}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* Global Rotation & Display Settings */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" style={{ color: "var(--accent)" }} />
            <h3 className="text-sm font-bold text-[var(--fg)]">Rotation &amp; Display Settings</h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={promoState.settings.enabled}
              onChange={(e) => {
                updateSettings({ enabled: e.target.checked });
                showGlobalNotice(
                  "success",
                  e.target.checked ? "Promotional popups enabled site-wide." : "Promotional popups paused site-wide.",
                  "Popup Status"
                );
              }}
              className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
            />
            <span className="text-[var(--fg)]">
              {promoState.settings.enabled ? "Popups Enabled Live" : "Popups Paused Globally"}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Rotation Mode</span>
            <select
              value={promoState.settings.rotationMode}
              onChange={(e) =>
                updateSettings({ rotationMode: e.target.value as PromoRotationMode })
              }
              className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
            >
              <option value="ROUND_ROBIN">Round-Robin (Different each time)</option>
              <option value="RANDOM">Random (Avoids repeating last)</option>
              <option value="PRIORITY">Priority Rotation</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Show Delay (seconds)</span>
            <input
              type="number"
              min={0.5}
              max={60}
              step={0.5}
              value={promoState.settings.delaySeconds}
              onChange={(e) =>
                updateSettings({ delaySeconds: Math.max(0.5, Number(e.target.value) || 2.5) })
              }
              className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Cooldown (minutes, 0 = always)</span>
            <input
              type="number"
              min={0}
              max={1440}
              value={promoState.settings.cooldownMinutes}
              onChange={(e) =>
                updateSettings({ cooldownMinutes: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
            />
          </label>

          <label className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 h-9 mt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={promoState.settings.showOncePerSession}
              onChange={(e) => updateSettings({ showOncePerSession: e.target.checked })}
              className="h-3.5 w-3.5 accent-[var(--accent)] cursor-pointer"
            />
            <span className="font-semibold text-[var(--fg)]">Once per browser session</span>
          </label>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(["ALL", "ACTIVE", "SCHEDULED", "EXPIRED", "PAUSED"] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer",
              filterStatus === st
                ? "border-transparent text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            )}
            style={filterStatus === st ? { backgroundColor: "var(--accent)" } : undefined}
          >
            {st === "ALL" ? `All (${promoState.banners.length})` : st}
          </button>
        ))}
      </div>

      {/* Banners Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
          <Sparkles className="mx-auto h-8 w-8 text-[var(--fg-muted)]" />
          <p className="text-sm font-bold text-[var(--fg)]">No promotional banners yet</p>
          <p className="text-xs text-[var(--fg-muted)] max-w-md mx-auto">
            Upload your first promotional banner with an expiry timer. Add 2 or more banners so Degepe automatically rotates a different popup every time!
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-3.5 w-3.5" /> Create First Banner
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((banner) => {
            const status = getBannerScheduleStatus(banner);
            const ctr =
              banner.impressions > 0
                ? ((banner.clicks / banner.impressions) * 100).toFixed(1)
                : "0.0";
            return (
              <div
                key={banner.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs"
              >
                <div className="relative h-44 bg-[#0B1221] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={banner.imageUrl}
                    alt={banner.imageAlt || banner.title}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={cn(
                      "absolute left-2.5 top-2.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold backdrop-blur-md",
                      STATUS_STYLE[status]
                    )}
                  >
                    {status}
                  </span>
                  {banner.badgeText && (
                    <span
                      className="absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow"
                      style={{ backgroundColor: banner.accentColor || "var(--accent)" }}
                    >
                      {banner.badgeText}
                    </span>
                  )}
                </div>

                <div className="flex-1 p-4 space-y-2.5">
                  <div>
                    <h4 className="text-sm font-extrabold text-[var(--fg)] truncate">
                      {banner.title || "Untitled Banner"}
                    </h4>
                    {banner.subtitle && (
                      <p className="mt-0.5 text-xs text-[var(--fg-muted)] line-clamp-2">
                        {banner.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1 text-[11px] text-[var(--fg-muted)]">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {banner.expiresAt
                          ? `Expires: ${new Date(banner.expiresAt).toLocaleString()}`
                          : "No expiry set"}
                      </span>
                    </p>
                    {banner.ctaUrl && (
                      <p className="flex items-center gap-1.5 truncate">
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate font-mono">{banner.ctaUrl}</span>
                      </p>
                    )}
                    <p className="flex items-center gap-3 pt-0.5 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <BarChart3 className="h-3.5 w-3.5" /> {banner.impressions ?? 0} views
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MousePointerClick className="h-3.5 w-3.5" /> {banner.clicks ?? 0} clicks ({ctr}%)
                      </span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-5 border-t border-[var(--border)] bg-[var(--bg)]/60 divide-x divide-[var(--border)] text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewBanner(banner)}
                    title="Preview Popup"
                    className="flex items-center justify-center py-2.5 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(banner)}
                    title="Edit Banner"
                    className="flex items-center justify-center py-2.5 text-[var(--accent)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateBanner(banner.id, { isActive: !banner.isActive });
                    }}
                    title={banner.isActive ? "Pause Banner" : "Activate Banner"}
                    className="flex items-center justify-center py-2.5 text-amber-600 hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    {banner.isActive ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateBanner(banner)}
                    title="Duplicate Banner"
                    className="flex items-center justify-center py-2.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${banner.title || "this promo banner"}"?`)) {
                        deleteBanner(banner.id);
                        showGlobalNotice("success", "Promotional banner deleted.", "Banner Removed");
                      }
                    }}
                    title="Delete Banner"
                    className="flex items-center justify-center py-2.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <div
          onClick={() => setFormOpen(false)}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  {form.id ? "Edit Promotional Popup" : "Create Promotional Popup"}
                </h3>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Images are auto-optimized to WebP and persisted to MySQL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Image Upload Dropzone */}
              <div className="space-y-2">
                <label className="font-bold text-[var(--fg)]">Promotional Banner Image *</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleFileSelect(f);
                  }}
                  className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] p-4 text-center cursor-pointer hover:border-[var(--accent)] transition overflow-hidden"
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileSelect(f);
                    }}
                  />
                  {uploading ? (
                    <div className="py-8 flex flex-col items-center gap-2">
                      <Loader2 className="h-7 w-7 animate-spin" style={{ color: "var(--accent)" }} />
                      <span className="font-semibold text-[var(--fg-muted)]">
                        Optimizing &amp; saving banner...
                      </span>
                    </div>
                  ) : form.imageUrl ? (
                    <div className="w-full space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.imageUrl}
                        alt="Uploaded banner preview"
                        className="mx-auto max-h-52 rounded-xl object-contain"
                      />
                      <p className="text-[11px] font-semibold text-[var(--accent)]">
                        Click or drop a new image to replace
                      </p>
                    </div>
                  ) : (
                    <div className="py-6 space-y-1.5">
                      <UploadCloud className="mx-auto h-8 w-8" style={{ color: "var(--accent)" }} />
                      <p className="font-bold text-[var(--fg)]">
                        Drag &amp; drop promotional banner or click to upload
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        PNG, JPG, WebP, AVIF · Max 10 MB · Any size supported
                      </p>
                    </div>
                  )}
                </div>
                {uploadError && (
                  <p className="flex items-center gap-1.5 text-rose-500 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" /> {uploadError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[var(--fg)]">Headline / Title (optional)</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Flash Sale: 50% Off 3-Month Sponsored Spot!"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[var(--fg)]">Description / Subtitle (optional)</span>
                  <textarea
                    rows={2}
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="Short promotional copy shown below the image..."
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Badge Label</span>
                  <input
                    type="text"
                    value={form.badgeText}
                    onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                    placeholder="NEW, SALE, LIVE"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Accent Color</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="h-10 w-12 rounded-xl border border-[var(--border)] bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="flex-1 h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[var(--fg)]"
                    />
                  </div>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">CTA Button Text</span>
                  <input
                    type="text"
                    value={form.ctaLabel}
                    onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                    placeholder="Claim Offer"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">CTA Link URL</span>
                  <input
                    type="text"
                    value={form.ctaUrl}
                    onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
                    placeholder="/promote or https://..."
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Start Date &amp; Time (optional)</span>
                  <input
                    type="datetime-local"
                    value={form.startsAtLocal}
                    onChange={(e) => setForm({ ...form, startsAtLocal: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Expiry Date &amp; Time</span>
                  <input
                    type="datetime-local"
                    value={form.expiresAtLocal}
                    onChange={(e) => setForm({ ...form, expiresAtLocal: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Priority (higher = first)</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || 0 })}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <div className="flex flex-col justify-center gap-2 pt-2">
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Active (show in rotation)
                  </label>
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showCountdown}
                      onChange={(e) => setForm({ ...form, showCountdown: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Show live expiry countdown
                  </label>
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.openInNewTab}
                      onChange={(e) => setForm({ ...form, openInNewTab: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Open external link in new tab
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 font-bold text-[var(--fg)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="h-10 rounded-xl px-5 font-bold text-white shadow-sm hover:opacity-92 disabled:opacity-60 cursor-pointer"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {form.id ? "Save Changes" : "Publish Promo Popup"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Live Preview Modal */}
      {previewBanner && (
        <PromoPopupView
          banner={previewBanner}
          onClose={() => setPreviewBanner(null)}
          isPreview
        />
      )}
    </div>
  );
}
