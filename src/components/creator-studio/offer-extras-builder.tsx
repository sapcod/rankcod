"use client";

import { useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  ImagePlus,
  Plus,
  Quote,
  Star,
  Trash2,
  Upload,
  UserSquare2,
  X,
} from "lucide-react";
import {
  ACCEPTED_IMAGE_TYPES,
  processImageUpload,
} from "@/services/creator-studio/file-upload";
import { formatStudioMoney } from "@/services/creator-studio/pricing";
import type {
  StudioOffer,
  StudioOfferAboutMe,
  StudioOfferFaq,
  StudioOfferTestimonial,
  StudioStore,
} from "@/services/creator-studio/types";
import { cn } from "@/lib/utils";

type ActivePanel = "gallery" | "testimonials" | "about" | "showcase" | null;

export function OfferExtrasBuilder({
  store,
  currentOfferId,
  otherOffers,
  faqs,
  onChangeFaqs,
  galleryUrls,
  onChangeGalleryUrls,
  testimonials,
  onChangeTestimonials,
  aboutMe,
  onChangeAboutMe,
  showcaseProductIds,
  onChangeShowcaseProductIds,
  onError,
}: {
  store: StudioStore;
  currentOfferId?: string;
  otherOffers: StudioOffer[];
  faqs: StudioOfferFaq[];
  onChangeFaqs: (next: StudioOfferFaq[]) => void;
  galleryUrls: string[];
  onChangeGalleryUrls: (next: string[]) => void;
  testimonials: StudioOfferTestimonial[];
  onChangeTestimonials: (next: StudioOfferTestimonial[]) => void;
  aboutMe: StudioOfferAboutMe;
  onChangeAboutMe: (next: StudioOfferAboutMe) => void;
  showcaseProductIds: string[];
  onChangeShowcaseProductIds: (next: string[]) => void;
  onError?: (msg: string | null) => void;
}) {
  const [faqOpen, setFaqOpen] = useState(faqs.length > 0);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [uploading, setUploading] = useState(false);

  // FAQ inputs
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  // Gallery URL input
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const aboutImgInputRef = useRef<HTMLInputElement>(null);

  // Testimonial inputs
  const [tAuthor, setTAuthor] = useState("");
  const [tRole, setTRole] = useState("");
  const [tQuote, setTQuote] = useState("");
  const [tRating, setTRating] = useState(5);

  const availableToShowcase = otherOffers.filter(
    (o) => o.id !== currentOfferId && (o.type === "DIGITAL_DOWNLOAD" || o.type === "COURSE")
  );

  function addFaq() {
    const q = faqQ.trim();
    const a = faqA.trim();
    if (!q || !a) return;
    onChangeFaqs([
      ...faqs,
      {
        id: `faq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        question: q,
        answer: a,
      },
    ]);
    setFaqQ("");
    setFaqA("");
  }

  async function handleGalleryUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    onError?.(null);
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        const res = await processImageUpload(file);
        if (!res.ok) {
          onError?.(res.error);
          break;
        }
        added.push(res.dataUrl);
      }
      if (added.length > 0) {
        onChangeGalleryUrls([...galleryUrls, ...added].slice(0, 8));
      }
    } finally {
      setUploading(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  }

  function addGalleryUrl() {
    const url = galleryUrlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith("/")) {
      onError?.("Please enter a valid image URL starting with https://");
      return;
    }
    onError?.(null);
    onChangeGalleryUrls([...galleryUrls, url].slice(0, 8));
    setGalleryUrlInput("");
  }

  async function handleAboutImageUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    onError?.(null);
    setUploading(true);
    try {
      const res = await processImageUpload(file);
      if (!res.ok) {
        onError?.(res.error);
        return;
      }
      onChangeAboutMe({ ...aboutMe, enabled: true, imageUrl: res.dataUrl });
    } finally {
      setUploading(false);
      if (aboutImgInputRef.current) aboutImgInputRef.current.value = "";
    }
  }

  function addTestimonial() {
    const author = tAuthor.trim();
    const quote = tQuote.trim();
    if (!author || !quote) return;
    onChangeTestimonials([
      ...testimonials,
      {
        id: `testi-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        author,
        role: tRole.trim() || undefined,
        quote,
        rating: tRating,
      },
    ]);
    setTAuthor("");
    setTRole("");
    setTQuote("");
    setTRating(5);
  }

  function toggleShowcase(offerId: string) {
    if (showcaseProductIds.includes(offerId)) {
      onChangeShowcaseProductIds(showcaseProductIds.filter((id) => id !== offerId));
    } else {
      onChangeShowcaseProductIds([...showcaseProductIds, offerId].slice(0, 6));
    }
  }

  const togglePanel = (panel: Exclude<ActivePanel, null>) => {
    if (panel === "about" && !aboutMe.enabled && activePanel !== "about") {
      onChangeAboutMe({
        enabled: true,
        heading: aboutMe.heading || `About ${store.displayName}`,
        bio: aboutMe.bio || store.bio || "",
        imageUrl: aboutMe.imageUrl || store.avatarUrl || "",
      });
    }
    setActivePanel((cur) => (cur === panel ? null : panel));
  };

  return (
    <div className="space-y-3">
      {/* + Add FAQs card (matches screenshot layout) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <button
          type="button"
          onClick={() => setFaqOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-[var(--fg)] hover:bg-[var(--bg)]/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Add FAQs
            {faqs.length > 0 && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                {faqs.length}
              </span>
            )}
          </span>
          {faqOpen ? <ChevronUp className="h-4 w-4 text-[var(--fg-muted)]" /> : <ChevronDown className="h-4 w-4 text-[var(--fg-muted)]" />}
        </button>

        {faqOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--bg)]/40 p-3.5 space-y-2.5">
            {faqs.length > 0 && (
              <div className="space-y-2">
                {faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="font-bold text-[var(--fg)]">{faq.question}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">{faq.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChangeFaqs(faqs.filter((x) => x.id !== faq.id))}
                      className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer shrink-0"
                      aria-label="Remove FAQ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-2">
              <input
                value={faqQ}
                onChange={(e) => setFaqQ(e.target.value)}
                placeholder="Question (e.g. How will I receive access after payment?)"
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
              />
              <textarea
                rows={2}
                value={faqA}
                onChange={(e) => setFaqA(e.target.value)}
                placeholder="Answer (e.g. Instant download & email receipt right after checkout.)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs"
              />
              <button
                type="button"
                onClick={addFaq}
                disabled={!faqQ.trim() || !faqA.trim()}
                className="inline-flex h-8 w-fit items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold text-white cursor-pointer disabled:opacity-40"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Plus className="h-3 w-3" /> Save FAQ
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2x2 Section Picker Grid (exact match to screenshot: Gallery, Testimonials, About Me, Showcase Products) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => togglePanel("gallery")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer",
            activePanel === "gallery" || galleryUrls.length > 0
              ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--fg)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/60"
          )}
        >
          <ImagePlus className="h-4 w-4" style={activePanel === "gallery" || galleryUrls.length > 0 ? { color: "var(--accent)" } : undefined} />
          <span>Gallery</span>
          {galleryUrls.length > 0 && (
            <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
              {galleryUrls.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => togglePanel("testimonials")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer",
            activePanel === "testimonials" || testimonials.length > 0
              ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--fg)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/60"
          )}
        >
          <Quote className="h-4 w-4" style={activePanel === "testimonials" || testimonials.length > 0 ? { color: "var(--accent)" } : undefined} />
          <span>Testimonials</span>
          {testimonials.length > 0 && (
            <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
              {testimonials.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => togglePanel("about")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer",
            activePanel === "about" || aboutMe.enabled
              ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--fg)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/60"
          )}
        >
          <UserSquare2 className="h-4 w-4" style={activePanel === "about" || aboutMe.enabled ? { color: "var(--accent)" } : undefined} />
          <span>About Me</span>
          {aboutMe.enabled && (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          )}
        </button>

        <button
          type="button"
          onClick={() => togglePanel("showcase")}
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer",
            activePanel === "showcase" || showcaseProductIds.length > 0
              ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--fg)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:border-[var(--accent)]/60"
          )}
        >
          <FolderPlus className="h-4 w-4" style={activePanel === "showcase" || showcaseProductIds.length > 0 ? { color: "var(--accent)" } : undefined} />
          <span>Showcase Products</span>
          {showcaseProductIds.length > 0 && (
            <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
              {showcaseProductIds.length}
            </span>
          )}
        </button>
      </div>

      {/* EXPANDED PANEL: GALLERY */}
      {activePanel === "gallery" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[var(--fg)]">Product / Preview Gallery</p>
              <p className="text-[10.5px] text-[var(--fg-muted)]">Upload up to 8 preview screenshots or mockup images.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Upload className="h-3 w-3" /> {uploading ? "Uploading…" : "Upload Images"}
              </button>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="p-1 text-[var(--fg-muted)] cursor-pointer"
                aria-label="Close gallery panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              ref={galleryInputRef}
              type="file"
              multiple
              accept={ACCEPTED_IMAGE_TYPES}
              onChange={(e) => void handleGalleryUpload(e.target.files)}
              className="hidden"
            />
          </div>

          <div className="flex gap-2">
            <input
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="Or paste an image URL (https://...)"
              className="h-9 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
            />
            <button
              type="button"
              onClick={addGalleryUrl}
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold hover:border-[var(--accent)] cursor-pointer"
            >
              Add URL
            </button>
          </div>

          {galleryUrls.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {galleryUrls.map((url, idx) => (
                <div key={`${url.slice(0, 24)}-${idx}`} className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onChangeGalleryUrls(galleryUrls.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white cursor-pointer"
                    aria-label="Remove gallery image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EXPANDED PANEL: TESTIMONIALS */}
      {activePanel === "testimonials" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--fg)]">Customer Testimonials</p>
              <p className="text-[10.5px] text-[var(--fg-muted)]">Add social proof reviews shown to buyers on your product page.</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="p-1 text-[var(--fg-muted)] cursor-pointer"
              aria-label="Close testimonials panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {testimonials.length > 0 && (
            <div className="space-y-2">
              {testimonials.map((t) => (
                <div key={t.id} className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[var(--fg)]">{t.author}</span>
                      {t.role && <span className="text-[10.5px] text-[var(--fg-muted)]">· {t.role}</span>}
                      <span className="inline-flex items-center gap-0.5 text-amber-500 ml-1">
                        {Array.from({ length: t.rating ?? 5 }).map((_, i) => (
                          <Star key={i} className="h-2.5 w-2.5 fill-amber-500" />
                        ))}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--fg-secondary)] italic">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeTestimonials(testimonials.filter((x) => x.id !== t.id))}
                    className="p-1 text-rose-500 cursor-pointer shrink-0"
                    aria-label="Remove testimonial"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={tAuthor}
              onChange={(e) => setTAuthor(e.target.value)}
              placeholder="Reviewer name (e.g. Priya Sharma)"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
            />
            <input
              value={tRole}
              onChange={(e) => setTRole(e.target.value)}
              placeholder="Role / city (optional)"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
            />
            <textarea
              rows={2}
              value={tQuote}
              onChange={(e) => setTQuote(e.target.value)}
              placeholder="What did they love about this product?"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs sm:col-span-2"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-xs">
              <span className="text-[var(--fg-muted)] font-semibold mr-1">Rating:</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTRating(n)}
                  className="cursor-pointer p-0.5"
                  aria-label={`${n} stars`}
                >
                  <Star className={cn("h-4 w-4", n <= tRating ? "fill-amber-400 text-amber-400" : "text-[var(--fg-muted)]")} />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={addTestimonial}
              disabled={!tAuthor.trim() || !tQuote.trim()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold text-white cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-3 w-3" /> Add Testimonial
            </button>
          </div>
        </div>
      )}

      {/* EXPANDED PANEL: ABOUT ME */}
      {activePanel === "about" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--fg)] cursor-pointer">
              <input
                type="checkbox"
                checked={aboutMe.enabled}
                onChange={(e) => onChangeAboutMe({ ...aboutMe, enabled: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Show &ldquo;About Me&rdquo; section on product page
            </label>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="p-1 text-[var(--fg-muted)] cursor-pointer"
              aria-label="Close about me panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-[auto_1fr] items-start">
            <div className="flex flex-col items-center gap-1.5">
              {aboutMe.imageUrl ? (
                <div className="relative h-16 w-16 overflow-hidden rounded-full border border-[var(--border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={aboutMe.imageUrl} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => onChangeAboutMe({ ...aboutMe, imageUrl: undefined })}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => aboutImgInputRef.current?.click()}
                  className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => aboutImgInputRef.current?.click()}
                className="text-[10px] font-bold underline cursor-pointer"
                style={{ color: "var(--accent)" }}
              >
                {aboutMe.imageUrl ? "Change" : "Upload"}
              </button>
              <input
                ref={aboutImgInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                onChange={(e) => void handleAboutImageUpload(e.target.files)}
                className="hidden"
              />
            </div>

            <div className="space-y-2">
              <input
                value={aboutMe.heading ?? ""}
                onChange={(e) => onChangeAboutMe({ ...aboutMe, enabled: true, heading: e.target.value })}
                placeholder={`About ${store.displayName}`}
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold"
              />
              <textarea
                rows={3}
                value={aboutMe.bio ?? ""}
                onChange={(e) => onChangeAboutMe({ ...aboutMe, enabled: true, bio: e.target.value })}
                placeholder="Share your background, results, and why buyers trust you…"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* EXPANDED PANEL: SHOWCASE PRODUCTS */}
      {activePanel === "showcase" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--fg)]">Showcase Other Products &amp; Courses</p>
              <p className="text-[10.5px] text-[var(--fg-muted)]">Select up to 6 items from your store to cross-sell on this page.</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel(null)}
              className="p-1 text-[var(--fg-muted)] cursor-pointer"
              aria-label="Close showcase panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {availableToShowcase.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-5 text-center text-xs text-[var(--fg-muted)]">
              Create another Digital Product or Course first to showcase it here.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {availableToShowcase.map((item) => {
                const selected = showcaseProductIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleShowcase(item.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition-all cursor-pointer",
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/60"
                    )}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg)] overflow-hidden border border-[var(--border)]">
                      {item.coverUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={item.coverUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FolderPlus className="h-4 w-4 text-[var(--fg-muted)]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-[var(--fg)]">{item.title}</p>
                      <p className="text-[10.5px] text-[var(--fg-muted)] tabular-nums">
                        {item.type === "COURSE" ? "Course" : "Product"} ·{" "}
                        {item.priceMinor === 0 ? "Free" : formatStudioMoney(item.priceMinor, item.currency, { compact: true })}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        selected ? "border-transparent bg-[var(--accent)] text-white" : "border-[var(--border)]"
                      )}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
