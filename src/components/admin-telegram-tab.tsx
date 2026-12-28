"use client";

import { useState, useEffect } from "react";
import {
  Send,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TelegramFormState {
  enabled: boolean;
  botToken: string;
  chatId: string;
  notifyOnRegistration: boolean;
  notifyOnPayment: boolean;
  notifyOnPaymentSubmitted: boolean;
  notifyOnPaymentApproved: boolean;
  notifyOnPaymentRejected: boolean;
  hasBotToken: boolean;
  maskedBotToken: string;
  source?: "database" | "env" | "unconfigured";
}

const DEFAULT_FORM: TelegramFormState = {
  enabled: false,
  botToken: "",
  chatId: "",
  notifyOnRegistration: true,
  notifyOnPayment: true,
  notifyOnPaymentSubmitted: true,
  notifyOnPaymentApproved: true,
  notifyOnPaymentRejected: false,
  hasBotToken: false,
  maskedBotToken: "",
};

export function AdminTelegramSettingsTab() {
  const [form, setForm] = useState<TelegramFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/v1/admin/telegram-settings", {
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as {
          ok?: boolean;
          settings?: Omit<TelegramFormState, "botToken">;
        };
        if (!cancelled && res.ok && data.settings) {
          setForm({
            ...DEFAULT_FORM,
            ...data.settings,
            botToken: "",
          });
        }
      } catch {
        // ignore load error
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload: Record<string, unknown> = {
        enabled: form.enabled,
        chatId: form.chatId.trim(),
        notifyOnRegistration: form.notifyOnRegistration,
        notifyOnPayment: form.notifyOnPayment,
        notifyOnPaymentSubmitted: form.notifyOnPaymentSubmitted,
        notifyOnPaymentApproved: form.notifyOnPaymentApproved,
        notifyOnPaymentRejected: form.notifyOnPaymentRejected,
      };
      if (form.botToken.trim().length > 0) {
        payload.botToken = form.botToken.trim();
      }

      const res = await fetch("/api/v1/admin/telegram-settings", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        settings?: Omit<TelegramFormState, "botToken">;
      };
      if (!res.ok || !data.ok || !data.settings) {
        setNotice({ ok: false, msg: data.error || "Could not save Telegram settings." });
        return;
      }

      setForm({
        ...DEFAULT_FORM,
        ...data.settings,
        botToken: "",
      });
      setNotice({ ok: true, msg: "Telegram alert settings saved to database!" });
    } catch {
      setNotice({ ok: false, msg: "Network error while saving Telegram settings." });
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    setNotice(null);
    try {
      const override: Record<string, string> = {};
      if (form.botToken.trim().length > 0) override.botToken = form.botToken.trim();
      if (form.chatId.trim().length > 0) override.chatId = form.chatId.trim();

      const res = await fetch("/api/v1/admin/telegram-settings/test", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.keys(override).length > 0 ? { override } : {}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Failed to send test alert." });
        return;
      }
      setNotice({
        ok: true,
        msg: data.message || "Test alert sent to your Telegram channel!",
      });
    } catch {
      setNotice({ ok: false, msg: "Network error while sending test alert." });
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-sm text-[var(--fg-muted)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading Telegram alert settings...
      </div>
    );
  }

  const isConnected = form.enabled && (form.hasBotToken || form.botToken.trim().length > 0) && form.chatId.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#229ED9]/15 text-[#229ED9]">
            <Send className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--fg)]">Telegram Alerts</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Instant notifications in your Telegram channel/chat for every new registration and payment.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            isConnected
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
          )}
        >
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              isConnected ? "bg-emerald-500" : "bg-amber-500"
            )}
          />
          {isConnected
            ? `Active (${form.source === "env" ? "Env" : "Database"})`
            : form.hasBotToken
              ? "Paused / Incomplete"
              : "Not Configured"}
        </span>
      </div>

      {notice && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
          )}
        >
          {notice.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-sm font-bold text-[var(--fg)]">Enable Telegram Notifications</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Master switch for all real-time Telegram alerts.
            </p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={form.enabled}
              onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
            />
            <div className="h-6 w-11 rounded-full bg-[var(--border)] transition peer-checked:bg-[#229ED9] after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">
              Bot Token (from @BotFather)
            </label>
            <div className="relative">
              <input
                type={showToken ? "text" : "password"}
                value={form.botToken}
                onChange={(e) => setForm((prev) => ({ ...prev, botToken: e.target.value }))}
                placeholder={
                  form.hasBotToken
                    ? `Saved: ${form.maskedBotToken} (leave blank to keep)`
                    : "123456789:ABCdefGHIjklMNO..."
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 pr-10 text-sm text-[var(--fg)] outline-none focus:border-[#229ED9]"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                aria-label={showToken ? "Hide bot token" : "Show bot token"}
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-[var(--fg-muted)]">
              Stored securely server-side in MySQL; never exposed to visitors.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">
              Channel / Chat ID
            </label>
            <input
              type="text"
              value={form.chatId}
              onChange={(e) => setForm((prev) => ({ ...prev, chatId: e.target.value }))}
              placeholder="@yourchannel or -1001234567890"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[#229ED9]"
            />
            <p className="text-[11px] text-[var(--fg-muted)]">
              Make sure your bot is added as an <strong>Admin</strong> in the target channel.
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            <MessageSquare className="h-3.5 w-3.5" /> Event Triggers
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              {
                key: "notifyOnRegistration" as const,
                title: "New User Registrations",
                desc: "Modal register & API v1 signup",
              },
              {
                key: "notifyOnPayment" as const,
                title: "Verified Payments",
                desc: "Razorpay captured, webhooks & Creator Studio sales",
              },
              {
                key: "notifyOnPaymentSubmitted" as const,
                title: "Manual Payment Submissions",
                desc: "Pending payment verification requests",
              },
              {
                key: "notifyOnPaymentApproved" as const,
                title: "Payment Approved Alerts",
                desc: "Admin-approved payment notifications",
              },
              {
                key: "notifyOnPaymentRejected" as const,
                title: "Payment Rejected Alerts",
                desc: "Admin-rejected payment notifications",
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 transition hover:border-[#229ED9]/60"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--fg)]">{item.title}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={form[item.key]}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[#229ED9]"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#229ED9] px-5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving..." : "Save Telegram Settings"}
          </button>

          <button
            type="button"
            disabled={testing || (!form.hasBotToken && !form.botToken.trim()) || !form.chatId.trim()}
            onClick={handleTest}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-semibold text-[var(--fg)] transition hover:bg-[var(--surface-muted)] disabled:opacity-50 cursor-pointer"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {testing ? "Sending..." : "Send Test Alert"}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 text-xs text-[var(--fg-muted)]">
        <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--fg)]">
          <Sparkles className="h-4 w-4 text-[#229ED9]" /> Quick 3-Step Setup Guide
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed">
          <li>
            Open <strong>@BotFather</strong> in Telegram, run <code>/newbot</code>, and copy the{" "}
            <strong>Bot Token</strong>.
          </li>
          <li>
            Open your Telegram Channel → <strong>Administrators</strong> → <strong>Add Admin</strong> →
            search your bot and enable <strong>Post Messages</strong>.
          </li>
          <li>
            Paste the Bot Token &amp; Channel ID (e.g. <code>@yourchannel</code> for public, or{" "}
            <code>-100xxxxxxxxxx</code> for private) above, click <strong>Save Telegram Settings</strong>,
            and click <strong>Send Test Alert</strong>.
          </li>
        </ol>
      </div>
    </div>
  );
}
