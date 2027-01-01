"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Send, ShieldCheck } from "lucide-react";
import { useCommunityStore } from "@/lib/community-store";
import { useLocalAuth } from "@/lib/client-auth";
import { BRAND } from "@/config/brand";

type GrievanceCategory =
  | "MODERATION_APPEAL"
  | "CONTENT_TAKEDOWN"
  | "PRIVACY_DPDP"
  | "BILLING_DISPUTE"
  | "SAFETY_CONCERN"
  | "OTHER";

export function GrievanceAppealForm() {
  const { submitGrievanceAppeal, community } = useCommunityStore();
  const { user } = useLocalAuth();

  const [name, setName] = useState(user?.displayName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [category, setCategory] = useState<GrievanceCategory>("MODERATION_APPEAL");
  const [referenceId, setReferenceId] = useState("");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanEmail = (email || user?.email || "").trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Please enter a valid email address so our Grievance Officer can reply.");
      return;
    }
    if (!subject.trim() || details.trim().length < 10) {
      setError("Please provide a subject and at least 10 characters explaining your grievance or appeal.");
      return;
    }

    const report = submitGrievanceAppeal({
      reporterEmail: cleanEmail,
      reporterName: (name || user?.displayName || cleanEmail.split("@")[0]).trim(),
      subject,
      category,
      details,
      referenceId: referenceId.trim() || undefined,
    });
    setSubmittedRef(report.id);
    setSubject("");
    setDetails("");
    setReferenceId("");
  }

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-[var(--fg)] flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          Submit a Grievance or Moderation Appeal
        </h2>
        <p className="text-xs text-[var(--fg-muted)]">
          Requests are logged directly into our audited Moderation &amp; Grievance Queue ({community.settings.grievanceContactEmail || BRAND.supportEmail}).
        </p>
      </div>

      {submittedRef ? (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 space-y-2.5 text-sm">
          <p className="flex items-center gap-2 font-extrabold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" /> Grievance Logged Successfully
          </p>
          <p className="text-xs text-[var(--fg-secondary)]">
            Reference ID: <code className="rounded bg-[var(--surface)] px-2 py-0.5 font-mono font-bold">{submittedRef}</code>
          </p>
          <p className="text-xs text-[var(--fg-secondary)]">
            Our moderation &amp; compliance team will acknowledge this within 24 hours. You can also follow up via email at{" "}
            <a href={`mailto:${BRAND.supportEmail}?subject=${encodeURIComponent(`Grievance ${submittedRef}`)}`} className="font-bold underline">
              {BRAND.supportEmail}
            </a>.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
            >
              Submit Another Request
            </button>
            <Link
              href="/community"
              className="rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Back to Community
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Your Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Your Email *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="arjun.sharma@gmail.com"
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GrievanceCategory)}
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
              >
                <option value="MODERATION_APPEAL">Moderation / Enforcement Appeal</option>
                <option value="CONTENT_TAKEDOWN">Content Takedown Request</option>
                <option value="PRIVACY_DPDP">Privacy / Data Request (DPDP)</option>
                <option value="SAFETY_CONCERN">Harassment or Safety Concern</option>
                <option value="BILLING_DISPUTE">Billing / Payment Dispute</option>
                <option value="OTHER">Other Grievance</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Post / Ticket / Order ID (optional)</span>
              <input
                type="text"
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g., post-12345"
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[var(--fg)]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-bold text-[var(--fg)]">Subject *</span>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary of your request or appeal"
              className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-bold text-[var(--fg)]">Details *</span>
            <textarea
              rows={5}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the issue clearly including dates, links, or reasons for your appeal..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/12 px-3 py-2 font-semibold text-rose-600">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Link href="/community-guidelines" className="font-bold text-[var(--accent)] hover:underline">
              Review Community Guidelines →
            </Link>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Send className="h-3.5 w-3.5" /> Submit Grievance / Appeal
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
