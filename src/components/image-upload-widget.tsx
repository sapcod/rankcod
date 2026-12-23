"use client";

import { useState, useRef, useEffect } from "react";
import {
  UploadCloud,
  RotateCw,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import { CreatorAvatar } from "@/components/creator-media";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import {
  formatBytes,
  type CreatorImageType,
  type MediaPurpose,
} from "@/services/media";
import { cn } from "@/lib/utils";

export function ImageUploadWidget({
  slug,
  displayName,
  initials,
  accentColor,
}: {
  slug: string;
  displayName: string;
  initials: string;
  accentColor: string;
}) {
  const { user } = useLocalAuth();
  const { platform, setCreatorMedia, addMediaRecord } = usePlatformStore();
  const inputRef = useRef<HTMLInputElement>(null);

  const existing = platform.creatorMedia[slug];
  const [imageType, setImageType] = useState<CreatorImageType>(existing?.imageType ?? "INITIALS");
  const [src, setSrc] = useState<string | undefined>(existing?.src);
  const [zoom, setZoom] = useState(existing?.cropZoom ?? 1);
  const [cropX, setCropX] = useState(existing?.cropX ?? 50);
  const [cropY, setCropY] = useState(existing?.cropY ?? 50);
  const [rotation, setRotation] = useState(existing?.rotation ?? 0);

  // Sync after localStorage hydration on page refresh
  useEffect(() => {
    if (!existing) return;
    setImageType(existing.imageType);
    setSrc(existing.src);
    setZoom(existing.cropZoom ?? 1);
    setCropX(existing.cropX ?? 50);
    setCropY(existing.cropY ?? 50);
    setRotation(existing.rotation ?? 0);
  }, [existing]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [stats, setStats] = useState<{
    originalBytes: number;
    optimizedBytes: number;
    savedPercent: number;
    width: number;
    height: number;
    orientation: string;
  } | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  async function processFile(file: File) {
    setStatus(null);
    if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
      setStatus({ ok: false, msg: "Only JPEG, PNG, WebP, or AVIF images are allowed (SVG blocked)." });
      return;
    }
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setStatus({ ok: false, msg: "Image exceeds 5 MB upload limit." });
      return;
    }

    setUploading(true);
    try {
      const purpose: MediaPurpose = imageType === "LOGO" ? "LOGO" : "AVATAR";
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", purpose);

      const res = await fetch("/api/v1/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus({ ok: false, msg: data.error || "Upload failed validation." });
        return;
      }

      const asset = data.asset;
      const nextType: CreatorImageType = imageType === "INITIALS" ? "PHOTO" : imageType;
      setImageType(nextType);
      setSrc(asset.dataUrl);
      setZoom(1);
      setCropX(50);
      setCropY(50);
      setRotation(0);
      setStats({
        originalBytes: asset.originalBytes,
        optimizedBytes: asset.optimizedBytes,
        savedPercent: asset.savedPercent,
        width: asset.width,
        height: asset.height,
        orientation: asset.orientation,
      });

      setCreatorMedia(slug, {
        imageType: nextType,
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
        ownerEmail: user?.email ?? "creator@degepe.com",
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

      setStatus({
        ok: true,
        msg: `Optimized to WebP (${formatBytes(asset.originalBytes)} → ${formatBytes(asset.optimizedBytes)}, saved ${asset.savedPercent}%).`,
      });
    } catch {
      setStatus({ ok: false, msg: "Could not upload image. Please try again." });
    } finally {
      setUploading(false);
    }
  }

  function saveAdjustments() {
    setCreatorMedia(slug, {
      imageType,
      src,
      cropZoom: zoom,
      cropX,
      cropY,
      rotation,
      updatedAt: new Date().toISOString(),
    });
    setStatus({ ok: true, msg: "Image framing & display mode saved across all pages." });
  }

  function resetToInitials() {
    setImageType("INITIALS");
    setSrc(undefined);
    setStats(null);
    setCreatorMedia(slug, {
      imageType: "INITIALS",
      updatedAt: new Date().toISOString(),
    });
    setStatus({ ok: true, msg: "Restored automatic initials avatar." });
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--fg)]">Universal Creator Image &amp; Logo</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Automatic server-side WebP compression, EXIF/GPS stripping, and distortion-free logo fitting.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold" style={{ color: "var(--accent)" }}>
          <Sparkles className="h-3.5 w-3.5" /> Sharp Pipeline Active
        </span>
      </div>

      {/* Image Type Selector */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "PHOTO" as const, label: "Personal Photo (Cover)" },
            { id: "LOGO" as const, label: "Brand Logo (Contain)" },
            { id: "SOCIAL_IMAGE" as const, label: "Social Image" },
            { id: "INITIALS" as const, label: "Auto Initials" },
          ]
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setImageType(opt.id)}
            className={cn(
              "rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors",
              imageType === opt.id
                ? "border-transparent text-white"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            )}
            style={imageType === opt.id ? { backgroundColor: "var(--accent)" } : undefined}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Drag & Drop Upload Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void processFile(f);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors",
          dragActive
            ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
            : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void processFile(f);
          }}
        />
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin" style={{ color: "var(--accent)" }} />
        ) : (
          <UploadCloud className="h-7 w-7" style={{ color: "var(--accent)" }} />
        )}
        <p className="mt-2 text-xs font-semibold text-[var(--fg)]">
          {uploading ? "Optimizing image on server..." : "Drag & drop image or click to upload"}
        </p>
        <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
          JPEG, PNG, WebP, AVIF · Max 5 MB · SVG scripts blocked
        </p>
      </div>

      {status && (
        <div
          role="status"
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold",
            status.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
              : "border-rose-500/30 bg-rose-500/10 text-rose-500"
          )}
        >
          {status.ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {status.msg}
        </div>
      )}

      {/* Framing Controls + Live Multi-Placement Previews */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Zoom ({zoom.toFixed(1)}×)</span>
            <input
              type="range"
              min={1}
              max={2.4}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Horizontal Position ({cropX}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={cropX}
              onChange={(e) => setCropX(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[var(--fg-muted)]">Vertical Position ({cropY}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={cropY}
              onChange={(e) => setCropY(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)] cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" /> Rotate
            </button>
            <button
              type="button"
              onClick={resetToInitials}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-rose-500 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" /> Initials Fallback
            </button>
            <button
              type="button"
              onClick={saveAdjustments}
              className="inline-flex h-9 items-center gap-1 rounded-xl px-4 font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Save Image
            </button>
          </div>
          {stats && (
            <p className="text-[11px] text-[var(--fg-muted)] tabular-nums">
              {stats.width}×{stats.height}px ({stats.orientation}) · {formatBytes(stats.optimizedBytes)} WebP
            </p>
          )}
        </div>

        {/* Live Previews across Placements */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            Live Multi-Surface Preview
          </p>
          <div className="flex flex-wrap items-end gap-4">
            {[
              { label: "Profile", size: 96, round: "rounded-full" },
              { label: "Discovery", size: 64, round: "rounded-full" },
              { label: "Board", size: 46, round: "rounded-full" },
              { label: "Top 6", size: 36, round: "rounded-full" },
            ].map((p) => (
              <div key={p.label} className="flex flex-col items-center gap-1">
                <CreatorAvatar
                  name={displayName}
                  initials={initials}
                  src={src}
                  imageType={imageType}
                  accentGradient={accentColor}
                  sizePx={p.size}
                  roundedClass={p.round}
                  cropZoom={zoom}
                  cropX={cropX}
                  cropY={cropY}
                  rotation={rotation}
                />
                <span className="text-[10px] text-[var(--fg-muted)]">{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
