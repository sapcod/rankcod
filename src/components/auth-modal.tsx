"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  X,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Lock,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Heart,
  Coffee,
  Check,
  RefreshCw,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { CreatorAvatar } from "@/components/creator-media";
import {
  setLocalAuthSession,
  logoutLocalSession,
  type DemoRole,
  type LocalAuthUser,
} from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { normalizeUsername } from "@/services/username";
import { ROLE_META } from "@/services/ecosystem";
import { isDisposableEmail } from "@/services/trust-safety";
import { flushPendingDbSyncs } from "@/lib/db-sync";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register" | "forgot" | "verify";
type RegisterStep = 1 | 2 | 3;

const COUNTRY_CODES = [
  { code: "+91", label: "IN +91" },
  { code: "+1", label: "US +1" },
  { code: "+44", label: "UK +44" },
  { code: "+971", label: "AE +971" },
  { code: "+61", label: "AU +61" },
  { code: "+65", label: "SG +65" },
  { code: "+49", label: "DE +49" },
  { code: "+33", label: "FR +33" },
  { code: "+81", label: "JP +81" },
];

interface AuthModalContextValue {
  openAuthModal: (mode?: AuthMode, returnTo?: string) => void;
  closeAuthModal: () => void;
  requestLogout: (currentUser?: LocalAuthUser | null) => void;
}

const AuthModalContext = createContext<AuthModalContextValue>({
  openAuthModal: () => {},
  closeAuthModal: () => {},
  requestLogout: () => {},
});

export function useAuthModal() {
  return useContext(AuthModalContext);
}

function getPasswordStrength(pw: string) {
  const checks = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    number: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
  const score = Object.values(checks).filter(Boolean).length;
  let label = "Too short";
  let color = "#94a3b8";
  let barClass = "bg-slate-300 dark:bg-slate-700";
  let note = "Give it a little more muscle.";

  if (pw.length > 0 && score <= 2) {
    label = "Weak";
    color = "#ef4444";
    barClass = "bg-rose-500";
    note = "Easy to guess — mix in uppercase, numbers & a symbol.";
  } else if (score === 3) {
    label = "Fair";
    color = "#f59e0b";
    barClass = "bg-amber-500";
    note = "Getting better — one more tweak makes it rock-solid.";
  } else if (score === 4) {
    label = "Good";
    color = "#0ea5e9";
    barClass = "bg-sky-500";
    note = "Nice and sturdy. Add one last touch for maximum safety.";
  } else if (score === 5) {
    label = "Strong";
    color = "#10b981";
    barClass = "bg-emerald-500";
    note = "Love it — your account is locked tight.";
  }

  return { checks, score, label, color, barClass, note };
}

function getGreetingForNow(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Hey there, night owl";
}

function firstNameOf(name?: string | null): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return "friend";
  return trimmed.split(/\s+/)[0];
}

function pickWelcomeLine(name: string, isNewUser: boolean): { title: string; body: string } {
  const first = firstNameOf(name);
  if (isNewUser) {
    return {
      title: `Welcome home, ${first}!`,
      body: "Honestly, we're really happy you're here. Your corner of Degepe is ready — take a look around, make it yours, and build something people love.",
    };
  }
  return {
    title: `${getGreetingForNow()}, ${first}!`,
    body: "So good to have you back. Everything is right where you left it — grab your seat and let's make today count.",
  };
}

function pickGoodbyeLine(name?: string | null): { title: string; body: string } {
  const first = firstNameOf(name);
  return {
    title: `Heading out already, ${first}?`,
    body: "No rush at all — we'll keep the lights on for you. Come back whenever you're ready; your spot here will always be waiting.",
  };
}

type AvailabilityStatus = "idle" | "checking" | "available" | "taken" | "invalid";

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { platform } = usePlatformStore();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [regStep, setRegStep] = useState<RegisterStep>(1);
  const [returnTo, setReturnTo] = useState<string | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Login fields (supports Email OR Mobile Number)
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Registration Step 1 fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [roleChoice, setRoleChoice] = useState<
    "CREATOR" | "USER" | "BRAND" | "AGENCY"
  >("CREATOR");

  // Live DB availability states
  const [emailAvail, setEmailAvail] = useState<{ status: AvailabilityStatus; msg: string }>({
    status: "idle",
    msg: "",
  });
  const [phoneAvail, setPhoneAvail] = useState<{ status: AvailabilityStatus; msg: string }>({
    status: "idle",
    msg: "",
  });

  // Registration Step 2 (Email OTP)
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Registration Step 3 (Strong Password)
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Welcome & Goodbye emotional human popups
  const [welcomeModal, setWelcomeModal] = useState<{
    user: LocalAuthUser;
    isNewUser: boolean;
    targetHref: string;
  } | null>(null);
  const [goodbyeModal, setGoodbyeModal] = useState<{
    user: LocalAuthUser | null;
    sayingBye: boolean;
  } | null>(null);

  const openerRef = useRef<HTMLElement | null>(null);

  const fullPhone = useMemo(() => {
    const cleanLocal = phoneLocal.replace(/\D/g, "");
    return cleanLocal ? `${countryCode}${cleanLocal}` : "";
  }, [countryCode, phoneLocal]);

  const pwStrength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const resetRegisterWizard = useCallback(() => {
    setRegStep(1);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpToken(null);
    setDevPreviewOtp(null);
    setOtpCooldown(0);
    setPassword("");
    setConfirmPassword("");
    setAgreeTerms(false);
  }, []);

  const openAuthModal = useCallback(
    (nextMode: AuthMode = "login", nextReturnTo?: string) => {
      if (typeof document !== "undefined") {
        openerRef.current = document.activeElement as HTMLElement | null;
      }
      setMode(nextMode);
      if (nextMode === "register") {
        setRegStep(1);
      }
      setReturnTo(nextReturnTo && nextReturnTo.startsWith("/") ? nextReturnTo : undefined);
      setError(null);
      setSuccess(null);
      setOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setOpen(false);
    setError(null);
    setSuccess(null);
    setTimeout(() => openerRef.current?.focus?.(), 40);
  }, []);

  const requestLogout = useCallback((currentUser?: LocalAuthUser | null) => {
    let resolvedUser = currentUser ?? null;
    if (!resolvedUser && typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("crestrank_local_auth_v1");
        if (raw) resolvedUser = JSON.parse(raw) as LocalAuthUser;
      } catch {
        // ignore
      }
    }
    setGoodbyeModal({ user: resolvedUser, sayingBye: false });
  }, []);

  const confirmLogout = useCallback(() => {
    setGoodbyeModal((prev) => (prev ? { ...prev, sayingBye: true } : null));
    logoutLocalSession();
    setTimeout(() => {
      setGoodbyeModal(null);
      router.push("/");
      router.refresh();
    }, 1150);
  }, [router]);

  // Direct deep-links: /?auth=login or /?auth=register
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

  // Modal Escape key & body scroll lock
  useEffect(() => {
    if (!open && !welcomeModal && !goodbyeModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (goodbyeModal && !goodbyeModal.sayingBye) setGoodbyeModal(null);
        else if (welcomeModal) {
          const href = welcomeModal.targetHref;
          setWelcomeModal(null);
          router.push(href);
          router.refresh();
        } else if (open) {
          closeAuthModal();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, welcomeModal, goodbyeModal, closeAuthModal, router]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

  // Live DB availability check for Email ID during Registration Step 1
  useEffect(() => {
    if (!open || mode !== "register" || regStep !== 1) return;
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setEmailAvail({ status: "idle", msg: "" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setEmailAvail({ status: "invalid", msg: "Keep typing a valid email address..." });
      return;
    }
    if (isDisposableEmail(trimmed)) {
      setEmailAvail({
        status: "invalid",
        msg: "Temp emails aren't allowed — please use your real inbox.",
      });
      return;
    }
    setEmailAvail({ status: "checking", msg: "Checking availability..." });
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/auth/check-availability?email=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        const data = (await res.json().catch(() => ({}))) as {
          emailAvailable?: boolean;
          emailMessage?: string;
        };
        if (controller.signal.aborted) return;
        if (data.emailAvailable) {
          setEmailAvail({
            status: "available",
            msg: data.emailMessage || "Nice, this email is available!",
          });
        } else {
          setEmailAvail({
            status: "taken",
            msg: data.emailMessage || "This email is already registered.",
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setEmailAvail({ status: "idle", msg: "" });
        }
      }
    }, 420);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [email, open, mode, regStep]);

  // Live DB availability check for Mobile Number during Registration Step 1
  useEffect(() => {
    if (!open || mode !== "register" || regStep !== 1) return;
    const digits = phoneLocal.replace(/\D/g, "");
    if (!digits) {
      setPhoneAvail({ status: "idle", msg: "" });
      return;
    }
    if (digits.length < 7 || digits.length > 14) {
      setPhoneAvail({ status: "invalid", msg: "Enter your full mobile number." });
      return;
    }
    setPhoneAvail({ status: "checking", msg: "Checking number..." });
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/auth/check-availability?phone=${encodeURIComponent(fullPhone)}`,
          { signal: controller.signal, cache: "no-store" }
        );
        const data = (await res.json().catch(() => ({}))) as {
          phoneAvailable?: boolean;
          phoneMessage?: string;
        };
        if (controller.signal.aborted) return;
        if (data.phoneAvailable) {
          setPhoneAvail({
            status: "available",
            msg: data.phoneMessage || "Great, this number is free to use!",
          });
        } else {
          setPhoneAvail({
            status: "taken",
            msg: data.phoneMessage || "This number is already registered.",
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setPhoneAvail({ status: "idle", msg: "" });
        }
      }
    }, 420);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [phoneLocal, fullPhone, open, mode, regStep]);

  function resolveDashboardForRole(role: DemoRole): string {
    const roleHome = ROLE_META[role]?.dashboardHref ?? "/dashboard";
    if (
      returnTo &&
      (returnTo.startsWith("/checkout") || returnTo.startsWith("/promote"))
    ) {
      return returnTo;
    }
    return roleHome;
  }

  function showWelcomeAndRedirect(signedUser: LocalAuthUser, isNewUser: boolean) {
    const targetHref = resolveDashboardForRole(signedUser.role);
    closeAuthModal();
    setWelcomeModal({ user: signedUser, isNewUser, targetHref });
  }

  function renderProfileAvatarForUser(u: LocalAuthUser, sizePx = 76) {
    const accountSlug = u.email
      ? `acct-${normalizeUsername(u.email.replace("@", "-"))}`
      : "";
    const fallbackSlug =
      u.role === "ADMIN" || u.role === "SUPER_ADMIN"
        ? "admin-profile"
        : u.role === "CREATOR"
          ? "creator-demo"
          : "user-profile";
    const media =
      (accountSlug ? platform.creatorMedia[accountSlug] : undefined) ??
      platform.creatorMedia[fallbackSlug];
    return (
      <CreatorAvatar
        name={u.displayName}
        src={u.avatarUrl || media?.src}
        imageType={u.avatarUrl ? "PHOTO" : media?.imageType ?? "INITIALS"}
        cropZoom={media?.cropZoom}
        cropX={media?.cropX}
        cropY={media?.cropY}
        rotation={media?.rotation}
        sizePx={sizePx}
        roundedClass="rounded-full"
      />
    );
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
      await new Promise((r) => setTimeout(r, 350));
      res = await attempt();
    }

    const rawText = await res.text().catch(() => "");
    let data: {
      ok?: boolean;
      error?: string;
      user?: {
        email: string;
        phone?: string | null;
        displayName: string;
        role: DemoRole;
      };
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
    const idVal = loginIdentifier.trim();
    if (!idVal || !loginPassword) {
      setError("Please enter your email or mobile number along with your password.");
      return;
    }
    setSubmitting(true);
    let result: Awaited<ReturnType<typeof postAuthSession>>;
    try {
      result = await postAuthSession({
        mode: "login",
        identifier: idVal,
        password: loginPassword,
        rememberMe,
      });
    } catch {
      setError("We couldn't reach the server right now. Mind trying once more in a second?");
      setSubmitting(false);
      return;
    }

    const { res: sRes, data } = result;
    if (!sRes.ok || !data.ok || !data.user) {
      setError(
        data.error ||
          (sRes.status >= 500
            ? "Server is waking up — click Sign In one more time."
            : "Hmm, those details didn't match. Want to double-check?")
      );
      setSubmitting(false);
      return;
    }

    const signedUser = setLocalAuthSession({
      email: data.user.email,
      phone: data.user.phone,
      displayName: data.user.displayName,
      role: data.user.role,
    });
    try {
      flushPendingDbSyncs();
    } catch {
      // Never block sign-in if background sync fails
    }
    setSubmitting(false);
    setLoginPassword("");
    showWelcomeAndRedirect(signedUser, false);
  }

  async function sendOtpCode(goToStep2 = false) {
    setError(null);
    setSuccess(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim()) {
      setError("Tell us what we should call you first!");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError("Please enter a valid email address so we can send your code.");
      return;
    }
    if (isDisposableEmail(cleanEmail)) {
      setError("Temporary emails aren't allowed — please use your real inbox.");
      return;
    }
    if (emailAvail.status === "taken") {
      setError("That email is already registered with us. Try signing in instead!");
      return;
    }
    const digits = phoneLocal.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 14) {
      setError("Please enter your mobile number so we can keep your account safe.");
      return;
    }
    if (phoneAvail.status === "taken") {
      setError("That mobile number is already linked to another account.");
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch("/api/v1/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          displayName: name.trim(),
          phone: fullPhone,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
        devPreviewOtp?: string;
        retryAfterSeconds?: number;
      };
      if (!res.ok || !data.ok) {
        if (data.retryAfterSeconds) setOtpCooldown(data.retryAfterSeconds);
        setError(data.error || "Could not send your code right now. Please try again.");
        return;
      }
      setDevPreviewOtp(data.devPreviewOtp || null);
      setOtpDigits(["", "", "", "", "", ""]);
      setOtpToken(null);
      setOtpCooldown(30);
      setSuccess(
        data.message || `We just sent a 6-digit code to ${cleanEmail}.`
      );
      if (goToStep2) {
        setRegStep(2);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 120);
      }
    } catch {
      setError("Couldn't reach the server while sending the code. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  }

  function handleOtpChange(idx: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        next[i] = clean[i] ?? next[i];
      }
      setOtpDigits(next);
      const lastIdx = Math.min(5, clean.length - 1);
      otpInputRefs.current[lastIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[idx] = clean.slice(-1);
    setOtpDigits(next);
    if (clean && idx < 5) {
      otpInputRefs.current[idx + 1]?.focus();
    }
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpInputRefs.current[idx - 1]?.focus();
    }
  }

  async function handleVerifyOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please type all 6 digits from your email.");
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await fetch("/api/v1/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: code,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        verified?: boolean;
        verificationToken?: string;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.verificationToken) {
        setError(data.error || "That code didn't match. Please try again.");
        return;
      }
      setOtpToken(data.verificationToken);
      setSuccess(data.message || "Email confirmed! Just one last step.");
      setRegStep(3);
    } catch {
      setError("Network hiccup while verifying the code. Please try once more.");
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleFinalRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!otpToken) {
      setError("Please confirm your email code first.");
      setRegStep(2);
      return;
    }
    if (pwStrength.score < 3) {
      setError("Let's make that password a bit stronger before we finish.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Oops — those two passwords don't match yet.");
      return;
    }
    if (!agreeTerms) {
      setError("Just tick the checkbox to confirm you're 18+ and cool with our terms.");
      return;
    }

    setSubmitting(true);
    let result: Awaited<ReturnType<typeof postAuthSession>>;
    try {
      result = await postAuthSession({
        mode: "register",
        email: email.trim().toLowerCase(),
        phone: fullPhone,
        password,
        displayName: name.trim(),
        role: roleChoice,
        otpVerificationToken: otpToken,
      });
    } catch {
      setError("Couldn't reach the server while creating your account. Please try again.");
      setSubmitting(false);
      return;
    }

    const { res: sRes, data } = result;
    if (!sRes.ok || !data.ok || !data.user) {
      setError(data.error || "Something got in the way. Please try creating your account again.");
      setSubmitting(false);
      return;
    }

    const signedUser = setLocalAuthSession({
      email: data.user.email,
      phone: data.user.phone,
      displayName: data.user.displayName,
      role: data.user.role,
    });
    try {
      flushPendingDbSyncs();
    } catch {
      // Never block registration if sync fails
    }
    setSubmitting(false);
    resetRegisterWizard();
    showWelcomeAndRedirect(signedUser, true);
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
          "If that email is registered with us, we just sent a single-use reset link to your inbox."
      );
    } catch {
      setError("Network error while sending reset link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const loginLooksLikePhone =
    loginIdentifier.trim().length > 0 &&
    !loginIdentifier.includes("@") &&
    /^[\d+\s()-]+$/.test(loginIdentifier.trim());

  const welcomeCopy = welcomeModal
    ? pickWelcomeLine(welcomeModal.user.displayName, welcomeModal.isNewUser)
    : null;
  const goodbyeCopy = goodbyeModal
    ? pickGoodbyeLine(goodbyeModal.user?.displayName)
    : null;

  return (
    <AuthModalContext.Provider value={{ openAuthModal, closeAuthModal, requestLogout }}>
      {children}

      {/* =========================================================
          AUTH MODAL (LOGIN + 3-STEP REGISTER WIZARD + FORGOT)
         ========================================================= */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Degepe Authentication"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-sm cr-backdrop-in"
          onClick={closeAuthModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-h-[92vh] overflow-y-auto rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] sm:max-w-[520px] cr-modal-pop"
          >
            {/* Subtle top accent bar */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-[28px]"
              style={{ backgroundColor: "var(--accent)" }}
            />

            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close authentication modal"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5 flex flex-col items-center text-center gap-1.5 pt-1">
              <BrandLogo />
              <h2 className="font-display-hero mt-1 text-[1.45rem] sm:text-[1.65rem] text-[var(--fg)] leading-tight">
                {mode === "login"
                  ? "Hey, good to see you"
                  : mode === "register"
                    ? regStep === 1
                      ? "Let's get you in"
                      : regStep === 2
                        ? "Quick inbox check"
                        : "Pick a strong password"
                    : "Forgot your password?"}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] max-w-sm leading-relaxed">
                {mode === "login"
                  ? "Sign in with your email or mobile number and jump right back in."
                  : mode === "register"
                    ? regStep === 1
                      ? "Takes about a minute. Real people only — zero spam."
                      : regStep === 2
                        ? "We sent a 6-digit code so nobody else can pretend to be you."
                        : "Almost there! Choose something only you would remember."
                    : "No stress — drop your email and we'll send you a fresh reset link."}
              </p>
            </div>

            {mode !== "forgot" && (
              <div className="mb-5 grid grid-cols-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setSuccess(null);
                  }}
                  className={cn(
                    "rounded-xl py-2.5 transition-all cursor-pointer",
                    mode === "login" ? "text-white shadow-xs" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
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
                    "rounded-xl py-2.5 transition-all cursor-pointer",
                    mode === "register" ? "text-white shadow-xs" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={mode === "register" ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  Create Account
                </button>
              </div>
            )}

            {/* Step Progress Bar for Registration */}
            {mode === "register" && (
              <div className="mb-5 flex items-center justify-between gap-2 px-1">
                {[
                  { num: 1, label: "Details" },
                  { num: 2, label: "Email OTP" },
                  { num: 3, label: "Security" },
                ].map((s, idx) => {
                  const active = regStep === s.num;
                  const done = regStep > s.num;
                  return (
                    <div key={s.num} className="flex flex-1 items-center gap-2">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold transition-all",
                            done
                              ? "bg-emerald-500 text-white"
                              : active
                                ? "text-white shadow-xs"
                                : "bg-[var(--surface-muted)] text-[var(--fg-muted)] border border-[var(--border)]"
                          )}
                          style={active ? { backgroundColor: "var(--accent)" } : undefined}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : s.num}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-bold hidden sm:inline",
                            active || done ? "text-[var(--fg)]" : "text-[var(--fg-muted)]"
                          )}
                        >
                          {s.label}
                        </span>
                      </div>
                      {idx < 2 && (
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: done ? "100%" : "0%",
                              backgroundColor: "#10b981",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-4 flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            {/* ================= LOGIN FORM (EMAIL OR MOBILE) ================= */}
            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="modal-login-id"
                    className="text-xs font-bold text-[var(--fg-muted)]"
                  >
                    Email or Mobile Number
                  </label>
                  <div className="relative mt-1.5">
                    {loginLooksLikePhone ? (
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--accent)]" />
                    ) : (
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    )}
                    <input
                      id="modal-login-id"
                      name="identifier"
                      type="text"
                      autoComplete="username"
                      required
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="you@example.com or +91 98765 43210"
                      className="h-11.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-3.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-login-password"
                    className="text-xs font-bold text-[var(--fg-muted)]"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-10 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[var(--fg-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-[var(--accent)] rounded"
                    />
                    Keep me signed in
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccess(null);
                      setMode("forgot");
                    }}
                    className="font-bold hover:underline cursor-pointer"
                    style={{ color: "var(--accent)" }}
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-sm hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Checking you in...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* ================= REGISTER STEP 1: DETAILS + LIVE DB CHECK ================= */}
            {mode === "register" && regStep === 1 && (
              <div className="space-y-3.5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    I&apos;m joining as
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                    {(
                      [
                        { id: "CREATOR", label: "Creator" },
                        { id: "BRAND", label: "Business" },
                        { id: "AGENCY", label: "Agency" },
                        { id: "USER", label: "Fan" },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRoleChoice(r.id)}
                        className={cn(
                          "rounded-xl border py-2 font-bold transition-all cursor-pointer",
                          roleChoice === r.id
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)] shadow-2xs"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--fg-muted)]/50"
                        )}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-reg-name" className="text-xs font-bold text-[var(--fg-muted)]">
                    Full Name
                  </label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="What should we call you?"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-3.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-reg-email" className="text-xs font-bold text-[var(--fg-muted)]">
                    Email Address
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setOtpToken(null);
                      }}
                      placeholder="you@example.com"
                      className={cn(
                        "h-11 w-full rounded-xl border bg-[var(--bg)] pl-10 pr-9 text-sm text-[var(--fg)] focus:outline-none focus:ring-2",
                        emailAvail.status === "available"
                          ? "border-emerald-500/70 focus:ring-emerald-500/15"
                          : emailAvail.status === "taken" || emailAvail.status === "invalid"
                            ? "border-rose-500/70 focus:ring-rose-500/15"
                            : "border-[var(--border)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/15"
                      )}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2">
                      {emailAvail.status === "checking" && (
                        <Loader2 className="h-4 w-4 animate-spin text-[var(--fg-muted)]" />
                      )}
                      {emailAvail.status === "available" && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                      {(emailAvail.status === "taken" || emailAvail.status === "invalid") && (
                        <AlertCircle className="h-4 w-4 text-rose-500" />
                      )}
                    </span>
                  </div>
                  {emailAvail.msg && (
                    <p
                      className={cn(
                        "mt-1 text-[11px] font-semibold flex items-center gap-1",
                        emailAvail.status === "available"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : emailAvail.status === "taken" || emailAvail.status === "invalid"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-[var(--fg-muted)]"
                      )}
                    >
                      <span>{emailAvail.msg}</span>
                      {emailAvail.status === "taken" && (
                        <button
                          type="button"
                          onClick={() => {
                            setLoginIdentifier(email.trim());
                            setMode("login");
                            setError(null);
                          }}
                          className="underline font-bold cursor-pointer ml-1"
                        >
                          Sign in
                        </button>
                      )}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="modal-reg-phone" className="text-xs font-bold text-[var(--fg-muted)]">
                    Mobile Number
                  </label>
                  <div className="mt-1 flex gap-2">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-11 w-[94px] shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs font-bold text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="relative flex-1">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                      <input
                        id="modal-reg-phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={phoneLocal}
                        onChange={(e) => setPhoneLocal(e.target.value.replace(/[^\d\s-]/g, ""))}
                        placeholder="98765 43210"
                        className={cn(
                          "h-11 w-full rounded-xl border bg-[var(--bg)] pl-9 pr-9 text-sm text-[var(--fg)] focus:outline-none focus:ring-2",
                          phoneAvail.status === "available"
                            ? "border-emerald-500/70 focus:ring-emerald-500/15"
                            : phoneAvail.status === "taken" || phoneAvail.status === "invalid"
                              ? "border-rose-500/70 focus:ring-rose-500/15"
                              : "border-[var(--border)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/15"
                        )}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2">
                        {phoneAvail.status === "checking" && (
                          <Loader2 className="h-4 w-4 animate-spin text-[var(--fg-muted)]" />
                        )}
                        {phoneAvail.status === "available" && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        )}
                        {(phoneAvail.status === "taken" || phoneAvail.status === "invalid") && (
                          <AlertCircle className="h-4 w-4 text-rose-500" />
                        )}
                      </span>
                    </div>
                  </div>
                  {phoneAvail.msg && (
                    <p
                      className={cn(
                        "mt-1 text-[11px] font-semibold",
                        phoneAvail.status === "available"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : phoneAvail.status === "taken" || phoneAvail.status === "invalid"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-[var(--fg-muted)]"
                      )}
                    >
                      {phoneAvail.msg}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={
                    sendingOtp ||
                    emailAvail.status === "checking" ||
                    phoneAvail.status === "checking" ||
                    emailAvail.status === "taken" ||
                    phoneAvail.status === "taken"
                  }
                  onClick={() => void sendOtpCode(true)}
                  className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-sm hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {sendingOtp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Sending your code...
                    </>
                  ) : (
                    <>
                      Send Email Code <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            )}

            {/* ================= REGISTER STEP 2: EMAIL OTP VERIFICATION ================= */}
            {mode === "register" && regStep === 2 && (
              <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 text-center space-y-1">
                  <p className="text-xs text-[var(--fg-muted)]">
                    Code sent to{" "}
                    <strong className="text-[var(--fg)]">{email.trim().toLowerCase()}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRegStep(1);
                      setError(null);
                      setSuccess(null);
                    }}
                    className="text-[11px] font-bold hover:underline cursor-pointer"
                    style={{ color: "var(--accent)" }}
                  >
                    Wrong email? Change it
                  </button>
                </div>

                {devPreviewOtp && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-center text-xs text-amber-800 dark:text-amber-300">
                    Local test mode code:{" "}
                    <strong className="font-mono text-sm tracking-widest">{devPreviewOtp}</strong>
                  </div>
                )}

                <div className="flex items-center justify-center gap-2 sm:gap-2.5">
                  {otpDigits.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        otpInputRefs.current[i] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      aria-label={`Verification digit ${i + 1}`}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="h-13 w-11 sm:h-14 sm:w-12 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] text-center text-xl font-extrabold text-[var(--fg)] tabular-nums focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 transition-all"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={verifyingOtp || otpDigits.join("").length !== 6}
                  className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-sm hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {verifyingOtp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Checking code...
                    </>
                  ) : (
                    <>
                      Verify &amp; Continue <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between text-xs px-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRegStep(1);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    type="button"
                    disabled={otpCooldown > 0 || sendingOtp}
                    onClick={() => void sendOtpCode(false)}
                    className="inline-flex items-center gap-1.5 font-bold hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ color: "var(--accent)" }}
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5", sendingOtp && "animate-spin")} />
                    {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Send a fresh code"}
                  </button>
                </div>
              </form>
            )}

            {/* ================= REGISTER STEP 3: STRONG PASSWORD + CONFIRM ================= */}
            {mode === "register" && regStep === 3 && (
              <form onSubmit={handleFinalRegisterSubmit} className="space-y-3.5">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span className="truncate">{email.trim().toLowerCase()} verified</span>
                </div>

                <div>
                  <label htmlFor="modal-reg-password" className="text-xs font-bold text-[var(--fg-muted)]">
                    Create Strong Password
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Make it strong & memorable"
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-10 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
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

                  {/* Live Password Strength Meter */}
                  {password.length > 0 && (
                    <div className="mt-2.5 space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[var(--fg-muted)]">Strength</span>
                        <span style={{ color: pwStrength.color }}>{pwStrength.label}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[1, 2, 3, 4, 5].map((bar) => (
                          <div
                            key={bar}
                            className={cn(
                              "h-1.5 rounded-full transition-all duration-300",
                              pwStrength.score >= bar
                                ? pwStrength.barClass
                                : "bg-slate-200 dark:bg-slate-700"
                            )}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)]">{pwStrength.note}</p>
                      <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5 text-[10.5px] font-semibold">
                        {[
                          { ok: pwStrength.checks.length, label: "8+ characters" },
                          { ok: pwStrength.checks.upper, label: "Uppercase (A-Z)" },
                          { ok: pwStrength.checks.lower, label: "Lowercase (a-z)" },
                          { ok: pwStrength.checks.number, label: "Number (0-9)" },
                          { ok: pwStrength.checks.symbol, label: "Symbol (!@#$)" },
                        ].map((req) => (
                          <span
                            key={req.label}
                            className={cn(
                              "inline-flex items-center gap-1",
                              req.ok
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-[var(--fg-muted)]"
                            )}
                          >
                            {req.ok ? (
                              <Check className="h-3 w-3 shrink-0" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40 ml-0.5 mr-0.5" />
                            )}
                            {req.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="modal-reg-confirm" className="text-xs font-bold text-[var(--fg-muted)]">
                    Confirm Password
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                    <input
                      id="modal-reg-confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Type it one more time"
                      className={cn(
                        "h-11 w-full rounded-xl border bg-[var(--bg)] pl-10 pr-10 text-sm text-[var(--fg)] focus:outline-none focus:ring-2",
                        confirmPassword.length === 0
                          ? "border-[var(--border)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/15"
                          : passwordsMatch
                            ? "border-emerald-500/70 focus:ring-emerald-500/15"
                            : "border-rose-500/70 focus:ring-rose-500/15"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && (
                    <p
                      className={cn(
                        "mt-1 text-[11px] font-semibold flex items-center gap-1",
                        passwordsMatch
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {passwordsMatch ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Matches perfectly!
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3.5 w-3.5" /> Doesn&apos;t match yet.
                        </>
                      )}
                    </p>
                  )}
                </div>

                <label className="flex items-start gap-2.5 text-[11px] text-[var(--fg-muted)] cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 accent-[var(--accent)]"
                  />
                  <span>
                    I confirm I&apos;m 18+ and agree to the{" "}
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
                  disabled={submitting || !passwordsMatch || pwStrength.score < 3 || !agreeTerms}
                  className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-sm hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Setting up your home...
                    </>
                  ) : (
                    <>
                      Finish &amp; Join Degepe <Heart className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* ================= FORGOT PASSWORD ================= */}
            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} className="space-y-3.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="h-11.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {submitting ? "Sending Reset Link..." : "Send Reset Link"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccess(null);
                    setMode("login");
                  }}
                  className="w-full text-xs font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  ← Back to Login
                </button>
              </form>
            )}

            <p className="mt-4 text-center text-[10.5px] text-[var(--fg-muted)]">
              Protected by email OTP verification &amp; live anti-spam checks.
            </p>
          </div>
        </div>
      )}

      {/* =========================================================
          HUMAN WELCOME POPUP (AFTER LOGIN / REGISTER)
         ========================================================= */}
      {welcomeModal && welcomeCopy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to Degepe"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm cr-backdrop-in"
        >
          <div className="relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)] cr-modal-pop">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
              style={{ backgroundColor: "var(--accent)" }}
            />

            <div className="relative mx-auto mb-4 w-fit">
              <div
                className="rounded-full p-1 shadow-lg"
                style={{ background: "linear-gradient(135deg, var(--accent), #f59e0b)" }}
              >
                <div className="rounded-full bg-[var(--surface)] p-0.5">
                  {renderProfileAvatarForUser(welcomeModal.user, 80)}
                </div>
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-emerald-500 text-white shadow-sm">
                <Check className="h-4 w-4" />
              </span>
            </div>

            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider",
                ROLE_META[welcomeModal.user.role]?.badgeClass ??
                  "bg-[var(--accent-soft)] text-[var(--accent)]"
              )}
            >
              {ROLE_META[welcomeModal.user.role]?.label ?? welcomeModal.user.role}
            </span>

            <h3 className="font-display-hero mt-3 text-[1.55rem] sm:text-[1.75rem] text-[var(--fg)] leading-tight">
              {welcomeCopy.title}
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-muted)]">
              {welcomeCopy.body}
            </p>

            {/* Basic Profile Details Card */}
            <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 text-left space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--fg-muted)] font-medium">Name</span>
                <span className="font-bold text-[var(--fg)] truncate">
                  {welcomeModal.user.displayName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--fg-muted)] font-medium">Email</span>
                <span className="font-semibold text-[var(--fg)] truncate">
                  {welcomeModal.user.email}
                </span>
              </div>
              {welcomeModal.user.phone && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--fg-muted)] font-medium">Mobile</span>
                  <span className="font-semibold text-[var(--fg)] tabular-nums">
                    {welcomeModal.user.phone}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const href = welcomeModal.targetHref;
                setWelcomeModal(null);
                router.push(href);
                router.refresh();
              }}
              className="mt-5 inline-flex h-11.5 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-sm hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Take me to my dashboard <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          HUMAN GOODBYE POPUP (ON LOGOUT)
         ========================================================= */}
      {goodbyeModal && goodbyeCopy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Before you go"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm cr-backdrop-in"
          onClick={() => {
            if (!goodbyeModal.sayingBye) setGoodbyeModal(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[420px] overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)] cr-modal-pop"
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              {goodbyeModal.sayingBye ? (
                <Heart className="h-8 w-8 text-rose-500 fill-rose-500 animate-pulse" />
              ) : (
                <Coffee className="h-8 w-8" />
              )}
            </div>

            {goodbyeModal.sayingBye ? (
              <>
                <h3 className="font-display-hero text-[1.5rem] text-[var(--fg)] leading-tight">
                  See you soon, {firstNameOf(goodbyeModal.user?.displayName)}!
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-muted)]">
                  Signing you out safely and taking you back home. Take care of yourself out there.
                </p>
              </>
            ) : (
              <>
                <h3 className="font-display-hero text-[1.5rem] text-[var(--fg)] leading-tight">
                  {goodbyeCopy.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--fg-muted)]">
                  {goodbyeCopy.body}
                </p>
                <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => setGoodbyeModal(null)}
                    className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-sm font-bold text-[var(--fg)] hover:opacity-90 cursor-pointer"
                  >
                    Stay a bit longer
                  </button>
                  <button
                    type="button"
                    onClick={confirmLogout}
                    className="h-11 flex-1 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700 cursor-pointer transition-colors"
                  >
                    Sign me out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AuthModalContext.Provider>
  );
}
