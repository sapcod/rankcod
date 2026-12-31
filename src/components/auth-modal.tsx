"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  X,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  setLocalAuthSession,
  type DemoRole,
} from "@/lib/client-auth";
import { ROLE_META } from "@/services/ecosystem";
import { isDisposableEmail } from "@/services/trust-safety";
import { flushPendingDbSyncs } from "@/lib/db-sync";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register" | "forgot" | "verify";

interface AuthModalContextValue {
  openAuthModal: (mode?: AuthMode, returnTo?: string) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue>({
  openAuthModal: () => {},
  closeAuthModal: () => {},
});

export function useAuthModal() {
  return useContext(AuthModalContext);
}

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [returnTo, setReturnTo] = useState<string | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [roleChoice, setRoleChoice] = useState<
    "CREATOR" | "USER" | "BRAND" | "AGENCY" | "ADVERTISER"
  >("CREATOR");

  const openerRef = useRef<HTMLElement | null>(null);

  const openAuthModal = useCallback((nextMode: AuthMode = "login", nextReturnTo?: string) => {
    if (typeof document !== "undefined") {
      openerRef.current = document.activeElement as HTMLElement | null;
    }
    setMode(nextMode);
    setReturnTo(nextReturnTo && nextReturnTo.startsWith("/") ? nextReturnTo : undefined);
    setError(null);
    setSuccess(null);
    setOpen(true);
  }, []);

  // Support reliable direct deep links like /?auth=login or /?auth=register (no race condition!)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      const authParam = params.get("auth");
      if (authParam === "login" || authParam === "register" || authParam === "forgot") {
        const next = params.get("next") || undefined;
        openAuthModal(authParam, next);
        params.delete("auth");
        params.delete("next");
        const cleanQuery = params.toString();
        const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", cleanUrl);
      }
    } catch {
      // ignore URL errors
    }
  }, [openAuthModal]);

  const closeAuthModal = useCallback(() => {
    setOpen(false);
    setError(null);
    setSuccess(null);
    setTimeout(() => openerRef.current?.focus?.(), 40);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closeAuthModal]);

  function finishRedirect(role: DemoRole) {
    closeAuthModal();
    const roleHome = ROLE_META[role]?.dashboardHref ?? "/dashboard";
    const isProtectedPanelReturn =
      !returnTo ||
      returnTo.startsWith("/admin") ||
      returnTo.startsWith("/dashboard") ||
      returnTo.startsWith("/staff") ||
      returnTo.startsWith("/brand") ||
      returnTo.startsWith("/business") ||
      returnTo.startsWith("/agency") ||
      returnTo.startsWith("/advertiser") ||
      returnTo.startsWith("/login") ||
      returnTo.startsWith("/register");

    const target =
      !isProtectedPanelReturn &&
      returnTo &&
      returnTo.startsWith("/") &&
      !returnTo.startsWith("//")
        ? returnTo
        : roleHome;

    router.push(target);
    router.refresh();
  }

  async function postAuthSession(payload: Record<string, unknown>) {
    const attempt = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12_000);
      try {
        return await fetch("/api/v1/auth/session", {
          method: "POST",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } finally {
        clearTimeout(timeout);
      }
    };

    let res: Response;
    try {
      res = await attempt();
      if (res.status >= 500) {
        await new Promise((r) => setTimeout(r, 350));
        res = await attempt();
      }
    } catch {
      // Retry once for transient cold-start connection resets or timeouts
      await new Promise((r) => setTimeout(r, 350));
      res = await attempt();
    }

    const rawText = await res.text().catch(() => "");
    let data: {
      ok?: boolean;
      error?: string;
      user?: { email: string; displayName: string; role: DemoRole };
    } = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        data = {};
      }
    }
    return { res, data };
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setSubmitting(true);
    let result: Awaited<ReturnType<typeof postAuthSession>>;
    try {
      result = await postAuthSession({
        mode: "login",
        email: cleanEmail,
        password,
        rememberMe,
      });
    } catch {
      setError("Could not reach the server while signing in. Please try again in a moment.");
      setSubmitting(false);
      return;
    }

    const { res: sRes, data } = result;
    if (!sRes.ok || !data.ok || !data.user) {
      if (sRes.status >= 500 && !data.error) {
        setError("Server is warming up. Please click Sign In again.");
      } else {
        setError(data.error || "Invalid email or password. Check credentials and try again.");
      }
      setSubmitting(false);
      return;
    }

    setLocalAuthSession({
      email: data.user.email,
      displayName: data.user.displayName,
      role: data.user.role,
    });
    try {
      flushPendingDbSyncs();
    } catch {
      // Never block sign-in if background sync fails
    }
    setSubmitting(false);
    finishRedirect(data.user.role);
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!agreeTerms) {
      setError("Please confirm you are 18+ and accept the Terms & Privacy Policy.");
      return;
    }
    if (isDisposableEmail(email)) {
      setError("Disposable email providers are restricted. Please use a valid permanent email.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setSubmitting(true);
    let result: Awaited<ReturnType<typeof postAuthSession>>;
    try {
      result = await postAuthSession({
        mode: "register",
        email: email.trim(),
        password,
        displayName: name.trim() || email.trim().split("@")[0],
        role: roleChoice,
      });
    } catch {
      setError("Could not reach the server while creating your account. Please try again in a moment.");
      setSubmitting(false);
      return;
    }

    const { res: sRes, data } = result;
    if (!sRes.ok || !data.ok || !data.user) {
      setError(
        data.error ||
          (sRes.status === 409
            ? "This email is already registered. Please sign in or use Forgot Password."
            : sRes.status >= 500
              ? "Server is warming up. Please try again in a moment."
              : "Could not create account. Please try again.")
      );
      setSubmitting(false);
      return;
    }

    setLocalAuthSession({
      email: data.user.email,
      displayName: data.user.displayName,
      role: data.user.role,
    });
    try {
      flushPendingDbSyncs();
    } catch {
      // Never block registration if background sync fails
    }
    setSubmitting(false);
    setMode("verify");
    setSuccess(`Account created for ${data.user.email}! You can now sign in anytime with your email and password.`);
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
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
      setSuccess(
        data.message ||
          "If an account exists for that email, a single-use password reset link has been sent."
      );
    } catch {
      setError("Network error while sending reset link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthModalContext.Provider value={{ openAuthModal, closeAuthModal }}>
      {children}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Degepe Authentication"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={closeAuthModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "relative w-full max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 shadow-2xl transition-all",
              mode === "register" ? "sm:max-w-[520px]" : "sm:max-w-[500px]"
            )}
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close authentication modal"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 flex flex-col items-center text-center gap-2">
              <BrandLogo />
              <h2 className="mt-1 text-xl font-bold text-[var(--fg)]">
                {mode === "login"
                  ? "Welcome Back"
                  : mode === "register"
                    ? "Create Your Free Account"
                    : mode === "forgot"
                      ? "Reset Your Password"
                      : "Verify Your Email"}
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                {mode === "login"
                  ? "Sign in to vote, follow creators, manage your Bio Page, or access plans."
                  : mode === "register"
                    ? "Join free — equal organic discovery for every creator."
                    : mode === "forgot"
                      ? "Enter your account email to receive a secure single-use reset link."
                      : "Complete verification to unlock voting and creator submissions."}
              </p>
            </div>

            {mode !== "verify" && (
              <div className="mb-5 grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setSuccess(null);
                  }}
                  className={cn(
                    "rounded-lg py-2 transition-colors cursor-pointer",
                    mode === "login" ? "text-white" : "text-[var(--fg-muted)]"
                  )}
                  style={mode === "login" ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                    setSuccess(null);
                  }}
                  className={cn(
                    "rounded-lg py-2 transition-colors cursor-pointer",
                    mode === "register" ? "text-white" : "text-[var(--fg-muted)]"
                  )}
                  style={mode === "register" ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  Register
                </button>
              </div>
            )}

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-[#10B981]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="modal-login-email" className="text-xs font-semibold text-[var(--fg-muted)]">
                    Email
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-login-password" className="text-xs font-semibold text-[var(--fg-muted)]">
                    Password
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-10 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-1.5 text-[var(--fg-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-[var(--accent)]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="font-semibold hover:underline cursor-pointer"
                    style={{ color: "var(--accent)" }}
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-xl text-sm font-bold text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {submitting ? "Signing In..." : "Sign In"}
                </button>
              </form>
            )}

            {mode === "register" && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      { id: "CREATOR", label: "Creator" },
                      { id: "BRAND", label: "Business (Brand & Ads)" },
                      { id: "AGENCY", label: "Agency" },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRoleChoice(r.id)}
                      className={cn(
                        "rounded-xl border py-2 font-semibold cursor-pointer",
                        roleChoice === r.id
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="modal-reg-name" className="text-xs font-semibold text-[var(--fg-muted)]">
                    Display Name
                  </label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-name"
                      name="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-reg-email" className="text-xs font-semibold text-[var(--fg-muted)]">
                    Email
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-reg-password" className="text-xs font-semibold text-[var(--fg-muted)]">
                    Password (min 8 chars)
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-10 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2 text-[11px] text-[var(--fg-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 accent-[var(--accent)]"
                  />
                  <span>
                    I confirm I am 18+ and agree to the{" "}
                    <Link href="/terms" onClick={closeAuthModal} className="underline text-[var(--fg)]">
                      Terms
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" onClick={closeAuthModal} className="underline text-[var(--fg)]">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-xl text-sm font-bold text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {submitting ? "Creating Account..." : "Create Free Account"}
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} className="space-y-3.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-xl text-sm font-bold text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {submitting ? "Sending Reset Link..." : "Send Reset Link"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="w-full text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  ← Back to Login
                </button>
              </form>
            )}

            {mode === "verify" && (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-[#10B981]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <p className="text-xs text-[var(--fg-muted)]">
                  Your account has been created in local preview mode. In production, a single-use verification link is required before voting or submitting profiles.
                </p>
                <button
                  type="button"
                  onClick={() => finishRedirect(roleChoice)}
                  className="h-11 w-full rounded-xl text-sm font-bold text-white cursor-pointer"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Continue to Dashboard
                </button>
              </div>
            )}

            <p className="mt-4 text-center text-[10px] text-[var(--fg-muted)]">
              Protected by layered anti-spam, email verification &amp; rate limiting.
            </p>
          </div>
        </div>
      )}
    </AuthModalContext.Provider>
  );
}
