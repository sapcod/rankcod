"use client";

import { useState } from "react";
import {
  ShieldAlert,
  Ban,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  HardDrive,
  Gauge,
} from "lucide-react";
import { usePlatformStore } from "@/lib/platform-store";
import {
  DEFAULT_RATE_LIMITS,
  evaluateSpamRisk,
} from "@/services/trust-safety";
import { formatBytes } from "@/services/media";
import { cn } from "@/lib/utils";

export function AdminTrustSafetyTab() {
  const {
    platform,
    resolveSafetyReport,
    addBlockedDomain,
    removeBlockedDomain,
  } = usePlatformStore();

  const [newDomain, setNewDomain] = useState("");
  const [simEmailVerified, setSimEmailVerified] = useState(false);
  const [simDisposable, setSimDisposable] = useState(false);
  const [simDup, setSimDup] = useState(false);
  const [simSuspUrl, setSimSuspUrl] = useState(false);
  const [simSubs24h, setSimSubs24h] = useState(3);

  const openReports = platform.safetyReports.filter((r) => r.status === "OPEN").length;
  const simResult = evaluateSpamRisk({
    accountAgeHours: 6,
    emailVerified: simEmailVerified,
    isDisposableEmail: simDisposable,
    recentSubmissions24h: simSubs24h,
    isDuplicateListing: simDup,
    hasSuspiciousUrl: simSuspUrl,
    priorConfirmedViolations: 0,
  });

  function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!newDomain.trim()) return;
    addBlockedDomain(newDomain);
    setNewDomain("");
  }

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Open Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-500 tabular-nums">{openReports}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Blocked Domains</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--fg)] tabular-nums">
            {platform.blockedDomains.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Rate Limit Rules</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            {DEFAULT_RATE_LIMITS.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Filtered CPC Clicks</p>
          <p className="mt-1 text-2xl font-extrabold text-[#10B981] tabular-nums">
            {platform.cpcCampaigns.reduce((s, c) => s + c.rejectedClicks, 0)}
          </p>
        </div>
      </div>

      {/* User & System Reports Queue */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          Moderation &amp; Abuse Reports
        </h2>
        <div className="divide-y divide-[var(--border)]">
          {platform.safetyReports.map((rep) => (
            <div key={rep.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold">
                    {rep.category}
                  </span>
                  <strong className="text-[var(--fg)]">{rep.targetLabel}</strong>
                  <span className="text-[10px] text-[var(--fg-muted)]">({rep.targetType})</span>
                </div>
                <p className="mt-0.5 text-[var(--fg-muted)]">{rep.details}</p>
              </div>
              {rep.status === "OPEN" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => resolveSafetyReport(rep.id, "RESOLVED")}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 font-semibold text-[#10B981] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveSafetyReport(rep.id, "DISMISSED")}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-semibold text-[var(--fg-muted)] cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Dismiss
                  </button>
                </div>
              ) : (
                <span className="rounded-md bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                  {rep.status}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Domain Blocklist */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
          <Ban className="h-4 w-4 text-rose-500" />
          External URL Domain Blocklist
        </h2>
        <form onSubmit={handleAddDomain} className="flex gap-2">
          <input
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="e.g. suspicious-shortener.xyz"
            className="h-9 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1 rounded-xl px-4 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-3.5 w-3.5" /> Block
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {platform.blockedDomains.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-mono text-[var(--fg)]"
            >
              {d}
              <button
                type="button"
                onClick={() => removeBlockedDomain(d)}
                aria-label={`Remove ${d}`}
                className="text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Anti-Spam Risk Score Tester + Rate Limits Table */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
            <Gauge className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Spam Risk Scoring Simulator
          </h2>
          <div className="space-y-2">
            {[
              { label: "Email Verified", checked: simEmailVerified, set: setSimEmailVerified },
              { label: "Disposable Email Domain", checked: simDisposable, set: setSimDisposable },
              { label: "Duplicate Listing URL", checked: simDup, set: setSimDup },
              { label: "Suspicious / Obfuscated URL", checked: simSuspUrl, set: setSimSuspUrl },
            ].map((item) => (
              <label key={item.label} className="flex items-center justify-between cursor-pointer">
                <span className="text-[var(--fg-muted)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
              </label>
            ))}
            <label className="block pt-1">
              <span className="text-[var(--fg-muted)]">Submissions in 24h ({simSubs24h})</span>
              <input
                type="range"
                min={0}
                max={12}
                value={simSubs24h}
                onChange={(e) => setSimSubs24h(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </label>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-1">
            <p className="font-bold text-[var(--fg)]">
              Score: <span className="tabular-nums">{simResult.score}/100</span> · Level:{" "}
              <span
                className={cn(
                  simResult.level === "CRITICAL"
                    ? "text-rose-500"
                    : simResult.level === "HIGH"
                      ? "text-amber-500"
                      : "text-[#10B981]"
                )}
              >
                {simResult.level}
              </span>
            </p>
            <p className="text-[11px] text-[var(--fg-muted)]">Recommended action: <strong>{simResult.action}</strong></p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 text-xs">
          <h2 className="text-sm font-bold text-[var(--fg)]">Default Rate Limits</h2>
          <div className="divide-y divide-[var(--border)] max-h-60 overflow-y-auto">
            {DEFAULT_RATE_LIMITS.map((rl) => (
              <div key={rl.action} className="flex items-center justify-between py-2">
                <span className="font-medium text-[var(--fg)]">{rl.action}</span>
                <span className="text-[var(--fg-muted)] tabular-nums">
                  {rl.limit} / {rl.windowLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminMediaManagerTab() {
  const { platform, removeMediaRecord } = usePlatformStore();

  const totalOrig = platform.mediaLibrary.reduce((s, m) => s + m.originalBytes, 0);
  const totalOpt = platform.mediaLibrary.reduce((s, m) => s + m.optimizedBytes, 0);
  const totalSavedPct = totalOrig > 0 ? Math.round(((totalOrig - totalOpt) / totalOrig) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Stored Assets</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--fg)] tabular-nums">
            {platform.mediaLibrary.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Original Input Size</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--fg)] tabular-nums">
            {formatBytes(totalOrig)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Optimized WebP Size</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
            {formatBytes(totalOpt)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs text-[var(--fg-muted)]">Total Space Saved</p>
          <p className="mt-1 text-2xl font-extrabold text-[#10B981] tabular-nums">
            {totalSavedPct}%
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
          <HardDrive className="h-4 w-4" style={{ color: "var(--accent)" }} />
          Optimized Media Library (Sharp / WebP)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] text-[var(--fg-muted)]">
              <tr>
                <th className="pb-2 font-semibold">Filename</th>
                <th className="pb-2 font-semibold">Purpose</th>
                <th className="pb-2 font-semibold">Dims</th>
                <th className="pb-2 font-semibold">Before</th>
                <th className="pb-2 font-semibold">After</th>
                <th className="pb-2 font-semibold">Saved</th>
                <th className="pb-2 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {platform.mediaLibrary.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 font-mono text-[11px] text-[var(--fg)]">{m.filename}</td>
                  <td className="py-2.5 text-[var(--fg-muted)]">{m.purpose}</td>
                  <td className="py-2.5 tabular-nums text-[var(--fg-muted)]">{m.width}×{m.height}</td>
                  <td className="py-2.5 tabular-nums text-[var(--fg-muted)]">{formatBytes(m.originalBytes)}</td>
                  <td className="py-2.5 tabular-nums font-semibold text-[var(--fg)]">{formatBytes(m.optimizedBytes)}</td>
                  <td className="py-2.5 tabular-nums font-bold text-[#10B981]">-{m.savedPercent}%</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => removeMediaRecord(m.id)}
                      className="rounded-lg p-1 text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                      aria-label={`Remove ${m.filename}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
