"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { useAuthModal } from "@/components/auth-modal";

export default function LoginRedirectPage() {
  const router = useRouter();
  const { openAuthModal } = useAuthModal();

  useEffect(() => {
    router.replace("/?auth=login");
  }, [router]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
      >
        <Lock className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-[var(--fg)]">Opening Secure Login…</h1>
      <p className="text-xs text-[var(--fg-muted)] flex items-center gap-2">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Redirecting you to the sign-in window
      </p>
      <button
        type="button"
        onClick={() => openAuthModal("login", "/dashboard")}
        className="rounded-xl px-5 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
        style={{ backgroundColor: "var(--accent)" }}
      >
        Open Login Now
      </button>
    </div>
  );
}
