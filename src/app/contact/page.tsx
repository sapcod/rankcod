"use client";

import { useState } from "react";
import { Mail, Globe2, Clock, CheckCircle2 } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <LegalPageShell
      title="Contact & Support"
      subtitle="Reach our team for billing inquiries, listing appeals, privacy/data requests, ad banner bookings, or compliance questions."
      badge="Support Desk"
    >
      <div className="grid gap-4 sm:grid-cols-3 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1.5">
          <Mail className="h-5 w-5 text-[#2563EB]" />
          <h2 className="font-bold text-[var(--fg)]">Direct Email</h2>
          <p className="break-all">{BRAND.supportEmail}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1.5">
          <Globe2 className="h-5 w-5 text-[#10B981]" />
          <h2 className="font-bold text-[var(--fg)]">Operator Jurisdiction</h2>
          <p>{BRAND.operatorCountry} (Global Online Platform)</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1.5">
          <Clock className="h-5 w-5 text-[#7C3AED]" />
          <h2 className="font-bold text-[var(--fg)]">Response Target</h2>
          <p>Within 1–2 business days (UTC)</p>
        </div>
      </div>

      {sent ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-9 w-9 text-[#10B981]" />
          <p className="text-base font-bold text-[var(--fg)]">Message Sent (Demo)</p>
          <p className="text-xs text-[var(--fg-muted)]">
            Connect your transactional email provider in production to deliver tickets directly to {BRAND.supportEmail}.
          </p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ct-name" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                Name
              </label>
              <input
                id="ct-name"
                name="name"
                required
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
                placeholder="Your name"
              />
            </div>
            <div>
              <label htmlFor="ct-email" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
                Email
              </label>
              <input
                id="ct-email"
                name="email"
                type="email"
                required
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
                placeholder="you@domain.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ct-topic" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
              Topic
            </label>
            <select
              id="ct-topic"
              name="topic"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
            >
              <option>Billing / Invoice / Refund</option>
              <option>Creator Bio Subscriptions &amp; Plans</option>
              <option>Featured CPC Campaigns &amp; Click Credits</option>
              <option>Display Banner Advertising (Smart Fit)</option>
              <option>Battle &amp; Tournament Sponsorship</option>
              <option>Listing Approval or Trust &amp; Safety Appeal</option>
              <option>Privacy / Data Deletion Request</option>
              <option>Legal / Compliance Inquiry</option>
              <option>General Support</option>
            </select>
          </div>

          <div>
            <label htmlFor="ct-msg" className="block text-xs font-semibold uppercase text-[var(--fg-muted)] mb-1">
              Message
            </label>
            <textarea
              id="ct-msg"
              name="message"
              required
              minLength={10}
              rows={4}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
              placeholder="Include your listing URL or invoice ID if relevant..."
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#2563EB] py-3 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            Send Message
          </button>
        </form>
      )}
    </LegalPageShell>
  );
}
