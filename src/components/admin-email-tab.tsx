"use client";

import { useState, useEffect } from "react";
import {
  Mail,
  Save,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  Server,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface EmailFormState {
  enabled: boolean;
  provider: "GMAIL" | "SMTP";
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  hasPassword: boolean;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  source?: string;
}

const DEFAULT_FORM: EmailFormState = {
  enabled: false,
  provider: "GMAIL",
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  user: "degepe.com@gmail.com",
  pass: "",
  hasPassword: false,
  fromName: "Degepe",
  fromEmail: "degepe.com@gmail.com",
  replyTo: "degepe.com@gmail.com",
};

export function AdminEmailSettingsTab() {
  const [form, setForm] = useState<EmailFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [testTo, setTestTo] = useState("degepe.com@gmail.com");
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/v1/admin/email-settings", {
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json()) as {
          ok?: boolean;
          settings?: Omit<EmailFormState, "pass"> & { hasPassword: boolean; source?: string };
        };
        if (!cancelled && res.ok && data.settings) {
          setForm({
            ...DEFAULT_FORM,
            ...data.settings,
            pass: "",
          });
          if (data.settings.user) {
            setTestTo(data.settings.user);
          }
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

  function applyGmailPreset() {
    setForm((prev) => ({
      ...prev,
      enabled: true,
      provider: "GMAIL",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: prev.user || "degepe.com@gmail.com",
      fromName: prev.fromName || "Degepe",
      fromEmail: prev.fromEmail || "degepe.com@gmail.com",
      replyTo: prev.replyTo || "degepe.com@gmail.com",
    }));
    setNotice({
      ok: true,
      msg: "Gmail preset applied! Enter your 16-character Google App Password and click Save.",
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/email-settings", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: form.enabled,
          provider: form.provider,
          host: form.host,
          port: Number(form.port) || 465,
          secure: form.secure,
          user: form.user,
          pass: form.pass || undefined,
          fromName: form.fromName,
          fromEmail: form.fromEmail,
          replyTo: form.replyTo,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        settings?: Omit<EmailFormState, "pass"> & { hasPassword: boolean; source?: string };
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Failed to save email settings." });
        return;
      }
      if (data.settings) {
        setForm({ ...DEFAULT_FORM, ...data.settings, pass: "" });
      }
      setNotice({ ok: true, msg: "Email / SMTP settings saved securely to the server!" });
    } catch {
      setNotice({ ok: false, msg: "Network error while saving email settings." });
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest() {
    if (!testTo.includes("@")) {
      setNotice({ ok: false, msg: "Please enter a valid recipient email for the test." });
      return;
    }
    setTesting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/email-settings/test", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: testTo.trim(),
          override: {
            provider: form.provider,
            host: form.host,
            port: Number(form.port) || 465,
            secure: form.secure,
            user: form.user,
            pass: form.pass || undefined,
            fromName: form.fromName,
            fromEmail: form.fromEmail,
            replyTo: form.replyTo,
          },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "SMTP test failed. Check credentials & App Password." });
        return;
      }
      setNotice({ ok: true, msg: data.message || `Test email sent to ${testTo}!` });
    } catch {
      setNotice({ ok: false, msg: "Network error while sending test email." });
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-16 text-xs text-[var(--fg-muted)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading email settings...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5" style={{ color: "var(--accent)" }} />
            <h2 className="text-base font-bold text-[var(--fg)]">Email &amp; SMTP Integration</h2>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                form.enabled && form.hasPassword
                  ? "bg-emerald-500/15 text-[#10B981]"
                  : "bg-amber-500/15 text-amber-600"
              )}
            >
              {form.enabled && form.hasPassword ? "Active" : "Setup Needed"}
            </span>
          </div>
          <p className="text-xs text-[var(--fg-muted)]">
            Connect <strong className="text-[var(--fg)]">degepe.com@gmail.com</strong> (Gmail App Password) or any custom SMTP server for password resets, welcome emails, and payment approval notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={applyGmailPreset}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 text-xs font-bold cursor-pointer hover:opacity-90"
          style={{ color: "var(--accent)" }}
        >
          <Sparkles className="h-3.5 w-3.5" /> Apply Gmail Preset
        </button>
      </div>

      {notice && (
        <div
          className={cn(
            "flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
          )}
        >
          {notice.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
            <span className="font-bold text-sm text-[var(--fg)] flex items-center gap-2">
              <Server className="h-4 w-4 text-[var(--fg-muted)]" /> Mail Server Configuration
            </span>
            <label className="inline-flex items-center gap-2 font-bold text-[var(--fg)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                className="accent-[var(--accent)] h-4 w-4"
              />
              Enable Email Sending
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(["GMAIL", "SMTP"] as const).map((prov) => (
              <button
                key={prov}
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    provider: prov,
                    host: prov === "GMAIL" ? "smtp.gmail.com" : p.host,
                    port: prov === "GMAIL" ? 465 : p.port,
                    secure: prov === "GMAIL" ? true : p.secure,
                  }))
                }
                className={cn(
                  "rounded-xl border py-2.5 text-xs font-bold cursor-pointer transition-colors",
                  form.provider === prov
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                )}
              >
                {prov === "GMAIL" ? "Gmail (degepe.com@gmail.com)" : "Custom SMTP"}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">SMTP Host</label>
              <input
                required
                value={form.host}
                onChange={(e) => setForm((p) => ({ ...p, host: e.target.value }))}
                placeholder="smtp.gmail.com"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">Port</label>
              <input
                required
                type="number"
                value={form.port}
                onChange={(e) => {
                  const port = Number(e.target.value) || 465;
                  setForm((p) => ({ ...p, port, secure: port === 465 }));
                }}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">
                SMTP Username / Email
              </label>
              <input
                required
                value={form.user}
                onChange={(e) => setForm((p) => ({ ...p, user: e.target.value }))}
                placeholder="degepe.com@gmail.com"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">
                {form.provider === "GMAIL" ? "Gmail App Password (16 chars)" : "SMTP Password"}{" "}
                {form.hasPassword && <span className="text-emerald-600">(Saved)</span>}
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.pass}
                  onChange={(e) => setForm((p) => ({ ...p, pass: e.target.value }))}
                  placeholder={form.hasPassword ? "Leave blank to keep saved password" : "xxxx xxxx xxxx xxxx"}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3 pr-9 text-[var(--fg)] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] cursor-pointer"
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">From Name</label>
              <input
                value={form.fromName}
                onChange={(e) => setForm((p) => ({ ...p, fromName: e.target.value }))}
                placeholder="Degepe"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">From Email</label>
              <input
                type="email"
                value={form.fromEmail}
                onChange={(e) => setForm((p) => ({ ...p, fromEmail: e.target.value }))}
                placeholder="degepe.com@gmail.com"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--fg-muted)] mb-1">Reply-To</label>
              <input
                type="email"
                value={form.replyTo}
                onChange={(e) => setForm((p) => ({ ...p, replyTo: e.target.value }))}
                placeholder="degepe.com@gmail.com"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
            <label className="inline-flex items-center gap-2 text-[var(--fg-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.secure}
                onChange={(e) => setForm((p) => ({ ...p, secure: e.target.checked }))}
                className="accent-[var(--accent)]"
              />
              Use SSL/TLS (port 465). Uncheck for STARTTLS (port 587).
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl px-5 text-xs font-bold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving..." : "Save Email Settings"}
            </button>
          </div>

          {/* Gmail Quick Setup Help */}
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3.5 text-[11px] leading-relaxed text-[var(--fg-muted)]">
            <strong className="text-[var(--fg)]">How to connect Gmail (degepe.com@gmail.com):</strong>
            <ol className="list-decimal pl-4 mt-1 space-y-0.5">
              <li>Enable 2-Step Verification on your Google Account.</li>
              <li>Open Google Account → Security → <strong>App passwords</strong>.</li>
              <li>Create an app password named <strong>&ldquo;Degepe&rdquo;</strong> and copy the 16-character code.</li>
              <li>Paste it above, click <strong>Save Email Settings</strong>, then send a test email below.</li>
            </ol>
          </div>
        </form>

        {/* Right Column: Test Mail + Premium Template Preview */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-[var(--fg)]">Send Test Email</h3>
            <p className="text-[var(--fg-muted)]">
              Verify your Gmail/SMTP connection using the live Degepe branded email template.
            </p>
            <input
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="recipient@example.com"
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
            />
            <button
              type="button"
              disabled={testing}
              onClick={() => void handleSendTest()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)] text-xs font-bold cursor-pointer disabled:opacity-60 hover:bg-[var(--accent-soft)]"
              style={{ color: "var(--accent)" }}
            >
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {testing ? "Sending Test..." : "Send Test Email"}
            </button>
          </div>

          {/* Premium Template Preview */}
          <div className="rounded-2xl border border-[var(--border)] bg-[#f4f5f7] p-4 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 text-center">
              Live Template Preview
            </p>
            <div className="flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/degepe-logo-uploaded.png" alt="DEGEPE" className="h-7 w-auto object-contain" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-sm text-left">
              <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1818f5]">
                Security Notice
              </span>
              <h4 className="text-sm font-extrabold text-slate-900">Reset your password</h4>
              <p className="text-[11px] leading-relaxed text-slate-600">
                Click the button below to choose a new password for your Degepe account.
              </p>
              <div className="pt-1">
                <span className="inline-block rounded-lg bg-[#1818f5] px-4 py-1.5 text-[11px] font-bold text-white">
                  Reset Password
                </span>
              </div>
              <p className="pt-2 border-t border-slate-100 text-[9px] text-slate-400">
                Degepe — degepe.com
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
