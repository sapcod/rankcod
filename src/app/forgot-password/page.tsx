"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowLeft, Loader2, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send password reset email right now.");
        return;
      }
      setSuccessMsg(
        data.message ||
          `If an account matches ${email}, a single-use expiring password reset link has been sent.`
      );
    } catch {
      setError("Network error while sending reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 shadow-sm">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">Reset your password</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">
            Enter your registered email address and we&apos;ll send you a secure, single-use link to set a new password.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-[var(--fg)] flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-medium leading-relaxed">{successMsg}</p>
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg(null);
                  setEmail("");
                }}
                className="text-[11px] font-bold underline cursor-pointer"
                style={{ color: "var(--accent)" }}
              >
                Send to another email
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="fp-email"
                className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                <input
                  id="fp-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  placeholder="you@domain.com"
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
              {loading ? "Sending Reset Link..." : "Send Reset Link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
