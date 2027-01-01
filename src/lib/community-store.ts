"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";

export const COMMUNITY_STORAGE_KEY = "degepe_community_v1";
export const COMMUNITY_EVENT = "degepe:community-updated";
const COMMUNITY_LOCAL_PREFS_KEY = "degepe_community_local_prefs_v1";

export type CommunityPostType =
  | "DISCUSSION"
  | "QUESTION"
  | "SHOWCASE"
  | "COLLAB"
  | "TIP"
  | "POLL"
  | "ANNOUNCEMENT";

export type CommunityPostStatus =
  | "PUBLISHED"
  | "PENDING_REVIEW"
  | "HIDDEN"
  | "REMOVED";

export type CommunityReactionType = "like" | "fire" | "clap" | "insightful";

export type CommunityBadge = "ADMIN" | "MOD" | "VERIFIED" | "TOP_CONTRIBUTOR" | "BRAND" | "AGENCY";

export type CommunityReportReason =
  | "SPAM"
  | "HARASSMENT"
  | "HATE_SPEECH"
  | "MISINFORMATION"
  | "SCAM_OR_PHISHING"
  | "UNDISCLOSED_AD"
  | "NSFW_OR_UNSAFE"
  | "COPYRIGHT_IP"
  | "OTHER";

export type CommunityEnforcementStatus = "ACTIVE" | "MUTED" | "SUSPENDED" | "BANNED";

export interface CommunityChannel {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  emoji: string;
  adminOnlyPost: boolean;
  isArchived: boolean;
  order: number;
}

export interface CommunityPollOption {
  id: string;
  text: string;
  voterEmails: string[];
}

export interface CommunityPollSuggestion {
  id: string;
  postId: string;
  authorEmail: string;
  authorName: string;
  text: string;
  selectedOptionId?: string;
  createdAt: string;
}

export type CommunityPollStatus = "UPCOMING" | "ACTIVE" | "ENDED" | "CLOSED";

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId?: string;
  authorEmail: string;
  authorName: string;
  authorBadge?: CommunityBadge;
  content: string;
  reactions: Record<CommunityReactionType, string[]>;
  status: "PUBLISHED" | "HIDDEN" | "REMOVED";
  createdAt: string;
  updatedAt?: string;
}

export interface CommunityPost {
  id: string;
  channelId: string;
  type: CommunityPostType;
  title: string;
  content: string;
  tags: string[];
  authorEmail: string;
  authorName: string;
  authorRole: string;
  authorBadge?: CommunityBadge;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  pollOptions?: CommunityPollOption[];
  pollStartsAt?: string;
  pollEndsAt?: string;
  pollClosed?: boolean;
  pollClosedAt?: string;
  pollClosedBy?: string;
  pollSuggestions?: CommunityPollSuggestion[];
  disclosureSponsored: boolean;
  disclosureAiAssisted: boolean;
  status: CommunityPostStatus;
  isPinned: boolean;
  isLocked: boolean;
  isAnnouncement: boolean;
  reactions: Record<CommunityReactionType, string[]>;
  comments: CommunityComment[];
  acceptedCommentId?: string;
  views: number;
  reportCount: number;
  moderationNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityReport {
  id: string;
  targetType: "POST" | "COMMENT" | "USER";
  targetId: string;
  postId?: string;
  targetAuthorEmail: string;
  targetPreview: string;
  reporterEmail: string;
  reporterName: string;
  reason: CommunityReportReason;
  details: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface CommunityMemberRecord {
  email: string;
  displayName: string;
  badges: CommunityBadge[];
  enforcementStatus: CommunityEnforcementStatus;
  enforcementReason?: string;
  enforcementUntil?: string;
  warnings: Array<{ id: string; reason: string; issuedBy: string; issuedAt: string }>;
  guidelinesAcceptedVersion?: string;
  guidelinesAcceptedAt?: string;
  ageConfirmed?: boolean;
  blockedEmails: string[];
  mutedEmails: string[];
  bookmarkedPostIds: string[];
  followedChannelIds?: string[];
  postsCount: number;
  commentsCount: number;
  joinedAt: string;
}

export interface CommunityModLog {
  id: string;
  actorEmail: string;
  action: string;
  targetType: "POST" | "COMMENT" | "USER" | "REPORT" | "CHANNEL" | "SETTINGS";
  targetId: string;
  details: string;
  createdAt: string;
}

export interface CommunitySettings {
  isPaused: boolean;
  pauseMessage: string;
  guidelinesVersion: string;
  guidelinesTitle: string;
  guidelinesRules: string[];
  minimumAgeLabel: string;
  requireGuidelinesAcceptance: boolean;
  preModerationEnabled: boolean;
  autoHideReportThreshold: number;
  maxLinksPerPost: number;
  postCooldownSeconds: number;
  allowImages: boolean;
  allowPolls: boolean;
  requireSponsoredDisclosure: boolean;
  bannedKeywords: string[];
  grievanceContactEmail: string;
}

export interface CommunityState {
  settings: CommunitySettings;
  channels: CommunityChannel[];
  posts: CommunityPost[];
  reports: CommunityReport[];
  members: Record<string, CommunityMemberRecord>;
  modLogs: CommunityModLog[];
}

export const DEFAULT_COMMUNITY_CHANNELS: CommunityChannel[] = [
  {
    id: "ch-announcements",
    slug: "announcements",
    name: "Announcements",
    description: "Official Degepe updates, platform releases, rules, and creator alerts.",
    color: "#2563EB",
    emoji: "📢",
    adminOnlyPost: true,
    isArchived: false,
    order: 0,
  },
  {
    id: "ch-general",
    slug: "general",
    name: "General Lounge",
    description: "Introduce yourself, talk creator life, and connect with peers worldwide.",
    color: "#7C3AED",
    emoji: "💬",
    adminOnlyPost: false,
    isArchived: false,
    order: 1,
  },
  {
    id: "ch-growth",
    slug: "growth-seo",
    name: "Growth & Strategy",
    description: "Share retention tips, algorithms, thumbnails, hooks, and analytics wins.",
    color: "#059669",
    emoji: "📈",
    adminOnlyPost: false,
    isArchived: false,
    order: 2,
  },
  {
    id: "ch-collabs",
    slug: "collabs",
    name: "Collabs & Deals",
    description: "Find co-creators, shoutout partners, UGC opportunities, and brand tips.",
    color: "#EA580C",
    emoji: "🤝",
    adminOnlyPost: false,
    isArchived: false,
    order: 3,
  },
  {
    id: "ch-battles",
    slug: "battles",
    name: "Battles & Arena",
    description: "Discuss 1v1 matchups, leaderboard strategies, and fair-play standards.",
    color: "#E11D48",
    emoji: "⚔️",
    adminOnlyPost: false,
    isArchived: false,
    order: 4,
  },
  {
    id: "ch-showcase",
    slug: "showcase",
    name: "Showcase & Wins",
    description: "Celebrate milestones, new digital products, courses, and creator launches.",
    color: "#0D9488",
    emoji: "🏆",
    adminOnlyPost: false,
    isArchived: false,
    order: 5,
  },
  {
    id: "ch-help",
    slug: "q-and-a",
    name: "Q&A & Feedback",
    description: "Ask technical questions, get content critiques, and suggest features.",
    color: "#0284C7",
    emoji: "❓",
    adminOnlyPost: false,
    isArchived: false,
    order: 6,
  },
];

export const DEFAULT_COMMUNITY_SETTINGS: CommunitySettings = {
  isPaused: false,
  pauseMessage: "Community posting is temporarily paused for maintenance. Reading remains available.",
  guidelinesVersion: "2027.1",
  guidelinesTitle: "Degepe Creator Community Guidelines & Compliance Charter",
  guidelinesRules: [
    "Respect every creator — zero tolerance for harassment, hate speech, threats, doxxing, or personal attacks.",
    "No spam, mass self-promotion, engagement pods, vote manipulation, or unsolicited phishing/scam links.",
    "Always disclose paid promotions, sponsorships, or affiliate links using the Sponsored (#ad) toggle (FTC / ASCI compliant).",
    "Label AI-generated or heavily AI-assisted media clearly when sharing showcase content.",
    "Only post original content or media you have permission to share; respect copyright, trademarks, and privacy.",
    "Never share passwords, OTPs, private financial data, or another member's personal contact info.",
    "Use the Report button instead of arguing publicly — moderators review every flag with documented audit logs.",
    "Violations follow a fair ladder: Warning → Temporary Mute → Suspension → Permanent Ban (with grievance appeal).",
  ],
  minimumAgeLabel: "I confirm I am at least 13 years old (or the minimum digital age in my region).",
  requireGuidelinesAcceptance: true,
  preModerationEnabled: false,
  autoHideReportThreshold: 3,
  maxLinksPerPost: 4,
  postCooldownSeconds: 15,
  allowImages: true,
  allowPolls: true,
  requireSponsoredDisclosure: true,
  bannedKeywords: ["free nitro", "double your crypto", "whatsapp mod apk", "password steal", "guaranteed followers"],
  grievanceContactEmail: "support@degepe.com",
};

export const DEFAULT_COMMUNITY_STATE: CommunityState = {
  settings: DEFAULT_COMMUNITY_SETTINGS,
  channels: DEFAULT_COMMUNITY_CHANNELS,
  posts: [],
  reports: [],
  members: {},
  modLogs: [],
};

function emptyReactions(): Record<CommunityReactionType, string[]> {
  return { like: [], fire: [], clap: [], insightful: [] };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function ensureMember(
  members: Record<string, CommunityMemberRecord>,
  email: string,
  displayName?: string
): CommunityMemberRecord {
  const key = normalizeEmail(email);
  const existing = members[key];
  if (existing) {
    if (displayName && displayName !== existing.displayName) {
      return { ...existing, displayName };
    }
    return existing;
  }
  return {
    email: key,
    displayName: displayName || key.split("@")[0] || "Creator",
    badges: [],
    enforcementStatus: "ACTIVE",
    warnings: [],
    blockedEmails: [],
    mutedEmails: [],
    bookmarkedPostIds: [],
    postsCount: 0,
    commentsCount: 0,
    joinedAt: new Date().toISOString(),
  };
}

export function isEnforcementActive(member?: CommunityMemberRecord): {
  restricted: boolean;
  status: CommunityEnforcementStatus;
  reason?: string;
  until?: string;
} {
  if (!member || member.enforcementStatus === "ACTIVE") {
    return { restricted: false, status: "ACTIVE" };
  }
  if (member.enforcementStatus === "BANNED") {
    return { restricted: true, status: "BANNED", reason: member.enforcementReason };
  }
  if (member.enforcementUntil) {
    const endMs = Date.parse(member.enforcementUntil);
    if (!Number.isNaN(endMs) && endMs <= Date.now()) {
      return { restricted: false, status: "ACTIVE" };
    }
  }
  return {
    restricted: true,
    status: member.enforcementStatus,
    reason: member.enforcementReason,
    until: member.enforcementUntil,
  };
}

export function runSafetyCheck(
  text: string,
  settings: CommunitySettings
): { ok: true; hasContactWarning: boolean } | { ok: false; reason: string } {
  const lower = text.toLowerCase();
  for (const kw of settings.bannedKeywords) {
    const clean = kw.trim().toLowerCase();
    if (clean && lower.includes(clean)) {
      return {
        ok: false,
        reason: `Message blocked by automated safety filter (restricted phrase detected). Please keep posts compliant with Community Guidelines.`,
      };
    }
  }
  const urlMatches = text.match(/https?:\/\/[^\s]+/gi) ?? [];
  if (urlMatches.length > settings.maxLinksPerPost) {
    return {
      ok: false,
      reason: `Too many links (${urlMatches.length}). Maximum allowed per post is ${settings.maxLinksPerPost} to prevent spam.`,
    };
  }
  const hasSuspiciousShortener = /\b(bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy)\//i.test(text);
  if (hasSuspiciousShortener) {
    return {
      ok: false,
      reason: "Shortened/masked URLs are blocked for phishing protection. Please share the full official link.",
    };
  }
  const hasContactWarning =
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/.test(text) ||
    /(?:\+?\d[\d\s\-()]{8,}\d)/.test(text);

  return { ok: true, hasContactWarning };
}

function readCommunityState(): CommunityState {
  if (typeof window === "undefined") return DEFAULT_COMMUNITY_STATE;
  try {
    const raw = window.localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) return DEFAULT_COMMUNITY_STATE;
    const parsed = JSON.parse(raw) as Partial<CommunityState>;
    return {
      settings: {
        ...DEFAULT_COMMUNITY_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      channels:
        Array.isArray(parsed.channels) && parsed.channels.length > 0
          ? parsed.channels
          : DEFAULT_COMMUNITY_CHANNELS,
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      members: parsed.members && typeof parsed.members === "object" ? parsed.members : {},
      modLogs: Array.isArray(parsed.modLogs) ? parsed.modLogs : [],
    };
  } catch {
    return DEFAULT_COMMUNITY_STATE;
  }
}

function writeCommunityState(next: CommunityState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(COMMUNITY_EVENT));
    scheduleDbSync(COMMUNITY_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

function appendModLog(
  logs: CommunityModLog[],
  actorEmail: string,
  action: string,
  targetType: CommunityModLog["targetType"],
  targetId: string,
  details: string
): CommunityModLog[] {
  const entry: CommunityModLog = {
    id: `modlog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    actorEmail: normalizeEmail(actorEmail),
    action,
    targetType,
    targetId,
    details,
    createdAt: new Date().toISOString(),
  };
  return [entry, ...logs].slice(0, 500);
}

export function getPollStatus(
  post: Pick<CommunityPost, "pollStartsAt" | "pollEndsAt" | "pollClosed">,
  nowMs = Date.now()
): CommunityPollStatus {
  if (post.pollClosed) return "CLOSED";
  if (post.pollStartsAt) {
    const startMs = Date.parse(post.pollStartsAt);
    if (!Number.isNaN(startMs) && startMs > nowMs) return "UPCOMING";
  }
  if (post.pollEndsAt) {
    const endMs = Date.parse(post.pollEndsAt);
    if (!Number.isNaN(endMs) && endMs <= nowMs) return "ENDED";
  }
  return "ACTIVE";
}

export function getPollStats(
  post: Pick<CommunityPost, "pollOptions">,
  userEmail?: string
) {
  const options = post.pollOptions ?? [];
  const normUser = userEmail ? normalizeEmail(userEmail) : "";
  const seen = new Set<string>();
  const uniqueByOption = new Map<string, string[]>();
  let userVotedOptionId: string | undefined;

  for (const opt of options) {
    const cleanVoters: string[] = [];
    for (const raw of opt.voterEmails ?? []) {
      const em = normalizeEmail(raw);
      if (!em || seen.has(em)) continue;
      seen.add(em);
      cleanVoters.push(em);
      if (normUser && em === normUser) {
        userVotedOptionId = opt.id;
      }
    }
    uniqueByOption.set(opt.id, cleanVoters);
  }

  const totalVotes = seen.size;
  let maxCount = 0;
  for (const voters of uniqueByOption.values()) {
    if (voters.length > maxCount) maxCount = voters.length;
  }

  const optionStats = options.map((opt) => {
    const voterEmails = uniqueByOption.get(opt.id) ?? [];
    const count = voterEmails.length;
    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    return {
      id: opt.id,
      text: opt.text,
      count,
      pct,
      voterEmails,
      isLeading: maxCount > 0 && count === maxCount,
    };
  });

  return {
    totalVotes,
    uniqueVoterEmails: Array.from(seen),
    optionStats,
    userVotedOptionId,
    hasVoted: Boolean(userVotedOptionId),
  };
}

export function badgeForRole(role?: string): CommunityBadge | undefined {
  if (role === "SUPER_ADMIN" || role === "ADMIN") return "ADMIN";
  if (role === "STAFF") return "MOD";
  if (role === "BRAND") return "BRAND";
  if (role === "AGENCY") return "AGENCY";
  return undefined;
}

export function useCommunityStore() {
  const [state, setState] = useState<CommunityState>(DEFAULT_COMMUNITY_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readCommunityState());
    setHydrated(true);
    const sync = () => setState(readCommunityState());
    window.addEventListener(COMMUNITY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMMUNITY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const acceptGuidelines = useCallback((email: string, displayName: string) => {
    const curr = readCommunityState();
    const key = normalizeEmail(email);
    const member = ensureMember(curr.members, key, displayName);
    const updated: CommunityMemberRecord = {
      ...member,
      guidelinesAcceptedVersion: curr.settings.guidelinesVersion,
      guidelinesAcceptedAt: new Date().toISOString(),
      ageConfirmed: true,
    };
    const next: CommunityState = {
      ...curr,
      members: { ...curr.members, [key]: updated },
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const createPost = useCallback(
    (input: {
      channelId: string;
      type: CommunityPostType;
      title: string;
      content: string;
      tags: string[];
      authorEmail: string;
      authorName: string;
      authorRole: string;
      imageUrl?: string;
      imageWidth?: number;
      imageHeight?: number;
      pollOptions?: string[];
      pollStartsAt?: string;
      pollEndsAt?: string;
      disclosureSponsored?: boolean;
      disclosureAiAssisted?: boolean;
      isPinned?: boolean;
      isAnnouncement?: boolean;
    }): { ok: true; post: CommunityPost; pendingReview: boolean; contactWarning: boolean } | { ok: false; error: string } => {
      const curr = readCommunityState();
      const isAdmin = input.authorRole === "ADMIN" || input.authorRole === "SUPER_ADMIN";
      const isMod = isAdmin || input.authorRole === "STAFF";
      const emailKey = normalizeEmail(input.authorEmail);

      if (curr.settings.isPaused && !isAdmin) {
        return { ok: false, error: curr.settings.pauseMessage };
      }

      const member = ensureMember(curr.members, emailKey, input.authorName);
      if (!isAdmin) {
        const enf = isEnforcementActive(member);
        if (enf.restricted) {
          return {
            ok: false,
            error: `Your account is ${enf.status.toLowerCase()} from posting${enf.reason ? `: ${enf.reason}` : ""}${enf.until ? ` (until ${new Date(enf.until).toLocaleString()})` : ""}.`,
          };
        }
        if (
          curr.settings.requireGuidelinesAcceptance &&
          member.guidelinesAcceptedVersion !== curr.settings.guidelinesVersion
        ) {
          return { ok: false, error: "Please accept the latest Community Guidelines before posting." };
        }
      }

      const channel = curr.channels.find((c) => c.id === input.channelId);
      if (!channel || channel.isArchived) {
        return { ok: false, error: "Selected channel is unavailable." };
      }
      if (channel.adminOnlyPost && !isMod) {
        return { ok: false, error: "Only Admins & Moderators can post in this channel." };
      }

      // Cooldown check
      if (!isMod && curr.settings.postCooldownSeconds > 0) {
        const last = curr.posts.find((p) => p.authorEmail === emailKey);
        if (last) {
          const diffSec = (Date.now() - Date.parse(last.createdAt)) / 1000;
          if (diffSec < curr.settings.postCooldownSeconds) {
            return {
              ok: false,
              error: `Slow down slightly — please wait ${Math.ceil(curr.settings.postCooldownSeconds - diffSec)}s before posting again.`,
            };
          }
        }
      }

      const safety = runSafetyCheck(`${input.title}\n${input.content}`, curr.settings);
      if (!safety.ok) {
        return { ok: false, error: safety.reason };
      }

      const now = new Date().toISOString();
      const pendingReview = !isMod && curr.settings.preModerationEnabled;
      const badge =
        member.badges[0] ?? badgeForRole(input.authorRole);

      if (input.type === "POLL") {
        if (!curr.settings.allowPolls && !isAdmin) {
          return { ok: false, error: "Polls are currently disabled by Admin." };
        }
        const rawOpts = (input.pollOptions ?? []).map((t) => t.trim()).filter(Boolean);
        if (rawOpts.length < 2) {
          return { ok: false, error: "Please provide at least 2 poll options." };
        }
        if (input.pollStartsAt && input.pollEndsAt) {
          const sMs = Date.parse(input.pollStartsAt);
          const eMs = Date.parse(input.pollEndsAt);
          if (!Number.isNaN(sMs) && !Number.isNaN(eMs) && eMs <= sMs) {
            return { ok: false, error: "Poll end date must be after the start date." };
          }
        }
      }

      const cleanPoll =
        input.type === "POLL" && input.pollOptions
          ? input.pollOptions
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 8)
              .map((text, idx) => ({
                id: `opt-${Date.now()}-${idx}`,
                text,
                voterEmails: [],
              }))
          : undefined;

      const normalizeIso = (val?: string) => {
        if (!val) return undefined;
        const ms = Date.parse(val);
        return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
      };

      const post: CommunityPost = {
        id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        channelId: input.channelId,
        type: input.type,
        title: input.title.trim(),
        content: input.content.trim(),
        tags: Array.from(
          new Set(
            input.tags
              .map((t) => t.trim().toLowerCase().replace(/^#+/, ""))
              .filter(Boolean)
              .slice(0, 6)
          )
        ),
        authorEmail: emailKey,
        authorName: input.authorName,
        authorRole: input.authorRole,
        authorBadge: badge,
        imageUrl: curr.settings.allowImages || isAdmin ? input.imageUrl : undefined,
        imageWidth: input.imageWidth,
        imageHeight: input.imageHeight,
        pollOptions: curr.settings.allowPolls || isAdmin ? cleanPoll : undefined,
        pollStartsAt: input.type === "POLL" ? normalizeIso(input.pollStartsAt) : undefined,
        pollEndsAt: input.type === "POLL" ? normalizeIso(input.pollEndsAt) : undefined,
        pollClosed: false,
        pollSuggestions: input.type === "POLL" ? [] : undefined,
        disclosureSponsored: Boolean(input.disclosureSponsored),
        disclosureAiAssisted: Boolean(input.disclosureAiAssisted),
        status: pendingReview ? "PENDING_REVIEW" : "PUBLISHED",
        isPinned: Boolean(isMod && input.isPinned),
        isLocked: false,
        isAnnouncement: Boolean(isMod && input.isAnnouncement),
        reactions: emptyReactions(),
        comments: [],
        views: 1,
        reportCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      const nextMember: CommunityMemberRecord = {
        ...member,
        postsCount: member.postsCount + 1,
      };

      let nextLogs = curr.modLogs;
      if (isMod && post.isAnnouncement) {
        nextLogs = appendModLog(nextLogs, emailKey, "POST_ANNOUNCEMENT", "POST", post.id, `Published announcement: ${post.title}`);
      }
      if (isAdmin && post.type === "POLL") {
        nextLogs = appendModLog(nextLogs, emailKey, "CREATE_POLL", "POST", post.id, `Created poll: ${post.title}`);
      }

      const next: CommunityState = {
        ...curr,
        posts: [post, ...curr.posts],
        members: { ...curr.members, [emailKey]: nextMember },
        modLogs: nextLogs,
      };
      setState(next);
      writeCommunityState(next);
      return { ok: true, post, pendingReview, contactWarning: safety.hasContactWarning };
    },
    []
  );

  const deletePost = useCallback((postId: string, actorEmail: string, isAdmin: boolean, reason?: string) => {
    const curr = readCommunityState();
    const target = curr.posts.find((p) => p.id === postId);
    if (!target) return;
    if (!isAdmin && target.authorEmail !== normalizeEmail(actorEmail)) return;
    const next: CommunityState = {
      ...curr,
      posts: curr.posts.filter((p) => p.id !== postId),
      modLogs: isAdmin
        ? appendModLog(
            curr.modLogs,
            actorEmail,
            target.type === "POLL" ? "DELETE_POLL" : "DELETE_POST",
            "POST",
            postId,
            reason || `Deleted ${target.type === "POLL" ? "poll" : "post"} "${target.title}"`
          )
        : curr.modLogs,
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const updatePost = useCallback(
    (postId: string, patch: Partial<CommunityPost>, actorEmail?: string, logAction?: string) => {
      const curr = readCommunityState();
      const target = curr.posts.find((p) => p.id === postId);
      if (!target) return;
      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) =>
          p.id === postId ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        ),
        modLogs:
          actorEmail && logAction
            ? appendModLog(curr.modLogs, actorEmail, logAction, "POST", postId, `${logAction} on "${target.title}"`)
            : curr.modLogs,
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const togglePostReaction = useCallback(
    (postId: string, reaction: CommunityReactionType, userEmail: string) => {
      const curr = readCommunityState();
      const emailKey = normalizeEmail(userEmail);
      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) => {
          if (p.id !== postId) return p;
          const existing = p.reactions?.[reaction] ?? [];
          const has = existing.includes(emailKey);
          return {
            ...p,
            reactions: {
              ...emptyReactions(),
              ...p.reactions,
              [reaction]: has ? existing.filter((x) => x !== emailKey) : [...existing, emailKey],
            },
          };
        }),
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const voteInPoll = useCallback(
    (
      postId: string,
      optionId: string,
      userEmail: string,
      userName?: string,
      userRole?: string
    ): { ok: true } | { ok: false; error: string } => {
      const curr = readCommunityState();
      const emailKey = normalizeEmail(userEmail);
      const target = curr.posts.find((p) => p.id === postId);
      if (!target || !target.pollOptions || target.pollOptions.length === 0) {
        return { ok: false, error: "Poll not found." };
      }

      const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";
      const member = ensureMember(curr.members, emailKey, userName);
      if (!isAdmin) {
        const enf = isEnforcementActive(member);
        if (enf.restricted) {
          return { ok: false, error: `Your account is ${enf.status.toLowerCase()} from voting.` };
        }
        if (
          curr.settings.requireGuidelinesAcceptance &&
          member.guidelinesAcceptedVersion !== curr.settings.guidelinesVersion
        ) {
          return { ok: false, error: "Please accept the Community Guidelines before voting." };
        }
      }

      const status = getPollStatus(target);
      if (status === "CLOSED") {
        return { ok: false, error: "This poll has been closed by Admin." };
      }
      if (status === "UPCOMING") {
        return {
          ok: false,
          error: `Voting opens on ${new Date(target.pollStartsAt!).toLocaleString()}.`,
        };
      }
      if (status === "ENDED") {
        return {
          ok: false,
          error: `This poll ended on ${new Date(target.pollEndsAt!).toLocaleString()}.`,
        };
      }

      const stats = getPollStats(target, emailKey);
      if (stats.hasVoted) {
        return {
          ok: false,
          error: "You have already voted in this poll. Each user can vote only once.",
        };
      }

      if (!target.pollOptions.some((o) => o.id === optionId)) {
        return { ok: false, error: "Selected poll option does not exist." };
      }

      const next: CommunityState = {
        ...curr,
        members: { ...curr.members, [emailKey]: member },
        posts: curr.posts.map((p) => {
          if (p.id !== postId || !p.pollOptions) return p;
          return {
            ...p,
            pollOptions: p.pollOptions.map((opt) =>
              opt.id === optionId
                ? { ...opt, voterEmails: [...opt.voterEmails, emailKey] }
                : opt
            ),
          };
        }),
      };
      setState(next);
      writeCommunityState(next);
      return { ok: true };
    },
    []
  );

  const updatePoll = useCallback(
    (
      postId: string,
      input: {
        title: string;
        content: string;
        channelId: string;
        tags?: string[];
        imageUrl?: string;
        imageWidth?: number;
        imageHeight?: number;
        pollOptions: Array<{ id?: string; text: string }>;
        pollStartsAt?: string;
        pollEndsAt?: string;
        isPinned?: boolean;
        disclosureSponsored?: boolean;
        disclosureAiAssisted?: boolean;
      },
      actorEmail: string
    ): { ok: true } | { ok: false; error: string } => {
      const curr = readCommunityState();
      const target = curr.posts.find((p) => p.id === postId);
      if (!target) return { ok: false, error: "Poll not found." };

      const cleanTitle = input.title.trim();
      const cleanContent = input.content.trim();
      if (!cleanTitle || !cleanContent) {
        return { ok: false, error: "Title and description are required." };
      }

      const cleanOpts = input.pollOptions
        .map((o) => ({ id: o.id, text: o.text.trim() }))
        .filter((o) => Boolean(o.text))
        .slice(0, 8);
      if (cleanOpts.length < 2) {
        return { ok: false, error: "Please keep at least 2 poll options." };
      }

      const normalizeIso = (val?: string) => {
        if (!val) return undefined;
        const ms = Date.parse(val);
        return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
      };
      const startsAt = normalizeIso(input.pollStartsAt);
      const endsAt = normalizeIso(input.pollEndsAt);
      if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
        return { ok: false, error: "End date must be after the start date." };
      }

      const existingMap = new Map((target.pollOptions ?? []).map((o) => [o.id, o]));
      const nextOptions: CommunityPollOption[] = cleanOpts.map((o, idx) => {
        const existing = o.id ? existingMap.get(o.id) : undefined;
        return {
          id: existing?.id ?? `opt-${Date.now()}-${idx}`,
          text: o.text,
          voterEmails: existing?.voterEmails ?? [],
        };
      });

      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                type: "POLL",
                channelId: input.channelId,
                title: cleanTitle,
                content: cleanContent,
                tags: input.tags
                  ? Array.from(
                      new Set(
                        input.tags
                          .map((t) => t.trim().toLowerCase().replace(/^#+/, ""))
                          .filter(Boolean)
                          .slice(0, 6)
                      )
                    )
                  : p.tags,
                imageUrl: input.imageUrl !== undefined ? input.imageUrl : p.imageUrl,
                imageWidth: input.imageWidth !== undefined ? input.imageWidth : p.imageWidth,
                imageHeight: input.imageHeight !== undefined ? input.imageHeight : p.imageHeight,
                pollOptions: nextOptions,
                pollStartsAt: startsAt,
                pollEndsAt: endsAt,
                isPinned: input.isPinned ?? p.isPinned,
                disclosureSponsored: input.disclosureSponsored ?? p.disclosureSponsored,
                disclosureAiAssisted: input.disclosureAiAssisted ?? p.disclosureAiAssisted,
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
        modLogs: appendModLog(
          curr.modLogs,
          actorEmail,
          "EDIT_POLL",
          "POST",
          postId,
          `Edited poll "${cleanTitle}" (${nextOptions.length} options)`
        ),
      };
      setState(next);
      writeCommunityState(next);
      return { ok: true };
    },
    []
  );

  const setPollClosed = useCallback((postId: string, closed: boolean, actorEmail: string) => {
    const curr = readCommunityState();
    const target = curr.posts.find((p) => p.id === postId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const next: CommunityState = {
      ...curr,
      posts: curr.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              pollClosed: closed,
              pollClosedAt: closed ? nowIso : undefined,
              pollClosedBy: closed ? normalizeEmail(actorEmail) : undefined,
              updatedAt: nowIso,
            }
          : p
      ),
      modLogs: appendModLog(
        curr.modLogs,
        actorEmail,
        closed ? "CLOSE_POLL" : "REOPEN_POLL",
        "POST",
        postId,
        `${closed ? "Closed" : "Reopened"} poll "${target.title}"`
      ),
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const addPollSuggestion = useCallback(
    (input: {
      postId: string;
      authorEmail: string;
      authorName: string;
      authorRole: string;
      text: string;
    }): { ok: true } | { ok: false; error: string } => {
      const curr = readCommunityState();
      const emailKey = normalizeEmail(input.authorEmail);
      const isAdmin = input.authorRole === "ADMIN" || input.authorRole === "SUPER_ADMIN";
      const member = ensureMember(curr.members, emailKey, input.authorName);

      if (curr.settings.isPaused && !isAdmin) {
        return { ok: false, error: curr.settings.pauseMessage };
      }
      if (!isAdmin) {
        const enf = isEnforcementActive(member);
        if (enf.restricted) {
          return { ok: false, error: `Your account is ${enf.status.toLowerCase()} from submitting suggestions.` };
        }
        if (
          curr.settings.requireGuidelinesAcceptance &&
          member.guidelinesAcceptedVersion !== curr.settings.guidelinesVersion
        ) {
          return { ok: false, error: "Please accept the Community Guidelines first." };
        }
      }

      const target = curr.posts.find((p) => p.id === input.postId);
      if (!target || target.type !== "POLL") {
        return { ok: false, error: "Poll not found." };
      }
      const cleanText = input.text.trim();
      if (cleanText.length < 3) {
        return { ok: false, error: "Please write a slightly longer suggestion." };
      }
      const safety = runSafetyCheck(cleanText, curr.settings);
      if (!safety.ok) return { ok: false, error: safety.reason };

      const stats = getPollStats(target, emailKey);
      const suggestion: CommunityPollSuggestion = {
        id: `sug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        postId: input.postId,
        authorEmail: emailKey,
        authorName: input.authorName,
        text: cleanText,
        selectedOptionId: stats.userVotedOptionId,
        createdAt: new Date().toISOString(),
      };

      const next: CommunityState = {
        ...curr,
        members: { ...curr.members, [emailKey]: member },
        posts: curr.posts.map((p) =>
          p.id === input.postId
            ? {
                ...p,
                pollSuggestions: [suggestion, ...(p.pollSuggestions ?? [])],
              }
            : p
        ),
      };
      setState(next);
      writeCommunityState(next);
      return { ok: true };
    },
    []
  );

  const deletePollSuggestion = useCallback(
    (postId: string, suggestionId: string, actorEmail: string, isAdmin: boolean) => {
      const curr = readCommunityState();
      const emailKey = normalizeEmail(actorEmail);
      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) => {
          if (p.id !== postId) return p;
          return {
            ...p,
            pollSuggestions: (p.pollSuggestions ?? []).filter(
              (s) => s.id !== suggestionId || (!isAdmin && s.authorEmail !== emailKey)
            ),
          };
        }),
        modLogs: isAdmin
          ? appendModLog(
              curr.modLogs,
              actorEmail,
              "DELETE_POLL_SUGGESTION",
              "POST",
              postId,
              `Removed poll suggestion ${suggestionId}`
            )
          : curr.modLogs,
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const submitGrievanceAppeal = useCallback(
    (input: {
      reporterEmail: string;
      reporterName: string;
      subject: string;
      category: "MODERATION_APPEAL" | "CONTENT_TAKEDOWN" | "PRIVACY_DPDP" | "BILLING_DISPUTE" | "SAFETY_CONCERN" | "OTHER";
      details: string;
      referenceId?: string;
    }) => {
      const curr = readCommunityState();
      const emailKey = normalizeEmail(input.reporterEmail);
      const preview = `[GRIEVANCE · ${input.category}] ${input.subject.trim()}${
        input.referenceId?.trim() ? ` (Ref: ${input.referenceId.trim()})` : ""
      }`;
      const report: CommunityReport = {
        id: `grv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        targetType: "USER",
        targetId: input.referenceId?.trim() || emailKey,
        targetAuthorEmail: emailKey,
        targetPreview: preview,
        reporterEmail: emailKey,
        reporterName: input.reporterName.trim() || emailKey.split("@")[0] || "Member",
        reason: input.category === "SAFETY_CONCERN" ? "HARASSMENT" : "OTHER",
        details: input.details.trim(),
        severity: input.category === "SAFETY_CONCERN" || input.category === "CONTENT_TAKEDOWN" ? "HIGH" : "MEDIUM",
        status: "OPEN",
        createdAt: new Date().toISOString(),
      };
      const next: CommunityState = {
        ...curr,
        reports: [report, ...curr.reports],
        modLogs: appendModLog(
          curr.modLogs,
          emailKey,
          "GRIEVANCE_SUBMITTED",
          "REPORT",
          report.id,
          preview
        ),
      };
      setState(next);
      writeCommunityState(next);
      return report;
    },
    []
  );

  const addComment = useCallback(
    (input: {
      postId: string;
      parentCommentId?: string;
      authorEmail: string;
      authorName: string;
      authorRole: string;
      content: string;
    }): { ok: true } | { ok: false; error: string } => {
      const curr = readCommunityState();
      const emailKey = normalizeEmail(input.authorEmail);
      const isAdmin = input.authorRole === "ADMIN" || input.authorRole === "SUPER_ADMIN";
      const member = ensureMember(curr.members, emailKey, input.authorName);

      if (curr.settings.isPaused && !isAdmin) {
        return { ok: false, error: curr.settings.pauseMessage };
      }
      if (!isAdmin) {
        const enf = isEnforcementActive(member);
        if (enf.restricted) {
          return { ok: false, error: `Your account is ${enf.status.toLowerCase()} from replying.` };
        }
        if (
          curr.settings.requireGuidelinesAcceptance &&
          member.guidelinesAcceptedVersion !== curr.settings.guidelinesVersion
        ) {
          return { ok: false, error: "Please accept the Community Guidelines before commenting." };
        }
      }

      const targetPost = curr.posts.find((p) => p.id === input.postId);
      if (!targetPost) return { ok: false, error: "Discussion not found." };
      if (targetPost.isLocked && !isAdmin) {
        return { ok: false, error: "This discussion is locked by moderators." };
      }

      const safety = runSafetyCheck(input.content, curr.settings);
      if (!safety.ok) return { ok: false, error: safety.reason };

      const comment: CommunityComment = {
        id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        postId: input.postId,
        parentCommentId: input.parentCommentId,
        authorEmail: emailKey,
        authorName: input.authorName,
        authorBadge: member.badges[0] ?? badgeForRole(input.authorRole),
        content: input.content.trim(),
        reactions: emptyReactions(),
        status: "PUBLISHED",
        createdAt: new Date().toISOString(),
      };

      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) =>
          p.id === input.postId ? { ...p, comments: [...p.comments, comment] } : p
        ),
        members: {
          ...curr.members,
          [emailKey]: { ...member, commentsCount: member.commentsCount + 1 },
        },
      };
      setState(next);
      writeCommunityState(next);
      return { ok: true };
    },
    []
  );

  const toggleCommentLike = useCallback((postId: string, commentId: string, userEmail: string) => {
    const curr = readCommunityState();
    const emailKey = normalizeEmail(userEmail);
    const next: CommunityState = {
      ...curr,
      posts: curr.posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.map((c) => {
            if (c.id !== commentId) return c;
            const likes = c.reactions?.like ?? [];
            const has = likes.includes(emailKey);
            return {
              ...c,
              reactions: {
                ...emptyReactions(),
                ...c.reactions,
                like: has ? likes.filter((x) => x !== emailKey) : [...likes, emailKey],
              },
            };
          }),
        };
      }),
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const deleteComment = useCallback((postId: string, commentId: string, actorEmail: string, isAdmin: boolean) => {
    const curr = readCommunityState();
    const next: CommunityState = {
      ...curr,
      posts: curr.posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.filter(
            (c) => c.id !== commentId || (!isAdmin && c.authorEmail !== normalizeEmail(actorEmail))
          ),
        };
      }),
      modLogs: isAdmin
        ? appendModLog(curr.modLogs, actorEmail, "DELETE_COMMENT", "COMMENT", commentId, `Removed comment from post ${postId}`)
        : curr.modLogs,
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const toggleFollowChannel = useCallback((email: string, channelId: string, displayName?: string) => {
    const curr = readCommunityState();
    const key = normalizeEmail(email);
    const member = ensureMember(curr.members, key, displayName);
    const existing = member.followedChannelIds ?? [];
    const has = existing.includes(channelId);
    const next: CommunityState = {
      ...curr,
      members: {
        ...curr.members,
        [key]: {
          ...member,
          followedChannelIds: has
            ? existing.filter((x) => x !== channelId)
            : [...existing, channelId],
        },
      },
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const markAcceptedAnswer = useCallback(
    (postId: string, commentId: string, actorEmail: string, isMod: boolean) => {
      const curr = readCommunityState();
      const target = curr.posts.find((p) => p.id === postId);
      if (!target) return;
      if (!isMod && target.authorEmail !== normalizeEmail(actorEmail)) return;
      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                acceptedCommentId: p.acceptedCommentId === commentId ? undefined : commentId,
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const editPost = useCallback(
    (postId: string, title: string, content: string, actorEmail: string, isAdmin: boolean) => {
      const curr = readCommunityState();
      const target = curr.posts.find((p) => p.id === postId);
      if (!target) return { ok: false as const, error: "Post not found." };
      if (!isAdmin && target.authorEmail !== normalizeEmail(actorEmail)) {
        return { ok: false as const, error: "You can only edit your own posts." };
      }
      const safety = runSafetyCheck(`${title}\n${content}`, curr.settings);
      if (!safety.ok) return { ok: false as const, error: safety.reason };
      const next: CommunityState = {
        ...curr,
        posts: curr.posts.map((p) =>
          p.id === postId
            ? { ...p, title: title.trim(), content: content.trim(), updatedAt: new Date().toISOString() }
            : p
        ),
      };
      setState(next);
      writeCommunityState(next);
      return { ok: true as const };
    },
    []
  );

  const toggleBookmark = useCallback((postId: string, userEmail: string, displayName?: string) => {
    const curr = readCommunityState();
    const key = normalizeEmail(userEmail);
    const member = ensureMember(curr.members, key, displayName);
    const has = member.bookmarkedPostIds.includes(postId);
    const next: CommunityState = {
      ...curr,
      members: {
        ...curr.members,
        [key]: {
          ...member,
          bookmarkedPostIds: has
            ? member.bookmarkedPostIds.filter((x) => x !== postId)
            : [...member.bookmarkedPostIds, postId],
        },
      },
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const toggleBlockUser = useCallback((actorEmail: string, targetEmail: string, displayName?: string) => {
    const curr = readCommunityState();
    const key = normalizeEmail(actorEmail);
    const targetKey = normalizeEmail(targetEmail);
    if (key === targetKey) return;
    const member = ensureMember(curr.members, key, displayName);
    const has = member.blockedEmails.includes(targetKey);
    const next: CommunityState = {
      ...curr,
      members: {
        ...curr.members,
        [key]: {
          ...member,
          blockedEmails: has
            ? member.blockedEmails.filter((x) => x !== targetKey)
            : [...member.blockedEmails, targetKey],
        },
      },
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const toggleMuteUser = useCallback((actorEmail: string, targetEmail: string, displayName?: string) => {
    const curr = readCommunityState();
    const key = normalizeEmail(actorEmail);
    const targetKey = normalizeEmail(targetEmail);
    if (key === targetKey) return;
    const member = ensureMember(curr.members, key, displayName);
    const has = member.mutedEmails.includes(targetKey);
    const next: CommunityState = {
      ...curr,
      members: {
        ...curr.members,
        [key]: {
          ...member,
          mutedEmails: has
            ? member.mutedEmails.filter((x) => x !== targetKey)
            : [...member.mutedEmails, targetKey],
        },
      },
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const submitReport = useCallback(
    (input: {
      targetType: "POST" | "COMMENT" | "USER";
      targetId: string;
      postId?: string;
      targetAuthorEmail: string;
      targetPreview: string;
      reporterEmail: string;
      reporterName: string;
      reason: CommunityReportReason;
      details: string;
    }) => {
      const curr = readCommunityState();
      const severity: CommunityReport["severity"] =
        input.reason === "HATE_SPEECH" || input.reason === "SCAM_OR_PHISHING" || input.reason === "NSFW_OR_UNSAFE"
          ? "HIGH"
          : input.reason === "HARASSMENT" || input.reason === "COPYRIGHT_IP"
            ? "MEDIUM"
            : "LOW";

      const report: CommunityReport = {
        ...input,
        id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        reporterEmail: normalizeEmail(input.reporterEmail),
        targetAuthorEmail: normalizeEmail(input.targetAuthorEmail),
        severity,
        status: "OPEN",
        createdAt: new Date().toISOString(),
      };

      const nextReports = [report, ...curr.reports];
      let nextPosts = curr.posts;
      let nextLogs = curr.modLogs;

      if (input.targetType === "POST") {
        const uniqueReporters = new Set(
          nextReports
            .filter((r) => r.targetType === "POST" && r.targetId === input.targetId && r.status === "OPEN")
            .map((r) => r.reporterEmail)
        );
        nextPosts = curr.posts.map((p) => {
          if (p.id !== input.targetId) return p;
          const shouldAutoHide =
            !p.isAnnouncement &&
            uniqueReporters.size >= Math.max(1, curr.settings.autoHideReportThreshold);
          if (shouldAutoHide && p.status === "PUBLISHED") {
            nextLogs = appendModLog(
              nextLogs,
              "system@degepe.com",
              "AUTO_HIDE_POST",
              "POST",
              p.id,
              `Auto-hidden after ${uniqueReporters.size} unique reports for review.`
            );
          }
          return {
            ...p,
            reportCount: uniqueReporters.size,
            status: shouldAutoHide && p.status === "PUBLISHED" ? "HIDDEN" : p.status,
          };
        });
      }

      const next: CommunityState = {
        ...curr,
        reports: nextReports,
        posts: nextPosts,
        modLogs: nextLogs,
      };
      setState(next);
      writeCommunityState(next);
      return report;
    },
    []
  );

  const resolveReport = useCallback(
    (
      reportId: string,
      actorEmail: string,
      status: "RESOLVED" | "DISMISSED",
      resolutionNote: string
    ) => {
      const curr = readCommunityState();
      const next: CommunityState = {
        ...curr,
        reports: curr.reports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status,
                resolutionNote,
                resolvedBy: normalizeEmail(actorEmail),
                resolvedAt: new Date().toISOString(),
              }
            : r
        ),
        modLogs: appendModLog(
          curr.modLogs,
          actorEmail,
          status === "RESOLVED" ? "RESOLVE_REPORT" : "DISMISS_REPORT",
          "REPORT",
          reportId,
          resolutionNote || `Marked report ${status.toLowerCase()}`
        ),
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const applyMemberEnforcement = useCallback(
    (
      targetEmail: string,
      actorEmail: string,
      input: {
        status: CommunityEnforcementStatus;
        reason: string;
        durationHours?: number;
        warnOnly?: boolean;
      }
    ) => {
      const curr = readCommunityState();
      const key = normalizeEmail(targetEmail);
      const member = ensureMember(curr.members, key);
      const nowIso = new Date().toISOString();
      const until =
        input.durationHours && input.durationHours > 0
          ? new Date(Date.now() + input.durationHours * 3600 * 1000).toISOString()
          : undefined;

      const updated: CommunityMemberRecord = input.warnOnly
        ? {
            ...member,
            warnings: [
              {
                id: `warn-${Date.now()}`,
                reason: input.reason,
                issuedBy: normalizeEmail(actorEmail),
                issuedAt: nowIso,
              },
              ...member.warnings,
            ],
          }
        : {
            ...member,
            enforcementStatus: input.status,
            enforcementReason: input.status === "ACTIVE" ? undefined : input.reason,
            enforcementUntil: input.status === "ACTIVE" ? undefined : until,
            warnings:
              input.status !== "ACTIVE"
                ? [
                    {
                      id: `warn-${Date.now()}`,
                      reason: `[${input.status}] ${input.reason}`,
                      issuedBy: normalizeEmail(actorEmail),
                      issuedAt: nowIso,
                    },
                    ...member.warnings,
                  ]
                : member.warnings,
          };

      const next: CommunityState = {
        ...curr,
        members: { ...curr.members, [key]: updated },
        modLogs: appendModLog(
          curr.modLogs,
          actorEmail,
          input.warnOnly ? "WARN_MEMBER" : `MEMBER_${input.status}`,
          "USER",
          key,
          input.reason
        ),
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const toggleMemberBadge = useCallback(
    (targetEmail: string, badge: CommunityBadge, actorEmail: string) => {
      const curr = readCommunityState();
      const key = normalizeEmail(targetEmail);
      const member = ensureMember(curr.members, key);
      const has = member.badges.includes(badge);
      const next: CommunityState = {
        ...curr,
        members: {
          ...curr.members,
          [key]: {
            ...member,
            badges: has ? member.badges.filter((b) => b !== badge) : [...member.badges, badge],
          },
        },
        modLogs: appendModLog(
          curr.modLogs,
          actorEmail,
          has ? "REMOVE_BADGE" : "GRANT_BADGE",
          "USER",
          key,
          `${has ? "Removed" : "Granted"} ${badge} badge`
        ),
      };
      setState(next);
      writeCommunityState(next);
    },
    []
  );

  const upsertChannel = useCallback((channel: CommunityChannel, actorEmail: string) => {
    const curr = readCommunityState();
    const exists = curr.channels.some((c) => c.id === channel.id);
    const nextChannels = exists
      ? curr.channels.map((c) => (c.id === channel.id ? channel : c))
      : [...curr.channels, channel];
    const next: CommunityState = {
      ...curr,
      channels: nextChannels.sort((a, b) => a.order - b.order),
      modLogs: appendModLog(
        curr.modLogs,
        actorEmail,
        exists ? "UPDATE_CHANNEL" : "CREATE_CHANNEL",
        "CHANNEL",
        channel.id,
        `${exists ? "Updated" : "Created"} channel #${channel.slug}`
      ),
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const deleteChannel = useCallback((channelId: string, actorEmail: string) => {
    const curr = readCommunityState();
    if (curr.channels.length <= 1) return;
    const target = curr.channels.find((c) => c.id === channelId);
    const next: CommunityState = {
      ...curr,
      channels: curr.channels.filter((c) => c.id !== channelId),
      modLogs: appendModLog(
        curr.modLogs,
        actorEmail,
        "DELETE_CHANNEL",
        "CHANNEL",
        channelId,
        `Deleted channel ${target?.name ?? channelId}`
      ),
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  const updateSettings = useCallback((patch: Partial<CommunitySettings>, actorEmail: string) => {
    const curr = readCommunityState();
    const next: CommunityState = {
      ...curr,
      settings: { ...curr.settings, ...patch },
      modLogs: appendModLog(
        curr.modLogs,
        actorEmail,
        "UPDATE_SETTINGS",
        "SETTINGS",
        "community",
        `Updated settings: ${Object.keys(patch).join(", ")}`
      ),
    };
    setState(next);
    writeCommunityState(next);
  }, []);

  // Touch local prefs helper key unused warning avoidance
  useEffect(() => {
    void COMMUNITY_LOCAL_PREFS_KEY;
  }, []);

  return {
    community: state,
    hydrated,
    acceptGuidelines,
    createPost,
    updatePost,
    deletePost,
    togglePostReaction,
    voteInPoll,
    updatePoll,
    setPollClosed,
    addPollSuggestion,
    deletePollSuggestion,
    submitGrievanceAppeal,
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
    resolveReport,
    applyMemberEnforcement,
    toggleMemberBadge,
    upsertChannel,
    deleteChannel,
    updateSettings,
  };
}
