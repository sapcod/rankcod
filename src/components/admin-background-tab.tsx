"use client";

import { useState, useRef } from "react";
import {
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  RotateCcw,
  Loader2,
  AlertCircle,
  Zap,
  Sun,
  Moon,
  CheckCircle2,
} from "lucide-react";
import {
  useSiteBackgroundStore,
  DEFAULT_SITE_BG_DESKTOP,
  type BackgroundFitMode,
  type BackgroundPositionMode,
} from "@/lib/site-background-store";
import { uploadAndPersistImage } from "@/lib/media-persist";
import { showGlobalNotice } from "@/lib/global-notice";
import { cn } from "@/lib/utils";

export function AdminBackgroundTab() {
  const {
    background,
    updateBackground,
    deleteBackground,
    resetToDefaultBackground,
  } = useSiteBackgroundStore();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<"light" | "dark">("light");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload(file: File) {
    setError(null);
    setUploading(true);
    const res = await uploadAndPersistImage(file, "BANNER", "sitebg");
    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    updateBackground({
      enabled: true,
      imageUrl: res.asset.url,
      mobileImageUrl: res.asset.url,
    });
    showGlobalNotice(
      "success",
      `Site background updated & optimized to WebP (saved ${res.asset.savedPercent}%).`,
      "Background Updated"
    );
  }

  const previewOpacity = previewMode === "dark" ? background.darkOpacity : background.opacity;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <Zap className="h-3.5 w-3.5" /> Zero-CLS GPU WebP Layer
          </div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            Website Background Image &amp; Opacity
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Upload, update, or remove a site-wide background image with separate Light &amp; Dark opacity controls. Engineered for zero scroll lag and zero LCP slowdown.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-bold cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={background.enabled && Boolean(background.imageUrl)}
            onChange={(e) => {
              if (e.target.checked && !background.imageUrl) {
                resetToDefaultBackground();
              } else {
                updateBackground({ enabled: e.target.checked });
              }
              showGlobalNotice(
                "success",
                e.target.checked ? "Website background enabled." : "Website background hidden.",
                "Background Toggle"
              );
            }}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          <span>{background.enabled && background.imageUrl ? "Active Live" : "Disabled"}</span>
        </label>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--fg)]">Live Preview</h3>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setPreviewMode("light")}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer",
                previewMode === "light" ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
              )}
            >
              <Sun className="h-3.5 w-3.5" /> Light ({Math.round(background.opacity * 100)}%)
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("dark")}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer",
                previewMode === "dark" ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
              )}
            >
              <Moon className="h-3.5 w-3.5" /> Dark ({Math.round(background.darkOpacity * 100)}%)
            </button>
          </div>
        </div>

        <div
          className={cn(
            "relative h-56 sm:h-72 overflow-hidden rounded-2xl border border-[var(--border)] flex items-center justify-center p-5",
            previewMode === "dark" ? "bg-[#070c17] text-white" : "bg-[#f5f8ff] text-[#0b1221]"
          )}
        >
          {background.enabled && background.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={background.imageUrl}
              alt="Background preview"
              className={cn(
                "pointer-events-none absolute inset-0 h-full w-full",
                background.fitMode === "contain"
                  ? "object-contain"
                  : background.fitMode === "fill"
                    ? "object-fill"
                    : "object-cover"
              )}
              style={{
                opacity: previewOpacity,
                objectPosition: background.position,
                filter: background.blurPx > 0 ? `blur(${background.blurPx}px)` : undefined,
              }}
            />
          )}
          <div
            className={cn(
              "relative z-10 w-full max-w-sm rounded-2xl border p-4 shadow-lg text-center space-y-1.5",
              previewMode === "dark"
                ? "border-slate-700 bg-[#0d1526]/95"
                : "border-slate-200 bg-white/95"
            )}
          >
            <p className="text-sm font-extrabold">Sample Degepe Card</p>
            <p className="text-xs opacity-75">
              Text &amp; cards stay crystal-clear over your custom background image.
            </p>
          </div>
        </div>
      </div>

      {/* Upload / Replace / Delete Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-1.5">
            <ImageIcon className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Upload / Replace Image
          </h3>

          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) void handleUpload(f);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] p-6 text-center cursor-pointer hover:border-[var(--accent)] transition"
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
                e.target.value = "";
              }}
            />
            {uploading ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <Loader2 className="h-7 w-7 animate-spin" style={{ color: "var(--accent)" }} />
                <span className="font-semibold text-[var(--fg-muted)]">Optimizing to WebP...</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <UploadCloud className="mx-auto h-8 w-8" style={{ color: "var(--accent)" }} />
                <p className="font-bold text-[var(--fg)]">Drop new background image or click</p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Auto-converted to lightweight WebP &amp; stored in MySQL
                </p>
              </div>
            )}
          </div>

          {error && (
            <p className="flex items-center gap-1.5 text-rose-500 font-semibold">
              <AlertCircle className="h-3.5 w-3.5" /> {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                resetToDefaultBackground();
                showGlobalNotice("success", "Restored Degepe default uploaded background.", "Default Restored");
              }}
              className="inline-flex flex-1 h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Default
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Remove the site-wide background image?")) {
                  deleteBackground();
                  showGlobalNotice("success", "Background image deleted & disabled.", "Background Removed");
                }
              }}
              className="inline-flex flex-1 h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 font-bold text-rose-600 hover:bg-rose-500/15 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Background
            </button>
          </div>

          {background.imageUrl && (
            <p className="text-[10.5px] font-mono text-[var(--fg-muted)] truncate">
              Current: {background.imageUrl === DEFAULT_SITE_BG_DESKTOP ? "Default Degepe WebP (99 KB)" : background.imageUrl}
            </p>
          )}
        </div>

        {/* Opacity, Blur & Layout Controls */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--fg)]">Opacity, Blur &amp; Framing Controls</h3>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <div className="flex justify-between font-bold">
                <span className="text-[var(--fg)]">Light Mode Opacity</span>
                <span className="tabular-nums text-[var(--accent)]">
                  {Math.round(background.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(background.opacity * 100)}
                onChange={(e) => updateBackground({ opacity: Number(e.target.value) / 100 })}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-bold">
                <span className="text-[var(--fg)]">Dark Mode Opacity</span>
                <span className="tabular-nums text-[var(--accent)]">
                  {Math.round(background.darkOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(background.darkOpacity * 100)}
                onChange={(e) => updateBackground({ darkOpacity: Number(e.target.value) / 100 })}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-bold">
                <span className="text-[var(--fg)]">Soft Blur</span>
                <span className="tabular-nums text-[var(--fg-muted)]">{background.blurPx}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                value={background.blurPx}
                onChange={(e) => updateBackground({ blurPx: Number(e.target.value) })}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-bold text-[var(--fg)]">Fit Mode</span>
                <select
                  value={background.fitMode}
                  onChange={(e) =>
                    updateBackground({ fitMode: e.target.value as BackgroundFitMode })
                  }
                  className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
                >
                  <option value="cover">Cover (Full Screen)</option>
                  <option value="contain">Contain (No Crop)</option>
                  <option value="fill">Stretch Fill</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--fg)]">Focal Position</span>
                <select
                  value={background.position}
                  onChange={(e) =>
                    updateBackground({ position: e.target.value as BackgroundPositionMode })
                  }
                  className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
                >
                  <option value="center center">Center</option>
                  <option value="center top">Top</option>
                  <option value="center bottom">Bottom</option>
                  <option value="left center">Left</option>
                  <option value="right center">Right</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={background.excludePanels}
                onChange={(e) => updateBackground({ excludePanels: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Keep Admin, Studio &amp; Dashboard panels clean (hide photo behind tables)</span>
            </label>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Speed Guarantee:</strong> Uses responsive WebP (99 KB desktop / 39 KB mobile), <code>fetchPriority=&quot;low&quot;</code>, <code>decoding=&quot;async&quot;</code>, immutable browser caching, and GPU-composited fixed layer so Google LCP &amp; CLS scores stay unaffected.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
