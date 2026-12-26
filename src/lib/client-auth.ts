"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import type { PlatformRole } from "@/services/ecosystem";

export type DemoRole = PlatformRole;

export interface LocalAuthUser {
  email: string;
  displayName: string;
  role: DemoRole;
  availableRoles?: DemoRole[];
  loggedInAt: string;
}

export const DEMO_ACCOUNTS: Array<{
  role: DemoRole;
  label: string;
  displayName: string;
  email: string;
  password: string;
  redirectTo: string;
}> = [
  {
    role: "SUPER_ADMIN",
    label: "Super Admin",
    displayName: "Super Admin",
    email: "superadmin@degepe.com",
    password: "Super@1234",
    redirectTo: "/admin/ecosystem",
  },
  {
    role: "ADMIN",
    label: "Admin",
    displayName: "Degepe Admin",
    email: "admin@degepe.com",
    password: "Admin@1234",
    redirectTo: "/admin",
  },
  {
    role: "STAFF",
    label: "Staff",
    displayName: "Maya Moderator",
    email: "staff@degepe.com",
    password: "Staff@1234",
    redirectTo: "/staff",
  },
  {
    role: "CREATOR",
    label: "Creator",
    displayName: "Alex Creator",
    email: "creator@degepe.com",
    password: "Creator@1234",
    redirectTo: "/dashboard",
  },
  {
    role: "USER",
    label: "User / Fan",
    displayName: "Sam Visitor",
    email: "user@degepe.com",
    password: "User@1234",
    redirectTo: "/dashboard",
  },
  {
    role: "BRAND",
    label: "Brand",
    displayName: "Orbit Studio Brand",
    email: "brand@degepe.com",
    password: "Brand@1234",
    redirectTo: "/brand",
  },
  {
    role: "AGENCY",
    label: "Agency",
    displayName: "Apex Creator Agency",
    email: "agency@degepe.com",
    password: "Agency@1234",
    redirectTo: "/agency",
  },
  {
    role: "ADVERTISER",
    label: "Advertiser",
    displayName: "Pulse Ads Manager",
    email: "advertiser@degepe.com",
    password: "Ads@1234",
    redirectTo: "/advertiser",
  },
];

const SESSION_KEY = "crestrank_local_auth_v1";
const PROFILES_KEY = "degepe_account_profiles_v1";

export interface AccountProfilePrefs {
  displayName?: string;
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
const SELF_SERVICE_WORKSPACE_ROLES: DemoRole[] = ["USER", "CREATOR", "BRAND", "AGENCY"];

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

  // One identity may switch between personal, creator, brand and agency workspaces,
  // NEVER escalate to privileged admin/staff roles.
  const availableRoles: DemoRole[] = PRIVILEGED_ROLES.includes(match.role)
    ? [match.role, ...SELF_SERVICE_WORKSPACE_ROLES]
    : [...SELF_SERVICE_WORKSPACE_ROLES];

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

export function switchActiveRole(nextRole: DemoRole): LocalAuthUser | null {
  const current = readSession();
  if (!current) return null;
  const allowed = current.availableRoles ?? [current.role];
  if (!allowed.includes(nextRole)) {
    // Deny unauthorized role escalation
    return current;
  }
  const updated: LocalAuthUser = {
    ...current,
    role: nextRole,
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
  } catch {
    // ignore
  }
  return updated;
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
  // Never allow self-registration into privileged roles
  const safeRole: DemoRole = PRIVILEGED_ROLES.includes(input.role) ? "USER" : input.role;
  const user: LocalAuthUser = {
    email: normalized,
    displayName: input.name.trim() || normalized.split("@")[0],
    role: safeRole,
    availableRoles: [...SELF_SERVICE_WORKSPACE_ROLES],
    loggedInAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
  } catch {
    // ignore storage errors
  }
  return { ok: true, user };
}

export function logoutLocalSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new CustomEvent("crestrank-auth-updated"));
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
