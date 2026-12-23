"use client";

import { useState, useEffect, useCallback } from "react";

export type DemoRole = "ADMIN" | "CREATOR" | "USER";

export interface LocalAuthUser {
  email: string;
  displayName: string;
  role: DemoRole;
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
    role: "ADMIN",
    label: "Admin",
    displayName: "CrestRank Admin",
    email: "admin@crestrank.com",
    password: "Admin@1234",
    redirectTo: "/admin",
  },
  {
    role: "CREATOR",
    label: "Creator",
    displayName: "Alex Creator",
    email: "creator@crestrank.com",
    password: "Creator@1234",
    redirectTo: "/dashboard",
  },
  {
    role: "USER",
    label: "User",
    displayName: "Sam Visitor",
    email: "user@crestrank.com",
    password: "User@1234",
    redirectTo: "/dashboard",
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

  const user: LocalAuthUser = {
    email: match.email,
    displayName: match.displayName,
    role: match.role,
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

  return { user, ready, logout };
}
