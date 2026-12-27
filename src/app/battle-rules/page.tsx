import Link from "next/link";
import {
  Swords,
  ThumbsUp,
  ShieldCheck,
  Crown,
  Trophy,
  Clock,
  CalendarDays,
  Sparkles,
  CheckCircle2,
  XCircle,
  Ban,
  Scale,
  ArrowRight,
  Flag,
  Lock,
  Eye,
  Users,
  Award,
} from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Creator Battle Rules — Fair & Free Voting Guide",
  description:
    "Complete visual guide to Degepe Creator Battle rules: 100% free community voting, 1 vote per user, zero paid advantage, battle formats, DOs & DON'Ts, and anti-fraud protection.",
  path: "/battle-rules",
  badge: "BATTLE RULES",
  keywords: ["creator battle rules", "fair voting policy", "Degepe battles", "free voting"],
});

const CORE_PILLARS = [
  {
    icon: ThumbsUp,
    title: "100% Free Voting",
    desc: "Battle votes never cost money. You can never buy, boost, or sponsor battle votes.",
    color: "#059669",
    bg: "rgba(16,185,129,0.12)",
  },
  {
    icon: Lock,
    title: "1 Vote Per Matchup",
    desc: "Each logged-in member gets exactly 1 verified free vote per battle.",
    color: "var(--accent)",
    bg: "var(--accent-soft)",
  },
  {
    icon: Ban,
    title: "Zero Cash / Betting",
    desc: "No wagering, no cash prizes, no financial stakes — purely community recognition.",
    color: "#E11D48",
    bg: "rgba(225,29,72,0.12)",
  },
  {
    icon: Scale,
    title: "Separate From Bids",
    desc: "Battle rankings stay 100% separate from Sponsored Leaderboard bids ($1+).",
    color: "#7C3AED",
    bg: "rgba(124,58,237,0.12)",
  },
];

const BATTLE_STEPS = [
  {
    step: "STEP 1",
    title: "Challenge or Nominate",
    desc: "Send a 1v1 challenge or gather 10 community supports on the Nominate tab.",
    icon: Sparkles,
    color: "var(--accent)",
  },
  {
    step: "STEP 2",
    title: "Admin Review & Schedule",
    desc: "Admins confirm approved profiles, consent, duration, and attach the official banner.",
    icon: ShieldCheck,
    color: "#059669",
  },
  {
    step: "STEP 3",
    title: "Community Votes Free",
    desc: "Verified users cast 1 fair vote per battle with real-time percentage tracking.",
    icon: Users,
    color: "#E11D48",
  },
  {
    step: "STEP 4",
    title: "Crown & Archive",
    desc: "The winner takes the crown badge, streak count, and Hall of Fame entry.",
    icon: Crown,
    color: "#D97706",
  },
];

const BATTLE_FORMATS = [
  {
    title: "24-Hour Daily Battle",
    window: "00:00 – 23:59 UTC",
    desc: "Fast head-to-head creator duels featured on the main Live Battles grid.",
    icon: Clock,
    color: "var(--accent)",
    bg: "var(--accent-soft)",
  },
  {
    title: "Weekly Championship",
    window: "Monday – Sunday UTC",
    desc: "7-day community face-off between trending category leaders.",
    icon: CalendarDays,
    color: "#059669",
    bg: "rgba(16,185,129,0.12)",
  },
  {
    title: "Knockout Tournaments",
    window: "Multi-Round Bracket",
    desc: "Winners automatically advance from Quarterfinals → Semifinals → Final Cup.",
    icon: Trophy,
    color: "#D97706",
    bg: "rgba(245,158,11,0.14)",
  },
  {
    title: "Defend the Crown",
    window: "Title Defense Event",
    desc: "The reigning champion defends their verified streak against top challengers.",
    icon: Award,
    color: "#7C3AED",
    bg: "rgba(124,58,237,0.12)",
  },
];

const DOS_LIST = [
  "Share your battle link honestly with your real audience and fans.",
  "Keep profiles approved, public, and compliant with Community Guidelines.",
  "Encourage respectful, fun, and creative competition.",
  "Report suspicious voting spikes or impersonation accounts promptly.",
  "Accept opponent consent rules before a 1v1 challenge goes live.",
];

const DONTS_LIST = [
  "No self-voting using duplicate, fake, or automated bot accounts.",
  "No paying for votes, vote-exchange farms, or giveaway coercion.",
  "No betting, cash wagers, or financial rewards tied to battle outcomes.",
  "No defamatory, harassing, hateful, or misleading comparisons.",
  "No common-owner matchups where one person controls both profiles.",
];

export default function BattleRulesPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-8">
      {/* Unified Centered Animated Hero */}
      <section className="relative w-full overflow-hidden py-10 sm:py-14 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Scale className="h-3.5 w-3.5" /> Official Fair-Play Guide
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Creator Battle Rules
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Every battle on Degepe is built on <strong className="text-[var(--fg)]">100% free, transparent community voting</strong> with zero paid advantage and strict anti-fraud protection.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              href="/battles"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Swords className="h-4 w-4" /> Open Live Battles
            </Link>
            <Link
              href="/battles/challenge"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Challenge a Creator
            </Link>
          </div>
        </div>
      </section>

      <BattleArenaNav />

      {/* Crisp Visual Fair-Battle Diagram Banner */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-2.5">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--fg)]">
              How Fair 1v1 Voting Works
            </h2>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
              Every verified user gets exactly 1 free vote per matchup — no money buys battle votes, and suspicious bursts are automatically audited and filtered.
            </p>
            <div className="pt-1">
              <Link
                href="/report-abuse"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 text-xs font-bold text-rose-600 hover:bg-rose-500/10"
              >
                <Flag className="h-3.5 w-3.5" /> Report Violation
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center">
            <svg
              viewBox="0 0 380 220"
              className="w-full max-w-[380px] rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
              aria-label="Fair 1v1 Battle Diagram"
            >
              <circle cx="190" cy="110" r="88" fill="none" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="5 5" />
              <circle cx="190" cy="110" r="60" fill="none" stroke="currentColor" strokeOpacity="0.08" />
              <rect x="115" y="14" width="150" height="24" rx="12" fill="var(--accent)" />
              <text x="190" y="30" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF">100% FREE FAIR VOTE</text>
              <rect x="20" y="58" width="122" height="106" rx="16" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
              <circle cx="81" cy="92" r="20" fill="var(--accent)" fillOpacity="0.16" />
              <text x="81" y="97" textAnchor="middle" fontSize="14" fontWeight="900" fill="var(--accent)">A</text>
              <text x="81" y="128" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Creator A</text>
              <rect x="40" y="138" width="82" height="8" rx="4" fill="var(--accent)" />
              <text x="81" y="156" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--accent)">1 Vote / User</text>
              <circle cx="190" cy="111" r="20" fill="var(--surface)" stroke="var(--border)" strokeWidth="2" />
              <text x="190" y="115.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="currentColor">VS</text>
              <rect x="238" y="58" width="122" height="106" rx="16" fill="var(--surface)" stroke="#F43F5E" strokeWidth="2" />
              <circle cx="299" cy="92" r="20" fill="#F43F5E" fillOpacity="0.16" />
              <text x="299" y="97" textAnchor="middle" fontSize="14" fontWeight="900" fill="#F43F5E">B</text>
              <text x="299" y="128" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Creator B</text>
              <rect x="258" y="138" width="82" height="8" rx="4" fill="#F43F5E" />
              <text x="299" y="156" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F43F5E">1 Vote / User</text>
              <rect x="52" y="180" width="276" height="26" rx="13" fill="rgba(16,185,129,0.14)" />
              <text x="190" y="197" textAnchor="middle" fontSize="10" fontWeight="800" fill="#059669">✓ Zero Paid Boosts  ·  ✓ Anti-Bot Shield  ·  ✓ Audited</text>
            </svg>
          </div>
        </div>
      </section>

      {/* 4 Core Rule Pillars */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
          4 Non-Negotiable Core Rules
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5"
              >
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: item.bg, color: item.color }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-sm font-extrabold text-[var(--fg)]">{item.title}</h3>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How a Battle Works — 4-Step Visual Timeline */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 space-y-5">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-extrabold text-[var(--fg)]">How Every Battle Works</h2>
          <p className="text-xs text-[var(--fg-muted)]">
            From initial challenge to crowning the champion in 4 transparent steps.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BATTLE_STEPS.map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.step}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2 text-center"
              >
                <span className="inline-block rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--fg-muted)]">
                  {st.step}
                </span>
                <Icon className="mx-auto h-6 w-6" style={{ color: st.color }} />
                <h3 className="text-sm font-extrabold text-[var(--fg)]">{st.title}</h3>
                <p className="text-xs text-[var(--fg-muted)] leading-snug">{st.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Battle Formats Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
          Supported Battle Formats
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BATTLE_FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            return (
              <div
                key={fmt.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: fmt.bg, color: fmt.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                    {fmt.window}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[var(--fg)] pt-1">{fmt.title}</h3>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{fmt.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* DOs vs DON'Ts Side-by-Side Visual Comparison */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-[#10B981]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">What Is Allowed (DO&apos;s)</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">Healthy, fair community participation</p>
            </div>
          </div>
          <ul className="space-y-2.5 text-xs text-[var(--fg)]">
            {DOS_LIST.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600">
              <XCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">Strictly Prohibited (DON&apos;Ts)</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">Violations lead to vote removal or suspension</p>
            </div>
          </div>
          <ul className="space-y-2.5 text-xs text-[var(--fg)]">
            {DONTS_LIST.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <XCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Anti-Fraud & Moderation Shield */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">Anti-Fraud &amp; Integrity Protection</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Automated checks + human moderation keep every matchup trustworthy.
              </p>
            </div>
          </div>
          <Link
            href="/voting-policy"
            className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Full Voting Policy <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-start gap-2.5">
            <Eye className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--accent)" }} />
            <div>
              <p className="font-bold text-[var(--fg)]">Bot &amp; Spike Detection</p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Flags abnormal bursts and removes invalid automated votes.</p>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
            <div>
              <p className="font-bold text-[var(--fg)]">Audit-Logged Moderation</p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Every battle pause, approval, or reset is recorded in Admin Audit Logs.</p>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-start gap-2.5">
            <Flag className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
            <div>
              <p className="font-bold text-[var(--fg)]">Instant Abuse Reporting</p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Anyone can report unfair behavior for swift moderator review.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
