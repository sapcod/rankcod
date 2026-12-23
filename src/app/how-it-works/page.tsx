import Link from "next/link";
import { BRAND } from "@/config/brand";

export const metadata = { title: "How It Works" };

export default function HowItWorksPage() {
  const steps = [
    { step: "1", title: "Submit Your Property", desc: "Enter your public profile, channel, website, app, or store URL. We validate domains and screen for malicious links." },
    { step: "2", title: "Human Approval", desc: "Every new listing enters PENDING_REVIEW. Moderators approve eligible properties before they can appear publicly." },
    { step: "3", title: "Choose One Competition", desc: "Select Daily, Weekly, Monthly, or All-Time. Each competition is completely independent with its own balance." },
    { step: "4", title: "Bid Incrementally", desc: "Start at $1.00 USD. Raise your position by paying only the additional amount above your existing confirmed bid." },
    { step: "5", title: "Verified Confirmation", desc: "Signed payment webhooks atomically credit the USD ledger and update your public ranking with clear sponsored disclosure." },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">How {BRAND.name} Works</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          A transparent, paid promotional discovery platform—not gambling, betting, or fake engagement.
        </p>
      </div>
      <div className="space-y-4">
        {steps.map((s) => (
          <div key={s.step} className="flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-sm font-bold text-white">
              {s.step}
            </span>
            <div>
              <h2 className="font-bold">{s.title}</h2>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <Link href="/promote" className="inline-flex rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white">
        Promote Your Profile →
      </Link>
    </div>
  );
}
