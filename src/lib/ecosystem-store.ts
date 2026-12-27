"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import {
  DEFAULT_BRANDING,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_GROWTH_WEIGHTS,
  DEFAULT_REVENUE_STREAMS,
  type BrandingConfig,
  type EcosystemModuleKey,
  type FeatureFlag,
  type GrowthScoreWeights,
  type RevenueStreamConfig,
} from "@/services/ecosystem";

export interface CreatorChallenge {
  id: string;
  title: string;
  description: string;
  type: "DAILY" | "WEEKLY" | "MONTHLY";
  category: string;
  country: string;
  endsAtLabel: string;
  badgeLabel: string;
  criteria: string;
  submissions: Array<{ id: string; creatorName: string; link: string; note: string; createdAt: string }>;
}

export interface MarketplaceService {
  id: string;
  creatorName: string;
  creatorSlug: string;
  title: string;
  description: string;
  platform: string;
  category: string;
  priceCents: number;
  deliveryDays: number;
  revisions: number;
  deliverables: string;
}

export interface MarketplaceOrder {
  id: string;
  serviceId: string;
  serviceTitle: string;
  creatorName: string;
  buyerName: string;
  amountCents: number;
  commissionCents: number;
  status: "INQUIRY" | "ACCEPTED" | "IN_PROGRESS" | "SUBMITTED" | "COMPLETED" | "DISPUTED";
  note: string;
  createdAt: string;
}

export interface BrandCampaign {
  id: string;
  brandName: string;
  title: string;
  objective: string;
  platform: string;
  category: string;
  budgetCents: number;
  deadlineLabel: string;
  applicants: string[];
  status: "OPEN" | "IN_REVIEW" | "CLOSED";
}

export interface AgencyRosterMember {
  id: string;
  creatorName: string;
  platform: string;
  handle: string;
  consentStatus: "AUTHORIZED" | "PENDING_CONSENT";
  commissionPct: number;
}

export interface CollaborationPost {
  id: string;
  creatorName: string;
  ownerEmail?: string;
  platform: string;
  type: string;
  title: string;
  description: string;
  audienceSize?: string;
  budgetOrSplit?: string;
  deadlineLabel?: string;
  deliverables?: string;
  requirements?: string;
  spotsTotal?: number;
  spotsFilled?: number;
  requiresApproval?: boolean;
  status?: "OPEN" | "FULL" | "CLOSED";
  requests: number;
  createdAt: string;
}

export interface CollaborationMembership {
  id: string;
  collabId: string;
  memberEmail: string;
  memberName: string;
  memberPlatform: string;
  pitchNote: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  workspaceNotes: Array<{ id: string; author: string; text: string; createdAt: string }>;
  completedDeliverables: string[];
  joinedAt: string;
  approvedAt?: string;
}

export interface CreatorJob {
  id: string;
  title: string;
  company: string;
  verifiedEmployer: boolean;
  type: "Full-time" | "Part-time" | "Freelance" | "Contract";
  location: "Remote" | "Hybrid" | "On-site";
  category: string;
  compensation: string;
  applicants: number;
  createdAt: string;
}

export interface AcademyCourse {
  id: string;
  title: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  instructor: string;
  priceCents: number;
  lessons: string[];
  description: string;
}

export interface CreatorEvent {
  id: string;
  title: string;
  type: "Webinar" | "Workshop" | "Meetup" | "Award Ceremony";
  dateLabel: string;
  timezone: string;
  host: string;
  priceCents: number;
  capacity: number;
  registered: number;
}

export interface CommunityStory {
  id: string;
  author: string;
  platform: string;
  kind: "Milestone" | "Behind the Scenes" | "Collab" | "Tip";
  content: string;
  likes: number;
  createdAt: string;
}

export interface FanClub {
  id: string;
  name: string;
  creatorName: string;
  category: string;
  members: number;
  description: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: "Verification" | "Dispute" | "Billing" | "Moderation" | "Support";
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  requesterEmail: string;
  note: string;
  createdAt: string;
}

export interface EcosystemState {
  branding: BrandingConfig;
  featureFlags: FeatureFlag[];
  growthWeights: GrowthScoreWeights;
  revenueStreams: RevenueStreamConfig[];
  challenges: CreatorChallenge[];
  services: MarketplaceService[];
  orders: MarketplaceOrder[];
  campaigns: BrandCampaign[];
  agencyRoster: AgencyRosterMember[];
  collaborations: CollaborationPost[];
  collabMemberships: CollaborationMembership[];
  jobs: CreatorJob[];
  savedJobIds: string[];
  appliedJobIds: string[];
  courses: AcademyCourse[];
  courseProgress: Record<string, number>; // courseId -> completed lessons count
  events: CreatorEvent[];
  registeredEventIds: string[];
  stories: CommunityStory[];
  likedStoryIds: string[];
  fanClubs: FanClub[];
  joinedClubIds: string[];
  tickets: SupportTicket[];
  notifications: Array<{ id: string; title: string; body: string; read: boolean; createdAt: string }>;
  referralCode: string;
  referralHistory: Array<{ id: string; invitedEmail: string; status: "VERIFIED" | "PENDING"; reward: string }>;
}

const STORAGE_KEY = "degepe_ecosystem_v1";

export const INITIAL_ECOSYSTEM_STATE: EcosystemState = {
  branding: DEFAULT_BRANDING,
  featureFlags: DEFAULT_FEATURE_FLAGS,
  growthWeights: DEFAULT_GROWTH_WEIGHTS,
  revenueStreams: DEFAULT_REVENUE_STREAMS,
  challenges: [],
  services: [],
  orders: [],
  campaigns: [],
  agencyRoster: [],
  collaborations: [],
  collabMemberships: [],
  jobs: [],
  savedJobIds: [],
  appliedJobIds: [],
  courses: [],
  courseProgress: {},
  events: [],
  registeredEventIds: [],
  stories: [],
  likedStoryIds: [],
  fanClubs: [],
  joinedClubIds: [],
  tickets: [],
  notifications: [],
  referralCode: "",
  referralHistory: [],
};

let lastInMemoryEcosystem: EcosystemState | null = null;
let ecosystemQuotaFailed = false;

function loadState(): EcosystemState {
  if (typeof window === "undefined") return INITIAL_ECOSYSTEM_STATE;
  if (ecosystemQuotaFailed && lastInMemoryEcosystem) return lastInMemoryEcosystem;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ECOSYSTEM_STATE;
    const parsed = JSON.parse(raw) as Partial<EcosystemState>;
    return {
      ...INITIAL_ECOSYSTEM_STATE,
      ...parsed,
      branding: { ...DEFAULT_BRANDING, ...(parsed.branding ?? {}) },
      growthWeights: { ...DEFAULT_GROWTH_WEIGHTS, ...(parsed.growthWeights ?? {}) },
      featureFlags: (() => {
        const saved = Array.isArray(parsed.featureFlags) ? parsed.featureFlags : [];
        const savedByKey = new Map(saved.map((f) => [f.key, f]));
        return DEFAULT_FEATURE_FLAGS.map((def) => {
          const prev = savedByKey.get(def.key);
          return prev ? { ...def, enabled: prev.enabled } : def;
        });
      })(),
      revenueStreams: parsed.revenueStreams ?? DEFAULT_REVENUE_STREAMS,
      collabMemberships: parsed.collabMemberships ?? [],
    };
  } catch {
    return INITIAL_ECOSYSTEM_STATE;
  }
}

function persistState(state: EcosystemState) {
  lastInMemoryEcosystem = state;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    ecosystemQuotaFailed = false;
  } catch {
    ecosystemQuotaFailed = true;
    console.warn("localStorage quota reached for ecosystem state; still syncing to MySQL.");
  }
  window.dispatchEvent(new CustomEvent("crestrank-ecosystem-updated"));
  scheduleDbSync(STORAGE_KEY, state);
}

export function useEcosystemStore() {
  const [ecosystem, setEcosystem] = useState<EcosystemState>(INITIAL_ECOSYSTEM_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setEcosystem(loadState());
    setHydrated(true);
    const onSync = () => setEcosystem(loadState());
    const onVisible = () => {
      if (document.visibilityState === "visible") onSync();
    };
    window.addEventListener("crestrank-ecosystem-updated", onSync);
    window.addEventListener("storage", onSync);
    window.addEventListener("focus", onSync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("crestrank-ecosystem-updated", onSync);
      window.removeEventListener("storage", onSync);
      window.removeEventListener("focus", onSync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const update = useCallback((updater: (prev: EcosystemState) => EcosystemState) => {
    const latest = loadState();
    const next = updater(latest);
    persistState(next);
    setEcosystem(next);
  }, []);

  const isModuleEnabled = useCallback(
    (key: EcosystemModuleKey) => {
      const found = ecosystem.featureFlags.find((f) => f.key === key);
      return found ? found.enabled : true;
    },
    [ecosystem.featureFlags]
  );

  const toggleFeatureFlag = useCallback(
    (key: EcosystemModuleKey) => {
      update((prev) => ({
        ...prev,
        featureFlags: prev.featureFlags.map((f) =>
          f.key === key ? { ...f, enabled: !f.enabled } : f
        ),
      }));
    },
    [update]
  );

  const updateBranding = useCallback(
    (patch: Partial<BrandingConfig>) => {
      update((prev) => ({
        ...prev,
        branding: { ...prev.branding, ...patch },
      }));
    },
    [update]
  );

  const updateGrowthWeights = useCallback(
    (weights: GrowthScoreWeights) => {
      update((prev) => ({ ...prev, growthWeights: weights }));
    },
    [update]
  );

  const toggleRevenueStream = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        revenueStreams: prev.revenueStreams.map((r) =>
          r.id === id ? { ...r, enabled: !r.enabled } : r
        ),
      }));
    },
    [update]
  );

  const addChallengeSubmission = useCallback(
    (challengeId: string, creatorName: string, link: string, note: string) => {
      update((prev) => ({
        ...prev,
        challenges: prev.challenges.map((ch) =>
          ch.id === challengeId
            ? {
                ...ch,
                submissions: [
                  { id: `sub-${Date.now()}`, creatorName, link, note, createdAt: new Date().toISOString().slice(0, 10) },
                  ...ch.submissions,
                ],
              }
            : ch
        ),
      }));
    },
    [update]
  );

  const createMarketplaceOrder = useCallback(
    (service: MarketplaceService, buyerName: string, note: string) => {
      const commissionCents = Math.round(service.priceCents * 0.1);
      const order: MarketplaceOrder = {
        id: `ord-${Date.now().toString().slice(-4)}`,
        serviceId: service.id,
        serviceTitle: service.title,
        creatorName: service.creatorName,
        buyerName,
        amountCents: service.priceCents,
        commissionCents,
        status: "INQUIRY",
        note,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
      return order;
    },
    [update]
  );

  const addCampaign = useCallback(
    (input: Omit<BrandCampaign, "id" | "applicants" | "status">) => {
      const next: BrandCampaign = {
        ...input,
        id: `cmp-${Date.now().toString().slice(-4)}`,
        applicants: [],
        status: "OPEN",
      };
      update((prev) => ({ ...prev, campaigns: [next, ...prev.campaigns] }));
    },
    [update]
  );

  const toggleJobSave = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        savedJobIds: prev.savedJobIds.includes(id)
          ? prev.savedJobIds.filter((x) => x !== id)
          : [...prev.savedJobIds, id],
      }));
    },
    [update]
  );

  const applyToJob = useCallback(
    (id: string) => {
      update((prev) => {
        if (prev.appliedJobIds.includes(id)) return prev;
        return {
          ...prev,
          appliedJobIds: [...prev.appliedJobIds, id],
          jobs: prev.jobs.map((j) => (j.id === id ? { ...j, applicants: j.applicants + 1 } : j)),
        };
      });
    },
    [update]
  );

  const completeNextLesson = useCallback(
    (courseId: string, maxLessons: number) => {
      update((prev) => ({
        ...prev,
        courseProgress: {
          ...prev.courseProgress,
          [courseId]: Math.min(maxLessons, (prev.courseProgress[courseId] ?? 0) + 1),
        },
      }));
    },
    [update]
  );

  const toggleEventRegister = useCallback(
    (eventId: string) => {
      update((prev) => {
        const exists = prev.registeredEventIds.includes(eventId);
        return {
          ...prev,
          registeredEventIds: exists
            ? prev.registeredEventIds.filter((x) => x !== eventId)
            : [...prev.registeredEventIds, eventId],
          events: prev.events.map((ev) =>
            ev.id === eventId
              ? { ...ev, registered: Math.max(0, ev.registered + (exists ? -1 : 1)) }
              : ev
          ),
        };
      });
    },
    [update]
  );

  const addStory = useCallback(
    (author: string, platform: string, kind: CommunityStory["kind"], content: string) => {
      const story: CommunityStory = {
        id: `st-${Date.now()}`,
        author,
        platform,
        kind,
        content,
        likes: 0,
        createdAt: "Just now",
      };
      update((prev) => ({ ...prev, stories: [story, ...prev.stories] }));
    },
    [update]
  );

  const toggleLikeStory = useCallback(
    (storyId: string) => {
      update((prev) => {
        const liked = prev.likedStoryIds.includes(storyId);
        return {
          ...prev,
          likedStoryIds: liked
            ? prev.likedStoryIds.filter((x) => x !== storyId)
            : [...prev.likedStoryIds, storyId],
          stories: prev.stories.map((s) =>
            s.id === storyId ? { ...s, likes: Math.max(0, s.likes + (liked ? -1 : 1)) } : s
          ),
        };
      });
    },
    [update]
  );

  const toggleJoinClub = useCallback(
    (clubId: string) => {
      update((prev) => {
        const joined = prev.joinedClubIds.includes(clubId);
        return {
          ...prev,
          joinedClubIds: joined
            ? prev.joinedClubIds.filter((x) => x !== clubId)
            : [...prev.joinedClubIds, clubId],
          fanClubs: prev.fanClubs.map((c) =>
            c.id === clubId ? { ...c, members: Math.max(0, c.members + (joined ? -1 : 1)) } : c
          ),
        };
      });
    },
    [update]
  );

  const addCollab = useCallback(
    (input: Omit<CollaborationPost, "id" | "requests" | "createdAt">) => {
      const post: CollaborationPost = {
        ...input,
        id: `col-${Date.now()}`,
        requests: 0,
        spotsFilled: input.spotsFilled ?? 0,
        status: input.status ?? "OPEN",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({ ...prev, collaborations: [post, ...prev.collaborations] }));
      return post;
    },
    [update]
  );

  const sendCollabRequest = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        collaborations: prev.collaborations.map((c) =>
          c.id === id ? { ...c, requests: c.requests + 1 } : c
        ),
      }));
    },
    [update]
  );

  const joinCollaboration = useCallback(
    (input: {
      collabId: string;
      memberEmail: string;
      memberName: string;
      memberPlatform: string;
      pitchNote: string;
    }): CollaborationMembership | null => {
      let created: CollaborationMembership | null = null;
      update((prev) => {
        const collab = prev.collaborations.find((c) => c.id === input.collabId);
        if (!collab) return prev;
        const already = (prev.collabMemberships ?? []).find(
          (m) =>
            m.collabId === input.collabId &&
            m.memberEmail.toLowerCase() === input.memberEmail.toLowerCase()
        );
        if (already) {
          created = already;
          return prev;
        }
        const needsApproval = Boolean(collab.requiresApproval);
        const nowIso = new Date().toISOString();
        const mem: CollaborationMembership = {
          id: `cmem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          collabId: input.collabId,
          memberEmail: input.memberEmail,
          memberName: input.memberName,
          memberPlatform: input.memberPlatform,
          pitchNote: input.pitchNote.trim() || "Excited to collaborate!",
          status: needsApproval ? "PENDING_APPROVAL" : "APPROVED",
          workspaceNotes: [
            {
              id: `note-${Date.now()}`,
              author: collab.creatorName,
              text: needsApproval
                ? "Application received — full collaboration workspace unlocks after approval."
                : `Welcome ${input.memberName}! You're approved to start collaborating right away.`,
              createdAt: nowIso,
            },
          ],
          completedDeliverables: [],
          joinedAt: nowIso,
          approvedAt: needsApproval ? undefined : nowIso,
        };
        created = mem;
        return {
          ...prev,
          collabMemberships: [mem, ...(prev.collabMemberships ?? [])],
          collaborations: prev.collaborations.map((c) =>
            c.id === input.collabId
              ? {
                  ...c,
                  requests: c.requests + 1,
                  spotsFilled: needsApproval ? c.spotsFilled : (c.spotsFilled ?? 0) + 1,
                }
              : c
          ),
          notifications: [
            {
              id: `ntf-${Date.now()}`,
              title: needsApproval ? "Collab Approval Requested" : "Joined Collaboration",
              body: needsApproval
                ? `${input.memberName} requested to join "${collab.title}".`
                : `You joined "${collab.title}" — workspace unlocked!`,
              read: false,
              createdAt: "Just now",
            },
            ...prev.notifications,
          ],
        };
      });
      return created;
    },
    [update]
  );

  const updateCollabMembershipStatus = useCallback(
    (membershipId: string, status: "APPROVED" | "REJECTED") => {
      const nowIso = new Date().toISOString();
      update((prev) => {
        const mem = (prev.collabMemberships ?? []).find((m) => m.id === membershipId);
        if (!mem) return prev;
        return {
          ...prev,
          collabMemberships: (prev.collabMemberships ?? []).map((m) =>
            m.id === membershipId
              ? {
                  ...m,
                  status,
                  approvedAt: status === "APPROVED" ? nowIso : m.approvedAt,
                  workspaceNotes: [
                    ...m.workspaceNotes,
                    {
                      id: `note-${Date.now()}`,
                      author: "System",
                      text:
                        status === "APPROVED"
                          ? "Collaboration approved! All shared tools, deliverables & chat are now unlocked."
                          : "Collaboration request was declined.",
                      createdAt: nowIso,
                    },
                  ],
                }
              : m
          ),
          collaborations: prev.collaborations.map((c) =>
            c.id === mem.collabId && status === "APPROVED" && mem.status !== "APPROVED"
              ? { ...c, spotsFilled: (c.spotsFilled ?? 0) + 1 }
              : c
          ),
        };
      });
    },
    [update]
  );

  const addCollabWorkspaceNote = useCallback(
    (membershipId: string, author: string, text: string) => {
      if (!text.trim()) return;
      update((prev) => ({
        ...prev,
        collabMemberships: (prev.collabMemberships ?? []).map((m) =>
          m.id === membershipId
            ? {
                ...m,
                workspaceNotes: [
                  ...m.workspaceNotes,
                  {
                    id: `note-${Date.now()}`,
                    author,
                    text: text.trim(),
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : m
        ),
      }));
    },
    [update]
  );

  const toggleCollabDeliverable = useCallback(
    (membershipId: string, deliverable: string) => {
      update((prev) => ({
        ...prev,
        collabMemberships: (prev.collabMemberships ?? []).map((m) => {
          if (m.id !== membershipId) return m;
          const exists = m.completedDeliverables.includes(deliverable);
          return {
            ...m,
            completedDeliverables: exists
              ? m.completedDeliverables.filter((d) => d !== deliverable)
              : [...m.completedDeliverables, deliverable],
          };
        }),
      }));
    },
    [update]
  );

  const leaveCollaboration = useCallback(
    (collabId: string, memberEmail: string) => {
      update((prev) => ({
        ...prev,
        collabMemberships: (prev.collabMemberships ?? []).filter(
          (m) =>
            !(
              m.collabId === collabId &&
              m.memberEmail.toLowerCase() === memberEmail.toLowerCase()
            )
        ),
      }));
    },
    [update]
  );

  const addService = useCallback(
    (input: Omit<MarketplaceService, "id">) => {
      const srv: MarketplaceService = {
        ...input,
        id: `srv-${Date.now()}`,
      };
      update((prev) => ({ ...prev, services: [srv, ...prev.services] }));
      return srv;
    },
    [update]
  );

  const deleteService = useCallback(
    (serviceId: string) => {
      update((prev) => ({
        ...prev,
        services: prev.services.filter((s) => s.id !== serviceId),
      }));
    },
    [update]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: MarketplaceOrder["status"]) => {
      update((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
    },
    [update]
  );

  const addTicket = useCallback(
    (input: Omit<SupportTicket, "id" | "status" | "createdAt">) => {
      const t: SupportTicket = {
        ...input,
        id: `tkt-${Date.now().toString().slice(-3)}`,
        status: "OPEN",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({ ...prev, tickets: [t, ...prev.tickets] }));
    },
    [update]
  );

  const updateTicketStatus = useCallback(
    (id: string, status: SupportTicket["status"]) => {
      update((prev) => ({
        ...prev,
        tickets: prev.tickets.map((t) => (t.id === id ? { ...t, status } : t)),
      }));
    },
    [update]
  );

  const addAgencyMember = useCallback(
    (creatorName: string, platform: string, handle: string, commissionPct: number) => {
      const m: AgencyRosterMember = {
        id: `ag-${Date.now()}`,
        creatorName,
        platform,
        handle,
        consentStatus: "PENDING_CONSENT",
        commissionPct,
      };
      update((prev) => ({ ...prev, agencyRoster: [m, ...prev.agencyRoster] }));
    },
    [update]
  );

  const toggleAgencyConsent = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        agencyRoster: prev.agencyRoster.map((m) =>
          m.id === id
            ? {
                ...m,
                consentStatus:
                  m.consentStatus === "AUTHORIZED" ? "PENDING_CONSENT" : "AUTHORIZED",
              }
            : m
        ),
      }));
    },
    [update]
  );

  const markAllNotificationsRead = useCallback(() => {
    update((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [update]);

  return {
    ecosystem,
    hydrated,
    isModuleEnabled,
    toggleFeatureFlag,
    updateBranding,
    updateGrowthWeights,
    toggleRevenueStream,
    addChallengeSubmission,
    createMarketplaceOrder,
    addService,
    deleteService,
    updateOrderStatus,
    addCampaign,
    toggleJobSave,
    applyToJob,
    completeNextLesson,
    toggleEventRegister,
    addStory,
    toggleLikeStory,
    toggleJoinClub,
    addCollab,
    sendCollabRequest,
    joinCollaboration,
    updateCollabMembershipStatus,
    addCollabWorkspaceNote,
    toggleCollabDeliverable,
    leaveCollaboration,
    addTicket,
    updateTicketStatus,
    addAgencyMember,
    toggleAgencyConsent,
    markAllNotificationsRead,
  };
}
