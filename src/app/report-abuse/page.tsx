"use client";

import { useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { BRAND } from "@/config/brand";

export default function ReportAbusePage() {
  const [sent, setSent] = useState(false);
  const [targetUrl, setTargetUrl] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [reason, setReason] = useState("Phishing or Malware");
  const [details, setDetails] = useState("");
  const { submitSafetyReport } = usePlatformStore();
  const { user } = useLocalAuth();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cat =
      reason.includes("Phishing")
        ? "PHISHING"
        : reason.includes("Impersonation")
          ? "IMPERSONATION"
          : reason.includes("Copyright")
            ? "IP_VIOLATION"
            : reason.includes("Bot")
              ? "SPAM"
              : reason.includes("Scam")
                ? "SCAM"
                : "OTHER";
    submitSafetyReport({
      reporterEmail: reporterEmail.trim() || user?.email || "anonymous",
      targetType: targetUrl.includes("/bio/") ? "BIO_PAGE" : targetUrl.includes("/battle") ? "BATTLE" : "CREATOR",
      targetLabel: targetUrl.trim() || "Reported item",
      category: cat,
      details: details.trim(),
    });
    setSent(true);
  }

  return (
    <LegalPageShell
      title="Report Abuse or Policy Violation"
      subtitle="Aligned with the EU Digital Services Act (DSA) notice-and-action principles and India IT Act takedown expectations. Report impersonation, phishing, malware, trademark violations, or prohibited content."
      badge="Trust & Safety"
    >
      <section className="grid gap-4 sm:grid-cols-3 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="font-bold text-[var(--fg)] mb-1">1. Submit Notice</h2>
          <p>Share the exact listing URL, violation category, and supporting evidence.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="font-bold text-[var(--fg)] mb-1">2. Human Review</h2>
          <p>Moderators inspect the report, verify domain safety, and log every decision in our audit trail.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="font-bold text-[var(--fg)] mb-1">3. Action &amp; Appeal</h2>
          <p>Confirmed violations are suspended immediately and blocked from accepting new bids.</p>
        </div>
      </section>

      {sent ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-9 w-9 text-[#10B981]" />
          <p className="text-base font-bold text-[var(--fg)]">Report Recorded for Moderation Review</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Thank you for helping keep {BRAND.name} safe. For urgent legal or trademark notices, email{" "}
            <strong>{BRAND.supportEmail}</strong>.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
            <ShieldAlert className="h-4 w-4 text-rose-500" />
            <span>Abuse &amp; Takedown Notice Form</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="abuse-url" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                Listing URL or ID
              </label>
              <input
                id="abuse-url"
                name="listingUrl"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
                placeholder="https://www.degepe.com/creator/..."
              />
            </div>
            <div>
              <label htmlFor="abuse-email" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                Your Email (Optional)
              </label>
              <input
                id="abuse-email"
                name="reporterEmail"
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
                placeholder="you@domain.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="abuse-reason" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
              Violation Category
            </label>
            <select
              id="abuse-reason"
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
            >
              <option>Phishing or Malware</option>
              <option>Impersonation / Fake Identity</option>
              <option>Copyright or Trademark Infringement</option>
              <option>Artificial Engagement / Bot Scam</option>
              <option>Illegal or Unsafe Content</option>
              <option>Malicious Bio Link / Ad Banner</option>
              <option>Other Policy Violation</option>
            </select>
          </div>

          <div>
            <label htmlFor="abuse-details" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
              Supporting Details
            </label>
            <textarea
              id="abuse-details"
              name="details"
              required
              minLength={15}
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
              placeholder="Describe the issue and include proof of ownership if reporting impersonation or trademark misuse..."
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] py-3 text-sm font-semibold text-white cursor-pointer"
          >
            Submit Notice to Trust &amp; Safety
          </button>
        </form>
      )}
    </LegalPageShell>
  );
}
