"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Handshake,
  Plus,
  CheckCircle2,
  ShieldCheck,
  Globe2,
  Users,
  Sparkles,
  ArrowUpRight,
  Search,
  CalendarDays,
  Target,
  Wallet,
  Bookmark,
  MessageSquarePlus,
  Send,
  ChevronRight,
  Zap,
  Filter,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { PlatformIcon } from "@/components/creator-media";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

const PLATFORM_OPTIONS = [
  "ALL",
  "YouTube",
  "Instagram",
  "TikTok",
  "X",
  "Spotify",
  "Twitch",
  "Website",
];

const COLLAB_TYPES = [
  "Joint Video",
  "Paid UGC",
  "Barter Deal",
  "Business Partnership",
  "Podcast Guest",
  "Live Stream",
  "Backlink & Case Study",
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Post or Browse a Brief",
    desc: "Choose your platform, collab format (Joint Video, Barter, Podcast, UGC), audience size, and timeline in under 60 seconds.",
    icon: MessageSquarePlus,
    accent: "var(--accent)",
    bg: "var(--accent-soft)",
    badge: "Free to Post",
  },
  {
    step: "02",
    title: "Send a Pitch Request",
    desc: "Creators review your profile, verified ownership badges, and Growth Score — then match based on real audience fit.",
    icon: Send,
    accent: "#7C3AED",
    bg: "rgba(124, 58, 237, 0.12)",
    badge: "Instant Sync",
  },
  {
    step: "03",
    title: "Confirm Scope & Rights",
    desc: "Agree on deliverables, deadlines, usage rights, and clear #ad / #sponsored tags before creating any content.",
    icon: ShieldCheck,
    accent: "#059669",
    bg: "rgba(16, 185, 129, 0.12)",
    badge: "Safe & Clear",
  },
  {
    step: "04",
    title: "Publish & Grow Together",
    desc: "Co-publish videos, podcasts, or barter reviews and double your organic reach — with zero platform commission on peer collabs.",
    icon: Zap,
    accent: "#D97706",
    bg: "rgba(245, 158, 11, 0.14)",
    badge: "0% Fee (Peer)",
  },
];

export default function CollaborationsPage() {
  const { ecosystem, addCollab, sendCollabRequest } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [type, setType] = useState("Joint Video");
  const [audienceSize, setAudienceSize] = useState("");
  const [budgetOrSplit, setBudgetOrSplit] = useState("Barter / 50-50 Split");
  const [deadlineLabel, setDeadlineLabel] = useState("Next 14 days");
  const [spotsTotal, setSpotsTotal] = useState(2);

  // Discovery filters
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "POPULAR">("NEWEST");

  // Local UX state
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const totalRequests = useMemo(
    () => ecosystem.collaborations.reduce((sum, c) => sum + (c.requests || 0), 0),
    [ecosystem.collaborations]
  );

  const activePlatforms = useMemo(
    () => new Set(ecosystem.collaborations.map((c) => c.platform)).size,
    [ecosystem.collaborations]
  );

  const filteredCollabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ecosystem.collaborations.filter((c) => {
      if (platformFilter !== "ALL" && c.platform.toLowerCase() !== platformFilter.toLowerCase()) {
        return false;
      }
      if (typeFilter !== "ALL" && c.type !== typeFilter) {
        return false;
      }
      if (
        q &&
        !`${c.title} ${c.description} ${c.creatorName} ${c.platform} ${c.type}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "POPULAR") {
      return [...list].sort((a, b) => (b.requests || 0) - (a.requests || 0));
    }
    return list;
  }, [ecosystem.collaborations, searchQuery, platformFilter, typeFilter, sortBy]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", "/collaborations");
      return;
    }
    if (!title.trim()) return;
    addCollab({
      creatorName: user.displayName,
      ownerEmail: user.email,
      platform: platformName,
      type,
      title: title.trim(),
      description: description.trim() || "Open to authentic creator partnerships.",
      audienceSize: audienceSize.trim() || undefined,
      budgetOrSplit: budgetOrSplit.trim() || "Barter / Rev Share",
      deadlineLabel: deadlineLabel.trim() || "Flexible",
      spotsTotal: Math.max(1, Math.round(spotsTotal)),
    });
    setTitle("");
    setDescription("");
    setAudienceSize("");
    setFormOpen(false);
    setToast("Collaboration brief published live & synced across devices!");
  }

  function toggleSaved(id: string) {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-10">
      {/* Premium Animated Hero */}
      <section className="relative w-full overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-12 sm:px-10 sm:py-16 text-center shadow-xs">
        <HeroFloatingIcons density="HIGH" opacityPercent={22} />
        <div className="relative z-10 space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Handshake className="h-3.5 w-3.5" /> Peer-to-Peer Collab Hub
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3 w-3" /> 0% Fee for Creator Collabs
            </span>
          </div>

          <h1 className="mx-auto max-w-3xl text-[clamp(1.95rem,4.2vw,3.1rem)] font-black tracking-tight text-[var(--fg)] leading-[1.12]">
            Grow Faster Through{" "}
            <span style={{ color: "var(--accent)" }}>Creator Collaborations</span>
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-[15px] text-[var(--fg-muted)] leading-relaxed">
            Find verified peers for joint videos, podcasts, livestreams, barter deals, and UGC partnerships. Cross-pollinate audiences organically — no ad spend required.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setFormOpen(true);
                document.getElementById("post-collab")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-6 text-sm font-bold text-white shadow-sm hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-4 w-4" /> Post a Collaboration
            </button>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              How It Works <ChevronRight className="h-4 w-4" />
            </a>
            <Link
              href="/brands"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Paid Business Deals <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Live Stats Strip */}
          <div className="mx-auto mt-6 grid max-w-2xl grid-cols-3 gap-2.5 sm:gap-4 pt-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/90 px-3 py-3 backdrop-blur-xs">
              <div className="text-xl sm:text-2xl font-black text-[var(--fg)] tabular-nums">
                {ecosystem.collaborations.length}
              </div>
              <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
                Live Briefs
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/90 px-3 py-3 backdrop-blur-xs">
              <div className="text-xl sm:text-2xl font-black text-[var(--fg)] tabular-nums">
                {totalRequests}
              </div>
              <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
                Collab Requests
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/90 px-3 py-3 backdrop-blur-xs">
              <div className="text-xl sm:text-2xl font-black text-[var(--fg)] tabular-nums">
                {activePlatforms}
              </div>
              <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
                Platforms Active
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crystal-Clear Difference Banner: Collaborations vs Business Panel */}
      <section className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/35 p-4 sm:p-5 flex items-start gap-3.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Users className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-[var(--fg)]">
              Here on /collaborations (Peer Growth)
            </h2>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              Built for <strong className="text-[var(--fg)]">Creator ↔ Creator</strong> collabs, joint videos, podcasts, shoutouts, and small barter deals — free, organic, inquiry-only.
            </p>
          </div>
        </div>
        <Link
          href="/brands"
          className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 flex items-start justify-between gap-3.5 hover:border-[var(--accent)]/50 transition-colors"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-[var(--fg)]">
                Looking for Paid Brand Deals or Ads?
              </h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                Visit <strong className="text-[var(--fg)]">Business Panel (/brands)</strong> for funded brand sponsorships, escrow protection, and CPC/banner advertising.
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--fg-muted)] group-hover:text-[var(--accent)] mt-1" />
        </Link>
      </section>

      {/* Prominent Visual "How It Works" Section */}
      <section id="how-it-works" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Step-by-Step Guide
            </span>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-[var(--fg)]">
              How Collaborations Work on Degepe
            </h2>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)] mt-1">
              Simple, transparent, and built for real creator growth — from first brief to final published video.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 w-fit">
            <ShieldCheck className="h-3.5 w-3.5" /> Inquiry-Only · Zero Escrow Risk
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: item.bg, color: item.accent }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-2xl font-black text-[var(--fg)]/12 tabular-nums">
                    {item.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <span className="inline-block rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                    {item.badge}
                  </span>
                  <h3 className="text-sm font-extrabold text-[var(--fg)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bento Deal Breakdown & 3-Way Network */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              <Globe2 className="h-3 w-3" /> Popular Deal Types
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-[var(--fg)]">
              What Creators Book Most
            </h2>
          </div>
          <div className="space-y-3 text-xs">
            {[
              { label: "Joint Videos & Shorts", pct: 84, color: "var(--accent)" },
              { label: "Paid UGC & Product Reviews", pct: 72, color: "#10B981" },
              { label: "Long-Term Business Partnerships", pct: 61, color: "#7C3AED" },
              { label: "Local & Barter Collaborations", pct: 48, color: "#F59E0B" },
              { label: "Podcast Guests & Livestreams", pct: 41, color: "#0284C7" },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[var(--fg)]">{row.label}</span>
                  <span className="tabular-nums text-[var(--fg-muted)]">{row.pct}% demand</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="lg:col-span-7 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 flex flex-col justify-between"
          style={{
            background:
              "radial-gradient(circle at 85% 15%, var(--accent-soft) 0%, transparent 55%), var(--surface)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[var(--fg)]">
                3-Way Collaboration Ecosystem
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Clear terms, verified ownership &amp; transparent{" "}
                <strong className="text-[var(--fg)]">#sponsored</strong> tags.
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-bold text-[#10B981]">
              Verified Network
            </span>
          </div>

          <svg
            viewBox="0 0 460 155"
            className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
            aria-label="Collaboration Connection Diagram"
          >
            <path d="M118 76 L180 76" stroke="var(--accent)" strokeWidth="3" strokeDasharray="5 4" fill="none" />
            <path d="M280 76 L342 76" stroke="#10B981" strokeWidth="3" strokeDasharray="5 4" fill="none" />

            <rect x="16" y="28" width="102" height="96" rx="16" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
            <circle cx="67" cy="60" r="17" fill="var(--accent)" fillOpacity="0.16" />
            <text x="67" y="65" textAnchor="middle" fontSize="12" fontWeight="900" fill="var(--accent)">CR</text>
            <text x="67" y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Creators</text>
            <text x="67" y="111" textAnchor="middle" fontSize="9" fill="var(--accent)">Verified Profiles</text>

            <rect x="180" y="18" width="100" height="116" rx="18" fill="var(--accent)" />
            <circle cx="230" cy="54" r="19" fill="#FFFFFF" fillOpacity="0.22" />
            <text x="230" y="60" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">d</text>
            <text x="230" y="94" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">Degepe Hub</text>
            <text x="230" y="110" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#E0E7FF">#sponsored safe</text>

            <rect x="342" y="28" width="102" height="96" rx="16" fill="var(--surface)" stroke="#10B981" strokeWidth="2" />
            <circle cx="393" cy="60" r="17" fill="#10B981" fillOpacity="0.16" />
            <text x="393" y="65" textAnchor="middle" fontSize="12" fontWeight="900" fill="#059669">BA</text>
            <text x="393" y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Businesses &amp;</text>
            <text x="393" y="111" textAnchor="middle" fontSize="9" fill="#059669">Agencies</text>
          </svg>
        </div>
      </section>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
        </div>
      )}

      {/* Post a Collaboration Form */}
      <section
        id="post-collab"
        className="scroll-mt-20 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--fg)]">
              Publish a Collaboration Brief
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Post once and reach verified creators across all enabled platforms in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            {formOpen ? "Collapse Form" : "Open Composer"}
            <Plus className={`h-3.5 w-3.5 transition-transform ${formOpen ? "rotate-45" : ""}`} />
          </button>
        </div>

        {(formOpen || ecosystem.collaborations.length === 0) && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-[var(--border)]">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Collab title (e.g. Co-host a YouTube AI tools breakdown)"
              className="md:col-span-6 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
            />
            <select
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="md:col-span-3 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)]"
            >
              {PLATFORM_OPTIONS.filter((p) => p !== "ALL").map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="md:col-span-3 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)]"
            >
              {COLLAB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <input
              value={audienceSize}
              onChange={(e) => setAudienceSize(e.target.value)}
              placeholder="Audience size (e.g. 25K+)"
              className="md:col-span-3 h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
            <input
              value={budgetOrSplit}
              onChange={(e) => setBudgetOrSplit(e.target.value)}
              placeholder="Budget / split (e.g. Barter, 50/50)"
              className="md:col-span-3 h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
            <input
              value={deadlineLabel}
              onChange={(e) => setDeadlineLabel(e.target.value)}
              placeholder="Timeline (e.g. Next 14 days)"
              className="md:col-span-3 h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />
            <input
              type="number"
              min={1}
              max={50}
              value={spotsTotal}
              onChange={(e) => setSpotsTotal(Number(e.target.value))}
              placeholder="Spots"
              className="md:col-span-3 h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]"
            />

            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe deliverables, niche fit, and expectations clearly..."
              className="md:col-span-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)]"
            />
            <button
              type="submit"
              className="md:col-span-3 h-11 md:h-auto inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-4 w-4" /> Publish Brief
            </button>
          </form>
        )}
      </section>

      {/* Active Collaborations + Advanced Filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-black text-[var(--fg)]">
              Active Collaborations ({filteredCollabs.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Filter by platform or deal format and pitch directly in one click.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="text-xs font-bold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Browse Service Marketplace →
          </Link>
        </div>

        {/* Search & Filter Bar */}
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search collab titles, creators, niches..."
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-xs text-[var(--fg)]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-[var(--fg-muted)] hidden sm:block" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)]"
              >
                <option value="ALL">All Formats</option>
                {COLLAB_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "NEWEST" | "POPULAR")}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)]"
              >
                <option value="NEWEST">Newest First</option>
                <option value="POPULAR">Most Requested</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PLATFORM_OPTIONS.map((p) => {
              const active = platformFilter === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatformFilter(p)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? "text-white"
                      : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {p === "ALL" ? "All Platforms" : p}
                </button>
              );
            })}
          </div>
        </div>

        {/* Collab Cards */}
        {filteredCollabs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-2">
            <Handshake className="mx-auto h-8 w-8 text-[var(--fg-muted)]" />
            <p className="text-sm font-bold text-[var(--fg)]">No collaborations match your filters</p>
            <p className="text-xs text-[var(--fg-muted)]">
              Try clearing your search or publish the first brief for this niche.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCollabs.map((c) => {
              const isSent = sentIds.includes(c.id);
              const isSaved = savedIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="group rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--accent)]/45 hover:shadow-sm transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformIcon platform={c.platform} sizePx={20} className="rounded-full" />
                        <span className="text-xs font-extrabold text-[var(--fg)]">
                          {c.creatorName}
                        </span>
                        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                          {c.type}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          {c.status || "OPEN"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSaved(c.id)}
                        aria-label="Save collaboration"
                        className={`rounded-lg border p-1.5 transition-colors cursor-pointer ${
                          isSaved
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={isSaved ? "currentColor" : "none"} />
                      </button>
                    </div>

                    <h3 className="text-base font-extrabold text-[var(--fg)] leading-snug">
                      {c.title}
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      {c.description}
                    </p>

                    <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--fg-muted)]">
                      {c.audienceSize && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg)] px-2.5 py-1 border border-[var(--border)]">
                          <Target className="h-3 w-3 text-[var(--accent)]" /> {c.audienceSize}
                        </span>
                      )}
                      {c.budgetOrSplit && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg)] px-2.5 py-1 border border-[var(--border)]">
                          <Wallet className="h-3 w-3 text-emerald-500" /> {c.budgetOrSplit}
                        </span>
                      )}
                      {c.deadlineLabel && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg)] px-2.5 py-1 border border-[var(--border)]">
                          <CalendarDays className="h-3 w-3 text-amber-500" /> {c.deadlineLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
                    <span className="text-[11px] font-bold text-[var(--fg-muted)] tabular-nums">
                      {c.requests} requests{c.spotsTotal ? ` · ${c.spotsTotal} spots` : ""}
                    </span>
                    <button
                      type="button"
                      disabled={isSent}
                      onClick={() => {
                        if (!user) {
                          openAuthModal("login", "/collaborations");
                          return;
                        }
                        sendCollabRequest(c.id);
                        setSentIds((prev) => [...prev, c.id]);
                        setToast(`Collaboration request sent to ${c.creatorName}!`);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer disabled:cursor-default ${
                        isSent
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                          : "text-white hover:opacity-90"
                      }`}
                      style={!isSent ? { backgroundColor: "var(--accent)" } : undefined}
                    >
                      {isSent ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Request Sent
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" /> Send Request
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <RelatedPagesStrip currentHref="/collaborations" />
    </div>
  );
}
