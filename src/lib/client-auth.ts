"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import { DEMO_ACCOUNTS } from "@/config/demo-accounts";
import type { PlatformRole } from "@/services/ecosystem";

export type DemoRole = PlatformRole;
export { DEMO_ACCOUNTS };

export interface LocalAuthUser {
  email: string;
  phone?: string;
  displayName: string;
  role: DemoRole;
  avatarUrl?: string;
  availableRoles?: DemoRole[];
  loggedInAt: string;
}

const SESSION_KEY = "crestrank_local_auth_v1";
const PROFILES_KEY = "degepe_account_profiles_v1";

export interface AccountProfilePrefs {
  displayName?: string;
  username?: string;
  headline?: string;
  country?: string;
  currency?: string;
  bio?: string;
  website?: string;
  twoFactorEnabled?: boolean;
  passwordOverride?: string;
  passwordUpdatedAt?: string;
  updatedAt?: string;
}

export function readAccountProfilePrefs(email?: string | null): AccountProfilePrefs {
  if (typeof window === "undefined" || !email) return {};
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as Record<string, AccountProfilePrefs>;
    return all[email.trim().toLowerCase()] ?? {};
  } catch {
    return {};
  }
}

export function saveAccountProfilePrefs(email: string, patch: AccountProfilePrefs): AccountProfilePrefs {
  if (typeof window === "undefined" || !email) return patch;
  const key = email.trim().toLowerCase();
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, AccountProfilePrefs>) : {};
    const merged: AccountProfilePrefs = {
      ...(all[key] ?? {}),
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    all[key] = merged;
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify(all));
    scheduleDbSync(PROFILES_KEY, all);

    // Sync active session displayName if it matches
    const session = readSession();
    if (session && session.email.toLowerCase() === key && patch.displayName) {
      window.localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ ...session, displayName: patch.displayName })
      );
    }
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
    return merged;
  } catch {
    return patch;
  }
}

function readSession(): LocalAuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalAuthUser;
  } catch {
    return null;
  }
}

const PRIVILEGED_ROLES: DemoRole[] = ["SUPER_ADMIN", "ADMIN", "STAFF"];
const SELF_SERVICE_WORKSPACE_ROLES: DemoRole[] = ["USER", "CREATOR", "BRAND", "AGENCY", "ADVERTISER"];

export function setLocalAuthSession(input: {
  email: string;
  phone?: string | null;
  displayName: string;
  role: DemoRole;
  avatarUrl?: string | null;
}): LocalAuthUser {
  const normalized = input.email.trim().toLowerCase();
  const prefs = readAccountProfilePrefs(normalized);
  const availableRoles: DemoRole[] = [input.role];

  const user: LocalAuthUser = {
    email: normalized,
    ...(input.phone ? { phone: input.phone } : {}),
    displayName: prefs.displayName || input.displayName || normalized.split("@")[0],
    role: input.role,
    ...(input.avatarUrl ? { avatarUrl: input.avatarUrl } : {}),
    availableRoles,
    loggedInAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
  } catch {
    // ignore storage errors
  }
  return user;
}

export function loginWithDemoCredentials(
  email: string,
  password: string
): { ok: true; user: LocalAuthUser; redirectTo: string } | { ok: false } {
  const normalized = email.trim().toLowerCase();
  const prefs = readAccountProfilePrefs(normalized);
  const match = DEMO_ACCOUNTS.find((a) => {
    if (a.email.toLowerCase() !== normalized) return false;
    const expected = prefs.passwordOverride || a.password;
    return expected === password || a.password === password;
  });
  if (!match) return { ok: false };

  // Strict role isolation: each account is locked to its own panel/role.
  const availableRoles: DemoRole[] = [match.role];

  const user: LocalAuthUser = {
    email: match.email,
    displayName: prefs.displayName || match.displayName,
    role: match.role,
    availableRoles,
    loggedInAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
  } catch {
    // ignore storage errors
  }
  return { ok: true, user, redirectTo: match.redirectTo };
}

export function getPanelPathForRole(role: DemoRole): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "ADMIN":
      return "/admin";
    case "STAFF":
      return "/staff";
    case "BRAND":
      return "/brand";
    case "AGENCY":
      return "/agency";
    case "ADVERTISER":
      return "/brand?tab=ads";
    case "CREATOR":
    case "USER":
    default:
      return "/dashboard";
  }
}

export function switchActiveRole(nextRole: DemoRole): LocalAuthUser | null {
  const current = readSession();
  if (!current) return null;
  if (nextRole !== current.role) {
    // Strict panel isolation: role switching is disabled for all accounts.
    return current;
  }
  return current;
}

export function registerLocalDemoAccount(input: {
  name: string;
  email: string;
  password: string;
  role: DemoRole;
}): { ok: true; user: LocalAuthUser } | { ok: false; error: string } {
  const normalized = input.email.trim().toLowerCase();
  if (!normalized.includes("@")) return { ok: false, error: "Enter a valid email address." };
  if (input.password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === normalized)) {
    return {
      ok: false,
      error: "This email is already registered. Please sign in or use Forgot Password.",
    };
  }
  // Never allow self-registration into privileged roles
  const safeRole: DemoRole = PRIVILEGED_ROLES.includes(input.role) ? "USER" : input.role;
  const user = setLocalAuthSession({
    email: normalized,
    displayName: input.name.trim() || normalized.split("@")[0],
    role: safeRole,
  });
  return { ok: true, user };
}

export function logoutLocalSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
    void fetch("/api/v1/auth/session", { method: "DELETE" }).catch(() => {});
  } catch {
    // ignore
  }
}

export function useLocalAuth() {
  const [user, setUser] = useState<LocalAuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(readSession());
    setReady(true);
    const sync = () => setUser(readSession());
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    window.addEventListener("crestrank-auth-updated", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("crestrank-auth-updated", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const logout = useCallback(() => {
    logoutLocalSession();
    setUser(null);
  }, []);

  return { user, ready, logout, switchRole: switchActiveRole };
}
