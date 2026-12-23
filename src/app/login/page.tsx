"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { DEMO_ACCOUNTS, loginWithDemoCredentials } from "@/lib/client-auth";
import { AuthSplitShell } from "@/components/auth-split-shell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // 1. Check local test accounts (Admin, Creator, User)
    const demo = loginWithDemoCredentials(email, password);
    if (demo.ok) {
      router.push(demo.redirectTo);
      router.refresh();
      return;
    }

    // 2. Fallback to live PostgreSQL API when configured
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password.");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  function fillAccount(acc: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(acc.email);
    setPassword(acc.password);
    setError(null);
  }

  return (
    <AuthSplitShell>
      <div className="space-y-5">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg)]/50 p-6 sm:p-7 space-y-5">
        <div className="text-center space-y-2">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            Secure Sign In
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Welcome Back
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Sign in with your email ID and password to access your panel.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
              Email Address (User ID)
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                id="login-email"
                name="email"
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--fg)]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-11 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="text-center text-xs text-[var(--fg-muted)]">
          Don&apos;t have an account yet?{" "}
          <Link href="/register" className="font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Create Account
          </Link>
        </p>
      </div>

      {/* Testing Credentials Card (Click to auto-fill) */}
      <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg)]">
            Test Login Accounts
          </p>
          <span className="text-[10px] text-[var(--fg-muted)]">Remove before live launch</span>
        </div>

        <div className="space-y-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <div
              key={acc.role}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-[var(--fg)]">{acc.label}</p>
                <p className="truncate font-mono text-[11px] text-[var(--fg-muted)]">
                  {acc.email} / {acc.password}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fillAccount(acc)}
                className="shrink-0 rounded-full border border-[var(--border)] px-3 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                Use
              </button>
            </div>
          ))}
        </div>
      </div>
      </div>
    </AuthSplitShell>
  );
}
