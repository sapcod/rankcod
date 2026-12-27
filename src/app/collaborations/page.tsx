"use client";

import { useState } from "react";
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
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { PlatformIcon } from "@/components/creator-media";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

export default function CollaborationsPage() {
  const { ecosystem, addCollab, sendCollabRequest } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platformName, setPlatformName] = useState("YouTube");
  const [type, setType] = useState("Joint Video");
  const [toast, setToast] = useState<string | null>(null);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login", "/collaborations");
      return;
    }
    if (!title.trim()) return;
    addCollab({
      creatorName: user.displayName,
      platform: platformName,
      type,
      title: title.trim(),
      description: description.trim() || "Open to authentic creator partnerships.",
    });
    setTitle("");
    setDescription("");
    setToast("Collaboration opportunity published & synced in real time!");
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
            Collaborate With Creators, Brands &amp; Agencies
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Discover joint videos, local barter deals, long-term brand partnerships, and milestone-based UGC inquiries — updated live across desktop and mobile. Inquiry-only mode is active; no custodial wallet or escrow is operated.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <a
              href="#post-collab"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Post a Collaboration <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link
              href="/creators"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Discover Creators
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Grid (matching Brands & Agencies) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, title: "Local & Barter Deals", desc: "Product reviews, store visits, and barter collaborations ideal for growing micro creators." },
          { icon: ShieldCheck, title: "Long-Term Partnerships", desc: "Multi-month brand campaigns, ambassador deals, and transparent agency-managed contracts." },
          { icon: Globe2, title: "Paid UGC & Agreements", desc: "Structured proposals, revision rounds, and documented milestone terms. Payments require approved providers — no escrow wallet is operated." },
          { icon: Sparkles, title: "Joint Creator Collabs", desc: "Co-host videos, podcasts, livestreams, and cross-promotions with verified peers." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)]" style={{ color: "var(--accent)" }}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-[var(--fg)]">{item.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* UNIQUE BENTO COLLABORATION INFOGRAPHIC */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Bento: Deal Types Visual Breakdown */}
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                <Sparkles className="h-3 w-3" /> Popular Deal Types
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-[var(--fg)]">What Creators Book Most</h2>
            </div>
          </div>
          <div className="space-y-3 text-xs">
            {[
              { label: "Joint Videos & Shorts", pct: 84, color: "var(--accent)" },
              { label: "Paid UGC & Product Reviews", pct: 72, color: "#10B981" },
              { label: "Long-Term Brand Partnerships", pct: 61, color: "#7C3AED" },
              { label: "Local & Barter Collaborations", pct: 48, color: "#F59E0B" },
              { label: "Podcast Guests & Livestreams", pct: 41, color: "#0284C7" },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[var(--fg)]">{row.label}</span>
                  <span className="tabular-nums text-[var(--fg-muted)]">{row.pct}% demand</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div className="h-full rounded-full" style={{ width: `${row.pct}%`, backgroundColor: row.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Bento: SVG Network + 4-Stage Pipeline */}
        <div
          className="lg:col-span-7 overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 flex flex-col justify-between"
          style={{
            background:
              "radial-gradient(circle at 85% 15%, var(--accent-soft) 0%, transparent 55%), var(--surface)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[var(--fg)]">3-Way Collaboration Ecosystem</h2>
              <p className="text-xs text-[var(--fg-muted)]">Clear terms, verified ownership &amp; transparent <strong className="text-[var(--fg)]">#sponsored</strong> tags.</p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-bold text-[#10B981]">
              Inquiry-Only · Zero Escrow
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
            <text x="393" y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Brands &amp;</text>
            <text x="393" y="111" textAnchor="middle" fontSize="9" fill="#059669">Agencies</text>
          </svg>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { n: "01", t: "Post Brief" },
              { n: "02", t: "Match & Pitch" },
              { n: "03", t: "Agree Terms" },
              { n: "04", t: "Launch Deal" },
            ].map((st) => (
              <div key={st.n} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-center">
                <p className="text-[10px] font-black" style={{ color: "var(--accent)" }}>STEP {st.n}</p>
                <p className="text-xs font-bold text-[var(--fg)] mt-0.5">{st.t}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Post a Collaboration Form */}
      <section id="post-collab" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--fg)]">Publish a Collaboration Opportunity</h2>
            <p className="text-xs text-[var(--fg-muted)]">Saved permanently and synced in real time across tabs and mobile.</p>
          </div>
        </div>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Collab title (e.g. Co-host a YouTube tech breakdown)"
            className="md:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
          />
          <select value={platformName} onChange={(e) => setPlatformName(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-bold text-[var(--fg)]">
            <option>YouTube</option>
            <option>Instagram</option>
            <option>TikTok</option>
            <option>X</option>
            <option>Spotify</option>
            <option>Twitch</option>
            <option>Website</option>
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-bold text-[var(--fg)]">
            <option>Joint Video</option>
            <option>Paid UGC</option>
            <option>Barter Deal</option>
            <option>Brand Partnership</option>
            <option>Podcast Guest</option>
            <option>Live Stream</option>
            <option>Backlink &amp; Case Study</option>
          </select>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short requirements, deliverables & timeline"
            className="md:col-span-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--fg)]"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90" style={{ backgroundColor: "var(--accent)" }}>
            <Plus className="h-4 w-4" /> Post Collab
          </button>
        </form>
      </section>

      {/* Live Collaborations List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[var(--fg)]">Active Collaborations ({ecosystem.collaborations.length})</h2>
          <Link href="/marketplace" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Browse Marketplace →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ecosystem.collaborations.map((c) => (
            <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlatformIcon platform={c.platform} sizePx={18} className="rounded-full" />
                  <span className="text-xs font-bold text-[var(--fg)]">{c.creatorName}</span>
                  <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">{c.type}</span>
                </div>
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">{c.requests} requests</span>
              </div>
              <h3 className="text-base font-bold text-[var(--fg)]">{c.title}</h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{c.description}</p>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    openAuthModal("login", "/collaborations");
                    return;
                  }
                  sendCollabRequest(c.id);
                  setToast(`Collaboration request sent to ${c.creatorName}.`);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                Send Collab Request
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* How Collaborations Work */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[var(--fg)]">How Collaboration Works on Degepe</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            "1. Post a clear brief with platform, collaboration type (Joint Video, Barter, Paid UGC), and timeline.",
            "2. Review incoming requests and verify creator ownership & Growth Scores before confirming.",
            "3. Track deliverables transparently with clear #ad disclosures and real-time sync.",
          ].map((step) => (
            <div key={step} className="flex items-start gap-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] p-4 font-semibold text-[var(--fg)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </section>

      <RelatedPagesStrip currentHref="/collaborations" />
    </div>
  );
}
