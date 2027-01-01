"use client";

import { useState, useEffect, useCallback } from "react";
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
  Palette,
  History,
  RefreshCw,
  Search,
  ToggleRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface EmailEventToggles {
  welcome: boolean;
  passwordReset: boolean;
  passwordChanged: boolean;
  paymentSuccess: boolean;
  paymentFailed: boolean;
  productDelivery: boolean;
  paymentSubmitted: boolean;
  paymentDecision: boolean;
  adminOrderAlerts: boolean;
}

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
  companyName: string;
  logoUrl: string;
  brandColor: string;
  supportEmail: string;
  footerTagline: string;
  adminAlertEmail: string;
  events: EmailEventToggles;
  source?: string;
}

interface EmailLogItem {
  id: string;
  event: string;
  toEmail: string;
  subject: string;
  status: "SENT" | "FAILED" | "SKIPPED";
  messageId?: string | null;
  error?: string | null;
  createdAt: string;
}

type SubTab = "server" | "branding" | "logs";
type TemplateKey =
  | "DEFAULT"
  | "WELCOME"
  | "PASSWORD_RESET"
  | "PASSWORD_CHANGED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED";

const DEFAULT_EVENTS: EmailEventToggles = {
  welcome: true,
  passwordReset: true,
  passwordChanged: true,
  paymentSuccess: true,
  paymentFailed: true,
  productDelivery: true,
  paymentSubmitted: true,
  paymentDecision: true,
  adminOrderAlerts: true,
};

const DEFAULT_FORM: EmailFormState = {
  enabled: false,
  provider: "GMAIL",
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  user: "support@degepe.com",
  pass: "",
  hasPassword: false,
  fromName: "Degepe",
  fromEmail: "support@degepe.com",
  replyTo: "support@degepe.com",
  companyName: "Degepe",
  logoUrl: "https://degepe.com/degepe-logo-uploaded.png",
  brandColor: "#EB5000",
  supportEmail: "support@degepe.com",
  footerTagline: "Global Creator Storefront, Discovery & Paid Promotion",
  adminAlertEmail: "support@degepe.com",
  events: { ...DEFAULT_EVENTS },
};

const EVENT_ROWS: Array<{ key: keyof EmailEventToggles; label: string; desc: string }> = [
  { key: "welcome", label: "Registration Welcome Mail", desc: "Sent automatically when a new user signs up" },
  { key: "passwordReset", label: "Password Reset Link", desc: "Single-use 60-minute reset link email" },
  { key: "passwordChanged", label: "Password Changed Alert", desc: "Security confirmation after password update" },
  { key: "paymentSuccess", label: "Payment Success Receipt", desc: "Confirmation & tax invoice for sponsorships/plans" },
  { key: "productDelivery", label: "Product / Course / Service Delivery", desc: "Order details, downloads & access link after checkout" },
  { key: "paymentFailed", label: "Payment Failed Notice", desc: "Failure reason & 1-click retry link email" },
  { key: "paymentSubmitted", label: "Manual Payment Pending Notice", desc: "Sent when manual payment awaits admin approval" },
  { key: "paymentDecision", label: "Manual Payment Approved/Rejected", desc: "Sent after admin reviews a manual payment" },
  { key: "adminOrderAlerts", label: "Admin Order Alerts", desc: "Notifies admin email on every paid/failed order" },
];

const PREVIEW_META: Record<TemplateKey, { badge: string; tone: string; title: string; body: string; cta: string }> = {
  DEFAULT: {
    badge: "SMTP Connected",
    tone: "bg-emerald-50 text-emerald-700",
    title: "Your email integration is working!",
    body: "All automatic customer, security, and order emails are ready to deliver with your company logo.",
    cta: "Open Admin Panel",
  },
  WELCOME: {
    badge: "Welcome Aboard",
    tone: "bg-emerald-50 text-emerald-700",
    title: "Welcome to Degepe!",
    body: "Your account is active. Launch your bio storefront, add products or courses, and start growing.",
    cta: "Open Dashboard",
  },
  PASSWORD_RESET: {
    badge: "Security Notice",
    tone: "bg-orange-50 text-[#EB5000]",
    title: "Reset your password",
    body: "Click the button below to choose a new password. This single-use link expires in 60 minutes.",
    cta: "Reset Password",
  },
  PASSWORD_CHANGED: {
    badge: "Password Updated",
    tone: "bg-emerald-50 text-emerald-700",
    title: "Your password was changed",
    body: "This confirms your account password was updated successfully. Contact support if this wasn't you.",
    cta: "Sign In Securely",
  },
  PAYMENT_SUCCESS: {
    badge: "Payment Confirmed",
    tone: "bg-emerald-50 text-emerald-700",
    title: "Thank you for your purchase!",
    body: "Invoice DGP-2026-0001 · Total ₹499.00. Instant access and full product/service details included below.",
    cta: "Access Product",
  },
  PAYMENT_FAILED: {
    badge: "Payment Failed",
    tone: "bg-rose-50 text-rose-700",
    title: "Your payment could not be completed",
    body: "No permanent charge was made. Any bank debit auto-refunds in 5–7 days. Retry anytime below.",
    cta: "Retry Payment",
  },
};

export function AdminEmailSettingsTab() {
  const [subTab, setSubTab] = useState<SubTab>("server");
  const [form, setForm] = useState<EmailFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [testTo, setTestTo] = useState("support@degepe.com");
  const [previewTemplate, setPreviewTemplate] = useState<TemplateKey>("PAYMENT_SUCCESS");
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  // Logs state
  const [logs, setLogs] = useState<EmailLogItem[]>([]);
  const [logStats, setLogStats] = useState({ total: 0, sent: 0, failed: 0, skipped: 0 });
  const [logsLoading, setLogsLoading] = useState(false);
  const [logStatus, setLogStatus] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");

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
          settings?: Partial<EmailFormState> & { hasPassword?: boolean; source?: string };
        };
        if (!cancelled && res.ok && data.settings) {
          setForm({
            ...DEFAULT_FORM,
            ...data.settings,
            events: { ...DEFAULT_EVENTS, ...(data.settings.events || {}) },
            pass: "",
          });
          if (data.settings.user) setTestTo(data.settings.user);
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

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const qs = new URLSearchParams({ status: logStatus, q: logSearch, limit: "100" });
      const res = await fetch(`/api/v1/admin/email-logs?${qs.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        logs?: EmailLogItem[];
        stats?: { total: number; sent: number; failed: number; skipped: number };
      };
      if (res.ok && data.ok) {
        setLogs(data.logs || []);
        if (data.stats) setLogStats(data.stats);
      }
    } catch {
      // ignore
    } finally {
      setLogsLoading(false);
    }
  }, [logStatus, logSearch]);

  useEffect(() => {
    if (subTab === "logs") void loadLogs();
  }, [subTab, loadLogs]);

  function applyGmailPreset() {
    setForm((prev) => ({
      ...prev,
      enabled: true,
      provider: "GMAIL",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      user: prev.user || "support@degepe.com",
      fromName: prev.fromName || "Degepe",
      fromEmail: prev.fromEmail || "support@degepe.com",
      replyTo: prev.replyTo || "support@degepe.com",
    }));
    setNotice({
      ok: true,
      msg: "Gmail preset applied! Enter your 16-character Google App Password and click Save.",
    });
  }

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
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
          companyName: form.companyName,
          logoUrl: form.logoUrl,
          brandColor: form.brandColor,
          supportEmail: form.supportEmail,
          footerTagline: form.footerTagline,
          adminAlertEmail: form.adminAlertEmail,
          events: form.events,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        settings?: Partial<EmailFormState> & { hasPassword?: boolean; source?: string };
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Failed to save email settings." });
        return;
      }
      if (data.settings) {
        setForm({
          ...DEFAULT_FORM,
          ...data.settings,
          events: { ...DEFAULT_EVENTS, ...(data.settings.events || {}) },
          pass: "",
        });
      }
      setNotice({ ok: true, msg: "Email settings, branding & auto-triggers saved securely!" });
    } catch {
      setNotice({ ok: false, msg: "Network error while saving email settings." });
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest(template: TemplateKey = previewTemplate) {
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
          template,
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
            companyName: form.companyName,
            logoUrl: form.logoUrl,
            brandColor: form.brandColor,
            supportEmail: form.supportEmail,
            footerTagline: form.footerTagline,
          },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "SMTP test failed. Check credentials & App Password." });
        return;
      }
      setNotice({ ok: true, msg: data.message || `Test email sent to ${testTo}!` });
      if (subTab === "logs") void loadLogs();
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

  const activePreview = PREVIEW_META[previewTemplate];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Mail className="h-5 w-5" style={{ color: "var(--accent)" }} />
            <h2 className="text-base font-bold text-[var(--fg)]">Email Automation &amp; Branding Hub</h2>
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
            Manage SMTP, company logo branding, automatic triggers (registration, password reset/change, payments, product delivery), and delivery logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={applyGmailPreset}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 text-xs font-bold cursor-pointer hover:opacity-90"
            style={{ color: "var(--accent)" }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Gmail Preset
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-60 hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? "Saving..." : "Save All"}
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-bold">
        {[
          { id: "server" as const, label: "SMTP & Server", icon: Server },
          { id: "branding" as const, label: "Branding & Triggers", icon: Palette },
          { id: "logs" as const, label: "Delivery Logs", icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 transition-colors cursor-pointer",
                subTab === t.id
                  ? "text-white"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={subTab === t.id ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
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
          {notice.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          <span>{notice.msg}</span>
        </div>
      )}

      {/* SUB-TAB 1: SMTP & SERVER */}
      {subTab === "server" && (
        <div className="grid gap-5 lg:grid-cols-3">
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
                  {prov === "GMAIL" ? "Gmail / Workspace" : "Custom SMTP"}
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
                <label className="block font-semibold text-[var(--fg-muted)] mb-1">SMTP Username / Email</label>
                <input
                  required
                  value={form.user}
                  onChange={(e) => setForm((p) => ({ ...p, user: e.target.value }))}
                  placeholder="support@degepe.com"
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
                  placeholder="support@degepe.com"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--fg-muted)] mb-1">Reply-To</label>
                <input
                  type="email"
                  value={form.replyTo}
                  onChange={(e) => setForm((p) => ({ ...p, replyTo: e.target.value }))}
                  placeholder="support@degepe.com"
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
          </form>

          {/* Test Mail Card */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
              <h3 className="font-bold text-sm text-[var(--fg)]">Send Test Email</h3>
              <p className="text-[var(--fg-muted)]">Choose any template and verify SMTP delivery immediately.</p>
              <select
                value={previewTemplate}
                onChange={(e) => setPreviewTemplate(e.target.value as TemplateKey)}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              >
                <option value="DEFAULT">SMTP Test Confirmation</option>
                <option value="WELCOME">Registration Welcome</option>
                <option value="PASSWORD_RESET">Password Reset Link</option>
                <option value="PASSWORD_CHANGED">Password Changed Alert</option>
                <option value="PAYMENT_SUCCESS">Payment Success &amp; Product Delivery</option>
                <option value="PAYMENT_FAILED">Payment Failed Alert</option>
              </select>
              <input
                type="email"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
                placeholder="neha.kapoor@gmail.com"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
              <button
                type="button"
                disabled={testing}
                onClick={() => void handleSendTest(previewTemplate)}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)] text-xs font-bold cursor-pointer disabled:opacity-60 hover:bg-[var(--accent-soft)]"
                style={{ color: "var(--accent)" }}
              >
                {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {testing ? "Sending Test..." : "Send Test Email"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: BRANDING, LOGO & AUTO TRIGGERS */}
      {subTab === "branding" && (
        <div className="grid gap-5 lg:grid-cols-5">
          <div className="lg:col-span-3 space-y-5">
            {/* Branding Card */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
              <h3 className="font-bold text-sm text-[var(--fg)] flex items-center gap-2">
                <Palette className="h-4 w-4" style={{ color: "var(--accent)" }} /> Email Branding &amp; Company Logo
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-[var(--fg-muted)] mb-1">Company Name</label>
                  <input
                    value={form.companyName}
                    onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder="Degepe"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--fg-muted)] mb-1">Brand Accent Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={form.brandColor}
                      onChange={(e) => setForm((p) => ({ ...p, brandColor: e.target.value }))}
                      className="h-10 w-12 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1 cursor-pointer"
                    />
                    <input
                      value={form.brandColor}
                      onChange={(e) => setForm((p) => ({ ...p, brandColor: e.target.value }))}
                      className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[var(--fg)]"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[var(--fg-muted)] mb-1">Company Logo URL (shown at top of every email)</label>
                <input
                  value={form.logoUrl}
                  onChange={(e) => setForm((p) => ({ ...p, logoUrl: e.target.value }))}
                  placeholder="https://degepe.com/degepe-logo-uploaded.png"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold text-[var(--fg-muted)] mb-1">Support Email</label>
                  <input
                    type="email"
                    value={form.supportEmail}
                    onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))}
                    placeholder="support@degepe.com"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--fg-muted)] mb-1">Admin Alert Email</label>
                  <input
                    type="email"
                    value={form.adminAlertEmail}
                    onChange={(e) => setForm((p) => ({ ...p, adminAlertEmail: e.target.value }))}
                    placeholder="admin@degepe.com"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[var(--fg-muted)] mb-1">Footer Tagline</label>
                <input
                  value={form.footerTagline}
                  onChange={(e) => setForm((p) => ({ ...p, footerTagline: e.target.value }))}
                  placeholder="Global Creator Storefront, Discovery & Paid Promotion"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
            </div>

            {/* Automation Toggles */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
              <h3 className="font-bold text-sm text-[var(--fg)] flex items-center gap-2">
                <ToggleRight className="h-4 w-4" style={{ color: "var(--accent)" }} /> Automated Email Triggers
              </h3>
              <div className="divide-y divide-[var(--border)]">
                {EVENT_ROWS.map((row) => (
                  <label
                    key={row.key}
                    className="flex items-center justify-between gap-4 py-2.5 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--fg)]">{row.label}</p>
                      <p className="text-[11px] text-[var(--fg-muted)]">{row.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.events[row.key]}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          events: { ...p.events, [row.key]: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 shrink-0 accent-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Live Branded Email Preview */}
          <div className="lg:col-span-2 space-y-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[#f4f5f7] p-4 space-y-3 sticky top-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Live Template Preview
                </p>
                <select
                  value={previewTemplate}
                  onChange={(e) => setPreviewTemplate(e.target.value as TemplateKey)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700"
                >
                  <option value="WELCOME">Welcome</option>
                  <option value="PASSWORD_RESET">Password Reset</option>
                  <option value="PASSWORD_CHANGED">Password Changed</option>
                  <option value="PAYMENT_SUCCESS">Payment &amp; Delivery</option>
                  <option value="PAYMENT_FAILED">Payment Failed</option>
                  <option value="DEFAULT">SMTP Test</option>
                </select>
              </div>
              <div className="flex justify-center py-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.logoUrl || "/degepe-logo-uploaded.png"}
                  alt={form.companyName}
                  className="h-8 w-auto max-w-[180px] object-contain"
                />
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm text-left">
                <div className="h-1 w-full" style={{ backgroundColor: form.brandColor }} />
                <div className="p-4 space-y-2.5">
                  <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider", activePreview.tone)}>
                    {activePreview.badge}
                  </span>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    {activePreview.title.replace("Degepe", form.companyName || "Degepe")}
                  </h4>
                  <p className="text-[11px] leading-relaxed text-slate-600">{activePreview.body}</p>
                  <div className="pt-1">
                    <span
                      className="inline-block rounded-lg px-4 py-1.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: form.brandColor }}
                    >
                      {activePreview.cta}
                    </span>
                  </div>
                  <p className="pt-2 border-t border-slate-100 text-[9px] text-slate-400">
                    {form.companyName} — {form.footerTagline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={testing}
                onClick={() => void handleSendTest(previewTemplate)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60 hover:bg-slate-800"
              >
                <Send className="h-3.5 w-3.5" /> Send This Preview to {testTo || "Email"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DELIVERY LOGS */}
      {subTab === "logs" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { label: "Total Logged", val: logStats.total, cls: "text-[var(--fg)]" },
              { label: "Sent", val: logStats.sent, cls: "text-emerald-600" },
              { label: "Failed", val: logStats.failed, cls: "text-rose-600" },
              { label: "Skipped", val: logStats.skipped, cls: "text-amber-600" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{s.label}</p>
                <p className={cn("text-xl font-extrabold tabular-nums mt-0.5", s.cls)}>{s.val}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search email, subject, event..."
                  className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)]"
                />
              </div>
              <select
                value={logStatus}
                onChange={(e) => setLogStatus(e.target.value)}
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)]"
              >
                <option value="ALL">All Statuses</option>
                <option value="SENT">Sent</option>
                <option value="FAILED">Failed</option>
                <option value="SKIPPED">Skipped</option>
              </select>
              <button
                type="button"
                onClick={() => void loadLogs()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", logsLoading && "animate-spin")} /> Refresh
              </button>
            </div>

            {logs.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--fg-muted)]">
                {logsLoading ? "Loading delivery logs..." : "No email logs found yet. Emails sent automatically or via test will appear here."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Event</th>
                      <th className="py-2 pr-3">Recipient</th>
                      <th className="py-2 pr-3">Subject</th>
                      <th className="py-2">Time (UTC)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {logs.map((log) => (
                      <tr key={log.id} className="align-top">
                        <td className="py-2.5 pr-3">
                          <span
                            className={cn(
                              "inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              log.status === "SENT"
                                ? "bg-emerald-500/15 text-emerald-600"
                                : log.status === "FAILED"
                                  ? "bg-rose-500/15 text-rose-600"
                                  : "bg-amber-500/15 text-amber-600"
                            )}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[10px] text-[var(--fg-muted)]">{log.event}</td>
                        <td className="py-2.5 pr-3 font-medium text-[var(--fg)]">{log.toEmail}</td>
                        <td className="py-2.5 pr-3">
                          <p className="text-[var(--fg)]">{log.subject}</p>
                          {log.error && <p className="text-[10px] text-rose-500 mt-0.5">{log.error}</p>}
                        </td>
                        <td className="py-2.5 text-[10px] text-[var(--fg-muted)] whitespace-nowrap">
                          {log.createdAt.replace("T", " ").slice(0, 16)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
