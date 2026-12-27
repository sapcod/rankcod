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
  challenges: [
    {
      id: "ch-1",
      title: "60-Second Breakdown Challenge",
      description: "Explain one useful creator workflow, edit trick, or tech concept in under 60 seconds.",
      type: "WEEKLY",
      category: "YouTube",
      country: "Global",
      endsAtLabel: "Ends Sunday 23:59 UTC",
      badgeLabel: "Explainer Badge",
      criteria: "Clarity (40%), Originality (35%), Community Feedback (25%). Zero paid advantage.",
      submissions: [
        { id: "sub-1", creatorName: "PixelCraft Studio", link: "https://youtube.com/@pixelcraftstudio", note: "3 lighting setups in 55 seconds", createdAt: "2026-12-22" },
        { id: "sub-2", creatorName: "NovaPulse AI", link: "https://youtube.com/@novapulseai", note: "Rapid prompt evaluation loop", createdAt: "2026-12-23" },
      ],
    },
    {
      id: "ch-2",
      title: "Street Frame Daily",
      description: "Submit one original vertical photo capturing light, motion, or architecture in your city.",
      type: "DAILY",
      category: "Instagram",
      country: "Global",
      endsAtLabel: "Ends Today 23:59 UTC",
      badgeLabel: "Lens Spotlight",
      criteria: "Composition (50%), Originality (30%), Story (20%).",
      submissions: [
        { id: "sub-3", creatorName: "LensCraft Co", link: "https://instagram.com/lenscraftco", note: "Morning shadow lines in Milan", createdAt: "2026-12-23" },
      ],
    },
    {
      id: "ch-3",
      title: "Build in Public Sprint",
      description: "Share your monthly creator or open-source milestone thread with transparent lessons learned.",
      type: "MONTHLY",
      category: "X / Twitter",
      country: "Global",
      endsAtLabel: "Ends Dec 31 UTC",
      badgeLabel: "Builder Laureate",
      criteria: "Transparency (40%), Helpfulness (40%), Consistency (20%).",
      submissions: [],
    },
  ],
  services: [
    {
      id: "srv-1",
      creatorName: "NovaPulse AI",
      creatorSlug: "novapulse-ai",
      title: "60s YouTube Product Integration",
      description: "Dedicated mid-roll walkthrough with transparent sponsorship disclosure and pinned link.",
      platform: "YouTube",
      category: "YouTube",
      priceCents: 25000,
      deliveryDays: 7,
      revisions: 2,
      deliverables: "1 integrated video segment + pinned comment + analytics screenshot.",
    },
    {
      id: "srv-2",
      creatorName: "LensCraft Co",
      creatorSlug: "lenscraft-co",
      title: "UGC Instagram Reel + Cover",
      description: "Shot in 4K vertical format with color grading, hooks, and licensed music.",
      platform: "Instagram",
      category: "Instagram",
      priceCents: 12000,
      deliveryDays: 5,
      revisions: 2,
      deliverables: "1 edited Reel (30–45s) + custom cover + raw B-roll option.",
    },
    {
      id: "srv-3",
      creatorName: "GrowthNotes Daily",
      creatorSlug: "growthnotes-daily",
      title: "Founder Thread & Breakdown",
      description: "Research-backed 8-tweet educational thread showcasing your launch or creator story.",
      platform: "X",
      category: "X / Twitter",
      priceCents: 8000,
      deliveryDays: 3,
      revisions: 1,
      deliverables: "1 researched thread + hook variations + #ad disclosure.",
    },
    {
      id: "srv-4",
      creatorName: "BeatCraft FM",
      creatorSlug: "beatcraft-fm",
      title: "Custom Podcast Intro & Audio ID",
      description: "Original royalty-free sonic branding, intro loop, and mastered outro stem.",
      platform: "Spotify",
      category: "Spotify",
      priceCents: 15000,
      deliveryDays: 6,
      revisions: 2,
      deliverables: "WAV + MP3 mastered stems with full commercial usage rights.",
    },
  ],
  orders: [
    {
      id: "ord-101",
      serviceId: "srv-2",
      serviceTitle: "UGC Instagram Reel + Cover",
      creatorName: "LensCraft Co",
      buyerName: "Apex Desk Studio",
      amountCents: 12000,
      commissionCents: 1200,
      status: "IN_PROGRESS",
      note: "Desk lighting setup review with #sponsored disclosure.",
      createdAt: "2026-12-21",
    },
  ],
  campaigns: [
    {
      id: "cmp-1",
      brandName: "Orbit Studio Mic",
      title: "Creator Audio Upgrade Campaign",
      objective: "Authentic microphone reviews by YouTube & podcast creators.",
      platform: "YouTube",
      category: "YouTube",
      budgetCents: 450000,
      deadlineLabel: "Jan 15, 2027",
      applicants: ["PixelCraft Studio", "VoiceCast Studio"],
      status: "OPEN",
    },
    {
      id: "cmp-2",
      brandName: "CleanFrame LUTs",
      title: "Mobile Filmmaker Reels Series",
      objective: "Short vertical tutorials featuring natural color grading workflows.",
      platform: "Instagram",
      category: "Instagram",
      budgetCents: 200000,
      deadlineLabel: "Jan 22, 2027",
      applicants: ["LensCraft Co"],
      status: "OPEN",
    },
  ],
  agencyRoster: [
    { id: "ag-1", creatorName: "PixelCraft Studio", platform: "YouTube", handle: "@pixelcraftstudio", consentStatus: "AUTHORIZED", commissionPct: 12 },
    { id: "ag-2", creatorName: "NovaPulse AI", platform: "YouTube", handle: "@novapulseai", consentStatus: "AUTHORIZED", commissionPct: 15 },
    { id: "ag-3", creatorName: "GrowthNotes Daily", platform: "X", handle: "@growthnotesdaily", consentStatus: "PENDING_CONSENT", commissionPct: 10 },
  ],
  collaborations: [
    {
      id: "col-1",
      creatorName: "AlgoSprint",
      ownerEmail: "admin@degepe.com",
      platform: "YouTube",
      type: "Joint Video",
      title: "Looking for 2 UI/UX creators for a design-meets-algorithms collab",
      description: "Splitting a 12-minute animated breakdown across both channels with mutual credit, pinned links, and shared thumbnail A/B testing.",
      audienceSize: "35k+ avg views",
      budgetOrSplit: "50/50 Sponsor Split + Cross-Promo",
      deadlineLabel: "Jan 25, 2027",
      deliverables: "Script review|Record 4-min segment|Publish teaser Short|Share analytics",
      requirements: "Public channel with 1,000+ subscribers and verified ownership badge.",
      spotsTotal: 3,
      spotsFilled: 1,
      requiresApproval: true,
      status: "OPEN",
      requests: 4,
      createdAt: "2026-12-22",
    },
    {
      id: "col-2",
      creatorName: "VoiceCast Studio",
      ownerEmail: "admin@degepe.com",
      platform: "Spotify",
      type: "Podcast Guest",
      title: "Inviting indie creators under 10k subs to share honest growth stories",
      description: "30-minute remote recording, zero sponsorship fees, focused on real lessons, mistakes, and monetization milestones.",
      audienceSize: "12k monthly listeners",
      budgetOrSplit: "Free Cross-Promo + Full Clips Pack",
      deadlineLabel: "Feb 02, 2027",
      deliverables: "Submit 3 topic bullets|Join 30-min recording|Share episode reel",
      requirements: "Active creator posting at least 2×/month.",
      spotsTotal: 5,
      spotsFilled: 2,
      requiresApproval: false,
      status: "OPEN",
      requests: 7,
      createdAt: "2026-12-23",
    },
    {
      id: "col-3",
      creatorName: "Degepe Web Guild",
      ownerEmail: "admin@degepe.com",
      platform: "Website",
      type: "Backlink & Case Study",
      title: "SaaS & Blog Owners: Mutual tool review + verified Website showcase",
      description: "Exchange honest product reviews with verified websites, do-follow editorial mentions, and co-promoted newsletter spotlights.",
      audienceSize: "40k+ monthly visitors",
      budgetOrSplit: "Mutual Value (No Cash Needed)",
      deadlineLabel: "Jan 31, 2027",
      deliverables: "Verify website ownership|Draft 300-word review|Publish live mention",
      requirements: "HTTPS website with verified DNS/Meta/File ownership.",
      spotsTotal: 4,
      spotsFilled: 1,
      requiresApproval: true,
      status: "OPEN",
      requests: 3,
      createdAt: "2026-12-26",
    },
  ],
  collabMemberships: [],
  jobs: [
    {
      id: "job-1",
      title: "Short-Form Video Editor (Reels & Shorts)",
      company: "PixelCraft Studio",
      verifiedEmployer: true,
      type: "Freelance",
      location: "Remote",
      category: "YouTube",
      compensation: "$600 – $1,200 / mo",
      applicants: 11,
      createdAt: "2026-12-22",
    },
    {
      id: "job-2",
      title: "Community Manager (Discord & Telegram)",
      company: "CivicSpark",
      verifiedEmployer: true,
      type: "Part-time",
      location: "Remote",
      category: "Discord",
      compensation: "$450 / mo",
      applicants: 6,
      createdAt: "2026-12-21",
    },
    {
      id: "job-3",
      title: "UGC Content Creator — Creator Gear",
      company: "Orbit Audio",
      verifiedEmployer: true,
      type: "Contract",
      location: "Remote",
      category: "Instagram",
      compensation: "$150 / video",
      applicants: 18,
      createdAt: "2026-12-23",
    },
  ],
  savedJobIds: [],
  appliedJobIds: [],
  courses: [
    {
      id: "crs-1",
      title: "Building an Authentic Creator Brand",
      category: "Personal Branding",
      level: "Beginner",
      instructor: "SapCod Editorial Team",
      priceCents: 0,
      description: "Positioning, visual identity, bio optimization, and organic discovery fundamentals.",
      lessons: [
        "Choosing your core platform and niche",
        "Designing a clear profile & Bio Page",
        "Consistent publishing without burnout",
        "Advertising disclosures & trust rules",
      ],
    },
    {
      id: "crs-2",
      title: "Sponsorship Negotiation & Media Kits",
      category: "Monetization",
      level: "Intermediate",
      instructor: "Degepe Creator Lab",
      priceCents: 0,
      description: "Package deliverables transparently, price fixed services, and build brand-ready media kits.",
      lessons: [
        "Structuring deliverables & usage rights",
        "Presenting verified vs self-reported metrics",
        "Writing concise brand pitch emails",
        "Handling revisions and contracts cleanly",
      ],
    },
    {
      id: "crs-3",
      title: "AI Workflows for Solo Creators",
      category: "AI for Creators",
      level: "Beginner",
      instructor: "NovaPulse AI",
      priceCents: 0,
      description: "Save hours on scripting, captions, and content calendars while keeping your own voice.",
      lessons: [
        "Idea brainstorming & pillar mapping",
        "Hook drafting & human review",
        "Multi-platform repurposing safely",
      ],
    },
  ],
  courseProgress: { "crs-1": 1 },
  events: [
    {
      id: "evt-1",
      title: "Global Creator Growth Summit (Live Webinar)",
      type: "Webinar",
      dateLabel: "Jan 10, 2027 · 14:00 UTC",
      timezone: "UTC",
      host: "SapCod Innovation Lab",
      priceCents: 0,
      capacity: 500,
      registered: 142,
    },
    {
      id: "evt-2",
      title: "Short-Form Hooks & Retention Workshop",
      type: "Workshop",
      dateLabel: "Jan 17, 2027 · 16:00 UTC",
      timezone: "UTC",
      host: "PixelCraft Studio",
      priceCents: 0,
      capacity: 200,
      registered: 89,
    },
    {
      id: "evt-3",
      title: "Annual Community Creator Awards Preview",
      type: "Award Ceremony",
      dateLabel: "Feb 05, 2027 · 15:00 UTC",
      timezone: "UTC",
      host: "Degepe Awards",
      priceCents: 0,
      capacity: 1000,
      registered: 318,
    },
  ],
  registeredEventIds: [],
  stories: [
    {
      id: "st-1",
      author: "PixelCraft Studio",
      platform: "YouTube",
      kind: "Behind the Scenes",
      content: "Switched to a 2-light desk setup and cut our editing time by 40% while keeping crisp audio.",
      likes: 28,
      createdAt: "2h ago",
    },
    {
      id: "st-2",
      author: "CodeByAlex",
      platform: "Instagram",
      kind: "Milestone",
      content: "Just verified our social account ownership on Degepe using the CR-XXXXX bio code — zero passwords shared!",
      likes: 41,
      createdAt: "6h ago",
    },
  ],
  likedStoryIds: [],
  fanClubs: [
    { id: "fc-1", name: "PixelCraft Filmmakers", creatorName: "PixelCraft Studio", category: "YouTube", members: 312, description: "Weekly lighting critiques, lens discussions, and creator Q&As." },
    { id: "fc-2", name: "Indie AI Builders", creatorName: "NovaPulse AI", category: "YouTube", members: 486, description: "Practical workflows, benchmarks, and transparent demo drops." },
    { id: "fc-3", name: "Street Shooters Guild", creatorName: "LensCraft Co", category: "Instagram", members: 194, description: "Daily frame feedback and mobile color grading tips." },
  ],
  joinedClubIds: ["fc-1"],
  tickets: [
    {
      id: "tkt-201",
      subject: "Verify ownership badge on Instagram profile",
      category: "Verification",
      priority: "MEDIUM",
      status: "OPEN",
      requesterEmail: "creator@degepe.com",
      note: "Creator added CR code in Instagram bio; awaiting manual fallback check.",
      createdAt: "2026-12-23",
    },
    {
      id: "tkt-202",
      subject: "Review brand campaign disclosure text",
      category: "Moderation",
      priority: "LOW",
      status: "IN_PROGRESS",
      requesterEmail: "brand@degepe.com",
      note: "Checking #sponsored requirement inside brief.",
      createdAt: "2026-12-22",
    },
  ],
  notifications: [
    { id: "ntf-1", title: "Welcome to the Degepe Ecosystem", body: "Explore Challenges, Marketplace, Launchpad, Academy, and AI Tools.", read: false, createdAt: "Just now" },
    { id: "ntf-2", title: "Zero Paid Bias Guaranteed", body: "Your Growth Score, People's Choice votes, and Battles remain 100% independent from paid bids.", read: false, createdAt: "1h ago" },
  ],
  referralCode: "CREST-ALEX26",
  referralHistory: [
    { id: "ref-1", invitedEmail: "friend.creator@example.com", status: "VERIFIED", reward: "+50 AI Credits (non-voting)" },
  ],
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
      featureFlags: parsed.featureFlags ?? DEFAULT_FEATURE_FLAGS,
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
