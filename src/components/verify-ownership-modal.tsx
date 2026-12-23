"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ExternalLink,
  Globe,
  Video,
  Share2,
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import {
  generateBioVerificationCode,
  normalizeSocialUrlForLock,
} from "@/services/ownership";
import { cn } from "@/lib/utils";

type GuideTab = "SOCIAL" | "VIDEO" | "WEBSITE";

function detectGuideTab(platform: string, categorySlug?: string): GuideTab {
  const p = platform.toLowerCase();
  const c = (categorySlug ?? "").toLowerCase();
  if (
    p.includes("youtube") ||
    p.includes("twitch") ||
    p.includes("kick") ||
    p.includes("vimeo") ||
    p.includes("rumble") ||
    c.includes("video")
  ) {
    return "VIDEO";
  }
  if (
    p.includes("website") ||
    p.includes("saas") ||
    p.includes("startup") ||
    p.includes("shopify") ||
    p.includes("etsy") ||
    p.includes("wordpress") ||
    p.includes("ghost") ||
    p.includes("blogger") ||
    p.includes("company") ||
    c.includes("saas") ||
    c.includes("website") ||
    c.includes("ecommerce")
  ) {
    return "WEBSITE";
  }
  return "SOCIAL";
}

interface VerifyOwnershipModalProps {
  listing: {
    id: string;
    displayName: string;
    platform: string;
    category: string;
    categorySlug: string;
    publicUrl: string;
  };
  onClose: () => void;
  onVerified: (listingId: string) => void;
}

export function VerifyOwnershipModal({
  listing,
  onClose,
  onVerified,
}: VerifyOwnershipModalProps) {
  const code = generateBioVerificationCode(
    normalizeSocialUrlForLock(listing.publicUrl) ?? listing.publicUrl
  );
  const metaSnippet = `<meta name="crestrank-verify" content="${code}" />`;

  const [tab, setTab] = useState<GuideTab>(() =>
    detectGuideTab(listing.platform, listing.categorySlug)
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedMeta, setCopiedMeta] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copyText(text: string, type: "code" | "meta") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedMeta(true);
        setTimeout(() => setCopiedMeta(false), 1800);
      }
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleVerifyNow() {
    setChecking(true);
    setResult(null);
    try {
      const res = await fetch("/api/v1/social/verify-ownership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: listing.publicUrl, code }),
      });
      const data = await res.json();
      if (data.verified) {
        setResult({
          ok: true,
          msg: "Ownership verified! You can safely remove the code from your bio/website now.",
        });
        onVerified(listing.id);
      } else {
        setResult({
          ok: false,
          msg:
            data.reason ||
            `We couldn't see ${code} yet. Make sure you saved your changes and your profile is Public, then try again in 1 minute.`,
        });
      }
    } catch {
      setResult({
        ok: false,
        msg: "Network issue while checking. Wait a few seconds and click Check & Verify again.",
      });
    } finally {
      setChecking(false);
    }
  }

  const steps: Record<GuideTab, Array<{ title: string; desc: string }>> = {
    SOCIAL: [
      {
        title: `Open your ${listing.platform} profile`,
        desc: "Open the app or click the button below. Make sure your account is Public (not Private) for 2 minutes.",
      },
      {
        title: "Tap “Edit Profile” → Bio / About",
        desc: `Find the Bio or About box in your ${listing.platform} profile settings.`,
      },
      {
        title: `Paste ${code} and click Save`,
        desc: "Put the code anywhere at the end of your bio and press Save / Done.",
      },
      {
        title: "Come back & click “Check & Verify Now”",
        desc: "Once you see the green Verified badge, you can remove the code from your bio!",
      },
    ],
    VIDEO: [
      {
        title: `Open your ${listing.platform} studio / channel`,
        desc: "Go to your channel page or Studio Dashboard while signed in.",
      },
      {
        title: "Open Description / About section",
        desc: "On YouTube: Studio → Customization → Basic info → Description. On Twitch/Kick: Settings → Bio.",
      },
      {
        title: `Paste ${code} and click Publish / Save`,
        desc: "Add the code anywhere in your channel description and save it live.",
      },
      {
        title: "Click “Check & Verify Now” below",
        desc: "After verification succeeds, you can delete the code from your description anytime.",
      },
    ],
    WEBSITE: [
      {
        title: "Open your website editor or HTML",
        desc: "Works for WordPress, Shopify, Wix, Webflow, Next.js, or any custom website/store.",
      },
      {
        title: "Paste the Meta Tag inside <head>",
        desc: "Copy the HTML tag shown above and place it inside the homepage <head>…</head> section.",
      },
      {
        title: "Save / Publish your website",
        desc: "Make sure the homepage is live on the internet (not behind a password).",
      },
      {
        title: "Click “Check & Verify Now” below",
        desc: "We check your public homepage automatically — no password or login ever needed.",
      },
    ],
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verify Ownership Guide"
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close verification guide"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)]">
            <PlatformIcon platform={listing.platform} sizePx={24} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--fg)]">Verify Ownership</h2>
            <p className="truncate text-xs text-[var(--fg-muted)]">
              {listing.displayName} · {listing.platform} · {listing.category}
            </p>
          </div>
        </div>

        {/* Big Friendly Copy Code Box */}
        <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface-tint-1)] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Your Secret Verification Code
            </span>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
              No Password Needed
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
            <code className="text-xl font-extrabold tracking-widest" style={{ color: "var(--accent)" }}>
              {code}
            </code>
            <button
              type="button"
              onClick={() => void copyText(code, "code")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCode ? "Copied!" : "Copy Code"}
            </button>
          </div>

          {tab === "WEBSITE" && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
              <code className="truncate text-[11px] text-[var(--fg)]">{metaSnippet}</code>
              <button
                type="button"
                onClick={() => void copyText(metaSnippet, "meta")}
                className="shrink-0 rounded-md border border-[var(--border)] px-2.5 py-1 text-[10px] font-semibold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]"
              >
                {copiedMeta ? "Copied!" : "Copy Tag"}
              </button>
            </div>
          )}
        </div>

        {/* Guide Type Switcher (Works for ALL Categories & Platforms) */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 text-xs font-semibold">
          {(
            [
              { id: "SOCIAL" as const, label: "Social Bio", icon: Share2 },
              { id: "VIDEO" as const, label: "Video / Audio", icon: Video },
              { id: "WEBSITE" as const, label: "Website / Store", icon: Globe },
            ]
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors cursor-pointer",
                  active ? "text-white" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Kid-Simple 4-Step Visual Checklist */}
        <ol className="space-y-3">
          {steps[tab].map((step, i) => (
            <li key={step.title} className="flex items-start gap-3">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white mt-0.5"
                style={{ backgroundColor: "var(--accent)" }}
              >
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--fg)]">{step.title}</p>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Verification Result Banner */}
        {result && (
          <div
            role="status"
            className={cn(
              "flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold",
              result.ok
                ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
                : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            )}
          >
            {result.ok ? (
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{result.msg}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <a
            href={listing.publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
          >
            Open {listing.platform} <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            disabled={checking || Boolean(result?.ok)}
            onClick={() => void handleVerifyNow()}
            className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {checking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Checking...
              </>
            ) : result?.ok ? (
              <>
                <Check className="h-4 w-4" /> Verified!
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" /> Check &amp; Verify Now
              </>
            )}
          </button>
        </div>

        <p className="text-center text-[11px] text-[var(--fg-muted)]">
          Platform blocking automatic check?{" "}
          <Link href="/contact" onClick={onClose} className="font-semibold underline text-[var(--fg)]">
            Request Manual Review
          </Link>
        </p>
      </div>
    </div>
  );
}
