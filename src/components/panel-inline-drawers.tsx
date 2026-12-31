"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  User,
  Users,
  X,
  AlertCircle,
} from "lucide-react";
import { ImageUploadWidget } from "@/components/image-upload-widget";
import { UsernamePicker } from "@/components/username-picker";
import {
  readAccountProfilePrefs,
  saveAccountProfilePrefs,
  useLocalAuth,
} from "@/lib/client-auth";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { resolveActiveBioPage, usePlatformStore } from "@/lib/platform-store";
import { normalizeUsername } from "@/services/username";
import { cn, formatUsdCents } from "@/lib/utils";

type NotifFilter = "ALL" | "PAYMENTS" | "LISTINGS" | "BATTLES" | "AUDIT";

interface NotifItem {
  id: string;
  type: Exclude<NotifFilter, "ALL">;
  title: string;
  subtitle: string;
  badge: string;
  badgeCls: string;
  timestamp: string;
}

const READ_STORAGE_KEY = "degepe_panel_notifs_seen_at";

function formatRelative(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString();
}

export function usePanelNotificationCount(): {
  unreadCount: number;
  markAllRead: () => void;
} {
  const { state } = useDemoStore();
  const { engagement } = useEngagementStore();
  const [seenAt, setSeenAt] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(READ_STORAGE_KEY);
      if (raw) setSeenAt(Number(raw) || 0);
    } catch {
      // ignore storage errors
    }
  }, []);

  const unreadCount = useMemo(() => {
    let count = 0;
    for (const tx of state.transactions.slice(0, 20)) {
      if ((Date.parse(tx.createdAt) || 0) > seenAt) count += 1;
    }
    for (const l of state.listings.slice(0, 15)) {
      if ((Date.parse(l.createdAt) || 0) > seenAt) count += 1;
    }
    for (const b of engagement.battles.slice(0, 8)) {
      if ((Date.parse(b.endsAtIso || "") || 0) > seenAt) count += 1;
    }
    return count;
  }, [state.transactions, state.listings, engagement.battles, seenAt]);

  const markAllRead = () => {
    const now = Date.now();
    setSeenAt(now);
    try {
      localStorage.setItem(READ_STORAGE_KEY, String(now));
    } catch {
      // ignore
    }
  };

  return { unreadCount, markAllRead };
}

export function PanelNotificationsDrawer({
  open,
  onClose,
  roleLabel,
  onMarkedRead,
}: {
  open: boolean;
  onClose: () => void;
  roleLabel: string;
  onMarkedRead?: () => void;
}) {
  const { state } = useDemoStore();
  const { engagement } = useEngagementStore();
  const [filter, setFilter] = useState<NotifFilter>("ALL");
  const [query, setQuery] = useState("");
  const [pushState, setPushState] = useState<string>("checking");
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    if (typeof window !== "undefined") {
      if (window.DegepePush?.getPermissionState) {
        setPushState(window.DegepePush.getPermissionState());
      } else if ("Notification" in window) {
        setPushState(Notification.permission);
      } else {
        setPushState("unsupported");
      }
    }
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const items = useMemo<NotifItem[]>(() => {
    const out: NotifItem[] = [];

    for (const tx of state.transactions.slice(0, 20)) {
      const ok = tx.status === "SUCCEEDED";
      out.push({
        id: `tx-${tx.id}`,
        type: "PAYMENTS",
        title: tx.note || `${tx.listingName} (${tx.arena})`,
        subtitle: `${formatUsdCents(tx.amountUsdCents)} · ${tx.gateway} · ${tx.invoiceNumber || tx.id}`,
        badge: tx.status,
        badgeCls: ok
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
        timestamp: tx.createdAt,
      });
    }

    for (const l of state.listings.slice(0, 15)) {
      out.push({
        id: `listing-${l.id}`,
        type: "LISTINGS",
        title: `${l.displayName} (${l.platform})`,
        subtitle: `${l.handle} · ${l.category} · ${l.countryCode}`,
        badge: l.status === "PENDING_REVIEW" ? "PENDING" : l.status,
        badgeCls:
          l.status === "ACTIVE" || l.status === "APPROVED"
            ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
            : l.status === "PENDING_REVIEW"
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : "bg-rose-500/15 text-rose-700 dark:text-rose-300",
        timestamp: l.createdAt,
      });
    }

    for (const b of engagement.battles.slice(0, 10)) {
      out.push({
        id: `battle-${b.id}`,
        type: "BATTLES",
        title: `Battle: ${b.title}`,
        subtitle: `${b.creatorAName} (${b.votesA.toLocaleString("en-US")}) vs ${b.creatorBName} (${b.votesB.toLocaleString("en-US")})`,
        badge: b.status || "LIVE",
        badgeCls: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
        timestamp: b.endsAtIso || new Date().toISOString(),
      });
    }

    for (const log of state.auditLogs.slice(0, 10)) {
      out.push({
        id: `audit-${log.id}`,
        type: "AUDIT",
        title: log.action.replace(/_/g, " "),
        subtitle: `${log.actor} · ${log.target}`,
        badge: "LOG",
        badgeCls: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
        timestamp: log.createdAt,
      });
    }

    return out.sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
  }, [state.transactions, state.listings, engagement.battles, state.auditLogs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (filter !== "ALL" && it.type !== filter) return false;
      if (!q) return true;
      return `${it.title} ${it.subtitle} ${it.badge}`.toLowerCase().includes(q);
    });
  }, [items, filter, query]);

  async function handleEnablePush() {
    if (!window.DegepePush?.subscribeCurrentBrowser) {
      setPushMsg("Push service is initializing. Please try again in a moment.");
      return;
    }
    setPushBusy(true);
    setPushMsg(null);
    const res = await window.DegepePush.subscribeCurrentBrowser();
    setPushBusy(false);
    if (res.ok) {
      setPushState("granted");
      setPushMsg("Push notifications enabled with Degepe icon!");
    } else {
      setPushMsg(res.error || "Could not enable push notifications.");
    }
  }

  function handleMarkAllRead() {
    try {
      localStorage.setItem(READ_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    onMarkedRead?.();
  }

  if (!open) return null;

  const filters: { id: NotifFilter; label: string }[] = [
    { id: "ALL", label: "All" },
    { id: "PAYMENTS", label: "Payments" },
    { id: "LISTINGS", label: "Listings" },
    { id: "BATTLES", label: "Battles" },
    { id: "AUDIT", label: "Audit" },
  ];

  const iconFor = (type: NotifItem["type"]) => {
    switch (type) {
      case "PAYMENTS":
        return <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      case "LISTINGS":
        return <Users className="h-4 w-4 text-[#143df5] dark:text-[#86a8ff]" />;
      case "BATTLES":
        return <Swords className="h-4 w-4 text-violet-600 dark:text-violet-400" />;
      default:
        return <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${roleLabel} Notifications`}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e6ebf5] dark:border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]">
              <Bell className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-[var(--fg)] truncate">
                Notifications
              </h2>
              <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--fg-muted)]">
                {roleLabel} · In-Panel Updates
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleMarkAllRead}
              title="Mark all as read"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] px-2.5 text-[11px] font-bold text-slate-600 dark:text-[var(--fg-muted)] hover:text-[#143df5] cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Read all
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] text-slate-500 hover:text-slate-900 dark:hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Push Notification Status Bar */}
        <div className="mx-4 mt-3 rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon-192.png"
              alt="Degepe"
              className="h-8 w-8 rounded-lg shrink-0 object-cover"
            />
            <div className="min-w-0">
              <p className="text-[11.5px] font-bold text-slate-900 dark:text-[var(--fg)] truncate">
                {pushState === "granted" ? "Push alerts active" : "Enable push alerts"}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-[var(--fg-muted)] truncate">
                {pushMsg || "Instant web & Android alerts"}
              </p>
            </div>
          </div>
          {pushState !== "granted" && pushState !== "unsupported" && (
            <button
              type="button"
              disabled={pushBusy}
              onClick={handleEnablePush}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#7B30CF] px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <BellRing className="h-3.5 w-3.5" /> {pushBusy ? "..." : "Enable"}
            </button>
          )}
        </div>

        {/* Search & Filter */}
        <div className="px-4 pt-3 pb-2 space-y-2 border-b border-[#edf1f9] dark:border-[var(--border)]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notifications..."
              className="h-9 w-full rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] pl-9 pr-3 text-xs font-medium text-slate-900 dark:text-[var(--fg)] placeholder:text-slate-400 focus:border-[#143df5] focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer",
                  filter === f.id
                    ? "bg-[#143df5] text-white"
                    : "bg-[#f4f6fc] dark:bg-[var(--bg)] text-slate-600 dark:text-[var(--fg-muted)] hover:bg-[#e9efff]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Feed List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-2">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-1.5">
              <Bell className="h-7 w-7 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-xs font-bold text-slate-600 dark:text-[var(--fg-muted)]">
                No notifications match your filter.
              </p>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-2xl border border-[#edf1f9] dark:border-[var(--border)] bg-[#f9fbff] dark:bg-[var(--bg)] p-3"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-[var(--surface)] border border-[#e6ebf5] dark:border-[var(--border)]">
                  {iconFor(item.type)}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--fg)] leading-snug">
                      {item.title}
                    </p>
                    <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold uppercase", item.badgeCls)}>
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-[var(--fg-muted)] leading-snug truncate">
                    {item.subtitle}
                  </p>
                  {item.timestamp && (
                    <p className="text-[10px] font-medium text-slate-400">
                      {formatRelative(item.timestamp)}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function PanelAccountDrawer({
  open,
  initialTab = "profile",
  onClose,
  roleLabel,
}: {
  open: boolean;
  initialTab?: "profile" | "security";
  onClose: () => void;
  roleLabel: string;
}) {
  const { user } = useLocalAuth();
  const { platform, renameBioPage } = usePlatformStore();
  const { state: demoState } = useDemoStore();
  const [activeTab, setActiveTab] = useState<"profile" | "security">(initialTab);

  const ownerEmail = user?.email ?? "";
  const profileSlug = ownerEmail
    ? `acct-${normalizeUsername(ownerEmail.replace("@", "-"))}`
    : "guest-profile";
  const prefs = readAccountProfilePrefs(ownerEmail);
  const myBioPage = resolveActiveBioPage(platform.bioPages, ownerEmail, prefs.username);
  const myListingSlugSet = new Set(
    demoState.listings
      .filter((l) => ownerEmail && l.ownerEmail.toLowerCase() === ownerEmail.toLowerCase())
      .map((l) => normalizeUsername(l.slug))
  );

  const [displayName, setDisplayName] = useState(prefs.displayName ?? user?.displayName ?? "");
  const [username, setUsername] = useState(prefs.username ?? myBioPage?.username ?? "");
  const [usernameOk, setUsernameOk] = useState(true);
  const [headline, setHeadline] = useState(prefs.headline ?? `${roleLabel} Account`);
  const [country, setCountry] = useState(prefs.country ?? "IN");
  const [currency, setCurrency] = useState(prefs.currency ?? "USD");
  const [infoSaved, setInfoSaved] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwStatus, setPwStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setInfoError(null);
    const cleanUser = normalizeUsername(username);
    if (cleanUser && !usernameOk) {
      setInfoError("Please choose an available unique username before saving.");
      return;
    }
    if (ownerEmail) {
      if (cleanUser && myBioPage && cleanUser !== myBioPage.username) {
        renameBioPage(myBioPage.username, cleanUser, {
          ...myBioPage,
          username: cleanUser,
          displayName: displayName.trim() || myBioPage.displayName,
        });
      }
      if (cleanUser) setUsername(cleanUser);
      saveAccountProfilePrefs(ownerEmail, {
        displayName: displayName.trim() || user?.displayName,
        username: cleanUser || undefined,
        headline,
        country,
        currency,
      });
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
      msg: "Password updated for this session.",
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${roleLabel} Account Settings`}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e6ebf5] dark:border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-[var(--fg)] truncate">
              {activeTab === "profile" ? "Profile & Password" : "Security & 2FA"}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--fg-muted)] truncate">
              {user?.email ?? ""} · {roleLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] text-slate-500 hover:text-slate-900 dark:hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 border-b border-[#edf1f9] dark:border-[var(--border)] px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer transition-colors",
              activeTab === "profile"
                ? "bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]"
                : "text-slate-600 dark:text-[var(--fg-muted)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)]"
            )}
          >
            <User className="h-3.5 w-3.5" /> Profile
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer transition-colors",
              activeTab === "security"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "text-slate-600 dark:text-[var(--fg-muted)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)]"
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Security &amp; Password
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-5">
          {activeTab === "profile" ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="rounded-2xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] p-4">
                <ImageUploadWidget
                  slug={profileSlug}
                  displayName={displayName || user?.displayName || roleLabel}
                  initials={(displayName || user?.displayName || roleLabel).slice(0, 2).toUpperCase()}
                  accentColor="from-purple-600 to-indigo-600"
                />
              </div>

              {infoError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {infoError}
                </div>
              )}
              {infoSaved && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> Profile saved inside panel.
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-sm text-slate-900 dark:text-[var(--fg)] focus:border-[#143df5] focus:outline-none"
                />
              </div>

              <UsernamePicker
                id="panel-acct-username"
                label="Unique Username"
                value={username}
                currentUsername={myBioPage?.username}
                takenLocal={[
                  ...Object.keys(platform.bioPages),
                  ...demoState.listings
                    .filter((l) => !myListingSlugSet.has(normalizeUsername(l.slug)))
                    .map((l) => l.slug),
                ]}
                onChange={setUsername}
                onAvailabilityChange={(avail) => setUsernameOk(avail)}
              />

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                  Headline / Role Bio
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-sm text-slate-900 dark:text-[var(--fg)] focus:border-[#143df5] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                    Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-sm text-slate-900 dark:text-[var(--fg)]"
                  >
                    <option value="IN">India (IN)</option>
                    <option value="US">United States (US)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="AU">Australia (AU)</option>
                    <option value="AE">UAE (AE)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-sm text-slate-900 dark:text-[var(--fg)]"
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
                className="w-full h-10 rounded-xl bg-[#143df5] text-xs font-extrabold text-white hover:opacity-90 cursor-pointer"
              >
                Save Profile
              </button>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3.5 text-xs text-slate-700 dark:text-[var(--fg-secondary)] space-y-1">
                <p className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" /> Account Security
                </p>
                <p>Update your password or review session protection without leaving your panel.</p>
              </div>

              {pwStatus && (
                <div
                  className={cn(
                    "flex items-center gap-2 rounded-xl p-3 text-xs font-semibold",
                    pwStatus.ok
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  )}
                >
                  {pwStatus.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  {pwStatus.msg}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                  Current Password
                </label>
                <input
                  type={showPw ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-sm text-slate-900 dark:text-[var(--fg)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    required
                    className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 pr-10 text-sm text-slate-900 dark:text-[var(--fg)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--fg-muted)] mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showPw ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                  className="h-10 w-full rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-sm text-slate-900 dark:text-[var(--fg)]"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-emerald-600 text-xs font-extrabold text-white hover:opacity-90 cursor-pointer"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
