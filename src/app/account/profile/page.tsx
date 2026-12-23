"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Lock,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { ImageUploadWidget } from "@/components/image-upload-widget";
import { useLocalAuth } from "@/lib/client-auth";
import { ROLE_META } from "@/services/ecosystem";

export default function AccountProfilePage() {
  return (
    <AuthGuard allowedRoles={["ADMIN", "CREATOR", "USER"]}>
      <ProfileContent />
    </AuthGuard>
  );
}

function ProfileContent() {
  const { user } = useLocalAuth();
  const profileSlug =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "admin-profile"
      : user?.role === "CREATOR"
        ? "creator-demo"
        : "user-profile";

  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [headline, setHeadline] = useState("Creator & Digital Brand");
  const [country, setCountry] = useState("IN");
  const [currency, setCurrency] = useState("USD");
  const [infoSaved, setInfoSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwStatus, setPwStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const backHref = user ? ROLE_META[user.role]?.dashboardHref ?? "/dashboard" : "/dashboard";

  function handleSaveBasicInfo(e: React.FormEvent) {
    e.preventDefault();
    if (typeof window !== "undefined" && user) {
      try {
        const updated = { ...user, displayName: displayName.trim() || user.displayName };
        window.localStorage.setItem("crestrank_local_auth_v1", JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
      } catch {
        // ignore storage errors
      }
    }
    setInfoSaved(true);
    setTimeout(() => setInfoSaved(false), 2600);
  }

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwStatus(null);
    if (newPassword.length < 8) {
      setPwStatus({ ok: false, msg: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwStatus({ ok: false, msg: "New password and confirmation do not match." });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwStatus({
      ok: true,
      msg: "Password updated for this session (connect PostgreSQL Auth.js in production).",
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {user ? ROLE_META[user.role]?.label ?? "Dashboard" : "Dashboard"}
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Profile &amp; Account Settings
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Signed in as <strong className="text-[var(--fg)]">{user?.email}</strong> · Role:{" "}
            <span className="font-semibold" style={{ color: "var(--accent)" }}>
              {user?.role}
            </span>
          </p>
        </div>

        <Link
          href="/account/security"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
        >
          <ShieldCheck className="h-4 w-4 text-[#10B981]" /> Two-Factor &amp; Sessions
        </Link>
      </div>

      {/* 1. Profile Image Uploader (Sharp WebP Pipeline) */}
      <ImageUploadWidget
        slug={profileSlug}
        displayName={displayName || user?.displayName || "User"}
        initials={(displayName || user?.displayName || "CR").slice(0, 2).toUpperCase()}
        accentColor="from-blue-600 to-indigo-600"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 2. Basic Information */}
        <form
          onSubmit={handleSaveBasicInfo}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
            <User className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Basic Information
          </h2>

          {infoSaved && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-[#10B981]">
              <CheckCircle2 className="h-4 w-4" /> Profile information updated.
            </div>
          )}

          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              Display Name
            </label>
            <input
              id="prof-name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
          </div>

          <div>
            <label htmlFor="prof-headline" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              Headline / Role Bio
            </label>
            <input
              id="prof-headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-country" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
                Country
              </label>
              <input
                id="prof-country"
                maxLength={2}
                value={country}
                onChange={(e) => setCountry(e.target.value.toUpperCase())}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm uppercase text-[var(--fg)]"
              />
            </div>
            <div>
              <label htmlFor="prof-curr" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
                Preferred Currency
              </label>
              <select
                id="prof-curr"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-xl text-sm font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Save Basic Info
          </button>
        </form>

        {/* 3. Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--fg)] flex items-center gap-2">
              <Lock className="h-4 w-4" style={{ color: "var(--accent)" }} />
              Change Password
            </h2>
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPw ? "Hide" : "Show"}
            </button>
          </div>

          {pwStatus && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                pwStatus.ok
                  ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-500"
              }`}
            >
              {pwStatus.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              {pwStatus.msg}
            </div>
          )}

          <div>
            <label htmlFor="pw-cur" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              Current Password
            </label>
            <input
              id="pw-cur"
              autoComplete="current-password"
              type={showPw ? "text" : "password"}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
          </div>

          <div>
            <label htmlFor="pw-new" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              New Password (min 8 characters)
            </label>
            <input
              id="pw-new"
              autoComplete="new-password"
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
          </div>

          <div>
            <label htmlFor="pw-conf" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1">
              Confirm New Password
            </label>
            <input
              id="pw-conf"
              autoComplete="new-password"
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#0B1221] dark:bg-white dark:text-[#0B1221] text-sm font-bold text-white cursor-pointer hover:opacity-90"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
