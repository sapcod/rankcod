"use client";

import { useState, useEffect, useCallback } from "react";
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

export function loginWithDemoCredentials(
  email: string,
  password: string
): { ok: true; user: LocalAuthUser; redirectTo: string } | { ok: false } {
  const normalized = email.trim().toLowerCase();
  const match = DEMO_ACCOUNTS.find(
    (a) => a.email.toLowerCase() === normalized && a.password === password
  );
  if (!match) return { ok: false };

  const availableRoles: DemoRole[] =
    match.role === "SUPER_ADMIN"
      ? ["SUPER_ADMIN", "ADMIN", "STAFF", "CREATOR", "USER", "BRAND", "AGENCY", "ADVERTISER"]
      : match.role === "ADMIN"
        ? ["ADMIN", "STAFF", "CREATOR", "USER", "BRAND", "AGENCY", "ADVERTISER"]
        : [match.role, "CREATOR", "USER", "BRAND", "AGENCY", "ADVERTISER"].filter(
            (v, i, a) => a.indexOf(v) === i
          ) as DemoRole[];

  const user: LocalAuthUser = {
    email: match.email,
    displayName: match.displayName,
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
  const user: LocalAuthUser = {
    email: normalized,
    displayName: input.name.trim() || normalized.split("@")[0],
    role: input.role,
    availableRoles: ["CREATOR", "USER", "BRAND", "AGENCY", "ADVERTISER"],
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
    window.addEventListener("crestrank-auth-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("crestrank-auth-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const logout = useCallback(() => {
    logoutLocalSession();
    setUser(null);
  }, []);

  return { user, ready, logout, switchRole: switchActiveRole };
}
