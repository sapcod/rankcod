import type { StudioUploadedFile } from "./types";

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_DELIVERABLE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const ACCEPTED_IMAGE_TYPES = "image/png,image/jpeg,image/webp,image/gif,image/avif";
export const ACCEPTED_DELIVERABLE_TYPES =
  ".pdf,.zip,.epub,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.mp3,.mp4,.wav,.png,.jpg,.jpeg,.webp,application/pdf,application/zip";

export function formatBytesLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileBadgeLabel(name: string, mimeType?: string): string {
  const ext = name.split(".").pop()?.toUpperCase();
  if (ext && ext.length <= 5) return ext;
  if (mimeType?.includes("pdf")) return "PDF";
  if (mimeType?.includes("zip")) return "ZIP";
  if (mimeType?.startsWith("image/")) return "IMG";
  if (mimeType?.startsWith("video/")) return "VID";
  if (mimeType?.startsWith("audio/")) return "AUD";
  return "FILE";
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read file."));
    };
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

async function compressImageDataUrl(dataUrl: string, maxDim = 1280, quality = 0.82): Promise<string> {
  if (typeof window === "undefined" || typeof document === "undefined") return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/webp", quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function processImageUpload(file: File): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!file.type.startsWith("image/")) {
    return { ok: false, error: "Please select a valid image file (PNG, JPG, WebP, GIF, or AVIF)." };
  }
  if (file.type === "image/svg+xml") {
    return { ok: false, error: "SVG uploads are blocked for security. Please use PNG, JPG, or WebP." };
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: `Image exceeds 4 MB limit (${formatBytesLabel(file.size)}).` };
  }
  const rawDataUrl = await readFileAsDataUrl(file);
  const dataUrl = file.type === "image/gif" ? rawDataUrl : await compressImageDataUrl(rawDataUrl);
  return { ok: true, dataUrl };
}

export async function processDeliverableUpload(
  file: File
): Promise<{ ok: true; asset: StudioUploadedFile } | { ok: false; error: string }> {
  if (file.size > MAX_DELIVERABLE_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" exceeds 10 MB limit (${formatBytesLabel(file.size)}). Use an external URL for larger files.`,
    };
  }
  const blocked = [".exe", ".bat", ".sh", ".js", ".mjs", ".php", ".svg"];
  const lower = file.name.toLowerCase();
  if (blocked.some((ext) => lower.endsWith(ext))) {
    return { ok: false, error: `File type not allowed for security: ${file.name}` };
  }
  const dataUrl = await readFileAsDataUrl(file);
  return {
    ok: true,
    asset: {
      id: `file-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      dataUrl,
      uploadedAt: new Date().toISOString(),
    },
  };
}

export function triggerFileDownload(file: StudioUploadedFile) {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  a.href = file.dataUrl;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
