import Link from "next/link";
import { ArrowLeft, ShieldCheck, CheckCircle2, Zap, ThumbsUp, Trophy } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { BRAND } from "@/config/brand";

interface AuthSplitShellProps {
  children: React.ReactNode;
}

export function AuthSplitShell({ children }: AuthSplitShellProps) {
  return (
    <div className="fixed inset-0 z-50 flex min-h-screen w-full flex-col lg:flex-row overflow-y-auto bg-[var(--bg)]">
      {/* Left Half — Full Height, All Content Centered */}
      <div
        className="relative hidden lg:flex lg:w-1/2 flex-col items-center justify-between p-10 xl:p-14 border-r border-[var(--border)] overflow-hidden text-center"
        style={{
          backgroundColor: "var(--surface-tint-1)",
          backgroundImage:
            "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      >
        <div className="flex justify-center w-full">
          <BrandLogo />
        </div>

        <div className="mx-auto my-auto flex max-w-md flex-col items-center justify-center space-y-6 py-8 text-center">
          <div className="space-y-2.5">
            <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight text-[var(--fg)]">
              Discover, Vote &amp;{" "}
              <span style={{ color: "var(--accent)" }}>Promote Creators</span> in One Place
            </h1>
            <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
              Manage multiple social media profiles, support favourites with free daily votes, and track transparent sponsored rankings live.
            </p>
          </div>

          <div className="mx-auto w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                ● TOP 50 LIVE
              </span>
            </div>
            <svg viewBox="0 0 280 92" className="w-full h-22" fill="none" aria-hidden="true">
              <path
                d="M12 76 L68 56 L124 62 L182 30 L268 12"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 76 L68 56 L124 62 L182 30 L268 12 L268 88 L12 88 Z"
                fill="var(--accent)"
                fillOpacity="0.1"
              />
              <circle cx="68" cy="56" r="4" fill="var(--accent)" />
              <circle cx="182" cy="30" r="4" fill="var(--accent)" />
              <circle cx="268" cy="12" r="5" fill="#10B981" />
            </svg>
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[var(--fg-muted)]">
              <span>#3 Rising</span>
              <span>#2 Trending</span>
              <span className="text-[#10B981]">#1 Leader</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)]">
              <Trophy className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              Dual Leaderboards
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)]">
              <ThumbsUp className="h-3.5 w-3.5 text-[#10B981]" />
              Free Daily Voting
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)]">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              $1 Min Increment
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6 text-xs text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            Encrypted Sessions
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            Login Required to Vote
          </span>
        </div>
      </div>

      {/* Right Half — Full Height, Centered Form Content */}
      <div className="flex flex-1 lg:w-1/2 flex-col items-center justify-between p-6 sm:p-10 bg-[var(--surface)]">
        <div className="flex w-full max-w-md items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Website
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-6">{children}</div>

        <p className="text-center text-xs text-[var(--fg-muted)]">
          © {new Date().getFullYear()} {BRAND.name} · Support:{" "}
          <a href={`mailto:${BRAND.supportEmail}`} className="font-medium underline" style={{ color: "var(--accent)" }}>
            {BRAND.supportEmail}
          </a>
        </p>
      </div>
    </div>
  );
}
