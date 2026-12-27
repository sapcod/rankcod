"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Lock } from "lucide-react";

function ResetPasswordContent() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const email = sp.get("email") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const missingParams = !token || !email;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          token,
          newPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not reset password. Your link may have expired.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error while resetting password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">Set a new password</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">
            Choose a strong password (minimum 8 characters). Reset tokens are single-use and expire after 60 minutes.
          </p>
        </div>

        {missingParams ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>This password reset link is incomplete or missing its security token.</p>
            </div>
            <Link
              href="/forgot-password"
              className="inline-block font-bold underline"
              style={{ color: "var(--accent)" }}
            >
              Request a new reset link →
            </Link>
          </div>
        ) : done ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="font-bold text-[var(--fg)]">Password updated successfully!</p>
              <p className="text-[var(--fg-muted)]">
                You can now sign in with <strong>{email}</strong> and your new password.
              </p>
              <Link
                href="/login"
                className="inline-block pt-1 font-bold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Continue to Sign in →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg-muted)]">
              Account: <strong className="text-[var(--fg)]">{email}</strong>
            </div>

            <div>
              <label
                htmlFor="rp-new"
                className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                <input
                  id="rp-new"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  placeholder="Minimum 8 characters"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="rp-confirm"
                className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                <input
                  id="rp-confirm"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  placeholder="Re-enter your new password"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Updating Password..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[var(--fg-muted)]">
          Loading reset form...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
