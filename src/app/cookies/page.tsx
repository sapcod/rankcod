import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Cookie Policy",
  description: `How ${BRAND.name} uses essential, analytics, and sponsored ad preference cookies and how you can manage them.`,
};

const COOKIE_ROWS = [
  {
    name: "cr_session",
    category: "Essential",
    purpose: "Secure HTTP-only authentication session cookie.",
    duration: "7 days (or until logout)",
  },
  {
    name: "theme",
    category: "Essential / Preference",
    purpose: "Remembers your chosen Light or Dark display mode.",
    duration: "Persistent (local storage)",
  },
  {
    name: "crestrank_cookie_consent_v1",
    category: "Essential",
    purpose: "Stores your cookie consent choices, timestamp, and policy version.",
    duration: "12 months / until updated",
  },
  {
    name: "crestrank_visitor_id",
    category: "Essential / Fraud Prevention",
    purpose: "Session-scoped identifier used solely to prevent duplicate CPC clicks and repeat spam actions. Never sold or used for cross-site tracking.",
    duration: "Current browser session",
  },
  {
    name: "crestrank_platform_v1",
    category: "Essential / Functional",
    purpose: "Preserves local theme, layout, Bio Page preview, and media framing preferences in preview mode.",
    duration: "Persistent (local storage)",
  },
  {
    name: "analytics_opt_in",
    category: "Analytics (Optional)",
    purpose: "Helps measure aggregate traffic, page speed, and leaderboard usage. Off by default.",
    duration: "Only set if you consent",
  },
  {
    name: "ad_preferences_opt_in",
    category: "Marketing (Optional)",
    purpose: "Helps measure sponsored banner click effectiveness and reduce repetition. Off by default.",
    duration: "Only set if you consent",
  },
];

export default function CookiesPage() {
  return (
    <LegalPageShell
      title="Cookie Policy"
      subtitle={`Plain-language summary of cookies and local storage used on ${BRAND.name}, with granular consent controls.`}
      badge="Cookies & Consent"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">1. What Are Cookies?</h2>
        <p>
          Cookies and similar browser storage technologies are small text entries saved on your device when you visit a website. They help keep you securely signed in, remember preferences like Dark Mode, and honor your privacy choices.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-6 py-4">
          <h2 className="text-lg font-bold text-[var(--fg)]">2. Cookies We Use</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
              <tr>
                <th className="px-5 py-3 font-semibold">Cookie / Key</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Purpose</th>
                <th className="px-5 py-3 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {COOKIE_ROWS.map((row) => (
                <tr key={row.name}>
                  <td className="px-5 py-3.5 font-mono font-semibold text-[var(--fg)]">{row.name}</td>
                  <td className="px-5 py-3.5">{row.category}</td>
                  <td className="px-5 py-3.5">{row.purpose}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">{row.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">3. How to Change Your Choices Anytime</h2>
        <p>
          Click <strong>&ldquo;Cookie Settings&rdquo;</strong> in the footer at any time to reopen the bottom cookie consent popup, inspect categories, accept all, or reject all non-essential cookies. You can also clear cookies directly in your browser settings.
        </p>
      </section>
    </LegalPageShell>
  );
}
