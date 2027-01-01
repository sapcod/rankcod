"use client";

import { useState, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  UploadCloud,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  Search,
  ExternalLink,
  AlertCircle,
  X,
  Heart,
  SlidersHorizontal,
  Images,
} from "lucide-react";
import { useGalleryStore, type GalleryItem } from "@/lib/gallery-store";
import { uploadAndPersistImage, isSafeLinkUrl } from "@/lib/media-persist";
import { showGlobalNotice } from "@/lib/global-notice";
import { cn } from "@/lib/utils";

interface GalleryFormState {
  id?: string;
  title: string;
  caption: string;
  imageUrl: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
  orientation?: "square" | "horizontal" | "vertical";
  category: string;
  tagsText: string;
  credit: string;
  location: string;
  externalUrl: string;
  externalLabel: string;
  featured: boolean;
  isPublished: boolean;
  displayOrder: number;
}

export function AdminGalleryTab() {
  const { gallery, updateSettings, addItem, updateItem, deleteItem } = useGalleryStore();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<GalleryFormState>({
    title: "",
    caption: "",
    imageUrl: "",
    category: gallery.settings.categories[0] ?? "Highlights",
    tagsText: "",
    credit: "Degepe",
    location: "",
    externalUrl: "",
    externalLabel: "",
    featured: false,
    isPublished: true,
    displayOrder: 0,
  });
  const [uploading, setUploading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [newCategory, setNewCategory] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bulkRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gallery.items
      .filter((item) => {
        if (catFilter !== "ALL" && item.category !== catFilter) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.tags ?? []).some((t) => t.toLowerCase().includes(q)) ||
          (item.credit ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || b.createdAt.localeCompare(a.createdAt));
  }, [gallery.items, search, catFilter]);

  const stats = useMemo(() => {
    const published = gallery.items.filter((i) => i.isPublished).length;
    const featured = gallery.items.filter((i) => i.featured).length;
    const likes = gallery.items.reduce((s, i) => s + (i.likes ?? 0), 0);
    return { total: gallery.items.length, published, featured, likes };
  }, [gallery.items]);

  function openCreate() {
    setError(null);
    setForm({
      title: "",
      caption: "",
      imageUrl: "",
      category: gallery.settings.categories[0] ?? "Highlights",
      tagsText: "",
      credit: "Degepe",
      location: "",
      externalUrl: "",
      externalLabel: "",
      featured: false,
      isPublished: true,
      displayOrder: 0,
    });
    setFormOpen(true);
  }

  function openEdit(item: GalleryItem) {
    setError(null);
    setForm({
      id: item.id,
      title: item.title,
      caption: item.caption ?? "",
      imageUrl: item.imageUrl,
      width: item.width,
      height: item.height,
      aspectRatio: item.aspectRatio,
      orientation: item.orientation,
      category: item.category,
      tagsText: (item.tags ?? []).join(", "),
      credit: item.credit ?? "",
      location: item.location ?? "",
      externalUrl: item.externalUrl ?? "",
      externalLabel: item.externalLabel ?? "",
      featured: item.featured,
      isPublished: item.isPublished,
      displayOrder: item.displayOrder ?? 0,
    });
    setFormOpen(true);
  }

  async function handleSingleUpload(file: File) {
    setError(null);
    setUploading(true);
    const res = await uploadAndPersistImage(file, "GALLERY", "gallery");
    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
    setForm((prev) => ({
      ...prev,
      title: prev.title || baseName,
      imageUrl: res.asset.url,
      width: res.asset.width,
      height: res.asset.height,
      aspectRatio: res.asset.aspectRatio,
      orientation: res.asset.orientation,
    }));
  }

  async function handleBulkUpload(files: FileList) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setError(null);
    let uploaded = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      setBulkProgress(`Uploading ${i + 1} of ${list.length}: ${f.name}...`);
      const res = await uploadAndPersistImage(f, "GALLERY", "gallery");
      if (res.ok) {
        const cleanTitle = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || `Photo ${i + 1}`;
        addItem({
          title: cleanTitle,
          imageUrl: res.asset.url,
          width: res.asset.width,
          height: res.asset.height,
          aspectRatio: res.asset.aspectRatio,
          orientation: res.asset.orientation,
          category: catFilter !== "ALL" ? catFilter : gallery.settings.categories[0] ?? "Highlights",
          tags: [],
          credit: "Degepe",
          featured: false,
          isPublished: true,
        });
        uploaded += 1;
      }
    }
    setBulkProgress(null);
    showGlobalNotice(
      "success",
      `Uploaded ${uploaded} of ${list.length} gallery photos in original proportions.`,
      "Bulk Upload Complete"
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.imageUrl.trim()) {
      setError("Please upload a photo first.");
      return;
    }
    if (!form.title.trim()) {
      setError("Please enter a photo title.");
      return;
    }
    if (form.externalUrl.trim() && !isSafeLinkUrl(form.externalUrl)) {
      setError("External link must start with /, https://, or http://");
      return;
    }

    const tags = Array.from(
      new Set(
        form.tagsText
          .split(",")
          .map((t) => t.trim().toLowerCase().replace(/^#+/, ""))
          .filter(Boolean)
      )
    );

    const payload = {
      title: form.title.trim(),
      caption: form.caption.trim() || undefined,
      imageUrl: form.imageUrl.trim(),
      width: form.width,
      height: form.height,
      aspectRatio: form.aspectRatio,
      orientation: form.orientation,
      category: form.category || "Highlights",
      tags,
      credit: form.credit.trim() || undefined,
      location: form.location.trim() || undefined,
      externalUrl: form.externalUrl.trim() || undefined,
      externalLabel: form.externalLabel.trim() || undefined,
      featured: form.featured,
      isPublished: form.isPublished,
      displayOrder: Number(form.displayOrder) || 0,
    };

    if (form.id) {
      updateItem(form.id, payload);
      showGlobalNotice("success", "Gallery photo updated.", "Photo Updated");
    } else {
      addItem(payload);
      showGlobalNotice("success", "Photo published to Pinterest Gallery.", "Photo Added");
    }
    setFormOpen(false);
  }

  function handleAddCategory() {
    const clean = newCategory.trim();
    if (!clean) return;
    if (gallery.settings.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setNewCategory("");
      return;
    }
    updateSettings({ categories: [...gallery.settings.categories, clean] });
    setNewCategory("");
    showGlobalNotice("success", `Added category "${clean}".`, "Category Added");
  }

  function handleRemoveCategory(cat: string) {
    if (gallery.settings.categories.length <= 1) return;
    updateSettings({ categories: gallery.settings.categories.filter((c) => c !== cat) });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold" style={{ color: "var(--accent)" }}>
            <Images className="h-3 w-3" /> Pinterest Masonry Manager
          </div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">Degepe Gallery Manager</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Upload photos of any size (portrait, tall, square, wide) — every photo keeps its exact natural proportions on <strong>/gallery</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/gallery"
            target="_blank"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)]"
          >
            View Live <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setSettingsOpen((o) => !o)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Settings
          </button>
          <button
            type="button"
            onClick={() => bulkRef.current?.click()}
            disabled={Boolean(bulkProgress)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 text-xs font-bold cursor-pointer"
            style={{ color: "var(--accent)" }}
          >
            {bulkProgress ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
            Bulk Upload
          </button>
          <input
            ref={bulkRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) void handleBulkUpload(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-sm hover:opacity-92 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-4 w-4" /> Add Photo
          </button>
        </div>
      </div>

      {bulkProgress && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <Loader2 className="h-4 w-4 animate-spin" /> {bulkProgress}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Photos", val: stats.total },
          { label: "Published Live", val: stats.published },
          { label: "Featured Pins", val: stats.featured },
          { label: "Total Likes", val: stats.likes },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{k.label}</p>
            <p className="mt-1 text-xl font-extrabold text-[var(--fg)] tabular-nums">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Collapsible Gallery Settings */}
      {settingsOpen && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--fg)]">Gallery Display &amp; Categories</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--fg-muted)]">Page Title</span>
              <input
                type="text"
                value={gallery.settings.pageTitle}
                onChange={(e) => updateSettings({ pageTitle: e.target.value })}
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--fg-muted)]">Desktop Columns</span>
              <select
                value={gallery.settings.defaultColumnsDesktop}
                onChange={(e) =>
                  updateSettings({ defaultColumnsDesktop: Number(e.target.value) as 3 | 4 | 5 })
                }
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)] font-semibold"
              >
                <option value={3}>3 Columns (Large)</option>
                <option value={4}>4 Columns (Pinterest Classic)</option>
                <option value={5}>5 Columns (Dense Wall)</option>
              </select>
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-[var(--fg-muted)]">Page Subtitle</span>
              <textarea
                rows={2}
                value={gallery.settings.pageSubtitle}
                onChange={(e) => updateSettings({ pageSubtitle: e.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={gallery.settings.showCaptionsOnCards}
                onChange={(e) => updateSettings({ showCaptionsOnCards: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Show captions below photos
            </label>
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={gallery.settings.showDownloadButton}
                onChange={(e) => updateSettings({ showDownloadButton: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Allow download button in lightbox
            </label>
          </div>
          <div className="space-y-2 pt-2 border-t border-[var(--border)]">
            <p className="font-bold text-[var(--fg)]">Categories</p>
            <div className="flex flex-wrap gap-1.5">
              {gallery.settings.categories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 font-semibold text-[var(--fg)]"
                >
                  {cat}
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat)}
                    className="text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 max-w-sm pt-1">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                placeholder="New category name..."
                className="flex-1 h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="h-9 rounded-xl px-4 font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search gallery items..."
            className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs text-[var(--fg)]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--fg)]"
        >
          <option value="ALL">All Categories</option>
          {gallery.settings.categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Masonry Admin Preview */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <Images className="mx-auto h-9 w-9 text-[var(--fg-muted)]" />
          <p className="text-sm font-bold text-[var(--fg)]">No gallery photos uploaded yet</p>
          <p className="text-xs text-[var(--fg-muted)] max-w-md mx-auto">
            Upload single photos with full details or bulk upload multiple images at once. Portrait, landscape, and square frames all look great!
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => bulkRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" /> Bulk Upload
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-3.5 w-3.5" /> Add Photo
            </button>
          </div>
        </div>
      ) : (
        <div className="columns-2 md:columns-3 xl:columns-4 gap-3.5 space-y-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="break-inside-avoid overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs"
            >
              <div className="relative bg-[var(--surface-muted)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt={item.title} className="block w-full h-auto" />
                <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                  {!item.isPublished && (
                    <span className="rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-white">
                      DRAFT
                    </span>
                  )}
                  {item.featured && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Sparkles className="h-2.5 w-2.5" /> Featured
                    </span>
                  )}
                </div>
              </div>
              <div className="p-3 space-y-1.5">
                <p className="text-xs font-extrabold text-[var(--fg)] truncate">{item.title}</p>
                <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-muted)]">
                  <span>{item.category}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Heart className="h-3 w-3 text-rose-500" /> {item.likes ?? 0}
                  </span>
                </div>
                {item.width && item.height && (
                  <p className="font-mono text-[9.5px] text-[var(--fg-muted)]">
                    {item.width}×{item.height}px · {item.orientation || "auto"}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-4 border-t border-[var(--border)] bg-[var(--bg)]/60 divide-x divide-[var(--border)]">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  title="Edit"
                  className="flex items-center justify-center py-2 text-[var(--accent)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateItem(item.id, { featured: !item.featured })}
                  title="Toggle Featured"
                  className={cn(
                    "flex items-center justify-center py-2 hover:bg-[var(--surface-muted)] cursor-pointer",
                    item.featured ? "text-amber-500" : "text-[var(--fg-muted)]"
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateItem(item.id, { isPublished: !item.isPublished })}
                  title={item.isPublished ? "Unpublish" : "Publish"}
                  className="flex items-center justify-center py-2 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  {item.isPublished ? <Eye className="h-3.5 w-3.5 text-emerald-600" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete "${item.title}" from gallery?`)) {
                      deleteItem(item.id);
                      showGlobalNotice("success", "Photo deleted from gallery.", "Deleted");
                    }
                  }}
                  title="Delete"
                  className="flex items-center justify-center py-2 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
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
              <h3 className="text-base font-extrabold text-[var(--fg)]">
                {form.id ? "Edit Gallery Photo" : "Add Gallery Photo"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) void handleSingleUpload(f);
                }}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] p-4 text-center cursor-pointer hover:border-[var(--accent)]"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleSingleUpload(f);
                  }}
                />
                {uploading ? (
                  <div className="py-8 flex flex-col items-center gap-2">
                    <Loader2 className="h-7 w-7 animate-spin" style={{ color: "var(--accent)" }} />
                    <span className="text-[var(--fg-muted)] font-semibold">Optimizing image...</span>
                  </div>
                ) : form.imageUrl ? (
                  <div className="space-y-2 w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.imageUrl}
                      alt="Preview"
                      className="mx-auto max-h-60 rounded-xl object-contain"
                    />
                    <p className="text-[11px] font-semibold text-[var(--accent)]">
                      {form.width && form.height ? `${form.width}×${form.height}px (${form.orientation}) · ` : ""}
                      Click to replace photo
                    </p>
                  </div>
                ) : (
                  <div className="py-6 space-y-1.5">
                    <UploadCloud className="mx-auto h-8 w-8" style={{ color: "var(--accent)" }} />
                    <p className="font-bold text-[var(--fg)]">Drag &amp; drop any-size photo or click to upload</p>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      Portrait, square, wide, or tall — exact ratio preserved! Max 10 MB.
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-rose-500 font-semibold">
                  <AlertCircle className="h-3.5 w-3.5" /> {error}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[var(--fg)]">Photo Title *</span>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Degepe Creator Summit 2027 Keynote"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="font-bold text-[var(--fg)]">Caption / Story</span>
                  <textarea
                    rows={2}
                    value={form.caption}
                    onChange={(e) => setForm({ ...form, caption: e.target.value })}
                    placeholder="Add context, story, or highlights behind this photo..."
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Category</span>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)] font-semibold"
                  >
                    {gallery.settings.categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Tags (comma separated)</span>
                  <input
                    type="text"
                    value={form.tagsText}
                    onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                    placeholder="summit, creators, 2027"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Photographer / Credit</span>
                  <input
                    type="text"
                    value={form.credit}
                    onChange={(e) => setForm({ ...form, credit: e.target.value })}
                    placeholder="Degepe Media Team"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Location</span>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Mumbai, India"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">External Link (optional)</span>
                  <input
                    type="text"
                    value={form.externalUrl}
                    onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                    placeholder="https://... or /creators"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Link Button Label</span>
                  <input
                    type="text"
                    value={form.externalLabel}
                    onChange={(e) => setForm({ ...form, externalLabel: e.target.value })}
                    placeholder="View Case Study"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Display Order (lower = earlier)</span>
                  <input
                    type="number"
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 0 })}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <div className="flex flex-col justify-center gap-2 pt-2">
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isPublished}
                      onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Published live on /gallery
                  </label>
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Featured pin (shown first)
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-[var(--border)] pt-4">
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
                  {form.id ? "Save Changes" : "Publish Photo"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
