"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  Send,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  Smartphone,
  Globe,
  History,
  Users,
  Settings,
  Trash2,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  Search,
  Eye,
  EyeOff,
  Upload,
  FileText,
  ExternalLink,
  X,
  Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { showGlobalNotice } from "@/lib/global-notice";

type SubTab = "send" | "history" | "subscribers" | "settings";
type PushCategory = "OFFER" | "ANNOUNCEMENT" | "BATTLE" | "UPDATE" | "CUSTOM";
type PushAudience =
  | "ALL"
  | "ANDROID"
  | "WEB"
  | "CREATORS"
  | "BRANDS"
  | "AGENCIES"
  | "USERS"
  | "EMAIL";

interface PushSettingsPublic {
  enabled: boolean;
  vapidPublicKey: string;
  vapidSubject: string;
  hasVapidPrivateKey: boolean;
  maskedVapidPrivateKey: string;
  fcmEnabled: boolean;
  fcmProjectId: string;
  fcmClientEmail: string;
  hasFcmPrivateKey: boolean;
  maskedFcmPrivateKey: string;
  webPushReady: boolean;
  fcmReady: boolean;
  promptEnabled: boolean;
  promptTitle: string;
  promptBody: string;
  promptDelaySeconds: number;
  defaultIconUrl: string;
  defaultClickUrl: string;
  source?: "database" | "env" | "unconfigured";
}

interface PushStats {
  totalSubscriptions: number;
  activeSubscriptions: number;
  webCount: number;
  androidPwaCount: number;
  androidAppFcmCount: number;
  iosPwaCount: number;
  desktopCount: number;
  campaignsSent: number;
}

interface PushCampaign {
  id: string;
  title: string;
  body: string;
  category: string;
  audience: PushAudience;
  targetEmail: string | null;
  actionUrl: string;
  imageUrl: string | null;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "PDF" | null;
  extraUrl?: string | null;
  extraUrlLabel?: string | null;
  totalTargeted: number;
  sentCount: number;
  failedCount: number;
  webSent: number;
  fcmSent: number;
  createdBy: string;
  createdAt: string;
}

function normalizeDynamicHref(raw?: string | null): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "/";
  if (trimmed.startsWith("/")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes(".")) return `https://${trimmed}`;
  return `/${trimmed}`;
}

interface PushSubscriber {
  id: string;
  channel: "WEB_PUSH" | "FCM_ANDROID";
  endpointPreview: string;
  userEmail: string | null;
  userRole: string | null;
  platform: string;
  deviceLabel: string;
  isActive: boolean;
  failCount: number;
  createdAt: string;
  lastSeenAt: string;
}

const DEFAULT_SETTINGS: PushSettingsPublic = {
  enabled: false,
  vapidPublicKey: "",
  vapidSubject: "mailto:support@degepe.com",
  hasVapidPrivateKey: false,
  maskedVapidPrivateKey: "",
  fcmEnabled: false,
  fcmProjectId: "",
  fcmClientEmail: "",
  hasFcmPrivateKey: false,
  maskedFcmPrivateKey: "",
  webPushReady: false,
  fcmReady: false,
  promptEnabled: true,
  promptTitle: "Get Exclusive Offers & Live Updates",
  promptBody:
    "Allow notifications for special creator deals, battle alerts, and instant platform updates.",
  promptDelaySeconds: 6,
  defaultIconUrl: "/icon-192.png",
  defaultClickUrl: "/",
};

const QUICK_TEMPLATES: Array<{
  label: string;
  category: PushCategory;
  title: string;
  body: string;
  actionUrl: string;
}> = [
  {
    label: "Special Offer",
    category: "OFFER",
    title: "Flash Offer: Boost Your Rank Today!",
    body: "Get special savings on sponsored placements & creator growth plans. Limited time only.",
    actionUrl: "/pricing",
  },
  {
    label: "Live Battle",
    category: "BATTLE",
    title: "Live Battle Started — Vote Free!",
    body: "Top creators are competing right now. Cast your free vote and push your favorite to #1.",
    actionUrl: "/battles",
  },
  {
    label: "New Feature",
    category: "UPDATE",
    title: "New Update Is Live on Degepe",
    body: "Check out new Creator Studio tools, faster leaderboard ranking, and mobile improvements.",
    actionUrl: "/dashboard",
  },
  {
    label: "Announcement",
    category: "ANNOUNCEMENT",
    title: "Important Announcement from Degepe",
    body: "We have something exciting for creators and brands this week. Tap to explore.",
    actionUrl: "/",
  },
];

const ANDROID_KOTLIN_SNIPPET = `// Inside your Android Activity / FirebaseMessagingService
FirebaseMessaging.getInstance().token.addOnSuccessListener { token ->
    webView.post {
        val js = "window.DegepePush && window.DegepePush.registerFcmToken('$token', { deviceLabel: android.os.Build.MODEL });"
        webView.evaluateJavascript(js, null)
    }
}
// Create notification channel "degepe_offers" in Application.onCreate()`;

export function AdminPushNotificationsTab() {
  const [subTab, setSubTab] = useState<SubTab>("send");
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<PushSettingsPublic>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<PushStats>({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    webCount: 0,
    androidPwaCount: 0,
    androidAppFcmCount: 0,
    iosPwaCount: 0,
    desktopCount: 0,
    campaignsSent: 0,
  });
  const [campaigns, setCampaigns] = useState<PushCampaign[]>([]);
  const [subscribers, setSubscribers] = useState<PushSubscriber[]>([]);
  const [subSearch, setSubSearch] = useState("");
  const [notice, setNoticeRaw] = useState<{ ok: boolean; msg: string } | null>(null);
  const setNotice = useCallback(
    (next: { ok: boolean; msg: string } | null, noticeTitle?: string) => {
      setNoticeRaw(next);
      if (next) {
        showGlobalNotice(
          next.ok ? "success" : "error",
          next.msg,
          noticeTitle || (next.ok ? "Push Update Successful" : "Push Action Failed")
        );
      }
    },
    []
  );

  // Composer state
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<PushCategory>("OFFER");
  const [audience, setAudience] = useState<PushAudience>("ALL");
  const [targetEmail, setTargetEmail] = useState("");
  const [actionUrl, setActionUrl] = useState("/pricing");
  const [imageUrl, setImageUrl] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"IMAGE" | "PDF" | null>(null);
  const [mediaFileName, setMediaFileName] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [extraUrl, setExtraUrl] = useState("");
  const [extraUrlLabel, setExtraUrlLabel] = useState("");
  const [sending, setSending] = useState(false);
  const [testing, setTesting] = useState(false);
  const [subscribingSelf, setSubscribingSelf] = useState(false);

  // Settings form secrets (never pre-filled from server)
  const [vapidPrivateKeyInput, setVapidPrivateKeyInput] = useState("");
  const [fcmServiceAccountJson, setFcmServiceAccountJson] = useState("");
  const [fcmJsonPreview, setFcmJsonPreview] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [fcmPrivateKeyInput, setFcmPrivateKeyInput] = useState("");
  const [showSecrets, setShowSecrets] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [generatingVapid, setGeneratingVapid] = useState(false);
  const [copiedKotlin, setCopiedKotlin] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [settingsRes, overviewRes] = await Promise.all([
        fetch("/api/v1/admin/push/settings", { credentials: "include", cache: "no-store" }),
        fetch("/api/v1/admin/push/overview", { credentials: "include", cache: "no-store" }),
      ]);
      if (settingsRes.ok) {
        const sData = (await settingsRes.json()) as {
          ok?: boolean;
          settings?: PushSettingsPublic;
        };
        if (sData.settings) setSettings({ ...DEFAULT_SETTINGS, ...sData.settings });
      }
      if (overviewRes.ok) {
        const oData = (await overviewRes.json()) as {
          ok?: boolean;
          stats?: PushStats;
          campaigns?: PushCampaign[];
          subscriptions?: PushSubscriber[];
        };
        if (oData.stats) setStats(oData.stats);
        if (oData.campaigns) setCampaigns(oData.campaigns);
        if (oData.subscriptions) setSubscribers(oData.subscriptions);
      }
    } catch {
      // ignore load errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleGenerateVapid() {
    setGeneratingVapid(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/push/generate-vapid", {
        method: "POST",
        credentials: "include",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        settings?: PushSettingsPublic;
      };
      if (!res.ok || !data.ok || !data.settings) {
        setNotice({ ok: false, msg: data.error || "Could not generate VAPID keys." });
        return;
      }
      setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      setVapidPrivateKeyInput("");
      setNotice({ ok: true, msg: data.message || "VAPID keys generated and enabled!" });
    } catch {
      setNotice({ ok: false, msg: "Network error generating VAPID keys." });
    } finally {
      setGeneratingVapid(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setNotice(null);
    try {
      const payload: Record<string, unknown> = {
        enabled: settings.enabled,
        vapidPublicKey: settings.vapidPublicKey.trim(),
        vapidSubject: settings.vapidSubject.trim(),
        fcmEnabled: settings.fcmEnabled,
        fcmProjectId: settings.fcmProjectId.trim(),
        fcmClientEmail: settings.fcmClientEmail.trim(),
        promptEnabled: settings.promptEnabled,
        promptTitle: settings.promptTitle.trim(),
        promptBody: settings.promptBody.trim(),
        promptDelaySeconds: Number(settings.promptDelaySeconds) || 0,
        defaultIconUrl: settings.defaultIconUrl.trim(),
        defaultClickUrl: settings.defaultClickUrl.trim(),
      };
      if (vapidPrivateKeyInput.trim()) payload.vapidPrivateKey = vapidPrivateKeyInput.trim();
      if (fcmServiceAccountJson.trim()) {
        payload.fcmServiceAccountJson = fcmServiceAccountJson.trim();
      } else if (fcmPrivateKeyInput.trim()) {
        payload.fcmPrivateKey = fcmPrivateKeyInput.trim();
      }

      const res = await fetch("/api/v1/admin/push/settings", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        settings?: PushSettingsPublic;
      };
      if (!res.ok || !data.ok || !data.settings) {
        setNotice({ ok: false, msg: data.error || "Could not save Push settings." });
        return;
      }
      setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      setVapidPrivateKeyInput("");
      setFcmServiceAccountJson("");
      setFcmJsonPreview(null);
      setFcmPrivateKeyInput("");
      setNotice({ ok: true, msg: "Push notification settings saved!" });
    } catch {
      setNotice({ ok: false, msg: "Network error saving settings." });
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleUploadMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingMedia(true);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/v1/media/push", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        url?: string;
        mediaType?: "IMAGE" | "PDF";
        fileName?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        setNotice({ ok: false, msg: data.error || "Could not upload media file." });
        return;
      }
      setMediaUrl(data.url);
      setMediaType(data.mediaType || "IMAGE");
      setMediaFileName(data.fileName || file.name);
      if (data.mediaType === "IMAGE") {
        setImageUrl(data.url);
      }
      setNotice({
        ok: true,
        msg: `${data.mediaType === "PDF" ? "PDF" : "Image"} uploaded and attached to this notification!`,
      });
    } catch {
      setNotice({ ok: false, msg: "Network error uploading media file." });
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleSendCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setNotice({ ok: false, msg: "Please enter both notification Title and Message." });
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/push/send", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          category,
          audience,
          targetEmail: audience === "EMAIL" ? targetEmail.trim() : null,
          actionUrl: actionUrl.trim() || "/",
          imageUrl: imageUrl.trim() || null,
          mediaUrl: mediaUrl.trim() || null,
          mediaType: mediaUrl.trim() ? mediaType : null,
          extraUrl: extraUrl.trim() || null,
          extraUrlLabel: extraUrlLabel.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Could not send notification." });
        return;
      }
      setNotice(
        { ok: true, msg: data.message || "Notification sent!" },
        "Push Notification Sent!"
      );
      // Clear all composer fields so it's immediately obvious the notification was sent
      setTitle("");
      setBody("");
      setCategory("OFFER");
      setAudience("ALL");
      setTargetEmail("");
      setActionUrl("");
      setImageUrl("");
      setMediaUrl("");
      setMediaType(null);
      setMediaFileName("");
      setExtraUrl("");
      setExtraUrlLabel("");
      await loadAll();
    } catch {
      setNotice({ ok: false, msg: "Network error sending notification." });
    } finally {
      setSending(false);
    }
  }

  async function handleSendTest() {
    setTesting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/push/test", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Degepe Test Offer Alert",
          body: body.trim() || "This is a live test push notification from your Admin panel!",
          actionUrl: actionUrl.trim() || "/admin?tab=push",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Test push failed." });
        return;
      }
      setNotice({ ok: true, msg: data.message || "Test push sent!" });
    } catch {
      setNotice({ ok: false, msg: "Network error sending test push." });
    } finally {
      setTesting(false);
    }
  }

  async function handleSubscribeThisBrowser() {
    setSubscribingSelf(true);
    setNotice(null);
    try {
      if (!window.DegepePush) {
        setNotice({ ok: false, msg: "Push client bridge is not ready yet. Reload the page." });
        return;
      }
      const res = await window.DegepePush.subscribeCurrentBrowser();
      if (!res.ok) {
        setNotice({ ok: false, msg: res.error || "Could not subscribe this browser." });
        return;
      }
      setNotice({ ok: true, msg: "This browser is now subscribed to Push Notifications!" });
      await loadAll();
    } finally {
      setSubscribingSelf(false);
    }
  }

  async function handleDeleteSubscriber(id: string) {
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/admin/push/subscriptions/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setSubscribers((prev) => prev.filter((s) => s.id !== id));
        setNotice({ ok: true, msg: "Subscriber removed." });
        void loadAll();
      }
    } catch {
      setNotice({ ok: false, msg: "Failed to remove subscriber." });
    }
  }

  const filteredSubscribers = subscribers.filter((s) => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.userEmail || "").toLowerCase().includes(q) ||
      (s.platform || "").toLowerCase().includes(q) ||
      (s.channel || "").toLowerCase().includes(q) ||
      (s.deviceLabel || "").toLowerCase().includes(q) ||
      (s.userRole || "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-sm text-[var(--fg-muted)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading Push Notification Console...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Status Banner */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600/15 text-blue-600 dark:text-blue-400">
              <Bell className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[var(--fg)]">
                Push Notifications (Web + Android App)
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Send offers, announcements, battle alerts, and updates directly to Web browsers,
                Android PWA/TWA, and native Android app (FCM).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold",
                settings.enabled && settings.webPushReady
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              )}
            >
              <Globe className="h-3.5 w-3.5" />
              Web Push: {settings.enabled && settings.webPushReady ? "Active" : "Not Ready"}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold",
                settings.fcmEnabled && settings.fcmReady
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-slate-500/15 text-slate-600 dark:text-slate-400"
              )}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Android FCM: {settings.fcmEnabled && settings.fcmReady ? "Active" : "Optional / Off"}
            </span>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--surface-hover)] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {/* KPI Row */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Active Devices</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--fg)]">
              {stats.activeSubscriptions}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Web & Desktop</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--fg)]">
              {stats.webCount + stats.desktopCount + stats.iosPwaCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Android (PWA + FCM)</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--fg)]">
              {stats.androidPwaCount + stats.androidAppFcmCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Campaigns Sent</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--fg)]">{stats.campaignsSent}</p>
          </div>
        </div>
      </div>

      {/* Notice */}
      {notice && (
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          )}
        >
          {notice.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{notice.msg}</span>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "send", label: "Send Notification", icon: Send },
            { id: "history", label: `History (${campaigns.length})`, icon: History },
            { id: "subscribers", label: `Subscribers (${stats.activeSubscriptions})`, icon: Users },
            { id: "settings", label: "Settings & Android Setup", icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer",
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* SEND CAMPAIGN */}
      {subTab === "send" && (
        <div className="grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={handleSendCampaign}
            className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Compose Offer / Alert</h3>
              <button
                type="button"
                onClick={handleSubscribeThisBrowser}
                disabled={subscribingSelf || !settings.webPushReady || !settings.enabled}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 disabled:opacity-50 cursor-pointer"
              >
                {subscribingSelf ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Bell className="h-3 w-3" />
                )}
                Subscribe This Browser
              </button>
            </div>

            {!settings.webPushReady && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between gap-3">
                <span>First generate VAPID keys to activate Web & Android PWA push notifications.</span>
                <button
                  type="button"
                  onClick={handleGenerateVapid}
                  disabled={generatingVapid}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-500 cursor-pointer"
                >
                  {generatingVapid ? "Generating..." : "1-Click Setup"}
                </button>
              </div>
            )}

            {/* Quick Templates */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-[var(--fg-muted)]">
                Quick Templates
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setCategory(tpl.category);
                      setTitle(tpl.title);
                      setBody(tpl.body);
                      setActionUrl(tpl.actionUrl);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-medium hover:border-blue-500/50 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 text-blue-500" />
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PushCategory)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                >
                  <option value="OFFER">Offer / Deal</option>
                  <option value="ANNOUNCEMENT">Announcement</option>
                  <option value="BATTLE">Live Battle</option>
                  <option value="UPDATE">App / Feature Update</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Target Audience</label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as PushAudience)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Subscribed Devices</option>
                  <option value="ANDROID">Android Only (App FCM + PWA)</option>
                  <option value="WEB">Web & Desktop Only</option>
                  <option value="CREATORS">Creators</option>
                  <option value="BRANDS">Brands & Advertisers</option>
                  <option value="AGENCIES">Agencies</option>
                  <option value="USERS">General Users</option>
                  <option value="EMAIL">Specific Email</option>
                </select>
              </div>
            </div>

            {audience === "EMAIL" && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">Target User Email</label>
                <input
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="rohan.mehta@gmail.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold">Notification Title</label>
              <input
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 50% Off Sponsored Boost — Today Only!"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Message Body</label>
              <textarea
                rows={3}
                maxLength={500}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a short, clear message that makes users want to tap..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Open URL on Tap</label>
                <input
                  type="text"
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="/pricing or https://..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Banner Image URL (optional)</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://.../offer-banner.jpg"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Media Attachment (Image or PDF) */}
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold flex items-center gap-1.5">
                    <Upload className="h-3.5 w-3.5 text-blue-500" />
                    Attach Media (Image or PDF)
                  </label>
                  <p className="text-[10px] text-[var(--fg-muted)]">
                    PNG, JPG, WebP, GIF, or PDF (max 10 MB). PDFs open directly in a new tab.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 cursor-pointer">
                  {uploadingMedia ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingMedia ? "Uploading..." : "Upload Image / PDF"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                    onChange={(e) => void handleUploadMedia(e)}
                    disabled={uploadingMedia}
                    className="sr-only"
                  />
                </label>
              </div>

              {mediaUrl && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {mediaType === "PDF" ? (
                      <FileText className="h-5 w-5 shrink-0 text-rose-500" />
                    ) : (
                      <img
                        src={mediaUrl}
                        alt="Attached media"
                        className="h-8 w-8 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-[var(--fg)]">
                        {mediaFileName || (mediaType === "PDF" ? "Attached PDF" : "Attached Image")}
                      </p>
                      <a
                        href={normalizeDynamicHref(mediaUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-blue-500 hover:underline truncate"
                      >
                        Open {mediaType === "PDF" ? "PDF" : "Image"} in new tab
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrl === mediaUrl) setImageUrl("");
                      setMediaUrl("");
                      setMediaType(null);
                      setMediaFileName("");
                    }}
                    title="Remove media"
                    className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Extra Dynamic URL */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-emerald-500" />
                  Extra URL (optional — opens in new tab)
                </label>
                <input
                  type="text"
                  value={extraUrl}
                  onChange={(e) => setExtraUrl(e.target.value)}
                  placeholder="https://degepe.com/sell or /battles"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Button Label</label>
                <input
                  type="text"
                  maxLength={32}
                  value={extraUrlLabel}
                  onChange={(e) => setExtraUrlLabel(e.target.value)}
                  placeholder={mediaType === "PDF" ? "Open PDF" : "Learn More"}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={sending || !settings.enabled}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send Notification Now
              </button>
              <button
                type="button"
                onClick={handleSendTest}
                disabled={testing || !settings.enabled}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-xs font-semibold hover:bg-[var(--surface-hover)] disabled:opacity-60 cursor-pointer"
              >
                {testing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                Send Test to My Device
              </button>
            </div>
          </form>

          {/* Live Preview */}
          <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
            <h3 className="text-sm font-bold">Live Preview</h3>
            <div className="rounded-2xl border border-slate-700/60 bg-slate-900 p-4 text-white shadow-lg">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1818F5]">
                  <img
                    src="/notification-badge.png"
                    alt="Degepe badge"
                    className="h-4 w-4 object-contain"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-200">Degepe</span>
                    <span>•</span>
                    <span>{category}</span>
                    <span className="ml-auto">now</span>
                  </div>
                  <p className="mt-1 text-sm font-bold leading-snug">
                    {title.trim() || "Flash Offer: Boost Your Rank Today!"}
                  </p>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {body.trim() ||
                      "Your message preview appears here exactly as users see it on Android & Web."}
                  </p>
                </div>
                <img
                  src="/icon-192.png"
                  alt="Degepe"
                  className="h-9 w-9 shrink-0 rounded-lg object-cover"
                />
              </div>
              {(imageUrl.trim() || (mediaType === "IMAGE" && mediaUrl.trim())) && (
                <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
                  <img
                    src={imageUrl.trim() || mediaUrl.trim()}
                    alt="Notification preview"
                    className="h-32 w-full object-cover"
                  />
                </div>
              )}
              {mediaType === "PDF" && mediaUrl.trim() && (
                <a
                  href={normalizeDynamicHref(mediaUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[11px] text-slate-200 hover:bg-white/10"
                >
                  <FileText className="h-4 w-4 shrink-0 text-rose-400" />
                  <span className="truncate flex-1">{mediaFileName || "Attached PDF Document"}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 text-blue-400" />
                </a>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[10px] text-slate-400">
                <a
                  href={normalizeDynamicHref(actionUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-blue-300 truncate max-w-[180px]"
                >
                  Tap opens: {actionUrl.trim() || "/"}
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
                <div className="flex items-center gap-3">
                  <a
                    href={normalizeDynamicHref(actionUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-blue-400 hover:underline"
                  >
                    OPEN
                  </a>
                  {(extraUrl.trim() || (mediaType === "PDF" && mediaUrl.trim())) && (
                    <a
                      href={normalizeDynamicHref(extraUrl.trim() || mediaUrl.trim())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-emerald-400 hover:underline"
                    >
                      {(extraUrlLabel.trim() || (mediaType === "PDF" && !extraUrl.trim() ? "OPEN PDF" : "OPEN LINK")).toUpperCase()}
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-[11px] text-[var(--fg-muted)] space-y-1.5">
              <p className="font-semibold text-[var(--fg)]">How Delivery Works</p>
              <p>• <strong>Android Chrome / PWA / TWA:</strong> delivered via Web Push (VAPID).</p>
              <p>• <strong>Native Android APK (WebView):</strong> delivered via Firebase FCM HTTP v1.</p>
              <p>• <strong>Desktop & iOS 16.4+ PWA:</strong> delivered via Web Push (VAPID).</p>
            </div>
          </div>
        </div>
      )}

      {/* HISTORY */}
      {subTab === "history" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] text-[var(--fg-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Notification</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Audience</th>
                  <th className="px-4 py-3 font-semibold">Delivered</th>
                  <th className="px-4 py-3 font-semibold">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                      No push campaigns sent yet. Compose your first offer in the Send tab!
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--bg)]/50">
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-bold text-[var(--fg)] truncate">{c.title}</p>
                        <p className="text-[11px] text-[var(--fg-muted)] line-clamp-1">{c.body}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          <a
                            href={normalizeDynamicHref(c.actionUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[10px] text-blue-500 hover:underline truncate max-w-[180px]"
                          >
                            {c.actionUrl}
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          </a>
                          {c.mediaUrl && (
                            <a
                              href={normalizeDynamicHref(c.mediaUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 rounded bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-rose-500 hover:underline"
                            >
                              {c.mediaType === "PDF" ? "PDF" : "Media"}
                              <ExternalLink className="h-2 w-2" />
                            </a>
                          )}
                          {c.extraUrl && (
                            <a
                              href={normalizeDynamicHref(c.extraUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-500 hover:underline"
                            >
                              {c.extraUrlLabel || "Extra Link"}
                              <ExternalLink className="h-2 w-2" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                          {c.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px]">
                        {c.audience === "EMAIL" ? c.targetEmail : c.audience}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {c.sentCount}/{c.totalTargeted}
                        </span>
                        <span className="block text-[10px] text-[var(--fg-muted)]">
                          Web: {c.webSent} • FCM: {c.fcmSent}
                          {c.failedCount > 0 ? ` • Fail: ${c.failedCount}` : ""}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[var(--fg-muted)] whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBSCRIBERS */}
      {subTab === "subscribers" && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              type="text"
              value={subSearch}
              onChange={(e) => setSubSearch(e.target.value)}
              placeholder="Search by email, platform, role..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 py-2 text-xs outline-none focus:border-blue-500"
            />
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] text-[var(--fg-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User / Role</th>
                    <th className="px-4 py-3 font-semibold">Channel</th>
                    <th className="px-4 py-3 font-semibold">Platform</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Last Active</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredSubscribers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[var(--fg-muted)]">
                        No subscribed devices found yet.
                      </td>
                    </tr>
                  ) : (
                    filteredSubscribers.map((s) => (
                      <tr key={s.id} className="hover:bg-[var(--bg)]/50">
                        <td className="px-4 py-3">
                          <p className="font-semibold">{s.userEmail || "Guest Visitor"}</p>
                          <p className="text-[10px] text-[var(--fg-muted)]">
                            {s.userRole || "USER"} {s.deviceLabel ? `• ${s.deviceLabel}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold",
                              s.channel === "FCM_ANDROID"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                            )}
                          >
                            {s.channel === "FCM_ANDROID" ? "FCM Android" : "Web Push"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[11px]">{s.platform}</td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              s.isActive
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            )}
                          >
                            {s.isActive ? "Active" : `Disabled (${s.failCount})`}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-[var(--fg-muted)] whitespace-nowrap">
                          {new Date(s.lastSeenAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteSubscriber(s.id)}
                            title="Remove subscriber"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS & ANDROID SETUP */}
      {subTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          {/* Master & Web Push (VAPID) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-blue-500" />
                  Web Push & Android PWA (VAPID)
                </h3>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Powers Chrome, Edge, Firefox, Safari iOS 16.4+, Android Chrome, and Android PWA/TWA.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerateVapid}
                  disabled={generatingVapid}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {generatingVapid ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate VAPID Keys
                </button>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.enabled}
                    onChange={(e) => setSettings((s) => ({ ...s, enabled: e.target.checked }))}
                    className="h-4 w-4 accent-blue-600"
                  />
                  Master Enabled
                </label>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">VAPID Public Key</label>
                <input
                  type="text"
                  value={settings.vapidPublicKey}
                  onChange={(e) => setSettings((s) => ({ ...s, vapidPublicKey: e.target.value }))}
                  placeholder="Click Generate VAPID Keys above"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold flex items-center justify-between">
                  <span>VAPID Private Key (server-only)</span>
                  <button
                    type="button"
                    onClick={() => setShowSecrets((v) => !v)}
                    className="inline-flex items-center gap-1 text-[10px] text-blue-500 cursor-pointer"
                  >
                    {showSecrets ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {showSecrets ? "Hide" : "Show"}
                  </button>
                </label>
                <input
                  type={showSecrets ? "text" : "password"}
                  value={vapidPrivateKeyInput}
                  onChange={(e) => setVapidPrivateKeyInput(e.target.value)}
                  placeholder={
                    settings.hasVapidPrivateKey
                      ? `Saved (${settings.maskedVapidPrivateKey}) — leave blank to keep`
                      : "Auto-filled when you generate keys"
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">VAPID Contact Subject</label>
                <input
                  type="text"
                  value={settings.vapidSubject}
                  onChange={(e) => setSettings((s) => ({ ...s, vapidSubject: e.target.value }))}
                  placeholder="mailto:support@degepe.com"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Default Click URL</label>
                <input
                  type="text"
                  value={settings.defaultClickUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, defaultClickUrl: e.target.value }))}
                  placeholder="/"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Client Opt-in Banner Settings */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Auto Opt-in Prompt Banner</h3>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Shown politely to visitors who haven&apos;t granted notification permission yet.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.promptEnabled}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, promptEnabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-blue-600"
                />
                Show Prompt
              </label>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-semibold">Prompt Title</label>
                <input
                  type="text"
                  value={settings.promptTitle}
                  onChange={(e) => setSettings((s) => ({ ...s, promptTitle: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Delay (seconds)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={settings.promptDelaySeconds}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      promptDelaySeconds: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Prompt Message</label>
              <input
                type="text"
                value={settings.promptBody}
                onChange={(e) => setSettings((s) => ({ ...s, promptBody: e.target.value }))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Native Android App (Firebase FCM HTTP v1) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-emerald-500" />
                  Native Android App (Firebase FCM HTTP v1)
                </h3>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  Required only for native Android APK / WebView wrapper push tokens (Android Chrome &
                  PWA already work via VAPID above).
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.fcmEnabled}
                  onChange={(e) => setSettings((s) => ({ ...s, fcmEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-emerald-600"
                />
                Enable FCM Android
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">
                Paste Firebase Service Account JSON (recommended — auto-fills all 3 fields)
              </label>
              <textarea
                rows={4}
                value={fcmServiceAccountJson}
                onChange={(e) => {
                  const val = e.target.value;
                  setFcmServiceAccountJson(val);
                  if (!val.trim()) {
                    setFcmJsonPreview(null);
                    return;
                  }
                  try {
                    const parsed = JSON.parse(val) as Record<string, unknown>;
                    const pid = typeof parsed.project_id === "string" ? parsed.project_id.trim() : "";
                    const mail = typeof parsed.client_email === "string" ? parsed.client_email.trim() : "";
                    const key = typeof parsed.private_key === "string" ? parsed.private_key.trim() : "";
                    if (pid && mail && key.includes("PRIVATE KEY")) {
                      setFcmJsonPreview({
                        ok: true,
                        msg: `Valid JSON detected — Project: ${pid} (${mail}). Click Save Push Settings to activate.`,
                      });
                      setSettings((s) => ({
                        ...s,
                        fcmEnabled: true,
                        fcmProjectId: pid,
                        fcmClientEmail: mail,
                      }));
                    } else {
                      setFcmJsonPreview({
                        ok: false,
                        msg: "JSON must include project_id, client_email, and private_key.",
                      });
                    }
                  } catch {
                    setFcmJsonPreview({
                      ok: false,
                      msg: "Invalid JSON format. Copy the complete downloaded Firebase service-account JSON file.",
                    });
                  }
                }}
                placeholder='{"type":"service_account","project_id":"...","client_email":"...","private_key":"-----BEGIN PRIVATE KEY-----..."}'
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] outline-none focus:border-emerald-500"
              />
              {fcmJsonPreview && (
                <p
                  className={cn(
                    "text-[11px] font-medium flex items-center gap-1.5 pt-1",
                    fcmJsonPreview.ok
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  )}
                >
                  {fcmJsonPreview.ok ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  )}
                  {fcmJsonPreview.msg}
                </p>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Firebase Project ID</label>
                <input
                  type="text"
                  value={settings.fcmProjectId}
                  onChange={(e) => setSettings((s) => ({ ...s, fcmProjectId: e.target.value }))}
                  placeholder="my-firebase-project"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Client Email</label>
                <input
                  type="text"
                  value={settings.fcmClientEmail}
                  onChange={(e) => setSettings((s) => ({ ...s, fcmClientEmail: e.target.value }))}
                  placeholder="firebase-adminsdk@..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Private Key (server-only)</label>
              <input
                type={showSecrets ? "text" : "password"}
                value={fcmPrivateKeyInput}
                onChange={(e) => setFcmPrivateKeyInput(e.target.value)}
                placeholder={
                  settings.hasFcmPrivateKey
                    ? `Saved (${settings.maskedFcmPrivateKey}) — leave blank to keep`
                    : "-----BEGIN PRIVATE KEY-----..."
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] outline-none focus:border-emerald-500"
              />
            </div>

            {/* Android Kotlin Integration Snippet */}
            <div className="rounded-xl border border-[var(--border)] bg-slate-950 p-3.5 text-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-emerald-400">
                  Android WebView / Kotlin Bridge (Ready project in repo: android/)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(ANDROID_KOTLIN_SNIPPET);
                    setCopiedKotlin(true);
                    window.setTimeout(() => setCopiedKotlin(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10px] hover:bg-white/20 cursor-pointer"
                >
                  {copiedKotlin ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedKotlin ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto text-[10px] leading-relaxed font-mono text-slate-300">
                {ANDROID_KOTLIN_SNIPPET}
              </pre>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
            >
              {savingSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Push Settings
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
