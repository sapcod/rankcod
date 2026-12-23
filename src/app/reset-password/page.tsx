"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export default function ResetPasswordPage() {
  const [done, setDone] = useState(false);

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Set a new password</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Choose a strong password (minimum 8 characters). Reset tokens are single-use and expire automatically.
          </p>
        </div>

        {done ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Password updated (demo flow).</p>
              <Link href="/login" className="text-[#2563EB] hover:underline mt-1 inline-block">
                Continue to Sign in →
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDone(true);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="rp-new" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                New Password
              </label>
              <input id="rp-new" name="newPassword" type="password" minLength={8} required className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label htmlFor="rp-confirm" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                Confirm Password
              </label>
              <input id="rp-confirm" name="confirmPassword" type="password" minLength={8} required className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm" />
            </div>
            <button
              type="submit"
              className="w-full rounded-full py-2.5 text-sm font-semibold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Reset Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
