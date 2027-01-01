"use client";

import { useState, useMemo } from "react";
import {
  Handshake,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
  Send,
  Users,
  CalendarDays,
  Sparkles,
  Trash2,
  ShoppingBag,
  RefreshCw,
  X,
  Check,
  Copy,
} from "lucide-react";
import { PlatformIcon } from "@/components/creator-media";
import {
  useEcosystemStore,
  type CollaborationPost,
  type MarketplaceOrder,
  type MarketplaceService,
} from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { calculateMarketplaceSplit } from "@/services/ecosystem";
import { cn } from "@/lib/utils";

const COLLAB_PLATFORMS = [
  "YouTube",
  "Instagram",
  "TikTok",
  "X",
  "Spotify",
  "LinkedIn",
  "Twitch",
  "Substack",
  "Discord",
  "Website",
];

const COLLAB_TYPES = [
  "Joint Video",
  "Podcast Guest",
  "Reel Collab",
  "Backlink & Case Study",
  "Newsletter Swap",
  "Live Stream",
  "Product Launch",
];

export function CreatorCollabsTab() {
  const { user } = useLocalAuth();
  const {
    ecosystem,
    addCollab,
    joinCollaboration,
    updateCollabMembershipStatus,
    addCollabWorkspaceNote,
    toggleCollabDeliverable,
    leaveCollaboration,
  } = useEcosystemStore();

  const userEmail = (user?.email ?? "creator@degepe.com").toLowerCase();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState("ALL");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [joiningCollab, setJoiningCollab] = useState<CollaborationPost | null>(null);
  const [pitchNote, setPitchNote] = useState("");
  const [joinPlatform, setJoinPlatform] = useState("YouTube");

  const [showHostModal, setShowHostModal] = useState(false);
  const [newCollab, setNewCollab] = useState({
    title: "",
    platform: "YouTube",
    type: "Joint Video",
    description: "",
    audienceSize: "10k+ avg views",
    budgetOrSplit: "50/50 Revenue Split",
    deadlineLabel: "Feb 15, 2027",
    deliverables: "Share brief|Record segment|Cross-promote post",
    requirements: "Public verified channel or website.",
    spotsTotal: 3,
    requiresApproval: true,
  });

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function flash(ok: boolean, text: string) {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 3500);
  }

  const memberships = ecosystem.collabMemberships ?? [];
  const myMemberships = useMemo(
    () =>
      memberships.filter(
        (m) => m.memberEmail.toLowerCase() === userEmail
      ),
    [memberships, userEmail]
  );

  const myJoinedCollabIds = useMemo(
    () => new Set(myMemberships.map((m) => m.collabId)),
    [myMemberships]
  );

  const pendingApprovalsForHost = useMemo(
    () =>
      memberships.filter((m) => {
        if (m.status !== "PENDING_APPROVAL") return false;
        const c = ecosystem.collaborations.find((col) => col.id === m.collabId);
        if (!c) return false;
        return isAdmin || (c.ownerEmail ?? "").toLowerCase() === userEmail;
      }),
    [memberships, ecosystem.collaborations, isAdmin, userEmail]
  );

  const availableCollabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ecosystem.collaborations.filter((c) => {
      if (platformFilter !== "ALL" && c.platform !== platformFilter) return false;
      if (approvalFilter === "INSTANT" && c.requiresApproval) return false;
      if (approvalFilter === "APPROVAL" && !c.requiresApproval) return false;
      if (!q) return true;
      return `${c.title} ${c.creatorName} ${c.platform} ${c.type} ${c.description}`.toLowerCase().includes(q);
    });
  }, [ecosystem.collaborations, query, platformFilter, approvalFilter]);

  const approvedCount = myMemberships.filter((m) => m.status === "APPROVED").length;
  const pendingCount = myMemberships.filter((m) => m.status === "PENDING_APPROVAL").length;

  function handleConfirmJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!joiningCollab) return;
    const res = joinCollaboration({
      collabId: joiningCollab.id,
      memberEmail: userEmail,
      memberName: user?.displayName ?? "Creator",
      memberPlatform: joinPlatform,
      pitchNote,
    });
    setJoiningCollab(null);
    setPitchNote("");
    if (res) {
      flash(
        res.status === "APPROVED",
        res.status === "APPROVED"
          ? `Joined "${joiningCollab.title}"! Full collaboration workspace unlocked at top.`
          : `Approval request sent for "${joiningCollab.title}". Features unlock once approved!`
      );
    }
  }

  function handleHostSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newCollab.title.trim() || !newCollab.description.trim()) return;
    addCollab({
      creatorName: user?.displayName ?? "Creator",
      ownerEmail: userEmail,
      platform: newCollab.platform,
      type: newCollab.type,
      title: newCollab.title.trim(),
      description: newCollab.description.trim(),
      audienceSize: newCollab.audienceSize.trim(),
      budgetOrSplit: newCollab.budgetOrSplit.trim(),
      deadlineLabel: newCollab.deadlineLabel.trim(),
      deliverables: newCollab.deliverables.trim(),
      requirements: newCollab.requirements.trim(),
      spotsTotal: Math.max(1, Number(newCollab.spotsTotal) || 2),
      spotsFilled: 0,
      requiresApproval: newCollab.requiresApproval,
      status: "OPEN",
    });
    setNewCollab({ ...newCollab, title: "", description: "" });
    setShowHostModal(false);
    flash(true, "Collaboration published live! Creators can now apply right from their panel.");
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
              : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          )}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Clock className="h-4 w-4 shrink-0" />}
          {notice.text}
        </div>
      )}

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Joined Active</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-emerald-600">{approvedCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Pending Approval</p>
          <p className="mt-1 text-2xl font-black tabular-nums text-amber-600">{pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Available Collabs</p>
          <p className="mt-1 text-2xl font-black tabular-nums" style={{ color: "var(--accent)" }}>
            {ecosystem.collaborations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Host a Collab</p>
            <p className="text-[10px] text-[var(--fg-muted)]">Invite creators</p>
          </div>
          <button
            type="button"
            onClick={() => setShowHostModal(true)}
            className="inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="h-3.5 w-3.5" /> Host
          </button>
        </div>
      </div>

      {/* Host / Admin Approval Queue for Join Requests */}
      {pendingApprovalsForHost.length > 0 && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600" />
            Pending Collaboration Approval Requests ({pendingApprovalsForHost.length})
          </h2>
          <div className="divide-y divide-[var(--border)]">
            {pendingApprovalsForHost.map((req) => {
              const col = ecosystem.collaborations.find((c) => c.id === req.collabId);
              return (
                <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold text-[var(--fg)]">
                      {req.memberName} ({req.memberPlatform}) → <span style={{ color: "var(--accent)" }}>{col?.title}</span>
                    </p>
                    <p className="text-[11px] text-[var(--fg-muted)]">Pitch: {req.pitchNote}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        updateCollabMembershipStatus(req.id, "APPROVED");
                        flash(true, `Approved ${req.memberName}! Full collaboration features unlocked.`);
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white cursor-pointer hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Unlock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateCollabMembershipStatus(req.id, "REJECTED");
                        flash(false, `Declined request from ${req.memberName}.`);
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-[11px] font-bold text-rose-600 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. MY JOINED & ACTIVE COLLABS (SHOWN RIGHT AT THE TOP!) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[var(--fg)] flex items-center gap-2">
            <Handshake className="h-4 w-4 text-emerald-500" />
            My Joined Collaborations ({myMemberships.length})
          </h2>
          <span className="text-[11px] text-[var(--fg-muted)]">Shown first for quick workspace access</span>
        </div>

        {myMemberships.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--fg-muted)]">
            You haven&apos;t joined any collaborations yet. Pick one from <strong>Available Collaborations</strong> below!
          </div>
        ) : (
          <div className="space-y-4">
            {myMemberships.map((mem) => {
              const col = ecosystem.collaborations.find((c) => c.id === mem.collabId);
              if (!col) return null;
              const deliverables = (col.deliverables ?? "").split("|").map((d) => d.trim()).filter(Boolean);
              const isUnlocked = mem.status === "APPROVED";
              const draft = noteDrafts[mem.id] ?? "";

              return (
                <div
                  key={mem.id}
                  className={cn(
                    "rounded-2xl border bg-[var(--surface)] p-5 space-y-4",
                    isUnlocked ? "border-emerald-500/35" : "border-amber-500/35"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformIcon platform={col.platform} sizePx={18} className="rounded" />
                        <span className="text-xs font-bold text-[var(--fg-muted)]">{col.creatorName} · {col.type}</span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            mem.status === "APPROVED"
                              ? "bg-emerald-500/15 text-[#10B981]"
                              : mem.status === "PENDING_APPROVAL"
                                ? "bg-amber-500/15 text-amber-600"
                                : "bg-rose-500/15 text-rose-500"
                          )}
                        >
                          {mem.status === "APPROVED" ? "APPROVED · WORKSPACE UNLOCKED" : mem.status.replace("_", " ")}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-[var(--fg)]">{col.title}</h3>
                      <p className="text-xs text-[var(--fg-muted)]">{col.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isUnlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(`https://www.degepe.com/collaborations#${col.id}`);
                            setCopiedId(mem.id);
                            setTimeout(() => setCopiedId(null), 1800);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer"
                        >
                          <Copy className="h-3 w-3" /> {copiedId === mem.id ? "Copied" : "Copy Brief Link"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          leaveCollaboration(col.id, userEmail);
                          flash(true, `Left collaboration "${col.title}".`);
                        }}
                        className="inline-flex h-8 items-center rounded-lg border border-rose-500/30 px-2.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        {isUnlocked ? "Leave" : "Cancel Request"}
                      </button>
                    </div>
                  </div>

                  {/* Key Terms */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="rounded-xl bg-[var(--bg)] p-2.5">
                      <p className="text-[var(--fg-muted)]">Terms / Split</p>
                      <p className="font-bold text-[var(--fg)]">{col.budgetOrSplit || "Mutual Cross-Promo"}</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg)] p-2.5">
                      <p className="text-[var(--fg-muted)]">Deadline</p>
                      <p className="font-bold text-[var(--fg)]">{col.deadlineLabel || "Flexible"}</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg)] p-2.5 col-span-2 sm:col-span-1">
                      <p className="text-[var(--fg-muted)]">Audience</p>
                      <p className="font-bold text-[var(--fg)]">{col.audienceSize || "Growing"}</p>
                    </div>
                  </div>

                  {/* Locked vs Unlocked Workspace */}
                  {!isUnlocked ? (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                      <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">
                          {mem.status === "REJECTED"
                            ? "Request was declined by host."
                            : "Waiting for Host / Admin Approval"}
                        </p>
                        <p className="text-[11px] opacity-90">
                          {mem.status === "REJECTED"
                            ? "You can explore other available collaborations below."
                            : "Once approved, shared deliverables checklist, live chat notes, and brief tools unlock automatically right here."}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2 pt-1">
                      {/* Deliverable Checklist */}
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                        <p className="text-xs font-extrabold text-[var(--fg)] flex items-center justify-between">
                          <span>Shared Deliverables</span>
                          <span className="text-[11px] text-emerald-600">
                            {mem.completedDeliverables.length} / {deliverables.length || 1} done
                          </span>
                        </p>
                        <div className="space-y-1.5">
                          {(deliverables.length > 0 ? deliverables : ["Coordinate launch brief"]).map((d) => {
                            const done = mem.completedDeliverables.includes(d);
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() => toggleCollabDeliverable(mem.id, d)}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[var(--surface)] cursor-pointer"
                              >
                                <span
                                  className={cn(
                                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                                    done
                                      ? "border-emerald-500 bg-emerald-500 text-white"
                                      : "border-[var(--border)] bg-[var(--surface)]"
                                  )}
                                >
                                  {done && <Check className="h-3 w-3" />}
                                </span>
                                <span className={cn(done ? "line-through text-[var(--fg-muted)]" : "text-[var(--fg)] font-medium")}>
                                  {d}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Shared Collab Chat / Notes */}
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                        <p className="text-xs font-extrabold text-[var(--fg)]">Collab Workspace Chat</p>
                        <div className="max-h-32 overflow-y-auto space-y-1.5 text-[11px] pr-1">
                          {mem.workspaceNotes.map((n) => (
                            <div key={n.id} className="rounded-lg bg-[var(--surface)] px-2.5 py-1.5 border border-[var(--border)]">
                              <span className="font-bold text-[var(--fg)]">{n.author}:</span>{" "}
                              <span className="text-[var(--fg-muted)]">{n.text}</span>
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!draft.trim()) return;
                            addCollabWorkspaceNote(mem.id, user?.displayName ?? "Creator", draft);
                            setNoteDrafts((prev) => ({ ...prev, [mem.id]: "" }));
                          }}
                          className="flex gap-1.5"
                        >
                          <input
                            value={draft}
                            onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [mem.id]: e.target.value }))}
                            placeholder="Write update for partner..."
                            className="h-8 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--fg)]"
                          />
                          <button
                            type="submit"
                            className="inline-flex h-8 items-center justify-center rounded-lg px-2.5 text-white cursor-pointer"
                            style={{ backgroundColor: "var(--accent)" }}
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. AVAILABLE COLLABORATIONS (SHOWN BELOW WITH FULL DETAILS) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[var(--fg)]">
            Available Collaborations ({availableCollabs.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search collabs..."
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)]"
              />
            </div>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--fg)]"
            >
              <option value="ALL">All Platforms</option>
              {COLLAB_PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--fg)]"
            >
              <option value="ALL">All Access</option>
              <option value="INSTANT">Instant Join</option>
              <option value="APPROVAL">Requires Approval</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {availableCollabs.map((col) => {
            const alreadyJoined = myJoinedCollabIds.has(col.id);
            const spotsTotal = col.spotsTotal ?? 4;
            const spotsFilled = col.spotsFilled ?? 0;
            const spotsLeft = Math.max(0, spotsTotal - spotsFilled);
            const delivList = (col.deliverables ?? "").split("|").map((s) => s.trim()).filter(Boolean);

            return (
              <div
                key={col.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4 hover:border-[var(--accent)]/50 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={col.platform} sizePx={18} className="rounded" />
                      <span className="text-xs font-bold text-[var(--fg)]">{col.creatorName}</span>
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                        {col.type}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        col.requiresApproval
                          ? "bg-amber-500/15 text-amber-600"
                          : "bg-emerald-500/15 text-[#10B981]"
                      )}
                    >
                      {col.requiresApproval ? "Approval Needed" : "Instant Join"}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[var(--fg)]">{col.title}</h3>
                    <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">{col.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-[var(--bg)] rounded-xl p-3">
                    <div>
                      <span className="text-[var(--fg-muted)] block">Audience</span>
                      <strong className="text-[var(--fg)]">{col.audienceSize || "Open"}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--fg-muted)] block">Value / Split</span>
                      <strong className="text-emerald-600">{col.budgetOrSplit || "Cross-Promo"}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--fg-muted)] flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Deadline</span>
                      <strong className="text-[var(--fg)]">{col.deadlineLabel || "Flexible"}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--fg-muted)] flex items-center gap-1"><Users className="h-3 w-3" /> Spots</span>
                      <strong className="text-[var(--fg)]">{spotsLeft} left ({spotsFilled}/{spotsTotal})</strong>
                    </div>
                  </div>

                  {delivList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {delivList.map((d) => (
                        <span key={d} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                          • {d}
                        </span>
                      ))}
                    </div>
                  )}

                  {col.requirements && (
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)]">Requirements:</strong> {col.requirements}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={alreadyJoined}
                  onClick={() => {
                    setJoinPlatform(col.platform);
                    setJoiningCollab(col);
                  }}
                  className={cn(
                    "h-10 w-full rounded-xl text-xs font-bold cursor-pointer disabled:cursor-default transition-opacity",
                    alreadyJoined
                      ? "bg-emerald-500/15 text-[#10B981]"
                      : "text-white hover:opacity-90"
                  )}
                  style={!alreadyJoined ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {alreadyJoined
                    ? "Already Joined — See Workspace Above ↑"
                    : col.requiresApproval
                      ? "Request Approval to Join"
                      : "Join Collaboration Now"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Join Collaboration Modal */}
      {joiningCollab && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setJoiningCollab(null)}
        >
          <form
            onSubmit={handleConfirmJoin}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                  {joiningCollab.requiresApproval ? "Approval Request" : "Instant Join"}
                </p>
                <h3 className="text-base font-extrabold text-[var(--fg)]">{joiningCollab.title}</h3>
              </div>
              <button type="button" onClick={() => setJoiningCollab(null)} className="p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Your Participating Platform / Website</label>
                <select
                  value={joinPlatform}
                  onChange={(e) => setJoinPlatform(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                >
                  {COLLAB_PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Short Pitch / Note</label>
                <textarea
                  rows={3}
                  required
                  value={pitchNote}
                  onChange={(e) => setPitchNote(e.target.value)}
                  placeholder="Share your channel/website link, audience niche, and idea for this collab..."
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--fg)]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {joiningCollab.requiresApproval ? "Send for Approval" : "Confirm & Unlock Workspace"}
            </button>
          </form>
        </div>
      )}

      {/* Host New Collaboration Modal */}
      {showHostModal && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowHostModal(false)}
        >
          <form
            onSubmit={handleHostSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[calc(var(--vvh,100dvh)-1.5rem)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
                <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
                Host New Collaboration
              </h3>
              <button type="button" onClick={() => setShowHostModal(false)} className="p-1 text-[var(--fg-muted)] cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-semibold text-[var(--fg-muted)]">Title</label>
                <input
                  required
                  value={newCollab.title}
                  onChange={(e) => setNewCollab({ ...newCollab, title: e.target.value })}
                  placeholder="e.g. Co-host a creator growth video or website review swap"
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Platform / Website</label>
                <select
                  value={newCollab.platform}
                  onChange={(e) => setNewCollab({ ...newCollab, platform: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                >
                  {COLLAB_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Collab Type</label>
                <select
                  value={newCollab.type}
                  onChange={(e) => setNewCollab({ ...newCollab, type: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                >
                  {COLLAB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Audience Size</label>
                <input
                  value={newCollab.audienceSize}
                  onChange={(e) => setNewCollab({ ...newCollab, audienceSize: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Budget / Split Terms</label>
                <input
                  value={newCollab.budgetOrSplit}
                  onChange={(e) => setNewCollab({ ...newCollab, budgetOrSplit: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Deadline</label>
                <input
                  value={newCollab.deadlineLabel}
                  onChange={(e) => setNewCollab({ ...newCollab, deadlineLabel: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--fg-muted)]">Total Spots</label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={newCollab.spotsTotal}
                  onChange={(e) => setNewCollab({ ...newCollab, spotsTotal: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-[var(--fg-muted)]">Description</label>
                <textarea
                  rows={2}
                  required
                  value={newCollab.description}
                  onChange={(e) => setNewCollab({ ...newCollab, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--fg)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-[var(--fg-muted)]">Deliverables (separate with | )</label>
                <input
                  value={newCollab.deliverables}
                  onChange={(e) => setNewCollab({ ...newCollab, deliverables: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </div>
              <label className="sm:col-span-2 inline-flex items-center gap-2 font-semibold text-[var(--fg)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCollab.requiresApproval}
                  onChange={(e) => setNewCollab({ ...newCollab, requiresApproval: e.target.checked })}
                  className="rounded accent-[var(--accent)]"
                />
                Require my approval before creators unlock workspace
              </label>
            </div>
            <button
              type="submit"
              className="h-11 w-full rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Publish Collaboration
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function CreatorMarketplaceTab() {
  const { user } = useLocalAuth();
  const { ecosystem, addService, deleteService, createMarketplaceOrder, updateOrderStatus } = useEcosystemStore();

  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [showAddService, setShowAddService] = useState(false);
  const [orderingService, setOrderingService] = useState<MarketplaceService | null>(null);
  const [orderNote, setOrderNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const [newSrv, setNewSrv] = useState({
    title: "",
    platform: "YouTube",
    priceDollars: 100,
    deliveryDays: 5,
    revisions: 2,
    description: "",
    deliverables: "",
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ecosystem.services.filter((s) => {
      if (platformFilter !== "ALL" && s.platform !== platformFilter) return false;
      if (!q) return true;
      return `${s.title} ${s.creatorName} ${s.platform} ${s.description}`.toLowerCase().includes(q);
    });
  }, [ecosystem.services, query, platformFilter]);

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-[#10B981]">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services..."
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--fg)]"
            />
          </div>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Platforms</option>
            {COLLAB_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowAddService(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer hover:opacity-90"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Plus className="h-3.5 w-3.5" /> Publish Service
        </button>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((srv) => {
          const split = calculateMarketplaceSplit(srv.priceCents, 10);
          const isMine = srv.creatorName.toLowerCase() === (user?.displayName ?? "").toLowerCase();
          return (
            <div key={srv.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PlatformIcon platform={srv.platform} sizePx={18} className="rounded" />
                    <span className="text-xs font-bold text-[var(--fg)]">{srv.creatorName}</span>
                  </div>
                  <span className="text-lg font-black tabular-nums" style={{ color: "var(--accent)" }}>
                    ${Math.round(srv.priceCents / 100)}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[var(--fg)]">{srv.title}</h3>
                <p className="text-xs text-[var(--fg-muted)]">{srv.description}</p>
                <p className="text-[11px] rounded-xl bg-[var(--bg)] p-2.5 text-[var(--fg-muted)]">
                  <strong className="text-[var(--fg)]">Deliverables:</strong> {srv.deliverables}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {srv.deliveryDays}d</span>
                  <span className="inline-flex items-center gap-1"><RefreshCw className="h-3 w-3" /> {srv.revisions} rev.</span>
                  <span>Fee: ${(split.commissionCents / 100).toFixed(2)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOrderingService(srv)}
                  className="flex-1 h-9 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Order / Inquire
                </button>
                {isMine && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteService(srv.id);
                      flash(`Removed service "${srv.title}".`);
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Orders Manager */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-2">
          <ShoppingBag className="h-4 w-4" style={{ color: "var(--accent)" }} />
          Marketplace Orders ({ecosystem.orders.length})
        </h3>
        <div className="divide-y divide-[var(--border)] text-xs">
          {ecosystem.orders.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="font-bold text-[var(--fg)]">{o.id} · {o.serviceTitle}</p>
                <p className="text-[11px] text-[var(--fg-muted)]">{o.buyerName} → {o.creatorName} · ${Math.round(o.amountCents / 100)}</p>
              </div>
              <select
                value={o.status}
                onChange={(e) => {
                  updateOrderStatus(o.id, e.target.value as MarketplaceOrder["status"]);
                  flash(`Order ${o.id} updated to ${e.target.value}.`);
                }}
                className="h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[11px] font-bold text-[var(--fg)]"
              >
                <option value="INQUIRY">INQUIRY</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="SUBMITTED">SUBMITTED</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="DISPUTED">DISPUTED</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Publish Service Modal */}
      {showAddService && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onClick={() => setShowAddService(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!newSrv.title.trim()) return;
              addService({
                creatorName: user?.displayName ?? "Creator",
                creatorSlug: (user?.displayName ?? "creator").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                title: newSrv.title.trim(),
                description: newSrv.description.trim() || "Custom creator service package.",
                platform: newSrv.platform,
                category: newSrv.platform,
                priceCents: Math.max(500, Math.round(Number(newSrv.priceDollars) * 100)),
                deliveryDays: Math.max(1, Number(newSrv.deliveryDays) || 3),
                revisions: Math.max(0, Number(newSrv.revisions) || 1),
                deliverables: newSrv.deliverables.trim() || "Delivered cleanly with #ad disclosure.",
              });
              setShowAddService(false);
              setNewSrv({ ...newSrv, title: "", description: "", deliverables: "" });
              flash("Service published live to Creator Marketplace!");
            }}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-[var(--fg)]">Publish Marketplace Service</h3>
            <input required placeholder="Service Title" value={newSrv.title} onChange={(e) => setNewSrv({ ...newSrv, title: e.target.value })} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
            <div className="grid grid-cols-2 gap-2">
              <select value={newSrv.platform} onChange={(e) => setNewSrv({ ...newSrv, platform: e.target.value })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 text-xs text-[var(--fg)]">
                {COLLAB_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <input type="number" min={5} placeholder="Price USD" value={newSrv.priceDollars} onChange={(e) => setNewSrv({ ...newSrv, priceDollars: Number(e.target.value) })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
              <input type="number" min={1} placeholder="Delivery Days" value={newSrv.deliveryDays} onChange={(e) => setNewSrv({ ...newSrv, deliveryDays: Number(e.target.value) })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
              <input type="number" min={0} placeholder="Revisions" value={newSrv.revisions} onChange={(e) => setNewSrv({ ...newSrv, revisions: Number(e.target.value) })} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
            </div>
            <textarea rows={2} placeholder="Description" value={newSrv.description} onChange={(e) => setNewSrv({ ...newSrv, description: e.target.value })} className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]" />
            <input placeholder="Deliverables" value={newSrv.deliverables} onChange={(e) => setNewSrv({ ...newSrv, deliverables: e.target.value })} className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)]" />
            <button type="submit" className="h-10 w-full rounded-xl text-xs font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--accent)" }}>Publish Service</button>
          </form>
        </div>
      )}

      {/* Order Service Modal */}
      {orderingService && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onClick={() => setOrderingService(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-[var(--fg)]">Order: {orderingService.title}</h3>
            <p className="text-xs text-[var(--fg-muted)]">{orderingService.creatorName} · ${Math.round(orderingService.priceCents / 100)} · {orderingService.deliveryDays}d delivery</p>
            <textarea rows={3} value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="Describe your brief & timeline..." className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)]" />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const order = createMarketplaceOrder(orderingService, user?.displayName ?? "Creator", orderNote.trim() || "Creator panel order inquiry");
                  setOrderingService(null);
                  setOrderNote("");
                  flash(`Order ${order.id} submitted!`);
                }}
                className="flex-1 h-10 rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Confirm Order
              </button>
              <button type="button" onClick={() => setOrderingService(null)} className="h-10 rounded-xl border border-[var(--border)] px-4 text-xs font-bold cursor-pointer">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
