"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  GraduationCap,
  ImagePlus,
  Lock,
  Paperclip,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import { resolveCleanCreatorName } from "@/services/creator-studio/store";
import {
  ACCEPTED_DELIVERABLE_TYPES,
  ACCEPTED_IMAGE_TYPES,
  formatBytesLabel,
  processDeliverableUpload,
  processImageUpload,
} from "@/services/creator-studio/file-upload";
import type {
  StudioCourseLesson,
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

type CourseStep = "basics" | "lessons" | "sections" | "pricing";

const STEPS: Array<{ id: CourseStep; num: number; label: string; short: string }> = [
  { id: "basics", num: 1, label: "Basics", short: "Title & Cover" },
  { id: "lessons", num: 2, label: "Curriculum", short: "Modules & Lessons" },
  { id: "sections", num: 3, label: "Page Sections", short: "FAQs, Image & More" },
  { id: "pricing", num: 4, label: "Price & Publish", short: "Degepee Gateway" },
];

export function CourseBuilderModal({
  store,
  editing,
  otherOffers = [],
  autoApprove,
  onClose,
  onSave,
}: {
  store: StudioStore;
  editing: StudioOffer | null;
  otherOffers?: StudioOffer[];
  defaultPaymentLink?: string;
  autoApprove: boolean;
  onClose: () => void;
  onSave: (offer: StudioOffer) => void;
}) {
  const [step, setStep] = useState<CourseStep>("basics");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  // No default cover image — completely optional
  const [coverUrl, setCoverUrl] = useState(editing?.coverUrl ?? "");
  const [status, setStatus] = useState<StudioOfferStatus>(editing?.status ?? (autoApprove ? "LIVE" : "DRAFT"));
  const [priceRs, setPriceRs] = useState(editing ? String(editing.priceMinor / 100) : "999");
  const [deliveryUrl, setDeliveryUrl] = useState(editing?.deliveryUrl ?? "");
  const [lessons, setLessons] = useState<StudioCourseLesson[]>(
    editing?.lessons && editing.lessons.length > 0
      ? editing.lessons
      : [
          {
            id: `les-${Date.now().toString(36)}-1`,
            sectionTitle: "Module 1 · Getting Started",
            title: "Welcome & Course Overview",
            isSample: true,
            displayOrder: 0,
            durationLabel: "05:00",
          },
        ]
  );

  // Screenshot sections state
  const [faqs, setFaqs] = useState<StudioOfferFaq[]>(editing?.faqs ?? []);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(editing?.galleryUrls ?? []);
  const [testimonials, setTestimonials] = useState<StudioOfferTestimonial[]>(editing?.testimonials ?? []);
  const [aboutMe, setAboutMe] = useState<StudioOfferAboutMe>(
    editing?.aboutMe ?? { enabled: false, heading: `About ${store.displayName}`, bio: store.bio ?? "", imageUrl: store.avatarUrl }
  );
  const [showcaseProductIds, setShowcaseProductIds] = useState<string[]>(editing?.showcaseProductIds ?? []);

  const [newMod, setNewMod] = useState("Module 1 · Getting Started");
  const coverInputRef = useRef<HTMLInputElement>(null);
  const lessonFileRef = useRef<HTMLInputElement>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDur, setNewDur] = useState("10:00");
  const [newUrl, setNewUrl] = useState("");
  const [newSample, setNewSample] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<StudioUploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const isBasicsDone = title.trim().length >= 2;
  const isLessonsDone = lessons.length > 0;
  const isSectionsDone =
    faqs.length > 0 ||
    galleryUrls.length > 0 ||
    testimonials.length > 0 ||
    aboutMe.enabled ||
    showcaseProductIds.length > 0;
  const isPricingDone = Number.isFinite(Number(priceRs)) && Number(priceRs) >= 0;

  const stepDoneMap: Record<CourseStep, boolean> = {
    basics: isBasicsDone,
    lessons: isLessonsDone,
    sections: isSectionsDone,
    pricing: isPricingDone,
  };
  const completedCount = Object.values(stepDoneMap).filter(Boolean).length;
  const progressPct = Math.round(((stepIndex + (stepDoneMap[step] ? 1 : 0.35)) / STEPS.length) * 100);

  async function handleCoverUpload(files: FileList | null) {
    const file = files?.[0];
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

  async function handleLessonFileUpload(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    try {
      const added: StudioUploadedFile[] = [];
      for (const file of Array.from(files).slice(0, 5)) {
        const res = await processDeliverableUpload(file);
        if (!res.ok) {
          setError(res.error);
          break;
        }
        added.push(res.asset);
      }
      if (added.length > 0) setPendingAttachments((prev) => [...prev, ...added]);
    } finally {
      setUploading(false);
      if (lessonFileRef.current) lessonFileRef.current.value = "";
    }
  }

  function addLesson() {
    if (!newTitle.trim()) return;
    setLessons((prev) => [
      ...prev,
      {
        id: `les-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        sectionTitle: newMod.trim() || "Module 1",
        title: newTitle.trim(),
        isSample: newSample,
        displayOrder: prev.length,
        durationLabel: newDur.trim() || "08:00",
        liveUrl: newUrl.trim() || undefined,
        attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
      },
    ]);
    setNewTitle("");
    setNewUrl("");
    setNewSample(false);
    setPendingAttachments([]);
  }

  function moveLesson(idx: number, delta: -1 | 1) {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= lessons.length) return;
    setLessons((prev) => {
      const copy = [...prev];
      const [m] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, m);
      return copy.map((l, i) => ({ ...l, displayOrder: i }));
    });
  }

  function goNextStep() {
    setError(null);
    if (step === "basics" && !title.trim()) {
      return setError("Please enter a course title to continue.");
    }
    const next = STEPS[stepIndex + 1];
    if (next) setStep(next.id);
  }

  function goPrevStep() {
    setError(null);
    const prev = STEPS[stepIndex - 1];
    if (prev) setStep(prev.id);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setStep("basics");
      return setError("Please enter a course title.");
    }
    const priceMinor = Math.max(0, Math.round((Number(priceRs) || 0) * 100));

    const now = new Date().toISOString();
    const modules = new Set(lessons.map((l) => l.sectionTitle)).size;
    const slug =
      editing?.slug ??
      (title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 56) || `course-${Date.now().toString(36)}`);

    onSave({
      ...(editing ?? {
        id: `offer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        storeId: store.id,
        salesCount: 0,
        priceVersion: 1,
        createdAt: now,
      }),
      slug,
      type: "COURSE",
      title: title.trim(),
      subtitle: subtitle.trim() || `${modules} module${modules === 1 ? "" : "s"} · ${lessons.length} lesson${lessons.length === 1 ? "" : "s"}`,
      description:
        description.trim() ||
        `Self-paced course by ${resolveCleanCreatorName(
          [store.displayName, store.publishedSnapshot?.displayName],
          store.handle,
          [store.handle, store.ownerEmail?.split("@")[0]]
        )}.`,
      coverUrl: coverUrl.trim() || undefined,
      galleryUrls,
      faqs,
      testimonials,
      aboutMe: aboutMe.enabled ? aboutMe : undefined,
      showcaseProductIds,
      currency: "INR",
      priceMinor,
      status,
      // Payment Mode strictly set to Degepee Payment Gateway
      paymentMode: "DEGEPE_CHECKOUT",
      paymentLinkUrl: undefined,
      paymentLinkLabel: undefined,
      deliveryUrl: deliveryUrl.trim() || undefined,
      fulfillmentNote: "Instant lifetime access to all modules inside My Purchases.",
      accessDuration: editing?.accessDuration ?? "Lifetime access",
      refundPolicy: editing?.refundPolicy ?? "See creator terms.",
      lessons: lessons.map((l, i) => ({ ...l, displayOrder: i })),
      adminApproved: autoApprove ? true : editing?.adminApproved,
      updatedAt: now,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 sm:p-4 overflow-y-auto backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? "Edit Course" : "Create Course"}
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">{editing ? "Edit Course" : "Advanced Course Builder"}</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">
                Step {stepIndex + 1} of {STEPS.length} · {completedCount}/{STEPS.length} steps ready · Degepee Payment Gateway
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course builder"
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

        {/* Stepper Pills */}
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
                  <span className="block truncate text-[11px] font-extrabold leading-tight">
                    {s.id === "lessons" ? `Lessons (${lessons.length})` : s.label}
                  </span>
                  <span className={cn("block truncate text-[9.5px] leading-tight mt-0.5", active ? "text-white/85" : "text-[var(--fg-muted)]")}>
                    {done && !active ? "Ready ✓" : s.short}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <p className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          {/* STEP 1: BASICS */}
          {step === "basics" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-[var(--fg-secondary)]">Course Title *</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Mobile Reels & Editing Mastery"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[var(--fg-secondary)]">Short Subtitle (optional)</span>
                  <input
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Auto-filled from lesson count"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[var(--fg-secondary)]">Visibility</span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StudioOfferStatus)}
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                  >
                    <option value="LIVE">Published (Live in Bio Store)</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PAUSED">Unpublished</option>
                  </select>
                </label>
              </div>

              {/* Optional Cover Image (NO default preset!) */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
                      <ImagePlus className="h-4 w-4" style={{ color: "var(--accent)" }} />
                      Cover Image <span className="text-[10.5px] font-medium text-[var(--fg-muted)]">(Optional)</span>
                    </span>
                    <p className="text-[10.5px] text-[var(--fg-muted)]">Upload your own course cover or leave blank.</p>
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
                      <Upload className="h-3 w-3" /> {uploading ? "Uploading…" : coverUrl ? "Change Image" : "Upload Cover"}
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
                    <img src={coverUrl} alt="Course cover" className="h-full w-full object-cover" />
                  </div>
                )}
                <input
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="Or paste an image URL (https://...) — optional"
                  className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                />
              </div>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-[var(--fg-secondary)]">What will students learn?</span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short outcome-focused summary shown in your Bio Store…"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                />
              </label>

              {isBasicsDone && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Step 1 complete — ready for Step 2 (Curriculum)!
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

          {/* STEP 2: CURRICULUM */}
          {step === "lessons" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                <p className="text-xs font-bold text-[var(--fg)]">Add a Lesson</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input value={newMod} onChange={(e) => setNewMod(e.target.value)} placeholder="Module name (e.g. Module 1)" className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs" />
                  <input value={newDur} onChange={(e) => setNewDur(e.target.value)} placeholder="Duration (e.g. 12:30)" className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs" />
                  <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Lesson title (e.g. Lighting basics)" className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs sm:col-span-2" />
                  <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="Video / PDF / Notion link (optional)" className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs sm:col-span-2" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => lessonFileRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold cursor-pointer hover:border-[var(--accent)]"
                  >
                    <Paperclip className="h-3 w-3" /> Attach PDF / Notes
                  </button>
                  <input ref={lessonFileRef} type="file" multiple accept={ACCEPTED_DELIVERABLE_TYPES} onChange={(e) => void handleLessonFileUpload(e.target.files)} className="hidden" />
                  {pendingAttachments.map((f) => (
                    <span key={f.id} className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                      {f.name} ({formatBytesLabel(f.sizeBytes)})
                      <button type="button" onClick={() => setPendingAttachments((prev) => prev.filter((x) => x.id !== f.id))} className="cursor-pointer">×</button>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--fg-secondary)] cursor-pointer">
                    <input type="checkbox" checked={newSample} onChange={(e) => setNewSample(e.target.checked)} />
                    Make this a Free Preview lesson
                  </label>
                  <button type="button" onClick={addLesson} className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>
                    <Plus className="h-3.5 w-3.5" /> Add Lesson
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                {lessons.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--fg-muted)]">Add your first lesson above.</p>
                ) : (
                  lessons.map((l, idx) => (
                    <div key={l.id} className="flex items-center gap-3 px-4 py-3 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <button type="button" onClick={() => moveLesson(idx, -1)} disabled={idx === 0} className="text-[var(--fg-muted)] disabled:opacity-30 cursor-pointer"><ArrowUp className="h-3 w-3" /></button>
                        <button type="button" onClick={() => moveLesson(idx, 1)} disabled={idx === lessons.length - 1} className="text-[var(--fg-muted)] disabled:opacity-30 cursor-pointer"><ArrowDown className="h-3 w-3" /></button>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-[var(--fg)] truncate">{idx + 1}. {l.title}</p>
                        <p className="text-[11px] text-[var(--fg-muted)]">
                          {l.sectionTitle} · {l.durationLabel || "Video"}
                          {l.attachments && l.attachments.length > 0 ? ` · ${l.attachments.length} file(s)` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLessons((prev) => prev.map((x) => (x.id === l.id ? { ...x, isSample: !x.isSample } : x)))}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer",
                          l.isSample ? "bg-emerald-500/14 text-emerald-700" : "bg-[var(--bg)] text-[var(--fg-muted)]"
                        )}
                      >
                        {l.isSample ? <><Eye className="h-3 w-3" /> Free Preview</> : <><Lock className="h-3 w-3" /> Paid</>}
                      </button>
                      <button type="button" onClick={() => setLessons((prev) => prev.filter((x) => x.id !== l.id))} className="p-1 text-rose-500 cursor-pointer">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* STEP 3: SCREENSHOT SECTIONS (FAQs, Gallery, Testimonials, About Me, Showcase Products) */}
          {step === "sections" && (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-extrabold text-[var(--fg)]">Course Page Sections (Optional)</p>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Add FAQs, Know Me, preview Image, student Words, and Related Products.
                </p>
              </div>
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
          )}

          {/* STEP 4: PRICING & DEGEPEE PAYMENT GATEWAY */}
          {step === "pricing" && (
            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--fg-secondary)]">Course Price in INR (0 = Free course)</span>
                <input
                  type="number"
                  min={0}
                  value={priceRs}
                  onChange={(e) => setPriceRs(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base font-bold tabular-nums"
                />
              </label>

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
                  Students enroll securely through the built-in <strong>Degepee Payment Gateway</strong> (UPI, Cards, NetBanking &amp; Wallets) and get instant access to all modules.
                </p>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--fg-secondary)]">Main Course Portal / Drive / YouTube Playlist Link (optional)</span>
                <input value={deliveryUrl} onChange={(e) => setDeliveryUrl(e.target.value)} placeholder="https://..." className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs" />
              </label>

              <div className="rounded-xl bg-[var(--bg)] p-3.5 text-xs flex flex-wrap justify-between gap-2">
                <span>
                  <strong>{lessons.length}</strong> lessons · <strong>{lessons.filter((l) => l.isSample).length}</strong> free preview
                  {faqs.length > 0 ? ` · ${faqs.length} FAQs` : ""}
                  {testimonials.length > 0 ? ` · ${testimonials.length} Words` : ""}
                </span>
                <span className="font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                  Student pays: {Number(priceRs) === 0 ? "Free" : formatStudioMoney(Math.round((Number(priceRs) || 0) * 100), "INR", { compact: true })}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between border-t border-[var(--border)] px-5 py-3.5 bg-[var(--surface)]">
          <button
            type="button"
            onClick={stepIndex === 0 ? onClose : goPrevStep}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 text-xs font-semibold cursor-pointer hover:bg-[var(--surface-muted)]"
          >
            {stepIndex === 0 ? "Cancel" : <><ArrowLeft className="h-3.5 w-3.5" /> Back</>}
          </button>
          <div className="flex gap-2">
            {step !== "pricing" ? (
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
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Check className="h-3.5 w-3.5" />
                {editing ? "Save Course Changes" : "Publish Course to Bio"}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

/**
 * Clean read-only Student Course Preview modal so creators see what buyers experience.
 */
export function CourseStudentPreviewModal({
  course,
  onClose,
}: {
  course: StudioOffer;
  onClose: () => void;
}) {
  const lessons = course.lessons ?? [];
  const grouped = Array.from(
    lessons.reduce((map, l) => {
      const list = map.get(l.sectionTitle) ?? [];
      list.push(l);
      map.set(l.sectionTitle, list);
      return map;
    }, new Map<string, StudioCourseLesson[]>())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto" role="dialog" aria-modal="true" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-2xl">
        {course.coverUrl && (
          <div className="relative aspect-[16/9] bg-[var(--bg)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={course.coverUrl} alt={course.title} className="h-full w-full object-cover" />
            <button type="button" onClick={onClose} className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer"><X className="h-4 w-4" /></button>
          </div>
        )}
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>Student Preview</span>
              <h3 className="text-xl font-extrabold text-[var(--fg)]">{course.title}</h3>
              <p className="text-xs text-[var(--fg-muted)] mt-1">{course.description}</p>
            </div>
            {!course.coverUrl && (
              <button type="button" onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg)] text-[var(--fg-muted)] cursor-pointer"><X className="h-4 w-4" /></button>
            )}
          </div>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {grouped.map(([sectionTitle, list]) => (
              <div key={sectionTitle} className="rounded-xl border border-[var(--border)] overflow-hidden">
                <p className="bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--fg)]">{sectionTitle}</p>
                <div className="divide-y divide-[var(--border)]">
                  {list.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[var(--fg)]">
                        {l.isSample ? <PlayCircle className="h-4 w-4 text-emerald-500" /> : <Lock className="h-3.5 w-3.5 text-[var(--fg-muted)]" />}
                        {l.title}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--fg-muted)]">{l.isSample ? "Preview" : l.durationLabel || "Locked"}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={onClose} className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Close Preview</button>
        </div>
      </div>
    </div>
  );
}
