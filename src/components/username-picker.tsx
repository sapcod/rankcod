"use client";

import { useState, useEffect, useMemo } from "react";
import { CheckCircle2, XCircle, Loader2, AtSign, Sparkles } from "lucide-react";
import {
  generateUniqueUsernameSuggestions,
  normalizeUsername,
  validateUsernameFormat,
} from "@/services/username";
import { cn } from "@/lib/utils";

interface UsernamePickerProps {
  id?: string;
  label?: string;
  value: string;
  currentUsername?: string;
  takenLocal?: string[];
  helperText?: string;
  onChange: (nextNormalized: string) => void;
  onAvailabilityChange?: (available: boolean, normalized: string) => void;
}

export function UsernamePicker({
  id = "username-picker",
  label = "Username (Unique)",
  value,
  currentUsername,
  takenLocal = [],
  helperText,
  onChange,
  onAvailabilityChange,
}: UsernamePickerProps) {
  const normalized = normalizeUsername(value);
  const currentNorm = currentUsername ? normalizeUsername(currentUsername) : "";

  const localTakenSet = useMemo(() => {
    const s = new Set(takenLocal.map((t) => normalizeUsername(t)).filter(Boolean));
    if (currentNorm) s.delete(currentNorm);
    return s;
  }, [takenLocal, currentNorm]);

  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<{
    available: boolean;
    reason?: string;
    suggestions: string[];
  }>({
    available: true,
    suggestions: [],
  });

  useEffect(() => {
    const fmt = validateUsernameFormat(value);
    if (!fmt.valid) {
      const suggestions = generateUniqueUsernameSuggestions(value || "creator", localTakenSet, 3);
      setStatus({ available: false, reason: fmt.reason, suggestions });
      setChecking(false);
      onAvailabilityChange?.(false, fmt.normalized);
      return;
    }

    if (fmt.normalized === currentNorm) {
      setStatus({
        available: true,
        reason: "Your current username",
        suggestions: [],
      });
      setChecking(false);
      onAvailabilityChange?.(true, fmt.normalized);
      return;
    }

    if (localTakenSet.has(fmt.normalized)) {
      const suggestions = generateUniqueUsernameSuggestions(fmt.normalized, localTakenSet, 3);
      setStatus({
        available: false,
        reason: `@${fmt.normalized} is already taken.`,
        suggestions,
      });
      setChecking(false);
      onAvailabilityChange?.(false, fmt.normalized);
      return;
    }

    let cancelled = false;
    setChecking(true);
    const timer = setTimeout(() => {
      void fetch(
        `/api/v1/username/check?username=${encodeURIComponent(fmt.normalized)}&current=${encodeURIComponent(currentNorm)}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelled) return;
          if (data?.ok) {
            setStatus({
              available: Boolean(data.available),
              reason: data.reason,
              suggestions: Array.isArray(data.suggestions) ? data.suggestions.slice(0, 3) : [],
            });
            onAvailabilityChange?.(Boolean(data.available), fmt.normalized);
          } else {
            const suggestions = generateUniqueUsernameSuggestions(fmt.normalized, localTakenSet, 3);
            setStatus({ available: true, suggestions });
            onAvailabilityChange?.(true, fmt.normalized);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setStatus({
              available: true,
              suggestions: generateUniqueUsernameSuggestions(fmt.normalized, localTakenSet, 3),
            });
            onAvailabilityChange?.(true, fmt.normalized);
          }
        })
        .finally(() => {
          if (!cancelled) setChecking(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, currentNorm, localTakenSet]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[var(--fg-muted)]">
          {label}
        </label>
        <span className="text-[11px] font-medium text-[var(--fg-muted)]">
          degepe.com/bio/{normalized || "username"}
        </span>
      </div>

      <div className="relative">
        <AtSign className="h-4 w-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))}
          placeholder="your-unique-username"
          autoComplete="off"
          className={cn(
            "h-10 w-full rounded-xl border bg-[var(--bg)] pl-9 pr-9 text-sm font-semibold text-[var(--fg)] transition-colors",
            checking
              ? "border-[var(--border)]"
              : status.available
                ? "border-emerald-500/60"
                : "border-rose-500/60"
          )}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2">
          {checking ? (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--fg-muted)]" />
          ) : status.available ? (
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          ) : (
            <XCircle className="h-4 w-4 text-rose-500" />
          )}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span
          className={cn(
            "font-semibold",
            checking
              ? "text-[var(--fg-muted)]"
              : status.available
                ? "text-emerald-600"
                : "text-rose-500"
          )}
        >
          {checking
            ? "Checking live availability..."
            : status.available
              ? status.reason || `✓ @${normalized} is available!`
              : status.reason || "Username unavailable"}
        </span>
        {helperText && <span className="text-[var(--fg-muted)]">{helperText}</span>}
      </div>

      {!checking && !status.available && status.suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--fg-muted)]">
            <Sparkles className="h-3 w-3" style={{ color: "var(--accent)" }} /> Unique suggestions:
          </span>
          {status.suggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => onChange(sug)}
              className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold cursor-pointer hover:opacity-85 transition-opacity"
              style={{ color: "var(--accent)" }}
            >
              @{sug}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
