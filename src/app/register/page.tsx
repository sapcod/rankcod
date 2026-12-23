"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Globe2,
  ArrowRight,
  ArrowLeft,
  Check,
} from "lucide-react";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { cn } from "@/lib/utils";

const GOALS = [
  "Discover creators",
  "Vote free daily",
  "Promote my profile",
  "Manage multiple accounts",
];

function passwordScore(pw: string): number {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    displayName: "",
    email: "",
    countryCode: "IN",
    password: "",
    confirmPassword: "",
    goals: ["Discover creators", "Vote free daily"] as string[],
    ageConfirmed: false,
    acceptTerms: false,
    marketingOptIn: false,
  });

  const strength = passwordScore(form.password);
  const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = [
    "bg-slate-300",
    "bg-rose-500",
    "bg-amber-500",
    "bg-blue-500",
    "bg-[#10B981]",
  ];

  function toggleGoal(goal: string) {
    setForm((prev) => ({
      ...prev,
      goals: prev.goals.includes(goal)
        ? prev.goals.filter((g) => g !== goal)
        : [...prev.goals, goal],
    }));
  }

  function handleNext() {
    setError(null);
    if (step === 1) {
      if (form.displayName.trim().length < 2) {
        setError("Please enter your full name (at least 2 characters).");
        return;
      }
      if (!form.email.includes("@")) {
        setError("Please enter a valid email address.");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (form.password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setStep(3);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.ageConfirmed || !form.acceptTerms) {
      setError("Please confirm you are 18+ and accept the Terms & Privacy Policy.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.displayName,
          email: form.email,
          password: form.password,
          countryCode: form.countryCode.toUpperCase(),
          acceptTerms: form.acceptTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell>
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg)]/50 p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            Step {step} of 3 · Create Account
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            {step === 1 && "Tell Us About You"}
            {step === 2 && "Secure Your Account"}
            {step === 3 && "Almost Done!"}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            {step === 1 && "Set up your identity to vote, follow, or promote profiles."}
            {step === 2 && "Choose a strong password to keep your account safe."}
            {step === 3 && "Pick your goals and confirm terms to launch your panel."}
          </p>
        </div>

        {/* Clean Progress Steps */}
        <div className="flex items-center justify-center gap-2">
          {([1, 2, 3] as const).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  s < step
                    ? "bg-[#10B981] text-white"
                    : s === step
                      ? "text-white"
                      : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                )}
                style={s === step ? { backgroundColor: "var(--accent)" } : undefined}
              >
                {s < step ? <Check className="h-3.5 w-3.5" /> : s}
              </span>
              {s < 3 && (
                <span
                  className={cn(
                    "h-0.5 w-10 rounded-full",
                    s < step ? "bg-[#10B981]" : "bg-[var(--border)]"
                  )}
                />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {step === 1 && (
            <>
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <input
                    id="reg-name"
                    name="displayName"
                    type="text"
                    required
                    placeholder="Alex Morgan"
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@domain.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-country" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
                  Country
                </label>
                <div className="relative">
                  <Globe2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <select
                    id="reg-country"
                    name="countryCode"
                    value={form.countryCode}
                    onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                  >
                    <option value="IN">India (IN)</option>
                    <option value="US">United States (US)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="AU">Australia (AU)</option>
                    <option value="DE">Germany (DE)</option>
                    <option value="SG">Singapore (SG)</option>
                    <option value="AE">UAE (AE)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white cursor-pointer hover:opacity-95"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <label htmlFor="reg-pw" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
                  Create Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <input
                    id="reg-pw"
                    name="password"
                    type={showPw ? "text" : "password"}
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-11 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] cursor-pointer"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2 px-1">
                  <div className="grid flex-1 grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 rounded-full transition-colors",
                          i <= strength ? strengthColors[strength] : "bg-[var(--border)]"
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                    {strengthLabels[strength]}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="reg-pw2" className="block text-xs font-semibold text-[var(--fg)] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <input
                    id="reg-pw2"
                    name="confirmPassword"
                    type={showPw ? "text" : "password"}
                    required
                    minLength={8}
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold text-white cursor-pointer hover:opacity-95"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Continue <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <p className="text-xs font-semibold text-[var(--fg)] mb-2">What brings you here? (Optional)</p>
                <div className="grid grid-cols-2 gap-2">
                  {GOALS.map((goal) => {
                    const selected = form.goals.includes(goal);
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => toggleGoal(goal)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer",
                          selected
                            ? "border-[var(--accent)] text-[var(--fg)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                        )}
                        style={selected ? { backgroundColor: "var(--accent-soft)" } : undefined}
                      >
                        {selected ? "✓ " : ""}{goal}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs text-[var(--fg-muted)]">
                <label htmlFor="reg-age" className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    id="reg-age"
                    type="checkbox"
                    required
                    checked={form.ageConfirmed}
                    onChange={(e) => setForm({ ...form, ageConfirmed: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>I confirm that I am at least 18 years old.</span>
                </label>

                <label htmlFor="reg-terms" className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    id="reg-terms"
                    type="checkbox"
                    required
                    checked={form.acceptTerms}
                    onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    I accept the{" "}
                    <Link href="/terms" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>
                      Privacy Policy
                    </Link>.
                  </span>
                </label>

                <label htmlFor="reg-mkt" className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    id="reg-mkt"
                    type="checkbox"
                    checked={form.marketingOptIn}
                    onChange={(e) => setForm({ ...form, marketingOptIn: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Send optional weekly creator digest (unsubscribe anytime).</span>
                </label>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-1 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--fg)] cursor-pointer hover:bg-[var(--surface-muted)]"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold text-white cursor-pointer hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {loading ? "Creating..." : "Create Account"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </form>

        <p className="text-center text-xs text-[var(--fg-muted)]">
          Already have an account?{" "}
          <Link href="/login" className="font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Sign In
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
