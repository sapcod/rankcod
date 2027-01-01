"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  MessageSquare,
  Flag,
  Hash,
  Users,
  Settings,
  FileText,
  Pin,
  Lock,
  EyeOff,
  CheckCircle2,
  Trash2,
  Plus,
  Download,
  ExternalLink,
  Megaphone,
  AlertTriangle,
  Search,
  BarChart2,
  Calendar,
  Pencil,
  X,
  UploadCloud,
  Loader2,
  Lightbulb,
  Play,
  Square,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  useCommunityStore,
  getPollStatus,
  getPollStats,
  type CommunityBadge,
  type CommunityChannel,
  type CommunityPost,
} from "@/lib/community-store";
import { useLocalAuth } from "@/lib/client-auth";
import { uploadAndPersistImage } from "@/lib/media-persist";
import { showGlobalNotice } from "@/lib/global-notice";
import { cn } from "@/lib/utils";

type SubTab = "overview" | "polls" | "posts" | "reports" | "channels" | "members" | "settings" | "logs";

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeCsvCell(v: string | number | undefined): string {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

const ALL_BADGES: CommunityBadge[] = [
  "ADMIN",
  "MOD",
  "VERIFIED",
  "TOP_CONTRIBUTOR",
  "BRAND",
  "AGENCY",
];

export function AdminCommunityTab() {
  const {
    community,
    createPost,
    updatePost,
    deletePost,
    updatePoll,
    setPollClosed,
    deletePollSuggestion,
    deleteComment,
    resolveReport,
    applyMemberEnforcement,
    toggleMemberBadge,
    upsertChannel,
    deleteChannel,
    updateSettings,
  } = useCommunityStore();
  const { user } = useLocalAuth();
  const actorEmail = user?.email ?? "admin@degepe.com";

  const [subTab, setSubTab] = useState<SubTab>("overview");
  const [postFilter, setPostFilter] = useState<"ALL" | "PUBLISHED" | "PENDING_REVIEW" | "HIDDEN" | "PINNED">("ALL");
  const [postSearch, setPostSearch] = useState("");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  // Poll Manager State
  const [pollFormOpen, setPollFormOpen] = useState(false);
  const [editingPollId, setEditingPollId] = useState<string | null>(null);
  const [pollTitle, setPollTitle] = useState("");
  const [pollContent, setPollContent] = useState("");
  const [pollChannelId, setPollChannelId] = useState(
    community.channels.find((c) => c.slug === "general")?.id ?? community.channels[0]?.id ?? "ch-general"
  );
  const [pollTags, setPollTags] = useState("community poll, feedback");
  const [pollOptions, setPollOptions] = useState<Array<{ id?: string; text: string }>>([
    { text: "" },
    { text: "" },
  ]);
  const [pollStartsAt, setPollStartsAt] = useState("");
  const [pollEndsAt, setPollEndsAt] = useState("");
  const [pollImageUrl, setPollImageUrl] = useState("");
  const [pollImageUploading, setPollImageUploading] = useState(false);
  const [pollPinned, setPollPinned] = useState(true);
  const [pollSponsored, setPollSponsored] = useState(false);
  const [pollAiAssisted, setPollAiAssisted] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pollFilterStatus, setPollFilterStatus] = useState<"ALL" | "ACTIVE" | "UPCOMING" | "ENDED" | "CLOSED">("ALL");
  const [expandedVotersMap, setExpandedVotersMap] = useState<Record<string, boolean>>({});
  const pollImgRef = useRef<HTMLInputElement>(null);

  // Channel form
  const [chName, setChName] = useState("");
  const [chSlug, setChSlug] = useState("");
  const [chEmoji, setChEmoji] = useState("💬");
  const [chColor, setChColor] = useState("#2563EB");
  const [chDesc, setChDesc] = useState("");
  const [chAdminOnly, setChAdminOnly] = useState(false);

  // Settings drafts
  const [rulesDraft, setRulesDraft] = useState(community.settings.guidelinesRules.join("\n"));
  const [keywordsDraft, setKeywordsDraft] = useState(community.settings.bannedKeywords.join(", "));

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sub = new URLSearchParams(window.location.search).get("sub");
    if (
      sub &&
      ["overview", "polls", "posts", "reports", "channels", "members", "settings", "logs"].includes(sub)
    ) {
      setSubTab(sub as SubTab);
    }
  }, []);

  useEffect(() => {
    setRulesDraft(community.settings.guidelinesRules.join("\n"));
    setKeywordsDraft(community.settings.bannedKeywords.join(", "));
  }, [community.settings.guidelinesRules, community.settings.bannedKeywords]);

  const allPolls = useMemo(
    () =>
      community.posts
        .filter((p) => p.type === "POLL" || (p.pollOptions && p.pollOptions.length > 0))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [community.posts]
  );

  const pollSummary = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let ended = 0;
    let closed = 0;
    let totalVotes = 0;
    let totalSuggestions = 0;
    const uniqueVoters = new Set<string>();
    for (const p of allPolls) {
      const st = getPollStatus(p);
      if (st === "ACTIVE") active += 1;
      else if (st === "UPCOMING") upcoming += 1;
      else if (st === "ENDED") ended += 1;
      else closed += 1;
      const stats = getPollStats(p);
      totalVotes += stats.totalVotes;
      for (const em of stats.uniqueVoterEmails) uniqueVoters.add(em);
      totalSuggestions += (p.pollSuggestions?.length ?? 0) + p.comments.filter((c) => c.status === "PUBLISHED").length;
    }
    return {
      totalPolls: allPolls.length,
      active,
      upcoming,
      ended,
      closed,
      totalVotes,
      uniqueVoters: uniqueVoters.size,
      totalSuggestions,
    };
  }, [allPolls]);

  const filteredPolls = useMemo(() => {
    if (pollFilterStatus === "ALL") return allPolls;
    return allPolls.filter((p) => getPollStatus(p) === pollFilterStatus);
  }, [allPolls, pollFilterStatus]);

  const stats = useMemo(() => {
    const published = community.posts.filter((p) => p.status === "PUBLISHED").length;
    const pending = community.posts.filter((p) => p.status === "PENDING_REVIEW").length;
    const hidden = community.posts.filter((p) => p.status === "HIDDEN").length;
    const openReports = community.reports.filter((r) => r.status === "OPEN").length;
    const restrictedMembers = Object.values(community.members).filter(
      (m) => m.enforcementStatus !== "ACTIVE"
    ).length;
    return {
      published,
      pending,
      hidden,
      openReports,
      restrictedMembers,
      totalMembers: Object.keys(community.members).length,
      channels: community.channels.length,
    };
  }, [community]);

  const filteredPosts = useMemo(() => {
    const q = postSearch.trim().toLowerCase();
    return community.posts.filter((p) => {
      if (postFilter === "PINNED" && !p.isPinned) return false;
      if (postFilter !== "ALL" && postFilter !== "PINNED" && p.status !== postFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.authorEmail.toLowerCase().includes(q)
      );
    });
  }, [community.posts, postFilter, postSearch]);

  function handlePublishAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    const targetCh = community.channels.find((c) => c.slug === "announcements")?.id ?? community.channels[0]?.id;
    const res = createPost({
      channelId: targetCh,
      type: "ANNOUNCEMENT",
      title: annTitle,
      content: annBody,
      tags: ["announcement", "official"],
      authorEmail: actorEmail,
      authorName: user?.displayName || "Degepe Admin",
      authorRole: "ADMIN",
      isPinned: true,
      isAnnouncement: true,
    });
    if (res.ok) {
      setAnnTitle("");
      setAnnBody("");
      showGlobalNotice("success", "Official announcement pinned to community.", "Announcement Live");
    }
  }

  function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!chName.trim()) return;
    const slug = (chSlug || chName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const ch: CommunityChannel = {
      id: `ch-${Date.now()}`,
      slug: slug || `channel-${Date.now()}`,
      name: chName.trim(),
      description: chDesc.trim() || "Creator discussion channel.",
      color: chColor,
      emoji: chEmoji.trim() || "💬",
      adminOnlyPost: chAdminOnly,
      isArchived: false,
      order: community.channels.length,
    };
    upsertChannel(ch, actorEmail);
    setChName("");
    setChSlug("");
    setChDesc("");
    setChAdminOnly(false);
    showGlobalNotice("success", `Channel "${ch.name}" created.`, "Channel Added");
  }

  function exportAuditLogs() {
    const blob = new Blob([JSON.stringify(community.modLogs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `degepe-community-audit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetPollForm() {
    setEditingPollId(null);
    setPollTitle("");
    setPollContent("");
    setPollChannelId(
      community.channels.find((c) => c.slug === "general")?.id ?? community.channels[0]?.id ?? "ch-general"
    );
    setPollTags("community poll, feedback");
    setPollOptions([{ text: "" }, { text: "" }]);
    setPollStartsAt("");
    setPollEndsAt("");
    setPollImageUrl("");
    setPollPinned(true);
    setPollSponsored(false);
    setPollAiAssisted(false);
    setPollError(null);
  }

  function openCreatePoll() {
    resetPollForm();
    setPollFormOpen(true);
  }

  function openEditPoll(p: CommunityPost) {
    setEditingPollId(p.id);
    setPollTitle(p.title);
    setPollContent(p.content);
    setPollChannelId(p.channelId);
    setPollTags((p.tags ?? []).join(", "));
    setPollOptions(
      (p.pollOptions ?? []).length >= 2
        ? (p.pollOptions ?? []).map((o) => ({ id: o.id, text: o.text }))
        : [{ text: "" }, { text: "" }]
    );
    setPollStartsAt(toDatetimeLocalValue(p.pollStartsAt));
    setPollEndsAt(toDatetimeLocalValue(p.pollEndsAt));
    setPollImageUrl(p.imageUrl ?? "");
    setPollPinned(p.isPinned);
    setPollSponsored(p.disclosureSponsored);
    setPollAiAssisted(p.disclosureAiAssisted);
    setPollError(null);
    setPollFormOpen(true);
  }

  async function handlePollImageUpload(file: File) {
    setPollError(null);
    setPollImageUploading(true);
    const res = await uploadAndPersistImage(file, "GALLERY", "poll");
    setPollImageUploading(false);
    if (!res.ok) {
      setPollError(res.error);
      return;
    }
    setPollImageUrl(res.asset.url);
  }

  function handleSavePoll(e: React.FormEvent) {
    e.preventDefault();
    setPollError(null);
    if (!pollTitle.trim() || !pollContent.trim()) {
      setPollError("Please enter both a poll question/title and description.");
      return;
    }
    const cleanOpts = pollOptions.filter((o) => o.text.trim());
    if (cleanOpts.length < 2) {
      setPollError("Please add at least 2 poll options.");
      return;
    }
    if (pollStartsAt && pollEndsAt && Date.parse(pollEndsAt) <= Date.parse(pollStartsAt)) {
      setPollError("Poll end date must be after the start date.");
      return;
    }

    if (editingPollId) {
      const res = updatePoll(
        editingPollId,
        {
          title: pollTitle,
          content: pollContent,
          channelId: pollChannelId,
          tags: pollTags.split(","),
          imageUrl: pollImageUrl.trim() || "",
          pollOptions: cleanOpts,
          pollStartsAt: pollStartsAt ? new Date(pollStartsAt).toISOString() : undefined,
          pollEndsAt: pollEndsAt ? new Date(pollEndsAt).toISOString() : undefined,
          isPinned: pollPinned,
          disclosureSponsored: pollSponsored,
          disclosureAiAssisted: pollAiAssisted,
        },
        actorEmail
      );
      if (!res.ok) {
        setPollError(res.error);
        return;
      }
      setPollFormOpen(false);
      resetPollForm();
      showGlobalNotice("success", "Poll updated while preserving all existing votes.", "Poll Updated");
      return;
    }

    const res = createPost({
      channelId: pollChannelId,
      type: "POLL",
      title: pollTitle,
      content: pollContent,
      tags: pollTags.split(","),
      authorEmail: actorEmail,
      authorName: user?.displayName || "Degepe",
      authorRole: "ADMIN",
      imageUrl: pollImageUrl.trim() || undefined,
      pollOptions: cleanOpts.map((o) => o.text.trim()),
      pollStartsAt: pollStartsAt ? new Date(pollStartsAt).toISOString() : undefined,
      pollEndsAt: pollEndsAt ? new Date(pollEndsAt).toISOString() : undefined,
      disclosureSponsored: pollSponsored,
      disclosureAiAssisted: pollAiAssisted,
      isPinned: pollPinned,
    });
    if (!res.ok) {
      setPollError(res.error);
      return;
    }
    setPollFormOpen(false);
    resetPollForm();
    showGlobalNotice("success", "New community poll published!", "Poll Created");
  }

  function exportAllPollAnalyticsCsv() {
    const header = [
      "Poll ID",
      "Poll Title",
      "Status",
      "Start Date",
      "End Date",
      "Total Votes",
      "Option",
      "Option Votes",
      "Option %",
      "Suggestions Count",
    ];
    const rows: string[][] = [header];
    for (const p of allPolls) {
      const st = getPollStatus(p);
      const stats = getPollStats(p);
      const sugCount = (p.pollSuggestions?.length ?? 0) + p.comments.filter((c) => c.status === "PUBLISHED").length;
      for (const opt of stats.optionStats) {
        rows.push([
          escapeCsvCell(p.id),
          escapeCsvCell(p.title),
          escapeCsvCell(st),
          escapeCsvCell(p.pollStartsAt ? new Date(p.pollStartsAt).toISOString() : ""),
          escapeCsvCell(p.pollEndsAt ? new Date(p.pollEndsAt).toISOString() : ""),
          escapeCsvCell(stats.totalVotes),
          escapeCsvCell(opt.text),
          escapeCsvCell(opt.count),
          escapeCsvCell(`${opt.pct}%`),
          escapeCsvCell(sugCount),
        ]);
      }
    }
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `degepe-poll-analytics-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPollJson(p: CommunityPost) {
    const stats = getPollStats(p);
    const payload = {
      id: p.id,
      title: p.title,
      status: getPollStatus(p),
      startsAt: p.pollStartsAt ?? null,
      endsAt: p.pollEndsAt ?? null,
      closedAt: p.pollClosedAt ?? null,
      totalVotes: stats.totalVotes,
      options: stats.optionStats,
      suggestions: p.pollSuggestions ?? [],
      comments: p.comments.filter((c) => c.status === "PUBLISHED"),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `poll-${p.id}-analytics.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs: Array<{ id: SubTab; label: string; icon: typeof ShieldCheck; badge?: number }> = [
    { id: "overview", label: "Overview", icon: ShieldCheck },
    { id: "polls", label: "Polls & Analytics", icon: BarChart2, badge: pollSummary.active || undefined },
    { id: "posts", label: "Posts", icon: MessageSquare, badge: stats.pending || undefined },
    { id: "reports", label: "Reports", icon: Flag, badge: stats.openReports || undefined },
    { id: "channels", label: "Channels", icon: Hash },
    { id: "members", label: "Members", icon: Users },
    { id: "settings", label: "Compliance & Rules", icon: Settings },
    { id: "logs", label: "Audit Log", icon: FileText },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Compliance v{community.settings.guidelinesVersion}
          </div>
          <h2 className="text-lg font-extrabold text-[var(--fg)]">
            Creator Community &amp; Moderation Center
          </h2>
          <p className="text-xs text-[var(--fg-muted)]">
            Manage discussions, reports, channels, member enforcement, safety filters, disclosures &amp; audit logs.
          </p>
        </div>
        <Link
          href="/community"
          target="_blank"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Open Community <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer",
                active
                  ? "border-transparent text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={active ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              {t.badge ? (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {subTab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: "Live Posts", val: stats.published, color: "text-emerald-600" },
              { label: "Pending Queue", val: stats.pending, color: stats.pending > 0 ? "text-amber-600" : "text-[var(--fg)]" },
              { label: "Open Reports", val: stats.openReports, color: stats.openReports > 0 ? "text-rose-600" : "text-[var(--fg)]" },
              { label: "Members", val: stats.totalMembers, color: "text-[var(--fg)]" },
              { label: "Restricted", val: stats.restrictedMembers, color: "text-[var(--accent)]" },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{k.label}</p>
                <p className={cn("mt-1 text-xl font-extrabold tabular-nums", k.color)}>{k.val}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handlePublishAnnouncement}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-1.5">
              <Megaphone className="h-4 w-4" style={{ color: "var(--accent)" }} />
              Publish Pinned Official Announcement
            </h3>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement headline..."
              className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
            />
            <textarea
              rows={3}
              required
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Write official community update, rules notice, or event news..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Pin className="h-3.5 w-3.5" /> Publish &amp; Pin Announcement
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-bold text-[var(--fg)]">Compliance Status Checklist</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: "Guidelines Acceptance Gate", on: community.settings.requireGuidelinesAcceptance },
                { label: "Automated Keyword & Phishing Filter", on: community.settings.bannedKeywords.length > 0 },
                { label: "Auto-Hide Threshold on Reports", on: community.settings.autoHideReportThreshold > 0 },
                { label: "FTC/ASCI #ad Disclosure Support", on: community.settings.requireSponsoredDisclosure },
                { label: "Pre-Moderation Queue", on: community.settings.preModerationEnabled },
                { label: "Grievance Officer Email Set", on: Boolean(community.settings.grievanceContactEmail) },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
                  <span className="font-semibold text-[var(--fg)]">{item.label}</span>
                  <span className={cn("font-bold", item.on ? "text-emerald-600" : "text-[var(--fg-muted)]")}>
                    {item.on ? "ON" : "OFF"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* POLLS & VOTING ANALYTICS MANAGER */}
      {subTab === "polls" && (
        <div className="space-y-5">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: "Total Polls", val: pollSummary.totalPolls, color: "text-[var(--fg)]" },
              { label: "Live / Active", val: pollSummary.active, color: "text-emerald-600" },
              { label: "Scheduled", val: pollSummary.upcoming, color: "text-sky-600" },
              { label: "Total Votes", val: pollSummary.totalVotes, color: "text-[var(--accent)]" },
              { label: "Suggestions & Replies", val: pollSummary.totalSuggestions, color: "text-amber-600" },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{k.label}</p>
                <p className={cn("mt-1 text-xl font-extrabold tabular-nums", k.color)}>{k.val}</p>
              </div>
            ))}
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "ACTIVE", "UPCOMING", "ENDED", "CLOSED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPollFilterStatus(st)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-bold transition cursor-pointer",
                    pollFilterStatus === st
                      ? "text-white"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={pollFilterStatus === st ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {st === "ALL" ? `All (${allPolls.length})` : st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {allPolls.length > 0 && (
                <button
                  type="button"
                  onClick={exportAllPollAnalyticsCsv}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export All CSV
                </button>
              )}
              <button
                type="button"
                onClick={openCreatePoll}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Plus className="h-3.5 w-3.5" /> Create New Poll
              </button>
            </div>
          </div>

          {/* Create / Edit Poll Form */}
          {pollFormOpen && (
            <form
              onSubmit={handleSavePoll}
              className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-5 space-y-4 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h3 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  <BarChart2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
                  {editingPollId ? "Edit Poll (Existing votes preserved)" : "Create Community Poll"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setPollFormOpen(false);
                    resetPollForm();
                  }}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 md:col-span-2">
                  <span className="font-bold text-[var(--fg)]">Poll Question / Headline *</span>
                  <input
                    type="text"
                    required
                    value={pollTitle}
                    onChange={(e) => setPollTitle(e.target.value)}
                    placeholder="e.g., How Useful Is Degepe to You?"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1 md:col-span-2">
                  <span className="font-bold text-[var(--fg)]">Description / Instructions *</span>
                  <textarea
                    rows={3}
                    required
                    value={pollContent}
                    onChange={(e) => setPollContent(e.target.value)}
                    placeholder="Explain the poll and invite community suggestions..."
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Channel</span>
                  <select
                    value={pollChannelId}
                    onChange={(e) => setPollChannelId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
                  >
                    {community.channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.emoji} {ch.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Tags (comma separated)</span>
                  <input
                    type="text"
                    value={pollTags}
                    onChange={(e) => setPollTags(e.target.value)}
                    placeholder="community poll, feedback"
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)] flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-emerald-600" /> Start Date &amp; Time (optional)
                  </span>
                  <input
                    type="datetime-local"
                    value={pollStartsAt}
                    onChange={(e) => setPollStartsAt(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)] flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-rose-500" /> End Date &amp; Time (optional)
                  </span>
                  <input
                    type="datetime-local"
                    value={pollEndsAt}
                    onChange={(e) => setPollEndsAt(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                </label>
              </div>

              {/* Options */}
              <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                <span className="font-bold text-[var(--fg)]">Poll Options (2–8)</span>
                {pollOptions.map((opt, idx) => (
                  <div key={opt.id ?? `new-${idx}`} className="flex items-center gap-2">
                    <span className="w-5 text-[10.5px] font-bold text-[var(--fg-muted)]">{idx + 1}.</span>
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) =>
                        setPollOptions((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x))
                        )
                      }
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg)]"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 px-1.5 cursor-pointer"
                        title="Remove option"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {pollOptions.length < 8 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, { text: "" }])}
                    className="text-[11px] font-bold text-[var(--accent)] cursor-pointer"
                  >
                    + Add option
                  </button>
                )}
              </div>

              {/* Optional Banner Image */}
              <div className="space-y-2">
                <input
                  ref={pollImgRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handlePollImageUpload(f);
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => pollImgRef.current?.click()}
                    disabled={pollImageUploading}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-3.5 font-semibold text-[var(--fg)] cursor-pointer"
                  >
                    {pollImageUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                    {pollImageUploading ? "Uploading..." : "Upload Banner Image"}
                  </button>
                  <input
                    type="text"
                    value={pollImageUrl}
                    onChange={(e) => setPollImageUrl(e.target.value)}
                    placeholder="Or paste image URL (optional)"
                    className="flex-1 min-w-[200px] h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                  />
                  {pollImageUrl && (
                    <button
                      type="button"
                      onClick={() => setPollImageUrl("")}
                      className="text-rose-500 font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {pollImageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={pollImageUrl} alt="Poll banner preview" className="max-h-36 rounded-xl border border-[var(--border)] object-contain" />
                )}
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={pollPinned} onChange={(e) => setPollPinned(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                  Pin to top of Community
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={pollSponsored} onChange={(e) => setPollSponsored(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                  Sponsored (#ad)
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input type="checkbox" checked={pollAiAssisted} onChange={(e) => setPollAiAssisted(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                  AI-Assisted
                </label>
              </div>

              {pollError && (
                <p className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-rose-600 font-semibold">
                  {pollError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setPollFormOpen(false);
                    resetPollForm();
                  }}
                  className="h-9 rounded-xl border border-[var(--border)] px-4 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pollImageUploading}
                  className="h-9 rounded-xl px-5 font-bold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {editingPollId ? "Save Poll Changes" : "Publish Poll"}
                </button>
              </div>
            </form>
          )}

          {/* Polls Analytics List */}
          {filteredPolls.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-2 text-xs text-[var(--fg-muted)]">
              <BarChart2 className="mx-auto h-7 w-7 opacity-60" />
              <p className="font-bold text-[var(--fg)]">No polls found for this status.</p>
              <p>Create your first poll with start/end dates, live results, and suggestions analytics.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPolls.map((p) => {
                const st = getPollStatus(p);
                const stats = getPollStats(p);
                const suggestions = p.pollSuggestions ?? [];
                const comments = p.comments.filter((c) => c.status === "PUBLISHED");
                const showVoters = Boolean(expandedVotersMap[p.id]);
                const ch = community.channels.find((c) => c.id === p.channelId);
                const totalMembers = Math.max(Object.keys(community.members).length, stats.totalVotes, 1);
                const participationPct = Math.round((stats.totalVotes / totalMembers) * 100);
                const optionLabelMap = new Map(stats.optionStats.map((o) => [o.id, o.text]));

                const statusCls =
                  st === "ACTIVE"
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : st === "UPCOMING"
                      ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                      : st === "ENDED"
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400";

                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-extrabold", statusCls)}>
                            {st === "ACTIVE" ? "● LIVE" : st}
                          </span>
                          {p.isPinned && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                              PINNED
                            </span>
                          )}
                          <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold">
                            {ch ? `${ch.emoji} ${ch.name}` : "General"}
                          </span>
                        </div>
                        <h4 className="text-base font-extrabold text-[var(--fg)]">{p.title}</h4>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--fg-muted)]">
                          <span className="font-bold text-[var(--fg)]">
                            Total Votes: {stats.totalVotes}
                          </span>
                          <span>Participation: {participationPct}%</span>
                          <span>Suggestions: {suggestions.length + comments.length}</span>
                          {p.pollStartsAt && (
                            <span>Start: {new Date(p.pollStartsAt).toLocaleString()}</span>
                          )}
                          {p.pollEndsAt && (
                            <span>End: {new Date(p.pollEndsAt).toLocaleString()}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPoll(p)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-bold hover:border-[var(--accent)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextClosed = !p.pollClosed;
                            setPollClosed(p.id, nextClosed, actorEmail);
                            showGlobalNotice(
                              "success",
                              nextClosed ? "Poll closed — voting stopped and final results locked." : "Poll reopened for voting.",
                              nextClosed ? "Poll Closed" : "Poll Reopened"
                            );
                          }}
                          className={cn(
                            "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 font-bold text-white cursor-pointer",
                            p.pollClosed ? "bg-emerald-600" : "bg-amber-600"
                          )}
                        >
                          {p.pollClosed ? <Play className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                          {p.pollClosed ? "Reopen" : "Close"}
                        </button>
                        <button
                          type="button"
                          onClick={() => exportPollJson(p)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-bold cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" /> JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete poll "${p.title}" and all its votes & suggestions?`)) {
                              deletePost(p.id, actorEmail, true);
                              showGlobalNotice("success", "Poll deleted permanently.", "Deleted");
                            }
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2.5 font-bold text-white cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>

                    {/* Live Breakdown Bars */}
                    <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                      {stats.optionStats.map((opt) => (
                        <div key={opt.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--fg)] flex items-center gap-1.5">
                              {opt.text}
                              {opt.isLeading && stats.totalVotes > 0 && (
                                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-600">
                                  LEADING
                                </span>
                              )}
                            </span>
                            <span className="tabular-nums font-extrabold text-[var(--fg)]">
                              {opt.count} vote{opt.count === 1 ? "" : "s"} ({opt.pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${opt.pct}%`,
                                backgroundColor: opt.isLeading && stats.totalVotes > 0 ? "var(--accent)" : "#64748b",
                              }}
                            />
                          </div>
                          {showVoters && opt.voterEmails.length > 0 && (
                            <p className="text-[10.5px] font-mono text-[var(--fg-muted)] pl-1 break-all">
                              Voters: {opt.voterEmails.join(", ")}
                            </p>
                          )}
                        </div>
                      ))}
                      {stats.totalVotes > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVotersMap((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                          }
                          className="inline-flex items-center gap-1 pt-1 text-[11px] font-bold text-[var(--accent)] cursor-pointer"
                        >
                          {showVoters ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          {showVoters ? "Hide Voter Emails" : `View Voter Breakdown (${stats.totalVotes})`}
                        </button>
                      )}
                    </div>

                    {/* Suggestions & Comments Analytics */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                        <p className="font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                          Poll Suggestions ({suggestions.length})
                        </p>
                        {suggestions.length === 0 ? (
                          <p className="text-[11px] text-[var(--fg-muted)]">No dedicated suggestions yet.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                            {suggestions.map((s) => (
                              <div key={s.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className="font-bold text-[var(--fg)]">{s.authorName}</span>{" "}
                                    <span className="text-[10px] text-[var(--fg-muted)]">({s.authorEmail})</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => deletePollSuggestion(p.id, s.id, actorEmail, true)}
                                    className="text-rose-500 hover:underline shrink-0 cursor-pointer text-[10.5px]"
                                  >
                                    Remove
                                  </button>
                                </div>
                                {s.selectedOptionId && optionLabelMap.get(s.selectedOptionId) && (
                                  <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[9.5px] font-bold" style={{ color: "var(--accent)" }}>
                                    Voted: {optionLabelMap.get(s.selectedOptionId)}
                                  </span>
                                )}
                                <p className="text-[var(--fg-secondary)] leading-relaxed">{s.text}</p>
                                <p className="text-[10px] text-[var(--fg-muted)]">{new Date(s.createdAt).toLocaleString()}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                        <p className="font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5 text-sky-500" />
                          Discussion Comments ({comments.length})
                        </p>
                        {comments.length === 0 ? (
                          <p className="text-[11px] text-[var(--fg-muted)]">No discussion comments on this poll yet.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                            {comments.map((c) => (
                              <div key={c.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className="font-bold text-[var(--fg)]">{c.authorName}</span>{" "}
                                    <span className="text-[10px] text-[var(--fg-muted)]">({c.authorEmail})</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => deleteComment(p.id, c.id, actorEmail, true)}
                                    className="text-rose-500 hover:underline shrink-0 cursor-pointer text-[10.5px]"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <p className="text-[var(--fg-secondary)] leading-relaxed">{c.content}</p>
                                <p className="text-[10px] text-[var(--fg-muted)]">{new Date(c.createdAt).toLocaleString()}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* POSTS MANAGER */}
      {subTab === "posts" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
              <input
                type="text"
                value={postSearch}
                onChange={(e) => setPostSearch(e.target.value)}
                placeholder="Search posts or authors..."
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs"
              />
            </div>
            <select
              value={postFilter}
              onChange={(e) => setPostFilter(e.target.value as typeof postFilter)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold"
            >
              <option value="ALL">All ({community.posts.length})</option>
              <option value="PUBLISHED">Published ({stats.published})</option>
              <option value="PENDING_REVIEW">Pending Review ({stats.pending})</option>
              <option value="HIDDEN">Hidden ({stats.hidden})</option>
              <option value="PINNED">Pinned</option>
            </select>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
              No discussions found for this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((p) => (
                <div key={p.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold">
                          {p.status}
                        </span>
                        {p.isPinned && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                            PINNED
                          </span>
                        )}
                        {p.reportCount > 0 && (
                          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                            {p.reportCount} reports
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-extrabold text-[var(--fg)]">{p.title}</p>
                      <p className="text-[var(--fg-muted)]">
                        By {p.authorName} ({p.authorEmail}) · {p.comments.length} replies ·{" "}
                        {new Date(p.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.type === "POLL" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setSubTab("polls");
                              setPollFilterStatus("ALL");
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 font-bold cursor-pointer"
                            style={{ color: "var(--accent)" }}
                          >
                            <BarChart2 className="h-3.5 w-3.5" /> Poll Analytics
                          </button>
                          <button
                            type="button"
                            onClick={() => setPollClosed(p.id, !p.pollClosed, actorEmail)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-bold cursor-pointer"
                          >
                            {p.pollClosed ? "Reopen Poll" : "Close Poll"}
                          </button>
                        </>
                      )}
                      {p.status !== "PUBLISHED" && (
                        <button
                          type="button"
                          onClick={() => updatePost(p.id, { status: "PUBLISHED" }, actorEmail, "APPROVE_POST")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 font-bold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {p.status === "PUBLISHED" && (
                        <button
                          type="button"
                          onClick={() => updatePost(p.id, { status: "HIDDEN" }, actorEmail, "HIDE_POST")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-bold cursor-pointer"
                        >
                          <EyeOff className="h-3.5 w-3.5" /> Hide
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => updatePost(p.id, { isPinned: !p.isPinned }, actorEmail, p.isPinned ? "UNPIN_POST" : "PIN_POST")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-bold cursor-pointer"
                      >
                        <Pin className="h-3.5 w-3.5" /> {p.isPinned ? "Unpin" : "Pin"}
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePost(p.id, { isLocked: !p.isLocked }, actorEmail, p.isLocked ? "UNLOCK_POST" : "LOCK_POST")}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 font-bold cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5" /> {p.isLocked ? "Unlock" : "Lock"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${p.title}"?`)) {
                            deletePost(p.id, actorEmail, true);
                          }
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-600 px-2.5 font-bold text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                  <p className="text-[var(--fg-secondary)] line-clamp-3">{p.content}</p>
                  {p.comments.length > 0 && (
                    <div className="border-t border-[var(--border)] pt-2 space-y-1">
                      {p.comments.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg)] px-2.5 py-1.5">
                          <span className="truncate">
                            <strong>{c.authorName}:</strong> {c.content}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteComment(p.id, c.id, actorEmail, true)}
                            className="text-rose-500 hover:underline shrink-0 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS QUEUE */}
      {subTab === "reports" && (
        <div className="space-y-3">
          {community.reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
              Zero reports in queue — community is healthy!
            </div>
          ) : (
            community.reports.map((r) => (
              <div key={r.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white",
                        r.severity === "HIGH" ? "bg-rose-600" : r.severity === "MEDIUM" ? "bg-amber-600" : "bg-sky-600"
                      )}
                    >
                      {r.severity}
                    </span>
                    <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold">
                      {r.status}
                    </span>
                    <strong className="text-[var(--fg)]">{r.reason}</strong>
                    <span className="text-[var(--fg-muted)]">({r.targetType})</span>
                  </div>
                  <span className="text-[var(--fg-muted)]">{new Date(r.createdAt).toLocaleString()}</span>
                </div>
                <p className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-2.5">
                  <strong>Target:</strong> {r.targetPreview} <span className="text-[var(--fg-muted)]">(Author: {r.targetAuthorEmail})</span>
                </p>
                {r.details && <p className="text-[var(--fg-secondary)]">Reporter note: {r.details}</p>}
                <p className="text-[var(--fg-muted)]">Reported by {r.reporterName} ({r.reporterEmail})</p>
                {r.status === "OPEN" ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => resolveReport(r.id, actorEmail, "DISMISSED", "No violation found.")}
                      className="rounded-lg border border-[var(--border)] px-3 py-1.5 font-bold cursor-pointer"
                    >
                      Dismiss
                    </button>
                    {r.targetType === "POST" && (
                      <button
                        type="button"
                        onClick={() => {
                          updatePost(r.targetId, { status: "HIDDEN" }, actorEmail, "HIDE_REPORTED_POST");
                          resolveReport(r.id, actorEmail, "RESOLVED", "Post hidden after report review.");
                        }}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                      >
                        Hide Post &amp; Resolve
                      </button>
                    )}
                    {r.targetType === "POST" && (
                      <button
                        type="button"
                        onClick={() => {
                          deletePost(r.targetId, actorEmail, true, `Deleted from report ${r.id}`);
                          resolveReport(r.id, actorEmail, "RESOLVED", "Post deleted.");
                        }}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                      >
                        Delete Post
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        applyMemberEnforcement(r.targetAuthorEmail, actorEmail, {
                          status: "ACTIVE",
                          warnOnly: true,
                          reason: `Warning for ${r.reason}: ${r.targetPreview}`,
                        });
                        resolveReport(r.id, actorEmail, "RESOLVED", "Warning issued to member.");
                      }}
                      className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-bold text-amber-600 cursor-pointer"
                    >
                      Warn Author
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        applyMemberEnforcement(r.targetAuthorEmail, actorEmail, {
                          status: "SUSPENDED",
                          durationHours: 24 * 7,
                          reason: `Suspended 7d for ${r.reason}`,
                        });
                        resolveReport(r.id, actorEmail, "RESOLVED", "Member suspended for 7 days.");
                      }}
                      className="rounded-lg bg-[#0B1221] px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Suspend 7d
                    </button>
                  </div>
                ) : (
                  <p className="text-emerald-600 font-semibold">
                    Resolution: {r.resolutionNote || r.status} (by {r.resolvedBy})
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* CHANNELS MANAGER */}
      {subTab === "channels" && (
        <div className="space-y-4">
          <form onSubmit={handleCreateChannel} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[var(--fg)] flex items-center gap-1.5">
              <Plus className="h-4 w-4" style={{ color: "var(--accent)" }} /> Create Community Channel
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                value={chName}
                onChange={(e) => setChName(e.target.value)}
                placeholder="Channel Name"
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 sm:col-span-2"
              />
              <input
                type="text"
                value={chEmoji}
                onChange={(e) => setChEmoji(e.target.value)}
                placeholder="Emoji"
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
              <input
                type="color"
                value={chColor}
                onChange={(e) => setChColor(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-transparent cursor-pointer"
              />
              <input
                type="text"
                value={chDesc}
                onChange={(e) => setChDesc(e.target.value)}
                placeholder="Description..."
                className="h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 sm:col-span-3"
              />
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={chAdminOnly}
                  onChange={(e) => setChAdminOnly(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Admin-only post
              </label>
            </div>
            <button
              type="submit"
              className="h-9 rounded-xl px-4 font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Add Channel
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {community.channels.map((ch) => (
              <div key={ch.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                    <span>{ch.emoji}</span>
                    <span>{ch.name}</span>
                    {ch.adminOnlyPost && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[9.5px] font-bold text-amber-600">
                        Admin Only
                      </span>
                    )}
                  </p>
                  <p className="text-[var(--fg-muted)]">{ch.description}</p>
                  <p className="font-mono text-[10px] text-[var(--fg-muted)]">#{ch.slug}</p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      upsertChannel({ ...ch, adminOnlyPost: !ch.adminOnlyPost }, actorEmail)
                    }
                    className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-bold cursor-pointer"
                  >
                    {ch.adminOnlyPost ? "Open" : "Lock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete channel "${ch.name}"?`)) {
                        deleteChannel(ch.id, actorEmail);
                      }
                    }}
                    className="rounded-lg text-rose-500 hover:bg-rose-500/10 px-2.5 py-1 font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MEMBERS & ENFORCEMENT */}
      {subTab === "members" && (
        <div className="space-y-3">
          {Object.keys(community.members).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
              No community members recorded yet. Members appear automatically once they accept guidelines or post.
            </div>
          ) : (
            Object.values(community.members).map((m) => (
              <div key={m.email} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[var(--fg)]">{m.displayName}</p>
                    <p className="text-[var(--fg-muted)]">
                      {m.email} · {m.postsCount} posts · {m.commentsCount} replies · {m.warnings.length} warnings
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[10.5px] font-extrabold",
                      m.enforcementStatus === "ACTIVE"
                        ? "bg-emerald-500/15 text-emerald-600"
                        : "bg-rose-500/15 text-rose-600"
                    )}
                  >
                    {m.enforcementStatus}
                  </span>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5">
                  {ALL_BADGES.map((b) => {
                    const has = m.badges.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleMemberBadge(m.email, b, actorEmail)}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-bold cursor-pointer",
                          has
                            ? "border-transparent bg-[var(--accent)] text-white"
                            : "border-[var(--border)] text-[var(--fg-muted)]"
                        )}
                      >
                        {has ? "✓ " : "+ "}
                        {b}
                      </button>
                    );
                  })}
                </div>

                {/* Enforcement Actions */}
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => {
                      const reason = window.prompt("Warning reason:");
                      if (reason) {
                        applyMemberEnforcement(m.email, actorEmail, {
                          status: "ACTIVE",
                          warnOnly: true,
                          reason,
                        });
                      }
                    }}
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-bold text-amber-600 cursor-pointer"
                  >
                    Issue Warning
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyMemberEnforcement(m.email, actorEmail, {
                        status: "MUTED",
                        durationHours: 24,
                        reason: "Muted by admin for 24h",
                      })
                    }
                    className="rounded-lg border border-[var(--border)] px-3 py-1.5 font-bold cursor-pointer"
                  >
                    Mute 24h
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyMemberEnforcement(m.email, actorEmail, {
                        status: "SUSPENDED",
                        durationHours: 24 * 7,
                        reason: "Suspended by admin for 7 days",
                      })
                    }
                    className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Suspend 7d
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reason = window.prompt("Ban reason:", "Severe violation of guidelines");
                      if (reason) {
                        applyMemberEnforcement(m.email, actorEmail, {
                          status: "BANNED",
                          reason,
                        });
                      }
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Ban
                  </button>
                  {m.enforcementStatus !== "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() =>
                        applyMemberEnforcement(m.email, actorEmail, {
                          status: "ACTIVE",
                          reason: "Restored by admin",
                        })
                      }
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Restore Active
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* COMPLIANCE & RULES SETTINGS */}
      {subTab === "settings" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Guidelines Version (bump forces re-accept)</span>
              <input
                type="text"
                value={community.settings.guidelinesVersion}
                onChange={(e) => updateSettings({ guidelinesVersion: e.target.value }, actorEmail)}
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Auto-hide report threshold</span>
              <input
                type="number"
                min={1}
                max={20}
                value={community.settings.autoHideReportThreshold}
                onChange={(e) =>
                  updateSettings({ autoHideReportThreshold: Math.max(1, Number(e.target.value) || 3) }, actorEmail)
                }
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Post cooldown (seconds)</span>
              <input
                type="number"
                min={0}
                max={600}
                value={community.settings.postCooldownSeconds}
                onChange={(e) =>
                  updateSettings({ postCooldownSeconds: Math.max(0, Number(e.target.value) || 0) }, actorEmail)
                }
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[var(--fg)]">Max links per post</span>
              <input
                type="number"
                min={0}
                max={20}
                value={community.settings.maxLinksPerPost}
                onChange={(e) =>
                  updateSettings({ maxLinksPerPost: Math.max(0, Number(e.target.value) || 4) }, actorEmail)
                }
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-bold text-[var(--fg)]">Grievance / Appeals Officer Email</span>
              <input
                type="email"
                value={community.settings.grievanceContactEmail}
                onChange={(e) => updateSettings({ grievanceContactEmail: e.target.value }, actorEmail)}
                className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {[
              { key: "requireGuidelinesAcceptance" as const, label: "Require Guidelines Acceptance Gate" },
              { key: "preModerationEnabled" as const, label: "Pre-Moderation Queue (approve before live)" },
              { key: "allowImages" as const, label: "Allow Image Attachments" },
              { key: "allowPolls" as const, label: "Allow Community Polls" },
              { key: "requireSponsoredDisclosure" as const, label: "Require #ad Sponsored Disclosure" },
              { key: "isPaused" as const, label: "Pause Community Posting (Read-Only)" },
            ].map((toggle) => (
              <label key={toggle.key} className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={community.settings[toggle.key]}
                  onChange={(e) => updateSettings({ [toggle.key]: e.target.checked }, actorEmail)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span>{toggle.label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-[var(--fg)]">Community Guidelines Rules (one per line)</label>
            <textarea
              rows={6}
              value={rulesDraft}
              onChange={(e) => setRulesDraft(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-[var(--fg)]">Auto-Moderation Blocked Phrases (comma separated)</label>
            <textarea
              rows={2}
              value={keywordsDraft}
              onChange={(e) => setKeywordsDraft(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              updateSettings(
                {
                  guidelinesRules: rulesDraft.split("\n").map((s) => s.trim()).filter(Boolean),
                  bannedKeywords: keywordsDraft.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
                },
                actorEmail
              );
              showGlobalNotice("success", "Compliance rules & safety filter saved.", "Settings Updated");
            }}
            className="h-10 rounded-xl px-5 font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Save Rules &amp; Keyword Filter
          </button>
        </div>
      )}

      {/* AUDIT LOG */}
      {subTab === "logs" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--fg-muted)]">
              Immutable timestamped record of moderation actions ({community.modLogs.length} entries).
            </p>
            <button
              type="button"
              onClick={exportAuditLogs}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
          </div>
          {community.modLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
              No moderation actions logged yet.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
              {community.modLogs.map((log) => (
                <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs">
                  <div>
                    <span className="rounded bg-[var(--surface-muted)] px-2 py-0.5 font-mono font-bold mr-2" style={{ color: "var(--accent)" }}>
                      {log.action}
                    </span>
                    <span className="text-[var(--fg)]">{log.details}</span>
                  </div>
                  <span className="text-[10.5px] text-[var(--fg-muted)] whitespace-nowrap">
                    {log.actorEmail} · {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
