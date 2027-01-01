import { CheckCircle2, Info } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Service Status" };

const COMPONENTS = [
  { name: "Web Application (Next.js App Router)", status: "Operational", ok: true },
  { name: "Leaderboard & Bidding Engine", status: "Operational (Demo Store Active)", ok: true },
  { name: "Cookie Consent & Compliance Pages", status: "Operational", ok: true },
  { name: "PostgreSQL Database", status: "External Setup Required", ok: false },
  { name: "Stripe / PayPal Live Webhooks", status: "Sandbox Mode (Awaiting Live Credentials)", ok: false },
];

export default function StatusPage() {
  return (
    <LegalPageShell
      title="Service Status"
      subtitle="Honest operational status of platform modules and external production integrations."
      badge="System Health"
    >
      <section className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {COMPONENTS.map((c) => (
          <div key={c.name} className="flex items-center justify-between gap-4 px-5 py-4 text-xs">
            <span className="font-semibold text-[var(--fg)]">{c.name}</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                c.ok
                  ? "bg-emerald-500/10 text-[#10B981]"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {c.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
              {c.status}
            </span>
          </div>
        ))}
      </section>
    </LegalPageShell>
  );
}
