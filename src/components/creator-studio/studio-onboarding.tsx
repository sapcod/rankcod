"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy, FileDown, Link2, QrCode, Calendar, User } from "lucide-react";
import { normalizeStudioHandle, validateStudioHandle } from "@/services/creator-studio/security";
import { QrShareModal, StudioWordmark } from "./studio-brand";
import { cn } from "@/lib/utils";

type Choice = "LINK" | "FILE" | "BOOKING" | "PROFILE";

export function StudioOnboarding({
  defaultName,
  defaultHandle,
  takenHandles,
  onComplete,
}: {
  defaultName: string;
  defaultHandle: string;
  takenHandles: Set<string>;
  onComplete: (data: {
    handle: string;
    displayName: string;
    bio: string;
    choice: Choice;
    firstTitle?: string;
    firstValue?: string;
    publishNow: boolean;
  }) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [handle, setHandle] = useState(normalizeStudioHandle(defaultHandle || defaultName || "creator"));
  const [displayName, setDisplayName] = useState(defaultName || "Creator");
  const [bio, setBio] = useState("");
  const [choice, setChoice] = useState<Choice>("PROFILE");
  const [firstTitle, setFirstTitle] = useState("");
  const [firstValue, setFirstValue] = useState("");
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const handleCheck = validateStudioHandle(handle, takenHandles);
  const previewUrl = `https://www.degepe.com/bio/${handleCheck.normalized || "yourname"}`;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(previewUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="studio-scope min-h-screen w-full px-4 py-8">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <StudioWordmark href="/" widthPx={124} />
            <span className="h-5 w-px bg-[var(--studio-border-strong)]" />
            <span className="text-sm font-medium text-[var(--studio-fg-secondary)]">Creator Studio</span>
          </div>
          <span className="text-xs font-semibold text-[var(--studio-fg-muted)]">Step {step} of 3</span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--studio-border)]">
          <div
            className="h-full rounded-full bg-[var(--studio-accent)] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-6 space-y-5">
          {step === 1 && (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--studio-fg)]">
                  Choose your link
                </h1>
                <p className="text-sm text-[var(--studio-fg-secondary)]">
                  One link for your content, bookings, and sales. Free forever for links.
                </p>
              </div>

              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Display name</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ananya Rao"
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm text-[var(--studio-fg)] outline-none focus:border-[var(--studio-accent)]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Your public link</span>
                  <div className="flex h-11 items-center rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] px-3 focus-within:border-[var(--studio-accent)]">
                    <span className="text-xs font-medium text-[var(--studio-fg-muted)] shrink-0">degepe.com/bio/</span>
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
                      placeholder="yourname"
                      className="h-full w-full bg-transparent text-sm font-semibold text-[var(--studio-fg)] outline-none"
                    />
                  </div>
                  <p className={cn("text-xs font-medium", handleCheck.valid ? "text-[#15803D]" : "text-rose-600")}>
                    {handleCheck.valid ? `✓ Available: ${previewUrl}` : handleCheck.reason}
                  </p>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--studio-fg-secondary)]">Short bio (optional)</span>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Creator, coach, or photographer"
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm text-[var(--studio-fg)] outline-none focus:border-[var(--studio-accent)]"
                  />
                </label>
              </div>

              <button
                type="button"
                disabled={!handleCheck.valid || !displayName.trim()}
                onClick={() => setStep(2)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)] disabled:opacity-50 cursor-pointer"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--studio-fg)]">
                  What do you want to share?
                </h1>
                <p className="text-sm text-[var(--studio-fg-secondary)]">
                  No card or KYC needed to publish a free links page.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: "LINK" as const, label: "Add a link", desc: "Share your channel or site", icon: Link2 },
                  { id: "FILE" as const, label: "Sell a file", desc: "PDF, template, or preset", icon: FileDown },
                  { id: "BOOKING" as const, label: "Take bookings", desc: "1:1 call or consultation", icon: Calendar },
                  { id: "PROFILE" as const, label: "Start with profile", desc: "Publish clean bio first", icon: User },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = choice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChoice(opt.id)}
                      className={cn(
                        "flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left cursor-pointer transition-colors",
                        active
                          ? "border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]"
                          : "border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-[var(--studio-border-strong)]"
                      )}
                    >
                      <Icon className="h-5 w-5 text-[var(--studio-accent)]" />
                      <span className="text-sm font-bold text-[var(--studio-fg)]">{opt.label}</span>
                      <span className="text-xs text-[var(--studio-fg-secondary)]">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>

              {choice !== "PROFILE" && (
                <div className="space-y-3 pt-1">
                  <input
                    type="text"
                    value={firstTitle}
                    onChange={(e) => setFirstTitle(e.target.value)}
                    placeholder={
                      choice === "LINK"
                        ? "Link title (e.g. Latest YouTube Video)"
                        : choice === "FILE"
                          ? "File title (e.g. Starter Guide PDF)"
                          : "Session title (e.g. 1:1 Strategy Call)"
                    }
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                  />
                  <input
                    type="text"
                    value={firstValue}
                    onChange={(e) => setFirstValue(e.target.value)}
                    placeholder={
                      choice === "LINK"
                        ? "https://youtube.com/@yourchannel"
                        : "Price in INR (e.g. 0 for Free, or 499)"
                    }
                    className="h-11 w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
                  />
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-11 rounded-xl border border-[var(--studio-border)] px-4 text-sm font-semibold text-[var(--studio-fg)] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
                >
                  Preview &amp; publish <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--studio-fg)]">
                  Preview and publish
                </h1>
                <p className="text-sm text-[var(--studio-fg-secondary)]">
                  Your Storefront page is ready to go live in one tap.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-4 space-y-2">
                <p className="text-xs font-semibold text-[var(--studio-fg-muted)]">Public URL</p>
                <p className="text-sm font-bold text-[var(--studio-fg)] break-all">{previewUrl}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyUrl}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs font-semibold text-[var(--studio-fg)] cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQr(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs font-semibold text-[var(--studio-fg)] cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" /> Download QR
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--studio-accent-soft)] p-3.5 text-xs text-[var(--studio-fg-secondary)] leading-relaxed">
                <strong className="text-[var(--studio-fg)]">Where to paste on Instagram:</strong>{" "}
                Open Instagram → Edit profile → Links → Add external link → paste{" "}
                <span className="font-semibold text-[var(--studio-fg)]">{previewUrl}</span>.
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onComplete({
                      handle: handleCheck.normalized,
                      displayName,
                      bio,
                      choice,
                      firstTitle,
                      firstValue,
                      publishNow: false,
                    })
                  }
                  className="h-11 rounded-xl border border-[var(--studio-border)] px-4 text-sm font-semibold text-[var(--studio-fg)] cursor-pointer"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onComplete({
                      handle: handleCheck.normalized,
                      displayName,
                      bio,
                      choice,
                      firstTitle,
                      firstValue,
                      publishNow: true,
                    })
                  }
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
                >
                  Publish page <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {showQr && <QrShareModal url={previewUrl} title={displayName} onClose={() => setShowQr(false)} />}
    </div>
  );
}
