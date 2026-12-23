"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reset your password</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Enter your account email. To protect privacy, we always show the same generic confirmation whether or not an account exists.
          </p>
        </div>

        {submitted ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-[var(--fg)] flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
            <p>
              If an account matches <strong>{email}</strong>, a single-use expiring password reset link will be sent when live email delivery is connected.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="fp-email" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                Email Address
              </label>
              <input
                id="fp-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm"
                placeholder="you@domain.com"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full py-2.5 text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Send Reset Link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
