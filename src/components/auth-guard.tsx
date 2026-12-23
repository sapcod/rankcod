"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useLocalAuth, type DemoRole } from "@/lib/client-auth";

interface AuthGuardProps {
  allowedRoles?: DemoRole[];
  children: React.ReactNode;
}

export function AuthGuard({ allowedRoles, children }: AuthGuardProps) {
  const router = useRouter();
  const { user, ready } = useLocalAuth();

  const authorized = Boolean(
    user && (!allowedRoles || allowedRoles.includes(user.role))
  );

  useEffect(() => {
    if (ready && !user) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-3">
        <Lock className="mx-auto h-8 w-8 text-[var(--fg-muted)]" />
        <h1 className="text-xl font-bold text-[var(--fg)]">Login Required</h1>
        <p className="text-sm text-[var(--fg-muted)]">Redirecting you to the Sign In page…</p>
        <Link
          href="/login"
          className="inline-block rounded-full px-5 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Go to Login
        </Link>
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
            className="rounded-full border border-[var(--border)] px-5 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            My Panel
          </Link>
          <Link
            href="/login"
            className="rounded-full px-5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Switch Account
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
