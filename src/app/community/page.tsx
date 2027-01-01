"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  ShieldCheck,
  MessageSquare,
  Flame,
  Heart,
  Lightbulb,
  HandMetal,
  Bookmark,
  Flag,
  Share2,
  Pin,
  Lock,
  Plus,
  Search,
  Send,
  Trash2,
  Pencil,
  Bell,
  UploadCloud,
  Loader2,
  X,
  Check,
  AlertTriangle,
  EyeOff,
  SlidersHorizontal,
  Sparkles,
  Award,
  Download,
  UserX,
  VolumeX,
  BarChart2,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  CornerDownRight,
  Calendar,
  Clock,
  Square,
  Play,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import {
  useCommunityStore,
  isEnforcementActive,
  getPollStatus,
  getPollStats,
  type CommunityBadge,
  type CommunityPost,
  type CommunityPostType,
  type CommunityReactionType,
  type CommunityReportReason,
} from "@/lib/community-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { uploadAndPersistImage } from "@/lib/media-persist";
import { showGlobalNotice } from "@/lib/global-notice";
import { cn } from "@/lib/utils";

type SortTab = "TRENDING" | "LATEST" | "TOP" | "PINNED" | "POLLS" | "UNANSWERED" | "FOLLOWING" | "SAVED";

function computeMemberLevel(postsCount: number, commentsCount: number, acceptedCount = 0) {
  const xp = postsCount * 20 + commentsCount * 8 + acceptedCount * 35;
  if (xp >= 400) return { xp, level: 5, title: "Legend" };
  if (xp >= 200) return { xp, level: 4, title: "Community Pro" };
  if (xp >= 90) return { xp, level: 3, title: "Contributor" };
  if (xp >= 30) return { xp, level: 2, title: "Rising Creator" };
  return { xp, level: 1, title: "Newcomer" };
}

const POST_TYPES: Array<{ id: CommunityPostType; label: string; color: string }> = [
  { id: "DISCUSSION", label: "Discussion", color: "#2563EB" },
  { id: "QUESTION", label: "Question", color: "#0284C7" },
  { id: "SHOWCASE", label: "Showcase", color: "#059669" },
  { id: "COLLAB", label: "Collab", color: "#EA580C" },
  { id: "TIP", label: "Tip / Guide", color: "#7C3AED" },
  { id: "POLL", label: "Poll", color: "#DB2777" },
  { id: "ANNOUNCEMENT", label: "Announcement", color: "#0B1221" },
];

const BADGE_STYLE: Record<CommunityBadge, { label: string; cls: string }> = {
  ADMIN: { label: "Admin", cls: "bg-[#0B1221] text-white dark:bg-white dark:text-[#0B1221]" },
  MOD: { label: "Mod", cls: "bg-indigo-600 text-white" },
  VERIFIED: { label: "Verified", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  TOP_CONTRIBUTOR: { label: "Top Creator", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  BRAND: { label: "Brand", cls: "bg-violet-500/15 text-violet-600 dark:text-violet-400" },
  AGENCY: { label: "Agency", cls: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
};

const REPORT_REASONS: Array<{ id: CommunityReportReason; label: string }> = [
  { id: "SPAM", label: "Spam or repetitive promotion" },
  { id: "HARASSMENT", label: "Harassment, bullying, or personal attack" },
  { id: "HATE_SPEECH", label: "Hate speech or discrimination" },
  { id: "SCAM_OR_PHISHING", label: "Scam, fraud, or phishing link" },
  { id: "UNDISCLOSED_AD", label: "Undisclosed paid promotion (#ad missing)" },
  { id: "MISINFORMATION", label: "False or misleading information" },
  { id: "NSFW_OR_UNSAFE", label: "Unsafe, explicit, or violent content" },
  { id: "COPYRIGHT_IP", label: "Copyright or trademark violation" },
  { id: "OTHER", label: "Other guideline violation" },
];

function timeAgo(iso: string): string {
  const diff = Math.max(0, Date.now() - Date.parse(iso));
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function reactionTotal(post: CommunityPost): number {
  const r = post.reactions;
  if (!r) return 0;
  return (
    (r.like?.length ?? 0) +
    (r.fire?.length ?? 0) +
    (r.clap?.length ?? 0) +
    (r.insightful?.length ?? 0)
  );
}

export default function CommunityPage() {
  const {
    community,
    acceptGuidelines,
    createPost,
    updatePost,
    deletePost,
    togglePostReaction,
    voteInPoll,
    setPollClosed,
    addPollSuggestion,
    deletePollSuggestion,
    addComment,
    toggleCommentLike,
    deleteComment,
    toggleBookmark,
    toggleFollowChannel,
    markAcceptedAnswer,
    editPost,
    toggleBlockUser,
    toggleMuteUser,
    submitReport,
  } = useCommunityStore();
  const { ecosystem, toggleJoinClub } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const isMod = isAdmin || user?.role === "STAFF";
  const userEmail = user?.email?.trim().toLowerCase() ?? "";
  const myMember = userEmail ? community.members[userEmail] : undefined;
  const myEnforcement = isEnforcementActive(myMember);
  const needsGuidelinesAcceptance =
    Boolean(user) &&
    !isAdmin &&
    community.settings.requireGuidelinesAcceptance &&
    myMember?.guidelinesAcceptedVersion !== community.settings.guidelinesVersion;

  const [selectedChannelId, setSelectedChannelId] = useState<string>("ALL");
  const [sortTab, setSortTab] = useState<SortTab>("TRENDING");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  // Modals
  const [composerOpen, setComposerOpen] = useState(false);
  const [guidelinesModalOpen, setGuidelinesModalOpen] = useState(false);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<{ id: string; title: string; content: string } | null>(null);
  const [profileEmail, setProfileEmail] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [reportTarget, setReportTarget] = useState<{
    targetType: "POST" | "COMMENT" | "USER";
    targetId: string;
    postId?: string;
    targetAuthorEmail: string;
    targetPreview: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<CommunityReportReason>("SPAM");
  const [reportDetails, setReportDetails] = useState("");

  // Guidelines Gate checkbox states
  const [agreeRules, setAgreeRules] = useState(false);
  const [agreeAge, setAgreeAge] = useState(false);

  // Composer State
  const [cChannelId, setCChannelId] = useState(
    community.channels.find((c) => !c.adminOnlyPost && !c.isArchived)?.id ??
      community.channels[0]?.id ??
      "ch-general"
  );
  const [cType, setCType] = useState<CommunityPostType>("DISCUSSION");
  const [cTitle, setCTitle] = useState("");
  const [cContent, setCContent] = useState("");
  const [cTags, setCTags] = useState("");
  const [cImage, setCImage] = useState<{ url: string; width?: number; height?: number } | null>(null);
  const [cUploading, setCUploading] = useState(false);
  const [cPollOptions, setCPollOptions] = useState<string[]>(["", ""]);
  const [cPollStartsAt, setCPollStartsAt] = useState("");
  const [cPollEndsAt, setCPollEndsAt] = useState("");
  const [cSponsored, setCSponsored] = useState(false);
  const [cAiAssisted, setCAiAssisted] = useState(false);
  const [cPin, setCPin] = useState(false);
  const [cError, setCError] = useState<string | null>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  // Inline Replies & Poll Suggestions
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [suggestionDrafts, setSuggestionDrafts] = useState<Record<string, string>>({});
  const [replyToComment, setReplyToComment] = useState<Record<string, { id: string; name: string } | null>>({});
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Tick every 30s so scheduled poll start/end transitions stay live
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Support deep links: ?channel=<slug|id>, ?tab=<SORT>, ?post=<id>
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const chParam = params.get("channel");
    if (chParam) {
      const found = community.channels.find(
        (c) => c.id === chParam || c.slug.toLowerCase() === chParam.toLowerCase()
      );
      if (found) setSelectedChannelId(found.id);
    }
    const tabParam = params.get("tab")?.toUpperCase();
    if (
      tabParam &&
      ["TRENDING", "LATEST", "TOP", "PINNED", "POLLS", "UNANSWERED", "FOLLOWING", "SAVED"].includes(tabParam)
    ) {
      setSortTab(tabParam as SortTab);
    }
    const postParam = params.get("post");
    if (postParam) {
      setHighlightedPostId(postParam);
      setExpandedPostIds((prev) => ({ ...prev, [postParam]: true }));
      const timer = window.setTimeout(() => {
        document.getElementById(`post-${postParam}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [community.channels]);

  const activeChannels = useMemo(
    () => community.channels.filter((c) => !c.isArchived).sort((a, b) => a.order - b.order),
    [community.channels]
  );

  const blockedSet = useMemo(
    () => new Set(myMember?.blockedEmails ?? []),
    [myMember?.blockedEmails]
  );
  const mutedSet = useMemo(
    () => new Set(myMember?.mutedEmails ?? []),
    [myMember?.mutedEmails]
  );
  const bookmarkedSet = useMemo(
    () => new Set(myMember?.bookmarkedPostIds ?? []),
    [myMember?.bookmarkedPostIds]
  );
  const followedChannelSet = useMemo(
    () => new Set(myMember?.followedChannelIds ?? []),
    [myMember?.followedChannelIds]
  );
  const activeSelectedChannel = useMemo(
    () => (selectedChannelId === "ALL" ? null : activeChannels.find((c) => c.id === selectedChannelId) ?? null),
    [selectedChannelId, activeChannels]
  );
  const mySubmittedReports = useMemo(
    () => (userEmail ? community.reports.filter((r) => r.reporterEmail === userEmail) : []),
    [community.reports, userEmail]
  );

  // Keyboard shortcuts: "/" focuses search, "n" opens new discussion
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing) return;
      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === "n" && !composerOpen) {
        e.preventDefault();
        openNewPost();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const unansweredCount = useMemo(
    () =>
      community.posts.filter(
        (p) => p.status === "PUBLISHED" && p.type === "QUESTION" && !p.acceptedCommentId
      ).length,
    [community.posts]
  );

  const solvedCount = useMemo(
    () =>
      community.posts.filter(
        (p) => p.status === "PUBLISHED" && p.type === "QUESTION" && Boolean(p.acceptedCommentId)
      ).length,
    [community.posts]
  );

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = community.posts.filter((p) => {
      if (p.status !== "PUBLISHED" && !(isMod || p.authorEmail === userEmail)) return false;
      if (p.status === "REMOVED" && !isAdmin) return false;
      if (blockedSet.has(p.authorEmail) || mutedSet.has(p.authorEmail)) return false;
      if (selectedChannelId !== "ALL" && p.channelId !== selectedChannelId) return false;
      if (tagFilter && !p.tags.includes(tagFilter)) return false;
      if (sortTab === "PINNED" && !p.isPinned && !p.isAnnouncement) return false;
      if (sortTab === "POLLS" && p.type !== "POLL") return false;
      if (sortTab === "UNANSWERED" && (p.type !== "QUESTION" || Boolean(p.acceptedCommentId))) return false;
      if (sortTab === "FOLLOWING" && !followedChannelSet.has(p.channelId)) return false;
      if (sortTab === "SAVED" && !bookmarkedSet.has(p.id)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.tags.some((t) => t.includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return Number(b.isPinned) - Number(a.isPinned);
      if (sortTab === "TOP") {
        return reactionTotal(b) + b.comments.length - (reactionTotal(a) + a.comments.length);
      }
      if (sortTab === "TRENDING") {
        const scoreA = reactionTotal(a) * 2 + a.comments.length * 3;
        const scoreB = reactionTotal(b) * 2 + b.comments.length * 3;
        return scoreB - scoreA || b.createdAt.localeCompare(a.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    community.posts,
    selectedChannelId,
    tagFilter,
    sortTab,
    search,
    blockedSet,
    mutedSet,
    bookmarkedSet,
    followedChannelSet,
    isMod,
    isAdmin,
    userEmail,
  ]);

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of community.posts) {
      if (p.status !== "PUBLISHED") continue;
      for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [community.posts]);

  const topContributors = useMemo(() => {
    return Object.values(community.members)
      .filter((m) => m.postsCount + m.commentsCount > 0)
      .sort((a, b) => b.postsCount * 2 + b.commentsCount - (a.postsCount * 2 + a.commentsCount))
      .slice(0, 5);
  }, [community.members]);

  const totalReplies = useMemo(
    () => community.posts.reduce((s, p) => s + p.comments.filter((c) => c.status === "PUBLISHED").length, 0),
    [community.posts]
  );

  function requireAuthAndCompliance(): boolean {
    if (!user) {
      openAuthModal("login", "/community");
      return false;
    }
    if (needsGuidelinesAcceptance) {
      setAgreeRules(false);
      setAgreeAge(false);
      setGuidelinesModalOpen(true);
      return false;
    }
    return true;
  }

  function openNewPost(overrideType?: CommunityPostType) {
    if (!requireAuthAndCompliance()) return;
    setCError(null);
    const defaultCh =
      selectedChannelId !== "ALL" &&
      activeChannels.some((c) => c.id === selectedChannelId && (!c.adminOnlyPost || isMod))
        ? selectedChannelId
        : activeChannels.find((c) => !c.adminOnlyPost || isMod)?.id ?? activeChannels[0]?.id ?? "ch-general";
    setCChannelId(defaultCh);
    const chObj = activeChannels.find((c) => c.id === defaultCh);
    if (overrideType) {
      setCType(overrideType);
    } else if (chObj?.slug === "announcements" && isMod) {
      setCType("ANNOUNCEMENT");
    } else if (chObj?.slug === "q-and-a") {
      setCType("QUESTION");
    } else if (chObj?.slug === "showcase") {
      setCType("SHOWCASE");
    } else if (chObj?.slug === "collabs") {
      setCType("COLLAB");
    } else {
      setCType("DISCUSSION");
    }
    setComposerOpen(true);
  }

  async function handleComposerImage(file: File) {
    setCError(null);
    setCUploading(true);
    const res = await uploadAndPersistImage(file, "GALLERY", "comm");
    setCUploading(false);
    if (!res.ok) {
      setCError(res.error);
      return;
    }
    setCImage({ url: res.asset.url, width: res.asset.width, height: res.asset.height });
  }

  function handlePublishPost(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !requireAuthAndCompliance()) return;
    setCError(null);
    if (!cTitle.trim() || !cContent.trim()) {
      setCError("Please enter both a title and message.");
      return;
    }
    const res = createPost({
      channelId: cChannelId,
      type: cType,
      title: cTitle,
      content: cContent,
      tags: cTags.split(","),
      authorEmail: user.email,
      authorName: user.displayName,
      authorRole: user.role,
      imageUrl: cImage?.url,
      imageWidth: cImage?.width,
      imageHeight: cImage?.height,
      pollOptions: cType === "POLL" ? cPollOptions : undefined,
      pollStartsAt: cType === "POLL" && cPollStartsAt ? new Date(cPollStartsAt).toISOString() : undefined,
      pollEndsAt: cType === "POLL" && cPollEndsAt ? new Date(cPollEndsAt).toISOString() : undefined,
      disclosureSponsored: cSponsored,
      disclosureAiAssisted: cAiAssisted,
      isPinned: isMod && cPin,
      isAnnouncement: isMod && cType === "ANNOUNCEMENT",
    });
    if (!res.ok) {
      setCError(res.error);
      return;
    }
    setCTitle("");
    setCContent("");
    setCTags("");
    setCImage(null);
    setCPollOptions(["", ""]);
    setCPollStartsAt("");
    setCPollEndsAt("");
    setCSponsored(false);
    setCAiAssisted(false);
    setCPin(false);
    setComposerOpen(false);
    if (res.pendingReview) {
      showGlobalNotice(
        "success",
        "Your post has been submitted to the moderation queue and will appear once approved.",
        "Pending Review"
      );
    } else if (res.contactWarning) {
      showGlobalNotice(
        "success",
        "Post published! Reminder: avoid sharing private phone numbers or emails publicly.",
        "Safety Notice"
      );
    } else {
      showGlobalNotice("success", "Your discussion is live in the community!", "Posted");
    }
  }

  function handleReplySubmit(postId: string) {
    if (!user || !requireAuthAndCompliance()) return;
    const text = (replyDrafts[postId] ?? "").trim();
    if (!text) return;
    const replyTarget = replyToComment[postId];
    const res = addComment({
      postId,
      parentCommentId: replyTarget?.id,
      authorEmail: user.email,
      authorName: user.displayName,
      authorRole: user.role,
      content: text,
    });
    if (!res.ok) {
      showGlobalNotice("error", res.error, "Could Not Reply");
      return;
    }
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    setReplyToComment((prev) => ({ ...prev, [postId]: null }));
    setExpandedPostIds((prev) => ({ ...prev, [postId]: true }));
  }

  function handlePollSuggestionSubmit(postId: string) {
    if (!user || !requireAuthAndCompliance()) return;
    const text = (suggestionDrafts[postId] ?? "").trim();
    if (!text) return;
    const res = addPollSuggestion({
      postId,
      authorEmail: user.email,
      authorName: user.displayName,
      authorRole: user.role,
      text,
    });
    if (!res.ok) {
      showGlobalNotice("error", res.error, "Could Not Submit Suggestion");
      return;
    }
    setSuggestionDrafts((prev) => ({ ...prev, [postId]: "" }));
    showGlobalNotice(
      "success",
      "Thank you! Your suggestion has been sent to the Admin analytics dashboard.",
      "Suggestion Submitted"
    );
  }

  function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !reportTarget) {
      openAuthModal("login", "/community");
      return;
    }
    submitReport({
      ...reportTarget,
      reporterEmail: user.email,
      reporterName: user.displayName,
      reason: reportReason,
      details: reportDetails.trim(),
    });
    setReportTarget(null);
    setReportDetails("");
    showGlobalNotice(
      "success",
      "Thank you — your report has been logged for moderator review.",
      "Report Submitted"
    );
  }

  function exportMyCommunityData() {
    if (!user) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      member: myMember ?? { email: userEmail, displayName: user.displayName },
      myPosts: community.posts.filter((p) => p.authorEmail === userEmail),
      myComments: community.posts.flatMap((p) =>
        p.comments.filter((c) => c.authorEmail === userEmail)
      ),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `degepe-community-data-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function sharePost(post: CommunityPost) {
    const shareUrl = `${window.location.origin}/community?post=${encodeURIComponent(post.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, text: post.content.slice(0, 120), url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedPostId(post.id);
      setTimeout(() => setCopiedPostId(null), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1360px] px-3.5 py-7 sm:px-6 sm:py-10 space-y-6">
      {/* Unified Centered Animated Hero — Matches /brands, /collaborations, /battles */}
      <section className="relative w-full overflow-hidden py-8 sm:py-12 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Users className="h-3.5 w-3.5" /> Creator Community Hub · Compliance v{community.settings.guidelinesVersion}
          </span>
          <h1 className="font-display-hero text-[clamp(2rem,4.4vw,3.35rem)] text-[var(--fg)] leading-[1.08]">
            Connect, Discuss &amp; Grow Together
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            A modern, moderated community for creators, brands, and agencies — with topic channels, live polls, accepted Q&amp;A answers, XP levels, <code>#ad</code> disclosures, and full anti-spam compliance.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => openNewPost()}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Plus className="h-4 w-4" /> New Discussion
            </button>
            <button
              type="button"
              onClick={() => setGuidelinesModalOpen(true)}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Safety Charter
            </button>
            {isAdmin && (
              <Link
                href="/admin?tab=community"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:border-[var(--accent)]"
              >
                <SlidersHorizontal className="h-4 w-4" /> Moderate
              </Link>
            )}
          </div>
          <p className="hidden sm:block text-[11px] text-[var(--fg-muted)]">
            Shortcuts: Press <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px]">/</kbd> to search ·{" "}
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px]">N</kbd> for new thread
          </p>
        </div>
      </section>

      {/* Community Pulse KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Members", value: Math.max(Object.keys(community.members).length, community.posts.length), icon: Users, color: "var(--accent)", bg: "var(--accent-soft)" },
          { label: "Live Discussions", value: community.posts.filter((p) => p.status === "PUBLISHED").length, icon: MessageSquare, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
          { label: "Total Replies", value: totalReplies, icon: Flame, color: "#EA580C", bg: "rgba(234,88,12,0.12)" },
          { label: "Q&As Solved / Open", value: `${solvedCount} / ${unansweredCount}`, icon: CheckCircle2, color: "#059669", bg: "rgba(16,185,129,0.12)" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-4 flex items-center gap-3 backdrop-blur-sm"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: stat.bg, color: stat.color }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{stat.label}</p>
                <p className="text-xl font-black text-[var(--fg)] tabular-nums">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Quick Channel Pills Strip */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedChannelId("ALL")}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer",
            selectedChannelId === "ALL"
              ? "border-transparent text-white"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
          )}
          style={selectedChannelId === "ALL" ? { backgroundColor: "var(--accent)" } : undefined}
        >
          ✨ All
        </button>
        {activeChannels.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => setSelectedChannelId(ch.id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap",
              selectedChannelId === ch.id
                ? "border-transparent text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
            )}
            style={selectedChannelId === ch.id ? { backgroundColor: "var(--accent)" } : undefined}
          >
            {ch.emoji} {ch.name}
          </button>
        ))}
      </div>

      {/* Paused / Enforcement Alert Banner */}
      {community.settings.isPaused && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{community.settings.pauseMessage}</span>
        </div>
      )}
      {myEnforcement.restricted && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Account notice: You are currently <strong>{myEnforcement.status}</strong>
            {myEnforcement.reason ? ` — ${myEnforcement.reason}` : ""}
            {myEnforcement.until ? ` (until ${new Date(myEnforcement.until).toLocaleString()})` : ""}. Contact{" "}
            <a href={`mailto:${community.settings.grievanceContactEmail}`} className="underline">
              {community.settings.grievanceContactEmail}
            </a>{" "}
            to appeal.
          </span>
        </div>
      )}

      {/* 3-Column Community Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: Channels & Safety Center */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-[68px]">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
            <p className="px-2 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              Channels &amp; Topics
            </p>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setSelectedChannelId("ALL")}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold transition cursor-pointer",
                  selectedChannelId === "ALL"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                )}
              >
                <span className="flex items-center gap-2">
                  <span>✨</span> All Discussions
                </span>
                <span className="text-[10.5px] font-semibold opacity-75 tabular-nums">
                  {community.posts.filter((p) => p.status === "PUBLISHED").length}
                </span>
              </button>
              {activeChannels.map((ch) => {
                const count = community.posts.filter(
                  (p) => p.channelId === ch.id && p.status === "PUBLISHED"
                ).length;
                const active = selectedChannelId === ch.id;
                const following = followedChannelSet.has(ch.id);
                return (
                  <div key={ch.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedChannelId(ch.id)}
                      className={cn(
                        "flex flex-1 min-w-0 items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold transition cursor-pointer",
                        active
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="shrink-0">{ch.emoji}</span>
                        <span className="truncate">{ch.name}</span>
                        {ch.adminOnlyPost && (
                          <span title="Admin & Moderator posting only" className="inline-flex shrink-0">
                            <Lock className="h-3 w-3 opacity-55" />
                          </span>
                        )}
                      </span>
                      <span className="text-[10.5px] font-semibold opacity-75 tabular-nums ml-2">
                        {count}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          openAuthModal("login", "/community");
                          return;
                        }
                        toggleFollowChannel(user.email, ch.id, user.displayName);
                        showGlobalNotice(
                          "success",
                          following
                            ? `Unfollowed ${ch.name}.`
                            : `Following ${ch.name} — see its posts under the Following tab.`,
                          following ? "Unfollowed" : "Following"
                        );
                      }}
                      title={following ? `Following ${ch.name} — click to unfollow` : `Follow ${ch.name}`}
                      aria-label={following ? `Unfollow ${ch.name}` : `Follow ${ch.name}`}
                      className={cn(
                        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition cursor-pointer",
                        following
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                      )}
                    >
                      <Bell className={cn("h-3.5 w-3.5", following ? "fill-current" : "opacity-55")} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Safety & Privacy Quick Panel */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5 text-xs">
            <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Safety &amp; Compliance
            </p>
            <button
              type="button"
              onClick={() => setGuidelinesModalOpen(true)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              <span className="truncate">Community Guidelines</span>
              {user && !needsGuidelinesAcceptance ? (
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-600 dark:text-emerald-400">
                  ✓ Accepted
                </span>
              ) : needsGuidelinesAcceptance ? (
                <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-amber-600 dark:text-amber-400">
                  Accept
                </span>
              ) : (
                <ExternalLink className="h-3 w-3 shrink-0 text-[var(--fg-muted)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal("login", "/community");
                  return;
                }
                setSafetyModalOpen(true);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              <span className="truncate">My Safety &amp; Privacy</span>
              <span className="shrink-0 text-[10px] font-bold text-[var(--fg-muted)]">
                {!user
                  ? "Sign in"
                  : blockedSet.size + mutedSet.size > 0
                    ? `${blockedSet.size + mutedSet.size} filtered`
                    : "OK"}
              </span>
            </button>
            <Link
              href="/grievance"
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
            >
              <span>Grievance &amp; Appeals</span>
              <ExternalLink className="h-3 w-3 text-[var(--fg-muted)]" />
            </Link>
          </div>
        </aside>

        {/* CENTER FEED */}
        <main className="lg:col-span-6 space-y-4">
          {/* Active Channel Context Header */}
          {activeSelectedChannel && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg text-white"
                  style={{ backgroundColor: activeSelectedChannel.color }}
                >
                  {activeSelectedChannel.emoji}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-sm sm:text-base font-extrabold text-[var(--fg)]">
                      {activeSelectedChannel.name}
                    </h2>
                    {activeSelectedChannel.adminOnlyPost && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        <Lock className="h-2.5 w-2.5" /> Read-only for members
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] leading-snug">
                    {activeSelectedChannel.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      openAuthModal("login", "/community");
                      return;
                    }
                    toggleFollowChannel(user.email, activeSelectedChannel.id, user.displayName);
                  }}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer",
                    followedChannelSet.has(activeSelectedChannel.id)
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                  )}
                >
                  <Bell className={cn("h-3.5 w-3.5", followedChannelSet.has(activeSelectedChannel.id) && "fill-current")} />
                  {followedChannelSet.has(activeSelectedChannel.id) ? "Following" : "Follow"}
                </button>
                {(!activeSelectedChannel.adminOnlyPost || isMod) && (
                  <button
                    type="button"
                    onClick={() => openNewPost()}
                    className="inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Post
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Quick Start Composer Bar */}
          <button
            type="button"
            onClick={() => openNewPost()}
            className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-2xs transition hover:border-[var(--accent)] cursor-pointer"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {user ? initialsOf(user.displayName) : <Plus className="h-4 w-4" />}
            </span>
            <span className="flex-1 text-xs sm:text-sm text-[var(--fg-muted)]">
              {user
                ? "Start a discussion, ask a question, share a win, or launch a poll..."
                : "Sign in to join discussions, vote in polls, and connect with creators..."}
            </span>
            <span
              className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Post
            </span>
          </button>

          {/* Search & Sort Tabs */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads, authors, or #tags... (press /)"
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-xs sm:text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "TRENDING", label: "Trending" },
                  { id: "LATEST", label: "Latest" },
                  { id: "TOP", label: "Top" },
                  { id: "UNANSWERED", label: `Unanswered (${unansweredCount})` },
                  { id: "FOLLOWING", label: "Following" },
                  { id: "PINNED", label: "Pinned" },
                  { id: "POLLS", label: "Polls" },
                  { id: "SAVED", label: "Saved" },
                ] as Array<{ id: SortTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSortTab(t.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition cursor-pointer",
                    sortTab === t.id
                      ? "text-white"
                      : "bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={sortTab === t.id ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {t.label}
                </button>
              ))}
              {tagFilter && (
                <button
                  type="button"
                  onClick={() => setTagFilter(null)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-1 text-[11px] font-bold text-rose-500 cursor-pointer"
                >
                  <X className="h-3 w-3" /> #{tagFilter}
                </button>
              )}
            </div>
          </div>

          {/* Posts Feed */}
          {visiblePosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-16 px-6 text-center space-y-3">
              <MessageSquare className="mx-auto h-9 w-9 text-[var(--fg-muted)]" />
              <h2 className="text-base font-extrabold text-[var(--fg)]">
                {community.posts.length === 0
                  ? "Be the first to start a conversation!"
                  : "No discussions match this filter"}
              </h2>
              <p className="text-xs text-[var(--fg-muted)] max-w-sm mx-auto">
                Share a creator tip, ask a growth question, run a community poll, or look for your next collab partner.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {(selectedChannelId !== "ALL" || tagFilter || search || sortTab !== "TRENDING") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChannelId("ALL");
                      setTagFilter(null);
                      setSearch("");
                      setSortTab("TRENDING");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openNewPost()}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Plus className="h-3.5 w-3.5" /> Start Discussion
                </button>
              </div>
            </div>
          ) : (
            visiblePosts.map((post) => {
              const ch = community.channels.find((c) => c.id === post.channelId);
              const badge = post.authorBadge ? BADGE_STYLE[post.authorBadge] : null;
              const isBookmarked = bookmarkedSet.has(post.id);
              const isOwn = userEmail === post.authorEmail;
              const expanded = Boolean(expandedPostIds[post.id]);
              const visibleComments = post.comments.filter((c) => c.status === "PUBLISHED" || isMod);
              const pollStatus = post.pollOptions && post.pollOptions.length > 0 ? getPollStatus(post, nowTick) : null;
              const pollStats = post.pollOptions && post.pollOptions.length > 0 ? getPollStats(post, userEmail) : null;
              const showPollResults = Boolean(
                pollStats &&
                  (pollStats.hasVoted || isAdmin || isMod || pollStatus === "ENDED" || pollStatus === "CLOSED")
              );
              const pollSuggestions = post.pollSuggestions ?? [];

              return (
                <article
                  id={`post-${post.id}`}
                  key={post.id}
                  className={cn(
                    "rounded-2xl border bg-[var(--surface)] p-4 sm:p-5 space-y-3.5 shadow-2xs transition",
                    highlightedPostId === post.id && "ring-2 ring-[var(--accent)]",
                    post.isAnnouncement
                      ? "border-[var(--accent)]/45 ring-1 ring-[var(--accent)]/15"
                      : "border-[var(--border)]"
                  )}
                >
                  {/* Status Banners */}
                  {post.status === "PENDING_REVIEW" && (
                    <div className="rounded-xl bg-amber-500/12 border border-amber-500/30 px-3 py-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      ⏳ Pending moderator review (visible only to you and mods)
                    </div>
                  )}
                  {post.status === "HIDDEN" && (
                    <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3 py-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      Hidden pending moderation review
                    </div>
                  )}

                  {/* Top Meta Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white"
                        style={{ backgroundColor: ch?.color || "var(--accent)" }}
                      >
                        {initialsOf(post.authorName)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileEmail(post.authorEmail)}
                            className="text-xs sm:text-sm font-extrabold text-[var(--fg)] hover:text-[var(--accent)] truncate cursor-pointer"
                          >
                            {post.authorName}
                          </button>
                          {post.acceptedCommentId && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-2.5 w-2.5" /> Solved
                            </span>
                          )}
                          {badge && (
                            <span className={cn("rounded-full px-2 py-0.5 text-[9.5px] font-extrabold", badge.cls)}>
                              {badge.label}
                            </span>
                          )}
                          {post.isPinned && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[9.5px] font-bold text-amber-600 dark:text-amber-400">
                              <Pin className="h-2.5 w-2.5" /> Pinned
                            </span>
                          )}
                          {post.isLocked && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-500/15 px-2 py-0.5 text-[9.5px] font-bold text-slate-600 dark:text-slate-400">
                              <Lock className="h-2.5 w-2.5" /> Locked
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-[var(--fg-muted)]">
                          <span>{ch ? `${ch.emoji} ${ch.name}` : "General"}</span>
                          <span>·</span>
                          <span>{timeAgo(post.createdAt)}</span>
                          <span>·</span>
                          <span className="font-semibold uppercase text-[9.5px]">{post.type}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Menu */}
                    <div className="flex items-center gap-1 shrink-0">
                      {isMod && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              updatePost(post.id, { isPinned: !post.isPinned }, user?.email, post.isPinned ? "UNPIN_POST" : "PIN_POST")
                            }
                            title={post.isPinned ? "Unpin" : "Pin"}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-amber-500 cursor-pointer"
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updatePost(post.id, { isLocked: !post.isLocked }, user?.email, post.isLocked ? "UNLOCK_POST" : "LOCK_POST")
                            }
                            title={post.isLocked ? "Unlock replies" : "Lock replies"}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updatePost(
                                post.id,
                                { status: post.status === "HIDDEN" ? "PUBLISHED" : "HIDDEN" },
                                user?.email,
                                post.status === "HIDDEN" ? "RESTORE_POST" : "HIDE_POST"
                              )
                            }
                            title={post.status === "HIDDEN" ? "Restore" : "Hide"}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {user && !isOwn && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              toggleMuteUser(user.email, post.authorEmail, user.displayName);
                              showGlobalNotice("success", `Muted ${post.authorName}. Manage anytime in My Safety & Privacy.`, "Member Muted");
                            }}
                            title="Mute author"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                          >
                            <VolumeX className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Block ${post.authorName}? You won't see their posts or replies.`)) {
                                toggleBlockUser(user.email, post.authorEmail, user.displayName);
                                showGlobalNotice("success", `Blocked ${post.authorName}.`, "Member Blocked");
                              }
                            }}
                            title="Block author"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {(isOwn || isAdmin) && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPost({ id: post.id, title: post.title, content: post.content })
                            }
                            title="Edit post"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--accent)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm("Delete this post permanently?")) {
                                deletePost(post.id, user!.email, isAdmin);
                                showGlobalNotice("success", "Post removed.", "Deleted");
                              }
                            }}
                            title="Delete post"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Disclosure Badges */}
                  {(post.disclosureSponsored || post.disclosureAiAssisted || post.isAnnouncement) && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.isAnnouncement && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: "var(--accent)" }}
                        >
                          <Megaphone className="h-3 w-3" /> Official Announcement
                        </span>
                      )}
                      {post.disclosureSponsored && (
                        <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          #ad · Sponsored Disclosure
                        </span>
                      )}
                      {post.disclosureAiAssisted && (
                        <span className="rounded-full border border-violet-500/35 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-400">
                          AI-Assisted Content
                        </span>
                      )}
                    </div>
                  )}

                  {/* Body */}
                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-base font-extrabold text-[var(--fg)] leading-snug">
                      {post.title}
                    </h3>
                    <p className="text-xs sm:text-[13.5px] text-[var(--fg-secondary)] leading-relaxed whitespace-pre-line">
                      {post.content}
                    </p>
                  </div>

                  {/* Attached Image */}
                  {post.imageUrl && (
                    <div
                      onClick={() => setLightboxImage(post.imageUrl!)}
                      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] cursor-zoom-in"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="w-full max-h-[420px] object-contain"
                      />
                    </div>
                  )}

                  {/* Interactive Poll */}
                  {post.pollOptions && post.pollOptions.length > 0 && pollStats && pollStatus && (
                    <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                      {/* Poll Header: Status + Total Votes + Admin Shortcut */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                            <BarChart2 className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                            Community Poll
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[9.5px] font-extrabold",
                              pollStatus === "ACTIVE"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : pollStatus === "UPCOMING"
                                  ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                                  : pollStatus === "ENDED"
                                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            )}
                          >
                            {pollStatus === "ACTIVE" ? "● LIVE" : pollStatus}
                          </span>
                          {pollStats.hasVoted && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[9.5px] font-extrabold" style={{ color: "var(--accent)" }}>
                              <CheckCircle2 className="h-2.5 w-2.5" /> Vote Recorded
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-extrabold text-[var(--fg)] tabular-nums">
                          Total votes: {pollStats.totalVotes}
                        </span>
                      </div>

                      {/* Start & End Schedule */}
                      {(post.pollStartsAt || post.pollEndsAt || post.pollClosed) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[var(--fg-muted)]">
                          {post.pollStartsAt && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-emerald-600" />
                              Starts: {new Date(post.pollStartsAt).toLocaleString()}
                            </span>
                          )}
                          {post.pollEndsAt && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-rose-500" />
                              {pollStatus === "ENDED" ? "Ended:" : "Ends:"} {new Date(post.pollEndsAt).toLocaleString()}
                            </span>
                          )}
                          {post.pollClosed && (
                            <span className="font-bold text-rose-600 dark:text-rose-400">
                              Closed by Admin
                            </span>
                          )}
                        </div>
                      )}

                      {/* Poll Options */}
                      <div className="space-y-2">
                        {pollStats.optionStats.map((opt) => {
                          const voted = pollStats.userVotedOptionId === opt.id;
                          const canVote = pollStatus === "ACTIVE" && !pollStats.hasVoted;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!canVote}
                              onClick={() => {
                                if (!canVote) return;
                                if (!requireAuthAndCompliance() || !user) return;
                                const res = voteInPoll(post.id, opt.id, user.email, user.displayName, user.role);
                                if (!res.ok) {
                                  showGlobalNotice("error", res.error, "Cannot Vote");
                                  return;
                                }
                                showGlobalNotice(
                                  "success",
                                  "Your vote has been recorded! Live results are now visible.",
                                  "Vote Submitted"
                                );
                              }}
                              className={cn(
                                "relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition",
                                voted
                                  ? "border-[var(--accent)] text-[var(--fg)] ring-1 ring-[var(--accent)]/25"
                                  : canVote
                                    ? "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] cursor-default"
                              )}
                            >
                              {showPollResults && (
                                <span
                                  className="absolute inset-y-0 left-0 opacity-20 transition-all duration-500"
                                  style={{
                                    width: `${opt.pct}%`,
                                    backgroundColor: voted
                                      ? "var(--accent)"
                                      : opt.isLeading && pollStats.totalVotes > 0
                                        ? "#10b981"
                                        : "#64748b",
                                  }}
                                />
                              )}
                              <span className="relative flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5">
                                  {voted && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                                  <span>{opt.text}</span>
                                  {voted && (
                                    <span className="text-[9.5px] font-extrabold uppercase tracking-wide" style={{ color: "var(--accent)" }}>
                                      Your vote
                                    </span>
                                  )}
                                </span>
                                {showPollResults ? (
                                  <span className="shrink-0 tabular-nums text-[11px] font-extrabold">
                                    {opt.pct}% <span className="text-[10px] font-semibold text-[var(--fg-muted)]">({opt.count})</span>
                                  </span>
                                ) : (
                                  <span className="shrink-0 text-[10px] font-semibold text-[var(--fg-muted)]">
                                    {pollStatus === "UPCOMING" ? "Upcoming" : "Select"}
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Footer Hint + One-Vote Policy */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10.5px] text-[var(--fg-muted)]">
                        <span>
                          {pollStats.hasVoted
                            ? "Live results unlocked · One vote per user"
                            : pollStatus === "ACTIVE"
                              ? "Vote once to reveal live percentage results"
                              : pollStatus === "UPCOMING"
                                ? "Voting opens at the scheduled start time"
                                : "Final poll results"}
                        </span>
                        {isAdmin && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPollClosed(post.id, !post.pollClosed, user!.email)}
                              className="inline-flex items-center gap-1 font-bold text-amber-600 hover:underline cursor-pointer"
                            >
                              {post.pollClosed ? <Play className="h-3 w-3" /> : <Square className="h-3 w-3" />}
                              {post.pollClosed ? "Reopen" : "Close"}
                            </button>
                            <Link
                              href="/admin?tab=community&sub=polls"
                              className="font-bold text-[var(--accent)] hover:underline"
                            >
                              Analytics →
                            </Link>
                          </div>
                        )}
                      </div>

                      {/* Dedicated Poll Suggestions Box */}
                      <div className="border-t border-[var(--border)]/80 pt-3 space-y-2">
                        <p className="text-[10.5px] font-bold text-[var(--fg-muted)] flex items-center gap-1.5">
                          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                          Share a suggestion for Admin ({pollSuggestions.length})
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={suggestionDrafts[post.id] ?? ""}
                            onChange={(e) =>
                              setSuggestionDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handlePollSuggestionSubmit(post.id);
                              }
                            }}
                            placeholder={user ? "Tell us how we can improve..." : "Sign in to submit a suggestion..."}
                            className="flex-1 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent)]"
                          />
                          <button
                            type="button"
                            onClick={() => handlePollSuggestionSubmit(post.id)}
                            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer"
                            style={{ backgroundColor: "var(--accent)" }}
                          >
                            Send
                          </button>
                        </div>
                        {isAdmin && pollSuggestions.length > 0 && (
                          <div className="space-y-1 pt-1">
                            {pollSuggestions.slice(0, 3).map((s) => (
                              <div key={s.id} className="flex items-start justify-between gap-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] px-2.5 py-1.5 text-[11px]">
                                <span className="min-w-0">
                                  <strong>{s.authorName}:</strong> {s.text}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => deletePollSuggestion(post.id, s.id, user!.email, true)}
                                  className="text-rose-500 shrink-0 cursor-pointer"
                                  title="Delete suggestion"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            {pollSuggestions.length > 3 && (
                              <Link
                                href="/admin?tab=community&sub=polls"
                                className="inline-block text-[10.5px] font-bold text-[var(--accent)] hover:underline"
                              >
                                View all {pollSuggestions.length} suggestions in Admin →
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tags */}
                  {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTagFilter(tag)}
                          className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--fg-muted)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/80 pt-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: "like" as const, icon: Heart, activeCls: "border-rose-500/40 bg-rose-500/12 text-rose-500" },
                          { id: "fire" as const, icon: Flame, activeCls: "border-orange-500/40 bg-orange-500/12 text-orange-500" },
                          { id: "clap" as const, icon: HandMetal, activeCls: "border-amber-500/40 bg-amber-500/12 text-amber-600" },
                          { id: "insightful" as const, icon: Lightbulb, activeCls: "border-sky-500/40 bg-sky-500/12 text-sky-600" },
                        ] as Array<{ id: CommunityReactionType; icon: typeof Heart; activeCls: string }>
                      ).map((rx) => {
                        const Icon = rx.icon;
                        const list = post.reactions?.[rx.id] ?? [];
                        const active = Boolean(userEmail && list.includes(userEmail));
                        return (
                          <button
                            key={rx.id}
                            type="button"
                            onClick={() => {
                              if (!requireAuthAndCompliance() || !user) return;
                              togglePostReaction(post.id, rx.id, user.email);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer",
                              active
                                ? rx.activeCls
                                : "border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                            )}
                          >
                            <Icon className={cn("h-3.5 w-3.5", active && "fill-current")} />
                            <span className="tabular-nums">{list.length}</span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPostIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span className="tabular-nums">{visibleComments.length}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            openAuthModal("login", "/community");
                            return;
                          }
                          toggleBookmark(post.id, user.email, user.displayName);
                        }}
                        title={isBookmarked ? "Remove bookmark" : "Save discussion"}
                        className={cn(
                          "inline-flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer",
                          isBookmarked
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        )}
                      >
                        <Bookmark className={cn("h-3.5 w-3.5", isBookmarked && "fill-current")} />
                      </button>
                      <button
                        type="button"
                        onClick={() => sharePost(post)}
                        title="Share link"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        {copiedPostId === post.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {!isOwn && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!user) {
                              openAuthModal("login", "/community");
                              return;
                            }
                            setReportTarget({
                              targetType: "POST",
                              targetId: post.id,
                              postId: post.id,
                              targetAuthorEmail: post.authorEmail,
                              targetPreview: post.title,
                            });
                          }}
                          title="Report violation"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--fg-muted)] hover:border-rose-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Comments / Replies Drawer */}
                  {expanded && (
                    <div className="space-y-3 border-t border-[var(--border)]/80 pt-3">
                      {visibleComments.map((c) => {
                        const cBadge = c.authorBadge ? BADGE_STYLE[c.authorBadge] : null;
                        const cLiked = Boolean(userEmail && c.reactions?.like?.includes(userEmail));
                        const isReply = Boolean(c.parentCommentId);
                        const isAccepted = post.acceptedCommentId === c.id;
                        return (
                          <div
                            key={c.id}
                            className={cn(
                              "rounded-xl border p-3 space-y-1.5 text-xs",
                              isAccepted
                                ? "border-emerald-500/50 bg-emerald-500/8"
                                : "border-[var(--border)]/70 bg-[var(--bg)]",
                              isReply && "ml-6 border-l-2 border-l-[var(--accent)]"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {isReply && <CornerDownRight className="h-3 w-3 text-[var(--accent)]" />}
                                <button
                                  type="button"
                                  onClick={() => setProfileEmail(c.authorEmail)}
                                  className="font-bold text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                                >
                                  {c.authorName}
                                </button>
                                {isAccepted && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                    <CheckCircle2 className="h-2.5 w-2.5" /> Accepted Answer
                                  </span>
                                )}
                                {cBadge && (
                                  <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-extrabold", cBadge.cls)}>
                                    {cBadge.label}
                                  </span>
                                )}
                                <span className="text-[10px] text-[var(--fg-muted)]">
                                  {timeAgo(c.createdAt)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!user) {
                                      openAuthModal("login", "/community");
                                      return;
                                    }
                                    toggleCommentLike(post.id, c.id, user.email);
                                  }}
                                  className={cn(
                                    "inline-flex items-center gap-1 text-[10.5px] font-bold cursor-pointer",
                                    cLiked ? "text-rose-500" : "text-[var(--fg-muted)]"
                                  )}
                                >
                                  <Heart className={cn("h-3 w-3", cLiked && "fill-current")} />
                                  {c.reactions?.like?.length ?? 0}
                                </button>
                                {post.type === "QUESTION" && user && (isOwn || isMod) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      markAcceptedAnswer(post.id, c.id, user.email, isMod)
                                    }
                                    className="text-[10.5px] font-bold text-emerald-600 hover:underline ml-1 cursor-pointer"
                                    title="Mark as accepted answer"
                                  >
                                    {isAccepted ? "Unmark" : "Accept"}
                                  </button>
                                )}
                                {!post.isLocked && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReplyToComment((prev) => ({
                                        ...prev,
                                        [post.id]: { id: c.id, name: c.authorName },
                                      }))
                                    }
                                    className="text-[10.5px] font-bold text-[var(--accent)] hover:underline ml-1 cursor-pointer"
                                  >
                                    Reply
                                  </button>
                                )}
                                {user && userEmail !== c.authorEmail && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReportTarget({
                                        targetType: "COMMENT",
                                        targetId: c.id,
                                        postId: post.id,
                                        targetAuthorEmail: c.authorEmail,
                                        targetPreview: c.content.slice(0, 100),
                                      })
                                    }
                                    className="text-[var(--fg-muted)] hover:text-rose-500 ml-1 cursor-pointer"
                                    title="Report comment"
                                  >
                                    <Flag className="h-3 w-3" />
                                  </button>
                                )}
                                {(isAdmin || userEmail === c.authorEmail) && (
                                  <button
                                    type="button"
                                    onClick={() => deleteComment(post.id, c.id, user!.email, isAdmin)}
                                    className="text-[var(--fg-muted)] hover:text-rose-500 ml-1 cursor-pointer"
                                    title="Delete comment"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-[var(--fg-secondary)] leading-relaxed">{c.content}</p>
                          </div>
                        );
                      })}

                      {post.isLocked && !isAdmin ? (
                        <p className="text-[11px] font-semibold text-[var(--fg-muted)] text-center py-2">
                          <Lock className="inline h-3 w-3 mr-1" /> This discussion is locked for new replies.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {replyToComment[post.id] && (
                            <div className="flex items-center justify-between rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[10.5px] font-bold" style={{ color: "var(--accent)" }}>
                              <span>Replying to {replyToComment[post.id]!.name}</span>
                              <button
                                type="button"
                                onClick={() => setReplyToComment((prev) => ({ ...prev, [post.id]: null }))}
                                className="cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={replyDrafts[post.id] ?? ""}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleReplySubmit(post.id);
                                }
                              }}
                              placeholder={user ? "Write a respectful reply..." : "Sign in to reply..."}
                              className="flex-1 h-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--fg)] focus:outline-none focus:border-[var(--accent)]"
                            />
                            <button
                              type="button"
                              onClick={() => handleReplySubmit(post.id)}
                              className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer"
                              style={{ backgroundColor: "var(--accent)" }}
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </main>

        {/* RIGHT SIDEBAR: Trending, Top Contributors, Fan Clubs */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-[68px]">
          {trendingTags.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                Trending Topics
              </p>
              <div className="flex flex-wrap gap-1.5">
                {trendingTags.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTagFilter(tag)}
                    className="rounded-full bg-[var(--bg)] border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    #{tag} <span className="text-[var(--fg-muted)]">({count})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {topContributors.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                <Award className="h-3.5 w-3.5 text-amber-500" /> Top Contributors
              </p>
              <div className="space-y-2">
                {topContributors.map((m, idx) => (
                  <div key={m.email} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-extrabold text-[var(--fg-muted)] w-4">
                        {idx + 1}.
                      </span>
                      <span className="truncate font-bold text-[var(--fg)]">{m.displayName}</span>
                    </div>
                    <span className="shrink-0 text-[10.5px] font-semibold text-[var(--fg-muted)] tabular-nums">
                      {m.postsCount}p · {m.commentsCount}r
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fan Clubs preserved from ecosystem store */}
          {ecosystem.fanClubs.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Fan Clubs
              </p>
              <div className="space-y-2.5">
                {ecosystem.fanClubs.map((club) => {
                  const joined = ecosystem.joinedClubIds.includes(club.id);
                  return (
                    <div key={club.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
                      <div>
                        <p className="text-xs font-bold text-[var(--fg)]">{club.name}</p>
                        <p className="text-[10.5px] text-[var(--fg-muted)]">
                          By {club.creatorName} · {club.members} members
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleJoinClub(club.id)}
                        className={cn(
                          "w-full rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer",
                          joined
                            ? "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]"
                            : "text-white"
                        )}
                        style={!joined ? { backgroundColor: "var(--accent)" } : undefined}
                      >
                        {joined ? "Joined ✓" : "Join Club"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Compliance Summary */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2 text-[11px] text-[var(--fg-muted)]">
            <p className="font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Safe Community Guarantee
            </p>
            <ul className="space-y-1 list-disc pl-4">
              <li>Automated anti-spam &amp; phishing link guard</li>
              <li>FTC/ASCI <code>#ad</code> &amp; AI-assisted disclosure tags</li>
              <li>Mute, block &amp; instant report escalation</li>
              <li>Logged moderation &amp; grievance appeals</li>
            </ul>
            <p className="pt-1">
              Grievance:{" "}
              <a
                href={`mailto:${community.settings.grievanceContactEmail}`}
                className="font-bold underline text-[var(--fg)]"
              >
                {community.settings.grievanceContactEmail}
              </a>
            </p>
          </div>
        </aside>
      </div>

      {/* NEW POST COMPOSER MODAL */}
      {composerOpen && (
        <div
          onClick={() => setComposerOpen(false)}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
        >
          <form
            onSubmit={handlePublishPost}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
              <h3 className="text-base font-extrabold text-[var(--fg)]">Create Discussion</h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Channel</span>
                  <select
                    value={cChannelId}
                    onChange={(e) => setCChannelId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
                  >
                    {activeChannels
                      .filter((c) => !c.adminOnlyPost || isMod)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.emoji} {c.name}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-[var(--fg)]">Post Type</span>
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value as CommunityPostType)}
                    className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
                  >
                    {POST_TYPES.filter(
                      (t) =>
                        (t.id !== "ANNOUNCEMENT" || isMod) &&
                        (t.id !== "POLL" || community.settings.allowPolls)
                    ).map((t) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-[var(--fg)]">Title *</span>
                <input
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Write a clear, descriptive headline..."
                  className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-[var(--fg)]">Message *</span>
                <textarea
                  rows={5}
                  required
                  value={cContent}
                  onChange={(e) => setCContent(e.target.value)}
                  placeholder="Share context, insights, questions, or details..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[var(--fg)]"
                />
              </label>

              {/* Poll Builder */}
              {cType === "POLL" && (community.settings.allowPolls || isAdmin) && (
                <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                  <span className="font-bold text-[var(--fg)]">Poll Options (2–8)</span>
                  {cPollOptions.map((opt, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          setCPollOptions((prev) =>
                            prev.map((x, i) => (i === idx ? e.target.value : x))
                          )
                        }
                        placeholder={`Option ${idx + 1}`}
                        className="flex-1 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg)]"
                      />
                      {cPollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCPollOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-500 px-2 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  {cPollOptions.length < 8 && (
                    <button
                      type="button"
                      onClick={() => setCPollOptions((prev) => [...prev, ""])}
                      className="text-[11px] font-bold text-[var(--accent)] cursor-pointer"
                    >
                      + Add option
                    </button>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border)]">
                    <label className="space-y-1">
                      <span className="text-[10.5px] font-bold text-[var(--fg-muted)]">Start Date &amp; Time (optional)</span>
                      <input
                        type="datetime-local"
                        value={cPollStartsAt}
                        onChange={(e) => setCPollStartsAt(e.target.value)}
                        className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[var(--fg)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10.5px] font-bold text-[var(--fg-muted)]">End Date &amp; Time (optional)</span>
                      <input
                        type="datetime-local"
                        value={cPollEndsAt}
                        onChange={(e) => setCPollEndsAt(e.target.value)}
                        className="w-full h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[var(--fg)]"
                      />
                    </label>
                  </div>
                  <p className="text-[10.5px] text-[var(--fg-muted)]">
                    Each user can vote once. Live percentage results unlock automatically after voting.
                  </p>
                </div>
              )}

              {/* Image Attachment */}
              {community.settings.allowImages && (
                <div className="space-y-2">
                  <input
                    ref={imgInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleComposerImage(f);
                    }}
                  />
                  {cImage ? (
                    <div className="relative rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cImage.url} alt="Attachment preview" className="mx-auto max-h-48 rounded-xl object-contain" />
                      <button
                        type="button"
                        onClick={() => setCImage(null)}
                        className="absolute right-3 top-3 rounded-full bg-black/70 p-1.5 text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => imgInputRef.current?.click()}
                      disabled={cUploading}
                      className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-2 font-semibold text-[var(--fg-muted)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      {cUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UploadCloud className="h-4 w-4" />
                      )}
                      {cUploading ? "Uploading..." : "Attach Image (optional)"}
                    </button>
                  )}
                </div>
              )}

              <label className="block space-y-1">
                <span className="font-bold text-[var(--fg)]">Tags (comma separated)</span>
                <input
                  type="text"
                  value={cTags}
                  onChange={(e) => setCTags(e.target.value)}
                  placeholder="youtube, growth, reels"
                  className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--fg)]"
                />
              </label>

              {/* Compliance Disclosures */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                <p className="font-bold text-[var(--fg)] flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Compliance Disclosures
                </p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cSponsored}
                    onChange={(e) => setCSponsored(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Contains paid promotion, affiliate link, or sponsorship (<code>#ad</code>)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cAiAssisted}
                    onChange={(e) => setCAiAssisted(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Contains AI-generated or heavily AI-assisted media/text</span>
                </label>
                {isMod && (
                  <label className="flex items-center gap-2 cursor-pointer pt-1 border-t border-[var(--border)]">
                    <input
                      type="checkbox"
                      checked={cPin}
                      onChange={(e) => setCPin(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    <span className="font-bold">Pin this thread to the top (Admin/Mod)</span>
                  </label>
                )}
              </div>

              {cError && (
                <p className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3 py-2 text-rose-600 font-semibold">
                  {cError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="h-10 rounded-xl border border-[var(--border)] px-4 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cUploading}
                  className="h-10 rounded-xl px-5 font-bold text-white shadow-sm cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Publish Thread
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* COMMUNITY GUIDELINES & COMPLIANCE GATE MODAL */}
      {guidelinesModalOpen && (
        <div
          onClick={() => setGuidelinesModalOpen(false)}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[calc(var(--vvh,100dvh)-1.5rem)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Version {community.settings.guidelinesVersion}
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold text-[var(--fg)]">
                  {community.settings.guidelinesTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuidelinesModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="list-decimal space-y-2 pl-5 text-xs sm:text-[13px] text-[var(--fg-secondary)] leading-relaxed">
              {community.settings.guidelinesRules.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ol>

            {user && needsGuidelinesAcceptance ? (
              <div className="space-y-3 border-t border-[var(--border)] pt-4 text-xs">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeRules}
                    onChange={(e) => setAgreeRules(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>
                    I agree to follow Degepe&apos;s Community Guidelines, Terms of Service, and Privacy Policy.
                  </span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeAge}
                    onChange={(e) => setAgreeAge(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>{community.settings.minimumAgeLabel}</span>
                </label>
                <button
                  type="button"
                  disabled={!agreeRules || !agreeAge}
                  onClick={() => {
                    acceptGuidelines(user.email, user.displayName);
                    setGuidelinesModalOpen(false);
                    showGlobalNotice("success", "Thanks! You can now post, reply, react, and vote.", "Guidelines Accepted");
                  }}
                  className="w-full h-10 rounded-xl text-xs font-bold text-white disabled:opacity-45 cursor-pointer"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Accept &amp; Join Community
                </button>
              </div>
            ) : (
              <div className="flex justify-between items-center border-t border-[var(--border)] pt-3 text-xs">
                <Link href="/community-guidelines" className="font-bold text-[var(--accent)] hover:underline">
                  Full Policy Page →
                </Link>
                <button
                  type="button"
                  onClick={() => setGuidelinesModalOpen(false)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* REPORT MODAL */}
      {reportTarget && (
        <div
          onClick={() => setReportTarget(null)}
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3"
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-rose-600 flex items-center gap-1.5">
                <Flag className="h-4 w-4" /> Report Content
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 text-[var(--fg-muted)] line-clamp-2">
              Reporting: <strong className="text-[var(--fg)]">{reportTarget.targetPreview}</strong>
            </p>
            <label className="block space-y-1">
              <span className="font-bold text-[var(--fg)]">Reason</span>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as CommunityReportReason)}
                className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold text-[var(--fg)]"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-bold text-[var(--fg)]">Additional Details (optional)</span>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Explain what happened so moderators can review accurately..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="h-9 rounded-xl border border-[var(--border)] px-4 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-xl bg-rose-600 px-4 font-bold text-white cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MY SAFETY & PRIVACY MODAL */}
      {safetyModalOpen && user && (
        <div
          onClick={() => setSafetyModalOpen(false)}
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[var(--fg)]">My Safety &amp; Privacy</h3>
              <button
                type="button"
                onClick={() => setSafetyModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1">
              <p className="font-bold text-[var(--fg)]">Guideline Acceptance</p>
              <p className="text-[var(--fg-muted)]">
                {myMember?.guidelinesAcceptedVersion
                  ? `Accepted v${myMember.guidelinesAcceptedVersion} on ${new Date(myMember.guidelinesAcceptedAt || "").toLocaleString()}`
                  : "Not yet accepted"}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1">
              <p className="font-bold text-[var(--fg)]">Account Status &amp; Warnings</p>
              <p className={cn("font-semibold", myEnforcement.restricted ? "text-rose-600" : "text-emerald-600")}>
                Status: {myEnforcement.status}
                {myEnforcement.reason ? ` — ${myEnforcement.reason}` : ""}
              </p>
              <p className="text-[var(--fg-muted)]">
                Warnings on record: {myMember?.warnings?.length ?? 0}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSortTab("SAVED");
                  setSelectedChannelId("ALL");
                  setSafetyModalOpen(false);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left hover:border-[var(--accent)] cursor-pointer"
              >
                <p className="text-base font-black text-[var(--fg)] tabular-nums">{bookmarkedSet.size}</p>
                <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Saved Threads →</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSortTab("FOLLOWING");
                  setSelectedChannelId("ALL");
                  setSafetyModalOpen(false);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left hover:border-[var(--accent)] cursor-pointer"
              >
                <p className="text-base font-black text-[var(--fg)] tabular-nums">{followedChannelSet.size}</p>
                <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">Followed Channels →</p>
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="font-bold text-[var(--fg)]">Followed Channels ({followedChannelSet.size})</p>
              {followedChannelSet.size === 0 ? (
                <p className="text-[var(--fg-muted)]">Click the bell icon next to any channel to follow it.</p>
              ) : (
                Array.from(followedChannelSet).map((cid) => {
                  const c = community.channels.find((x) => x.id === cid);
                  if (!c) return null;
                  return (
                    <div key={cid} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                      <span className="font-semibold">{c.emoji} {c.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleFollowChannel(user.email, cid, user.displayName)}
                        className="font-bold text-[var(--accent)] cursor-pointer"
                      >
                        Unfollow
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-bold text-[var(--fg)]">My Submitted Reports ({mySubmittedReports.length})</p>
              {mySubmittedReports.length === 0 ? (
                <p className="text-[var(--fg-muted)]">No reports submitted.</p>
              ) : (
                mySubmittedReports.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-2">
                    <span className="truncate">{r.targetPreview}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold",
                        r.status === "OPEN" ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-emerald-600"
                      )}
                    >
                      {r.status}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-bold text-[var(--fg)]">Blocked Members ({blockedSet.size})</p>
              {blockedSet.size === 0 ? (
                <p className="text-[var(--fg-muted)]">No blocked members.</p>
              ) : (
                Array.from(blockedSet).map((em) => (
                  <div key={em} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                    <span className="font-mono">{em}</span>
                    <button
                      type="button"
                      onClick={() => toggleBlockUser(user.email, em, user.displayName)}
                      className="font-bold text-[var(--accent)] cursor-pointer"
                    >
                      Unblock
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-bold text-[var(--fg)]">Muted Members ({mutedSet.size})</p>
              {mutedSet.size === 0 ? (
                <p className="text-[var(--fg-muted)]">No muted members.</p>
              ) : (
                Array.from(mutedSet).map((em) => (
                  <div key={em} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                    <span className="font-mono">{em}</span>
                    <button
                      type="button"
                      onClick={() => toggleMuteUser(user.email, em, user.displayName)}
                      className="font-bold text-[var(--accent)] cursor-pointer"
                    >
                      Unmute
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-[var(--border)] pt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={exportMyCommunityData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 font-bold text-[var(--fg)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export My Data (JSON)
              </button>
              <button
                type="button"
                onClick={() => setSafetyModalOpen(false)}
                className="rounded-xl px-4 py-2 font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT POST MODAL */}
      {editingPost && user && (
        <div
          onClick={() => setEditingPost(null)}
          className="fixed inset-0 z-[155] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = editPost(editingPost.id, editingPost.title, editingPost.content, user.email, isAdmin);
              if (!res.ok) {
                showGlobalNotice("error", res.error, "Cannot Save Edit");
                return;
              }
              setEditingPost(null);
              showGlobalNotice("success", "Discussion updated.", "Saved");
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[var(--fg)]">Edit Discussion</h3>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editingPost.title}
              onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
              className="w-full h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-bold text-[var(--fg)]"
            />
            <textarea
              rows={5}
              required
              value={editingPost.content}
              onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="h-9 rounded-xl border border-[var(--border)] px-4 font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-xl px-5 font-bold text-white cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MEMBER PROFILE & REPUTATION CARD MODAL */}
      {profileEmail && (() => {
        const m = community.members[profileEmail];
        const mPosts = community.posts.filter((p) => p.authorEmail === profileEmail && p.status === "PUBLISHED");
        const mReplies = community.posts.reduce(
          (s, p) => s + p.comments.filter((c) => c.authorEmail === profileEmail).length,
          0
        );
        const mAccepted = community.posts.filter(
          (p) => p.acceptedCommentId && p.comments.some((c) => c.id === p.acceptedCommentId && c.authorEmail === profileEmail)
        ).length;
        const rep = computeMemberLevel(mPosts.length, mReplies, mAccepted);
        const displayName = m?.displayName || mPosts[0]?.authorName || profileEmail.split("@")[0];
        return (
          <div
            onClick={() => setProfileEmail(null)}
            className="fixed inset-0 z-[155] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-black text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {initialsOf(displayName)}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-[var(--fg)]">{displayName}</h3>
                    <p className="text-[11px] font-bold" style={{ color: "var(--accent)" }}>
                      Level {rep.level} · {rep.title} ({rep.xp} XP)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileEmail(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {m?.badges && m.badges.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {m.badges.map((b) => (
                    <span key={b} className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-extrabold", BADGE_STYLE[b].cls)}>
                      {BADGE_STYLE[b].label}
                    </span>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                  <p className="text-base font-black text-[var(--fg)] tabular-nums">{mPosts.length}</p>
                  <p className="text-[10px] text-[var(--fg-muted)]">Threads</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                  <p className="text-base font-black text-[var(--fg)] tabular-nums">{mReplies}</p>
                  <p className="text-[10px] text-[var(--fg-muted)]">Replies</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                  <p className="text-base font-black text-emerald-600 tabular-nums">{mAccepted}</p>
                  <p className="text-[10px] text-[var(--fg-muted)]">Solved</p>
                </div>
              </div>
              {user && userEmail !== profileEmail && (
                <div className="flex gap-2 pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => {
                      toggleMuteUser(user.email, profileEmail, user.displayName);
                      setProfileEmail(null);
                    }}
                    className="flex-1 h-9 rounded-xl border border-[var(--border)] font-bold cursor-pointer"
                  >
                    Mute
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleBlockUser(user.email, profileEmail, user.displayName);
                      setProfileEmail(null);
                    }}
                    className="flex-1 h-9 rounded-xl bg-rose-600 font-bold text-white cursor-pointer"
                  >
                    Block
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* IMAGE LIGHTBOX */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[160] flex items-center justify-center bg-black/90 p-4 cursor-zoom-out"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightboxImage} alt="Expanded attachment" className="max-h-[90vh] max-w-[92vw] object-contain rounded-2xl" />
        </div>
      )}

      <RelatedPagesStrip currentHref="/community" />
    </div>
  );
}
