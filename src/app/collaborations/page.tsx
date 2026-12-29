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
  Zap,
  Filter,
  ArrowLeftRight,
  Video,
  Mic,
  Gift,
  Briefcase,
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
      {/* Transparent Animated Hero (matching Brands, Agencies & Advertise) */}
      <section className="relative w-full overflow-hidden py-10 sm:py-14 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Handshake className="h-3.5 w-3.5" /> Creator Collaboration Network
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Collaborate With Creators, Businesses &amp; Agencies
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Discover joint videos, local barter deals, long-term partnerships, and milestone-based UGC inquiries — updated live across desktop and mobile. Inquiry-only mode is active; no custodial wallet or escrow is operated.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setFormOpen(true);
                document.getElementById("post-collab")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Post a Collaboration <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/creators"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Discover Creators
            </Link>
          </div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <div className="mx-auto grid max-w-2xl grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-center">
          <div className="text-xl sm:text-2xl font-black text-[var(--fg)] tabular-nums">
            {ecosystem.collaborations.length}
          </div>
          <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
            Live Briefs
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-center">
          <div className="text-xl sm:text-2xl font-black text-[var(--fg)] tabular-nums">
            {totalRequests}
          </div>
          <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
            Collab Requests
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-center">
          <div className="text-xl sm:text-2xl font-black text-[var(--fg)] tabular-nums">
            {activePlatforms}
          </div>
          <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
            Platforms Active
          </div>
        </div>
      </div>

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

      {/* Interactive Deal Formats & Who Collaborates Here */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Interactive Deal Format Selector */}
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--fg)]">
                Popular Collab Formats
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Click any format to filter live briefs below.
              </p>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              Interactive
            </span>
          </div>

          <div className="space-y-2">
            {[
              { label: "Joint Videos & Shorts", filter: "Joint Video", pct: "84%", desc: "Co-host videos & swap audiences", icon: Video, color: "var(--accent)", bg: "var(--accent-soft)" },
              { label: "Paid UGC & Reviews", filter: "Paid UGC", pct: "72%", desc: "Create product demos & ads", icon: Sparkles, color: "#059669", bg: "rgba(16,185,129,0.12)" },
              { label: "Business Partnerships", filter: "Business Partnership", pct: "61%", desc: "Long-term brand ambassadors", icon: Briefcase, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
              { label: "Local & Barter Deals", filter: "Barter Deal", pct: "48%", desc: "Product/service swap collabs", icon: Gift, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
              { label: "Podcasts & Livestreams", filter: "Podcast Guest", pct: "41%", desc: "Guest appearances & live Q&As", icon: Mic, color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
            ].map((row) => {
              const Icon = row.icon;
              const isSelected = typeFilter === row.filter;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => {
                    setTypeFilter(isSelected ? "ALL" : row.filter);
                    document.getElementById("active-collabs")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]/35 shadow-2xs"
                      : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/45 hover:bg-[var(--surface-muted)]/40"
                  }`}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: row.bg, color: row.color }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-[var(--fg)] truncate">
                      {row.label}
                    </div>
                    <div className="text-[11px] text-[var(--fg-muted)] truncate">
                      {row.desc}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg)] tabular-nums">
                    {row.pct}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Clean Modern 3-Role Network Card (No Raw SVG) */}
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--fg)]">
                Who Collaborates Together
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Every connection stays transparent with verified ownership &amp; clear <strong className="text-[var(--fg)]">#sponsored</strong> tags.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified Network
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
            {/* Creators */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)]" style={{ color: "var(--accent)" }}>
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)]">Creators</h3>
                  <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-relaxed">
                    Cross-promote channels, swap guest spots, and grow organically with peers.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold" style={{ color: "var(--accent)" }}>
                <CheckCircle2 className="h-3 w-3" /> Peer &amp; barter ready
              </span>
            </div>

            {/* Businesses */}
            <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/30 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ backgroundColor: "var(--accent)" }}>
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)]">Businesses</h3>
                  <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-relaxed">
                    Book UGC creators, product reviews, and run paid campaigns from one hub.
                  </p>
                </div>
              </div>
              <Link href="/brands" className="inline-flex items-center gap-1 text-[10.5px] font-bold hover:underline" style={{ color: "var(--accent)" }}>
                Open Business Hub <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Agencies */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                  <Globe2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)]">Agencies</h3>
                  <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-relaxed">
                    Connect managed creator rosters with clear consent &amp; commission splits.
                  </p>
                </div>
              </div>
              <Link href="/agencies" className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                Explore Agencies <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--fg)]">
              <ArrowLeftRight className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
              <span>Direct inquiry flow — no hidden middleman fees for peer creator collabs.</span>
            </div>
            <Link
              href="/creators"
              className="font-bold hover:underline whitespace-nowrap"
              style={{ color: "var(--accent)" }}
            >
              Browse Creators →
            </Link>
          </div>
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
      <section id="active-collabs" className="scroll-mt-20 space-y-4">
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
