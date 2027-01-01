"use client";

import { useState, useEffect, useMemo } from "react";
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
  Sparkles,
  FileText,
  Server,
  Code2,
  UserCheck,
  Lock,
  RefreshCw,
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import {
  detectOwnershipTarget,
  getVerificationMethodLabel,
  type VerificationMethodId,
} from "@/services/ownership";
import { cn } from "@/lib/utils";

export interface VerificationResultMeta {
  method: VerificationMethodId | string;
  methodLabel: string;
  verifiedAt: string;
  host: string;
  targetType: "SOCIAL" | "WEBSITE";
  avatarUrl?: string;
  avatarKind?: string;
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
  onVerified: (listingId: string, meta?: VerificationResultMeta) => void;
}

function getMethodIcon(id: VerificationMethodId) {
  switch (id) {
    case "DNS_TXT":
      return Server;
    case "META_TAG":
      return Code2;
    case "WELL_KNOWN_FILE":
      return FileText;
    case "GITHUB_BIO":
      return ShieldCheck;
    case "MANUAL_REVIEW":
      return UserCheck;
    default:
      return Sparkles;
  }
}

export function VerifyOwnershipModal({
  listing,
  onClose,
  onVerified,
}: VerifyOwnershipModalProps) {
  const detected = useMemo(
    () => detectOwnershipTarget(listing.publicUrl),
    [listing.publicUrl]
  );

  const [selectedMethodId, setSelectedMethodId] = useState<VerificationMethodId>(
    detected.methods[0]?.id ?? "BIO_CODE"
  );
  const [strongCode, setStrongCode] = useState<string>(detected.code);
  const [codeLoading, setCodeLoading] = useState<boolean>(true);
  const [manualReviewSent, setManualReviewSent] = useState<boolean>(false);
  const [manualReviewLoading, setManualReviewLoading] = useState<boolean>(false);
  const [siteIcon, setSiteIcon] = useState<{ url: string; kind: "favicon" | "logo" } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    msg: string;
    checkedLocation?: string;
    methodLabel?: string;
    trustLevel?: string;
    codeDestroyed?: boolean;
    hints?: string[];
  } | null>(null);

  async function loadUniqueCode(regenerate = false) {
    setCodeLoading(true);
    try {
      const res = await fetch("/api/v1/social/verification-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          url: listing.publicUrl,
          platform: detected.platform,
          regenerate,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        manualReviewRequested?: boolean;
      };
      if (res.ok && data.ok && data.code) {
        setStrongCode(data.code);
        if (data.manualReviewRequested) setManualReviewSent(true);
        if (regenerate) setResult(null);
      }
    } catch {
      // fallback to deterministic code if offline
    } finally {
      setCodeLoading(false);
    }
  }

  useEffect(() => {
    void loadUniqueCode(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing.id, listing.publicUrl]);

  const rawActiveMethod =
    detected.methods.find((m) => m.id === selectedMethodId) ?? detected.methods[0];
  const activeMethod = useMemo(() => {
    const replaceCode = (s: string) => s.split(detected.code).join(strongCode);
    return {
      ...rawActiveMethod,
      copyValue: replaceCode(rawActiveMethod.copyValue),
      secondaryValue: rawActiveMethod.secondaryValue
        ? replaceCode(rawActiveMethod.secondaryValue)
        : undefined,
      steps: rawActiveMethod.steps.map((st) => ({
        title: replaceCode(st.title),
        desc: replaceCode(st.desc),
      })),
    };
  }, [rawActiveMethod, detected.code, strongCode]);

  useEffect(() => {
    setSelectedMethodId(detected.methods[0]?.id ?? "BIO_CODE");
  }, [detected]);

  useEffect(() => {
    if (detected.targetType !== "WEBSITE") return;
    let cancelled = false;
    void fetch(`/api/v1/website/icon?url=${encodeURIComponent(listing.publicUrl)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok && data.iconUrl) {
          setSiteIcon({ url: data.iconUrl, kind: data.kind === "logo" ? "logo" : "favicon" });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [detected.targetType, listing.publicUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleVerifyNow(mode: "SELECTED" | "AUTO" = "AUTO") {
    setChecking(true);
    setResult(null);
    try {
      const requestedMethod =
        mode === "AUTO" || activeMethod.id === "MANUAL_REVIEW"
          ? "AUTO"
          : activeMethod.id;

      const res = await fetch("/api/v1/social/verify-ownership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: listing.publicUrl,
          code: strongCode,
          method: requestedMethod,
        }),
      });
      const data = await res.json();
      if (data.verified) {
        const meta: VerificationResultMeta = {
          method: data.method ?? activeMethod.id,
          methodLabel: data.methodLabel ?? getVerificationMethodLabel(data.method),
          verifiedAt: data.verifiedAt ?? new Date().toISOString(),
          host: data.host ?? detected.domain,
          targetType: data.targetType ?? detected.targetType,
          avatarUrl: typeof data.avatarUrl === "string" && data.avatarUrl ? data.avatarUrl : undefined,
          avatarKind: typeof data.avatarKind === "string" && data.avatarKind ? data.avatarKind : undefined,
        };
        setResult({
          ok: true,
          msg: data.message ?? "Ownership verified! Your single-use code has been destroyed.",
          checkedLocation: data.checkedLocation,
          methodLabel: meta.methodLabel,
          trustLevel: data.trustLevel,
          codeDestroyed: Boolean(data.codeDestroyed),
        });
        onVerified(listing.id, meta);
      } else {
        setResult({
          ok: false,
          msg:
            data.reason ||
            `We couldn't verify ${strongCode} on ${detected.domain} yet.`,
          codeDestroyed: Boolean(data.codeDestroyed),
          hints: Array.isArray(data.hints) ? data.hints : undefined,
        });
      }
    } catch {
      setResult({
        ok: false,
        msg: "Network issue while checking. Wait a few seconds and click Verify Now again.",
      });
    } finally {
      setChecking(false);
    }
  }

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
        className="relative w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close verification guide"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header + Auto-Detected Type */}
        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--accent-soft)]">
            {siteIcon?.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={siteIcon.url}
                alt={listing.displayName}
                className={cn(
                  "h-full w-full",
                  siteIcon.kind === "logo" ? "object-contain p-1.5" : "object-cover p-2"
                )}
              />
            ) : detected.targetType === "WEBSITE" ? (
              <Globe className="h-6 w-6" style={{ color: "var(--accent)" }} />
            ) : (
              <PlatformIcon platform={detected.platform} sizePx={28} />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-lg font-bold text-[var(--fg)]">Verify Ownership</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                <Lock className="h-2.5 w-2.5" /> Zero-Password
              </span>
            </div>
            <p className="truncate text-xs text-[var(--fg-muted)]">
              {listing.displayName} · {detected.domain}
            </p>
          </div>
        </div>

        {/* Auto-Detection Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/55 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
            <span className="font-semibold text-[var(--fg)] truncate">
              Auto-Detected:{" "}
              <strong style={{ color: "var(--accent)" }}>
                {detected.targetType === "WEBSITE"
                  ? `Website (${detected.domain})`
                  : `${detected.platform} (${detected.handle})`}
              </strong>
            </span>
          </div>
          <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)] border border-[var(--border)]">
            {detected.methods.length} legal method{detected.methods.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Method Switcher */}
        <div
          className={cn(
            "grid gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 text-xs font-semibold",
            detected.methods.length === 3 ? "grid-cols-3" : "grid-cols-2"
          )}
        >
          {detected.methods.map((m) => {
            const Icon = getMethodIcon(m.id);
            const active = activeMethod.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMethodId(m.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-lg py-2 px-1 transition-colors cursor-pointer",
                  active ? "text-white shadow-xs" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <span className="inline-flex items-center gap-1">
                  <Icon className="h-3.5 w-3.5" />
                  <span className="truncate">{m.shortLabel}</span>
                </span>
                {m.badge && (
                  <span
                    className={cn(
                      "text-[9px] font-bold",
                      active ? "text-white/85" : "text-emerald-600"
                    )}
                  >
                    {m.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Copyable Token / Record Box */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              {activeMethod.copyLabel} · <span className="text-emerald-600">Single-Use</span>
            </span>
            <button
              type="button"
              disabled={codeLoading || Boolean(result?.ok)}
              onClick={() => void loadUniqueCode(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3 w-3", codeLoading && "animate-spin")} />
              New Code
            </button>
          </div>
          <p className="text-[10px] text-[var(--fg-muted)]">
            Unique strong code (<strong>3 letters · 3 numbers · 3 special</strong>). Automatically destroyed after verification.
          </p>

          {activeMethod.secondaryLabel && activeMethod.secondaryValue && (
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-[var(--fg-muted)]">
                {activeMethod.secondaryLabel}
              </span>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <code className="truncate text-xs font-mono font-bold text-[var(--fg)]">
                  {activeMethod.secondaryValue}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText(activeMethod.secondaryValue!, "secondary")}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1 text-[10px] font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  {copiedKey === "secondary" ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === "secondary" ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--surface)] px-3.5 py-2.5">
            {codeLoading ? (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--fg-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating unique single-use code…
              </span>
            ) : (
              <code
                className={cn(
                  "truncate font-mono font-extrabold",
                  activeMethod.copyValue.length > 18 ? "text-xs" : "text-lg tracking-widest"
                )}
                style={{ color: "var(--accent)" }}
              >
                {activeMethod.copyValue}
              </code>
            )}
            <button
              type="button"
              disabled={codeLoading}
              onClick={() => void copyText(activeMethod.copyValue, "primary")}
              className="shrink-0 inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {copiedKey === "primary" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "primary" ? "Copied!" : "Copy"}
            </button>
          </div>

          <p className="text-[11px] text-[var(--fg-muted)]">
            <strong className="text-[var(--fg)]">Where to paste:</strong> {activeMethod.whereToPlace}
          </p>
        </div>

        {/* Step-by-Step Guide */}
        <ol className="space-y-2.5">
          {activeMethod.steps.map((step, i) => (
            <li key={step.title} className="flex items-start gap-3">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white mt-0.5"
                style={{ backgroundColor: "var(--accent)" }}
              >
                {i + 1}
              </span>
              <div>
                <p className="text-xs sm:text-sm font-bold text-[var(--fg)]">{step.title}</p>
                <p className="text-[11px] sm:text-xs text-[var(--fg-muted)] leading-relaxed">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Result Banner */}
        {result && (
          <div
            role="status"
            className={cn(
              "rounded-xl border px-3.5 py-3 text-xs space-y-1.5",
              result.ok
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            )}
          >
            <div className="flex items-start gap-2 font-bold">
              {result.ok ? (
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{result.msg}</span>
            </div>
            {result.ok && result.checkedLocation && (
              <p className="text-[11px] opacity-90 pl-6">
                Verified via <strong>{result.methodLabel}</strong> ({result.trustLevel} trust) at{" "}
                <code className="font-mono">{result.checkedLocation}</code>
              </p>
            )}
            {!result.ok && result.hints && result.hints.length > 0 && (
              <ul className="list-disc pl-9 space-y-0.5 text-[11px] font-medium">
                {result.hints.map((hint) => (
                  <li key={hint}>{hint}</li>
                ))}
              </ul>
            )}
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
            Open {detected.targetType === "WEBSITE" ? "Website" : detected.platform}{" "}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {activeMethod.id === "MANUAL_REVIEW" ? (
            <button
              type="button"
              disabled={manualReviewSent || manualReviewLoading}
              onClick={async () => {
                setManualReviewLoading(true);
                try {
                  const res = await fetch("/api/v1/social/verification-code", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "MANUAL_REVIEW",
                      listingId: listing.id,
                      code: strongCode,
                    }),
                  });
                  if (res.ok) {
                    setManualReviewSent(true);
                    setResult({
                      ok: false,
                      msg: `Manual review requested with code ${strongCode}! Keep it in your bio — admin will verify it shortly.`,
                    });
                  }
                } finally {
                  setManualReviewLoading(false);
                }
              }}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: manualReviewSent ? "#10B981" : "var(--accent)" }}
            >
              {manualReviewLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>
              ) : manualReviewSent ? (
                <><Check className="h-4 w-4" /> Manual Review Requested</>
              ) : (
                <><UserCheck className="h-4 w-4" /> Submit for Admin Review</>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={checking || codeLoading || Boolean(result?.ok)}
              onClick={() => void handleVerifyNow("AUTO")}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {checking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking {detected.targetType === "WEBSITE" ? "DNS / Meta / File" : detected.platform}...
                </>
              ) : result?.ok ? (
                <>
                  <Check className="h-4 w-4" /> Verified!
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" /> Auto-Verify Now
                </>
              )}
            </button>
          )}
        </div>

        <p className="text-center text-[11px] text-[var(--fg-muted)]">
          We never ask for passwords. Automated check blocked?{" "}
          <Link href="/contact" onClick={onClose} className="font-semibold underline text-[var(--fg)]">
            Request Manual Review
          </Link>
        </p>
      </div>
    </div>
  );
}
