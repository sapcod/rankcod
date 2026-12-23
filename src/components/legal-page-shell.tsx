import Link from "next/link";
import { ArrowLeft, AlertTriangle } from "lucide-react";

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  badge: string;
  lastUpdated?: string;
  showLegalNotice?: boolean;
  children: React.ReactNode;
}

const RELATED_LINKS = [
  { label: "Rules", href: "/rules" },
  { label: "FAQ", href: "/faq" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Voting Policy", href: "/voting-policy" },
  { label: "Battle Rules", href: "/battle-rules" },
  { label: "Battles", href: "/battles" },
  { label: "Acceptable Use", href: "/acceptable-use" },
  { label: "Advertising Policy", href: "/advertising-policy" },
  { label: "Community Guidelines", href: "/community-guidelines" },
  { label: "IP Policy", href: "/ip-policy" },
  { label: "Grievance", href: "/grievance" },
  { label: "Methodology", href: "/methodology" },
  { label: "Disclosure", href: "/disclosure" },
  { label: "Accessibility", href: "/accessibility" },
  { label: "Security", href: "/security" },
  { label: "Imprint", href: "/imprint" },
  { label: "Supported Countries", href: "/supported-countries" },
  { label: "Status", href: "/status" },
  { label: "Platforms", href: "/platforms" },
  { label: "Hall of Fame", href: "/hall-of-fame" },
  { label: "Winners", href: "/winners" },
  { label: "Report Abuse", href: "/report-abuse" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function LegalPageShell({
  title,
  subtitle,
  badge,
  lastUpdated = "December 23, 2026",
  showLegalNotice = false,
  children,
}: LegalPageShellProps) {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Leaderboard
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-[11px] font-semibold text-[#2563EB]">
            {badge}
          </span>
          <span className="text-xs text-[var(--fg-muted)]">
            Last updated: {lastUpdated}
          </span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-[var(--fg)]">
          {title}
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed">
          {subtitle}
        </p>
      </div>

      {showLegalNotice && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <strong>Compliance &amp; Legal Review Notice:</strong> This document is structured for India (DPDP Act 2023, DPDP Rules 2025 phased rollout, IT Act, Consumer Protection Act, GST/FEMA awareness) and international frameworks (EU/UK GDPR, EU Digital Services Act, applicable US state privacy laws). It is <strong>not legal advice</strong> — please have qualified legal and tax counsel review and finalize all terms prior to accepting live production payments.
          </p>
        </div>
      )}

      <div className="space-y-6 text-sm leading-relaxed text-[var(--fg-muted)]">
        {children}
      </div>

      {/* Related Documentation Footer Navigation */}
      <div className="border-t border-[var(--border)] pt-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Help &amp; Global Compliance Pages
        </p>
        <div className="flex flex-wrap gap-2">
          {RELATED_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:border-[#2563EB]/50 hover:text-[var(--fg)] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
