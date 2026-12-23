"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { usePathname } from "next/navigation";
import { useLocalAuth, type DemoRole } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

interface AuthGuardProps {
  allowedRoles?: DemoRole[];
  children: React.ReactNode;
}

export function AuthGuard({ allowedRoles, children }: AuthGuardProps) {
  const pathname = usePathname();
  const { user, ready } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  const authorized = Boolean(
    user &&
      (!allowedRoles ||
        user.role === "SUPER_ADMIN" ||
        allowedRoles.includes(user.role))
  );

  useEffect(() => {
    if (ready && !user) {
      openAuthModal("login", pathname || "/dashboard");
    }
  }, [ready, user, pathname, openAuthModal]);

  if (!ready || !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)]" style={{ color: "var(--accent)" }}>
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[var(--fg)]">Sign In Required</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Please sign in using the popup window to access this panel.
        </p>
        <div className="flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => openAuthModal("login", pathname || "/dashboard")}
            className="rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Open Login Popup
          </button>
          <Link
            href="/"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)]"
          >
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-3">
        <Lock className="mx-auto h-8 w-8 text-rose-500" />
        <h1 className="text-xl font-bold text-[var(--fg)]">Admin Access Required</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Your current account ({user.role}) does not have permission to view this console.
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Link
            href="/dashboard"
            className="rounded-xl border border-[var(--border)] px-5 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            My Panel
          </Link>
          <button
            type="button"
            onClick={() => openAuthModal("login", pathname || "/admin")}
            className="rounded-xl px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Switch Account
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
