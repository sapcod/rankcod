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

      {/* Visual Collaboration Network Graphic & 4-Step Flow */}
      <section
        className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6"
        style={{
          background:
            "radial-gradient(circle at 85% 15%, var(--accent-soft) 0%, transparent 55%), var(--surface)",
        }}
      >
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Visual Workflow Guide
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              How Creators, Brands &amp; Agencies Connect
            </h2>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
              Every partnership starts with clear deliverables, verified profiles, and transparent <strong className="text-[var(--fg)]">#sponsored</strong> disclosures — keeping audiences safe and deals fast.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                <p className="font-extrabold text-[var(--fg)]">Micro &amp; Pro Creators</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Pitch ideas &amp; grow reach</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                <p className="font-extrabold text-[var(--fg)]">Brands &amp; Startups</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Book authentic reviews</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                <p className="font-extrabold text-[var(--fg)]">Agencies &amp; Teams</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Multi-creator deals</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center">
            <svg
              viewBox="0 0 420 210"
              className="w-full max-w-[420px] rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
              aria-label="Collaboration Connection Diagram"
            >
              {/* Connection lines */}
              <path d="M108 105 C148 105, 148 105, 168 105" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
              <path d="M252 105 C272 105, 272 105, 312 105" stroke="#10B981" strokeWidth="2.5" strokeDasharray="5 4" fill="none" />

              {/* Left Node: Creator */}
              <rect x="14" y="54" width="96" height="102" rx="16" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
              <circle cx="62" cy="88" r="18" fill="var(--accent)" fillOpacity="0.15" />
              <text x="62" y="93" textAnchor="middle" fontSize="13" fontWeight="900" fill="var(--accent)">CR</text>
              <text x="62" y="124" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Creators</text>
              <text x="62" y="140" textAnchor="middle" fontSize="9" fill="var(--accent)">Verified Profiles</text>

              {/* Center Node: Degepe Hub */}
              <rect x="166" y="42" width="88" height="126" rx="18" fill="var(--accent)" />
              <circle cx="210" cy="78" r="20" fill="#FFFFFF" fillOpacity="0.2" />
              <text x="210" y="84" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">d</text>
              <text x="210" y="118" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">Degepe</text>
              <text x="210" y="134" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#E0E7FF">Brief &amp; Match</text>
              <rect x="178" y="144" width="64" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.22" />
              <text x="210" y="154" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#FFFFFF">#sponsored</text>

              {/* Right Node: Brands & Agencies */}
              <rect x="310" y="54" width="96" height="102" rx="16" fill="var(--surface)" stroke="#10B981" strokeWidth="2" />
              <circle cx="358" cy="88" r="18" fill="#10B981" fillOpacity="0.15" />
              <text x="358" y="93" textAnchor="middle" fontSize="13" fontWeight="900" fill="#059669">BA</text>
              <text x="358" y="124" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">Brands</text>
              <text x="358" y="140" textAnchor="middle" fontSize="9" fill="#059669">&amp; Agencies</text>

              {/* Bottom trust pill */}
              <rect x="74" y="180" width="272" height="22" rx="11" fill="rgba(16,185,129,0.14)" />
              <text x="210" y="194" textAnchor="middle" fontSize="9" fontWeight="800" fill="#059669">
                ✓ Inquiry-Only  ·  ✓ Zero Custodial Escrow  ·  ✓ Transparent Terms
              </text>
            </svg>
          </div>
        </div>

        {/* 4-Step Collaboration Timeline */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[var(--border)]">
          {[
            { step: "1. Post Brief", desc: "Add title, platform, deliverables & timeline" },
            { step: "2. Match & Pitch", desc: "Verified creators & brands send inquiries" },
            { step: "3. Agree Terms", desc: "Confirm revisions, rights & #sponsored tag" },
            { step: "4. Deliver & Grow", desc: "Launch content & build long-term deals" },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-center">
              <p className="text-xs font-extrabold" style={{ color: "var(--accent)" }}>{item.step}</p>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-snug">{item.desc}</p>
            </div>
          ))}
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
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs font-bold text-[var(--fg)]">
            <option>Joint Video</option>
            <option>Paid UGC</option>
            <option>Barter Deal</option>
            <option>Brand Partnership</option>
            <option>Podcast Guest</option>
            <option>Live Stream</option>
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
