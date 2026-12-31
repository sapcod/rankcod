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
  currency?: BrandCurrency;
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
  currency?: BrandCurrency;
  amountCents: number;
  commissionCents: number;
  status: "INQUIRY" | "ACCEPTED" | "IN_PROGRESS" | "SUBMITTED" | "COMPLETED" | "DISPUTED";
  note: string;
  createdAt: string;
}

export interface BrandApplication {
  id: string;
  campaignId: string;
  creatorName: string;
  creatorEmail?: string;
  creatorHandle?: string;
  platform: string;
  followersCount?: string;
  pitch: string;
  portfolioUrl?: string;
  status: "PENDING" | "APPROVED" | "DISAPPROVED";
  brandNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export type BrandCurrency = "USD" | "INR";

export type BrandPaymentMethod =
  | "RAZORPAY_UPI"
  | "STRIPE_CARD"
  | "BANK_ESCROW"
  | "WALLET";

export type BrandDealStatus =
  | "PENDING_FUNDING"
  | "FUNDED_IN_ESCROW"
  | "WORK_SUBMITTED"
  | "APPROVED_PAYOUT_PENDING"
  | "RELEASED_TO_CREATOR"
  | "DISPUTED"
  | "REFUNDED";

export interface BrandDeal {
  id: string;
  campaignId: string;
  campaignTitle: string;
  applicationId?: string;
  brandName: string;
  brandEmail?: string;
  creatorName: string;
  creatorEmail?: string;
  creatorHandle?: string;
  platform: string;
  currency: BrandCurrency;
  amountCents: number;
  platformFeePct: number;
  platformFeeCents: number;
  creatorNetCents: number;
  paymentMethod?: BrandPaymentMethod;
  paymentReference?: string;
  proofUrl?: string;
  proofNote?: string;
  disputeReason?: string;
  adminNote?: string;
  status: BrandDealStatus;
  createdAt: string;
  fundedAt?: string;
  submittedAt?: string;
  approvedAt?: string;
  settledAt?: string;
}

export function formatCampaignMoney(cents: number, currency: BrandCurrency = "USD"): string {
  const whole = Math.round(cents / 100);
  return currency === "INR"
    ? `₹${whole.toLocaleString("en-IN")}`
    : `$${whole.toLocaleString("en-US")}`;
}

export interface BrandCampaign {
  id: string;
  brandName: string;
  brandWebsite?: string;
  brandDescription?: string;
  bannerImage?: string;
  currency?: BrandCurrency;
  title: string;
  objective: string;
  platform: string;
  category: string;
  budgetCents: number;
  deadlineLabel: string;
  deliverables?: string;
  requirements?: string;
  approvalMode?: "MANUAL" | "DIRECT_APPROVED";
  spotsTotal?: number;
  applicants: string[];
  applications?: BrandApplication[];
  status: "OPEN" | "IN_REVIEW" | "CLOSED";
}

export type AdvertiserFormat =
  | "DISPLAY_BANNER"
  | "CPC_FEATURED"
  | "SPONSORED_LEADERBOARD"
  | "INLINE_FEED";

export type AdvertiserCampaignStatus =
  | "DRAFT"
  | "ACTIVE"
  | "PAUSED"
  | "EXHAUSTED";

export interface AdvertiserCampaign {
  id: string;
  advertiserName: string;
  title: string;
  format: AdvertiserFormat;
  placement: string;
  targetUrl: string;
  bannerImage?: string;
  currency: BrandCurrency;
  budgetCents: number;
  spentCents: number;
  totalCredits: number;
  usedCredits: number;
  impressions: number;
  validClicks: number;
  invalidClicksBlocked: number;
  deadlineLabel: string;
  status: AdvertiserCampaignStatus;
  notes?: string;
  createdAt: string;
}

export interface AgencyRosterMember {
  id: string;
  creatorName: string;
  platform: string;
  handle: string;
  consentStatus: "AUTHORIZED" | "PENDING_CONSENT";
  commissionPct: number;
  category?: string;
  followersCount?: string;
  engagementRate?: string;
  monthlyReach?: string;
  email?: string;
  bio?: string;
  tier?: "FLAGSHIP" | "PRO" | "RISING";
  notes?: string;
  mediaKitSlug?: string;
  avatarUrl?: string;
  currency?: BrandCurrency;
  baseRateCents?: number;
  joinedAt?: string;
}

export interface AgencyProfile {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  location: string;
  website?: string;
  bannerImage?: string;
  logoUrl?: string;
  verified: boolean;
  specialties: string[];
  primaryPlatform: string;
  rosterSize: number;
  avgCommissionPct: number;
  currency: BrandCurrency;
  startingRetainerCents: number;
  responseSla: string;
  completedCampaigns: number;
  rating: number;
  approvalMode: "DIRECT_PARTNER" | "MANUAL";
  contactEmail?: string;
  featuredRoster?: Array<{ name: string; platform: string; followers: string; niche: string }>;
  ownerEmail?: string;
  status: "ACTIVE" | "PAUSED";
}

export interface AgencyInquiry {
  id: string;
  agencyId: string;
  agencyName: string;
  senderName: string;
  senderEmail: string;
  senderType: "BRAND" | "CREATOR";
  companyOrHandle?: string;
  platform: string;
  currency: BrandCurrency;
  budgetCents: number;
  message: string;
  status: "PENDING" | "REVIEWED" | "CONVERTED" | "DECLINED";
  agencyNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export type AgencyDealStatus =
  | "PROPOSAL"
  | "ACTIVE"
  | "PROOF_SUBMITTED"
  | "SETTLED"
  | "DISPUTED";

export interface AgencyContractTerms {
  usageRightsDays?: number;
  whitelistingIncluded?: boolean;
  exclusivityCategory?: string;
  exclusivityDays?: number;
  revisionLimit?: number;
  adDisclosureRequired?: boolean;
  paymentNetDays?: number;
}

export interface AgencyDeliverableItem {
  id: string;
  label: string;
  done: boolean;
}

export interface AgencyCreatorSplit {
  rosterMemberId: string;
  creatorName: string;
  sharePct: number;
  amountCents: number;
  paid?: boolean;
}

export interface AgencyPitchDeck {
  id: string;
  title: string;
  targetBrand: string;
  campaignGoal: string;
  platform: string;
  currency: BrandCurrency;
  totalEstimateCents: number;
  memberIds: string[];
  memberNames: string[];
  notes?: string;
  shareCode: string;
  status: "DRAFT" | "SENT" | "ACCEPTED";
  createdAt: string;
}

export interface AgencyDeal {
  id: string;
  brandName: string;
  campaignTitle: string;
  platform: string;
  rosterMemberIds: string[];
  rosterMemberNames: string[];
  currency: BrandCurrency;
  grossBudgetCents: number;
  agencyCommissionPct: number;
  agencyShareCents: number;
  creatorPoolCents: number;
  platformFeePct?: number;
  platformFeeCents?: number;
  escrowStatus?: "UNFUNDED" | "FUNDED_IN_ESCROW" | "RELEASED" | "REFUNDED";
  paymentMethod?: BrandPaymentMethod;
  paymentReference?: string;
  invoiceNumber?: string;
  revisionsUsed?: number;
  contractTerms?: AgencyContractTerms;
  deliverableChecklist?: AgencyDeliverableItem[];
  creatorSplits?: AgencyCreatorSplit[];
  deadlineLabel: string;
  deliverables?: string;
  proofUrl?: string;
  notes?: string;
  status: AgencyDealStatus;
  createdAt: string;
  updatedAt?: string;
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
  brandDeals: BrandDeal[];
  brandPlatformFeePct: number;
  agencyRoster: AgencyRosterMember[];
  agencyProfiles: AgencyProfile[];
  agencyInquiries: AgencyInquiry[];
  agencyDeals: AgencyDeal[];
  agencyPitchDecks?: AgencyPitchDeck[];
  agencyPlatformFeePct?: number;
  adCampaigns: AdvertiserCampaign[];
  advertiserCredits: number;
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
  brandPlatformFeePct: 10,
  brandDeals: [],
  agencyRoster: [],
  agencyProfiles: [],
  agencyInquiries: [],
  agencyDeals: [],
  agencyPitchDecks: [],
  agencyPlatformFeePct: 3,
  adCampaigns: [],
  advertiserCredits: 0,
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

const DUMMY_ID_PREFIXES = [
  "srv-demo-",
  "cmp-demo-",
  "cmp-nike-1",
  "bapp-demo-",
  "bapp-nike-1",
  "deal-demo-",
  "ag-demo-",
  "agp-demo-",
  "agi-demo-",
  "agd-demo-",
  "adc-demo-",
];
const DUMMY_ORDER_IDS = new Set(["ORD-1041", "ORD-1042"]);
const isDummyId = (id?: string) =>
  Boolean(id && (DUMMY_ID_PREFIXES.some((p) => id.startsWith(p)) || DUMMY_ORDER_IDS.has(id)));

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
      branding: (() => {
        const merged = { ...DEFAULT_BRANDING, ...(parsed.branding ?? {}) };
        if (/sapcod/i.test(merged.companyName || "")) {
          merged.companyName = DEFAULT_BRANDING.companyName;
        }
        if (/sapcod/i.test(merged.copyrightText || "")) {
          merged.copyrightText = DEFAULT_BRANDING.copyrightText;
        }
        if (merged.socialLinks?.linkedin && /sapcod/i.test(merged.socialLinks.linkedin)) {
          merged.socialLinks = {
            ...merged.socialLinks,
            linkedin: DEFAULT_BRANDING.socialLinks.linkedin,
          };
        }
        return merged;
      })(),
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
      services: (Array.isArray(parsed.services) ? parsed.services : []).filter((s) => !isDummyId(s.id)),
      orders: (Array.isArray(parsed.orders) ? parsed.orders : []).filter((o) => !isDummyId(o.id)),
      campaigns: (Array.isArray(parsed.campaigns) ? parsed.campaigns : [])
        .filter((c) => !isDummyId(c.id))
        .map((c) => ({
          ...c,
          applications: Array.isArray(c.applications)
            ? c.applications.filter((a) => !isDummyId(a.id))
            : [],
        })),
      brandDeals: (Array.isArray(parsed.brandDeals) ? parsed.brandDeals : []).filter((d) => !isDummyId(d.id)),
      brandPlatformFeePct:
        typeof parsed.brandPlatformFeePct === "number" ? parsed.brandPlatformFeePct : 10,
      agencyRoster: (Array.isArray(parsed.agencyRoster) ? parsed.agencyRoster : []).filter((r) => !isDummyId(r.id)),
      agencyProfiles: (Array.isArray(parsed.agencyProfiles) ? parsed.agencyProfiles : []).filter((a) => !isDummyId(a.id)),
      agencyInquiries: (Array.isArray(parsed.agencyInquiries) ? parsed.agencyInquiries : []).filter((i) => !isDummyId(i.id)),
      agencyDeals: (Array.isArray(parsed.agencyDeals) ? parsed.agencyDeals : []).filter((d) => !isDummyId(d.id)),
      agencyPitchDecks: (Array.isArray(parsed.agencyPitchDecks) ? parsed.agencyPitchDecks : []).filter((p) => !isDummyId(p.id)),
      agencyPlatformFeePct:
        typeof parsed.agencyPlatformFeePct === "number" ? parsed.agencyPlatformFeePct : 3,
      adCampaigns: (Array.isArray(parsed.adCampaigns) ? parsed.adCampaigns : []).filter((c) => !isDummyId(c.id)),
      advertiserCredits:
        typeof parsed.advertiserCredits === "number"
          ? (Array.isArray(parsed.adCampaigns) &&
              parsed.adCampaigns.length > 0 &&
              parsed.adCampaigns.every((c) => isDummyId(c.id)) &&
              parsed.advertiserCredits === 15620
              ? 0
              : parsed.advertiserCredits)
          : 0,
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
        currency: service.currency ?? "USD",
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
    (input: Omit<BrandCampaign, "id" | "applicants" | "status" | "applications">) => {
      const next: BrandCampaign = {
        ...input,
        id: `cmp-${Date.now().toString().slice(-4)}`,
        applicants: [],
        applications: [],
        approvalMode: input.approvalMode ?? "MANUAL",
        status: "OPEN",
      };
      update((prev) => ({ ...prev, campaigns: [next, ...prev.campaigns] }));
    },
    [update]
  );

  const updateBrandCampaign = useCallback(
    (campaignId: string, patch: Partial<BrandCampaign>) => {
      update((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => (c.id === campaignId ? { ...c, ...patch } : c)),
      }));
    },
    [update]
  );

  const deleteBrandCampaign = useCallback(
    (campaignId: string) => {
      update((prev) => ({
        ...prev,
        campaigns: prev.campaigns.filter((c) => c.id !== campaignId),
      }));
    },
    [update]
  );

  const applyToBrandCampaign = useCallback(
    (
      campaignId: string,
      input: Omit<BrandApplication, "id" | "campaignId" | "status" | "createdAt" | "reviewedAt">
    ): BrandApplication | null => {
      let created: BrandApplication | null = null;
      update((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) => {
          if (c.id !== campaignId) return c;
          const isDirect = c.approvalMode === "DIRECT_APPROVED";
          const now = new Date().toISOString();
          created = {
            ...input,
            id: `bapp-${Date.now().toString().slice(-5)}`,
            campaignId,
            status: isDirect ? "APPROVED" : "PENDING",
            createdAt: now,
            ...(isDirect ? { reviewedAt: now, brandNote: "Directly approved campaign" } : {}),
          };
          const existingApps = c.applications ?? [];
          const existingApplicants = c.applicants ?? [];
          const nextApplicants = existingApplicants.includes(input.creatorName)
            ? existingApplicants
            : [...existingApplicants, input.creatorName];
          return {
            ...c,
            applicants: nextApplicants,
            applications: [created, ...existingApps],
          };
        }),
      }));
      return created;
    },
    [update]
  );

  const reviewBrandApplication = useCallback(
    (
      campaignId: string,
      applicationId: string,
      decision: "APPROVED" | "DISAPPROVED",
      brandNote?: string
    ) => {
      update((prev) => {
        const campaign = prev.campaigns.find((c) => c.id === campaignId);
        const app = campaign?.applications?.find((a) => a.id === applicationId);
        const feePct = prev.brandPlatformFeePct ?? 10;
        const alreadyHasDeal = prev.brandDeals.some((d) => d.applicationId === applicationId);
        const shouldCreateDeal = decision === "APPROVED" && campaign && app && !alreadyHasDeal;

        const nextDeals = shouldCreateDeal
          ? (() => {
              const amountCents = campaign.budgetCents;
              const platformFeeCents = Math.round((amountCents * feePct) / 100);
              const newDeal: BrandDeal = {
                id: `deal-${Date.now().toString().slice(-6)}`,
                campaignId: campaign.id,
                campaignTitle: campaign.title,
                applicationId: app.id,
                brandName: campaign.brandName,
                creatorName: app.creatorName,
                creatorEmail: app.creatorEmail,
                creatorHandle: app.creatorHandle,
                platform: campaign.platform,
                currency: campaign.currency ?? "USD",
                amountCents,
                platformFeePct: feePct,
                platformFeeCents,
                creatorNetCents: Math.max(0, amountCents - platformFeeCents),
                status: "PENDING_FUNDING",
                createdAt: new Date().toISOString(),
              };
              return [newDeal, ...prev.brandDeals];
            })()
          : prev.brandDeals;

        return {
          ...prev,
          brandDeals: nextDeals,
          campaigns: prev.campaigns.map((c) => {
            if (c.id !== campaignId) return c;
            return {
              ...c,
              applications: (c.applications ?? []).map((a) =>
                a.id === applicationId
                  ? {
                      ...a,
                      status: decision,
                      brandNote: brandNote?.trim() || a.brandNote,
                      reviewedAt: new Date().toISOString(),
                    }
                  : a
              ),
            };
          }),
        };
      });
    },
    [update]
  );

  const createBrandDeal = useCallback(
    (input: {
      campaignId: string;
      campaignTitle: string;
      applicationId?: string;
      brandName: string;
      brandEmail?: string;
      creatorName: string;
      creatorEmail?: string;
      creatorHandle?: string;
      platform: string;
      currency: BrandCurrency;
      amountCents: number;
    }) => {
      update((prev) => {
        const feePct = prev.brandPlatformFeePct ?? 10;
        const platformFeeCents = Math.round((input.amountCents * feePct) / 100);
        const next: BrandDeal = {
          ...input,
          id: `deal-${Date.now().toString().slice(-6)}`,
          platformFeePct: feePct,
          platformFeeCents,
          creatorNetCents: Math.max(0, input.amountCents - platformFeeCents),
          status: "PENDING_FUNDING",
          createdAt: new Date().toISOString(),
        };
        return { ...prev, brandDeals: [next, ...prev.brandDeals] };
      });
    },
    [update]
  );

  const fundBrandDeal = useCallback(
    (dealId: string, paymentMethod: BrandPaymentMethod, paymentReference?: string) => {
      update((prev) => ({
        ...prev,
        brandDeals: prev.brandDeals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                status: "FUNDED_IN_ESCROW",
                paymentMethod,
                paymentReference:
                  paymentReference?.trim() || `ESC-${Date.now().toString().slice(-6)}`,
                fundedAt: new Date().toISOString(),
              }
            : d
        ),
      }));
    },
    [update]
  );

  const submitBrandDealProof = useCallback(
    (dealId: string, proofUrl: string, proofNote?: string) => {
      update((prev) => ({
        ...prev,
        brandDeals: prev.brandDeals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                status: "WORK_SUBMITTED",
                proofUrl: proofUrl.trim(),
                proofNote: proofNote?.trim() || d.proofNote,
                submittedAt: new Date().toISOString(),
              }
            : d
        ),
      }));
    },
    [update]
  );

  const approveBrandDealWork = useCallback(
    (dealId: string) => {
      update((prev) => ({
        ...prev,
        brandDeals: prev.brandDeals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                status: "APPROVED_PAYOUT_PENDING",
                approvedAt: new Date().toISOString(),
              }
            : d
        ),
      }));
    },
    [update]
  );

  const disputeBrandDeal = useCallback(
    (dealId: string, reason: string) => {
      update((prev) => ({
        ...prev,
        brandDeals: prev.brandDeals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                status: "DISPUTED",
                disputeReason: reason.trim() || "Dispute raised for admin review.",
              }
            : d
        ),
      }));
    },
    [update]
  );

  const adminSettleBrandDeal = useCallback(
    (dealId: string, action: "RELEASE" | "REFUND", adminNote?: string) => {
      update((prev) => ({
        ...prev,
        brandDeals: prev.brandDeals.map((d) =>
          d.id === dealId
            ? {
                ...d,
                status: action === "RELEASE" ? "RELEASED_TO_CREATOR" : "REFUNDED",
                adminNote: adminNote?.trim() || d.adminNote,
                settledAt: new Date().toISOString(),
              }
            : d
        ),
      }));
    },
    [update]
  );

  const updateBrandPlatformFeePct = useCallback(
    (pct: number) => {
      const clamped = Math.max(0, Math.min(40, Math.round(pct * 10) / 10));
      update((prev) => ({ ...prev, brandPlatformFeePct: clamped }));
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
    (
      creatorName: string,
      platform: string,
      handle: string,
      commissionPct: number,
      extra?: Partial<Omit<AgencyRosterMember, "id" | "creatorName" | "platform" | "handle" | "commissionPct" | "consentStatus">>
    ) => {
      const m: AgencyRosterMember = {
        id: `ag-${Date.now()}`,
        creatorName,
        platform,
        handle,
        consentStatus: "PENDING_CONSENT",
        commissionPct,
        joinedAt: new Date().toISOString().slice(0, 10),
        tier: extra?.tier ?? "RISING",
        currency: extra?.currency ?? "USD",
        ...extra,
      };
      update((prev) => ({ ...prev, agencyRoster: [m, ...prev.agencyRoster] }));
      return m;
    },
    [update]
  );

  const updateAgencyMember = useCallback(
    (id: string, patch: Partial<Omit<AgencyRosterMember, "id">>) => {
      update((prev) => ({
        ...prev,
        agencyRoster: prev.agencyRoster.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    [update]
  );

  const deleteAgencyMember = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        agencyRoster: prev.agencyRoster.filter((m) => m.id !== id),
      }));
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

  const addAgencyProfile = useCallback(
    (input: Omit<AgencyProfile, "id">) => {
      const profile: AgencyProfile = { ...input, id: `agp-${Date.now()}` };
      update((prev) => ({
        ...prev,
        agencyProfiles: [profile, ...(prev.agencyProfiles ?? [])],
      }));
      return profile;
    },
    [update]
  );

  const updateAgencyProfile = useCallback(
    (id: string, patch: Partial<Omit<AgencyProfile, "id">>) => {
      update((prev) => ({
        ...prev,
        agencyProfiles: (prev.agencyProfiles ?? []).map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
    },
    [update]
  );

  const submitAgencyInquiry = useCallback(
    (input: Omit<AgencyInquiry, "id" | "status" | "createdAt">) => {
      const inq: AgencyInquiry = {
        ...input,
        id: `agi-${Date.now()}`,
        status: "PENDING",
        createdAt: new Date().toISOString(),
      };
      update((prev) => ({
        ...prev,
        agencyInquiries: [inq, ...(prev.agencyInquiries ?? [])],
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: "New Agency Inquiry",
            body: `${input.senderName} sent a ${input.senderType.toLowerCase()} inquiry to ${input.agencyName}.`,
            read: false,
            createdAt: "Just now",
          },
          ...prev.notifications,
        ],
      }));
      return inq;
    },
    [update]
  );

  const updateAgencyInquiryStatus = useCallback(
    (id: string, status: AgencyInquiry["status"], agencyNote?: string) => {
      update((prev) => ({
        ...prev,
        agencyInquiries: (prev.agencyInquiries ?? []).map((inq) =>
          inq.id === id
            ? {
                ...inq,
                status,
                agencyNote: agencyNote !== undefined ? agencyNote : inq.agencyNote,
                reviewedAt: new Date().toISOString(),
              }
            : inq
        ),
      }));
    },
    [update]
  );

  const addAgencyDeal = useCallback(
    (input: {
      brandName: string;
      campaignTitle: string;
      platform: string;
      rosterMemberIds: string[];
      rosterMemberNames: string[];
      currency: BrandCurrency;
      grossBudgetCents: number;
      agencyCommissionPct: number;
      deadlineLabel: string;
      deliverables?: string;
      notes?: string;
      status?: AgencyDealStatus;
      contractTerms?: AgencyContractTerms;
      deliverableChecklist?: AgencyDeliverableItem[];
    }) => {
      let created: AgencyDeal | null = null;
      update((prev) => {
        const pct = Math.max(0, Math.min(50, Math.round(input.agencyCommissionPct)));
        const platPct = Math.max(0, Math.min(20, prev.agencyPlatformFeePct ?? 3));
        const platformFeeCents = Math.round((input.grossBudgetCents * platPct) / 100);
        const afterPlatform = Math.max(0, input.grossBudgetCents - platformFeeCents);
        const agencyShareCents = Math.round((afterPlatform * pct) / 100);
        const creatorPoolCents = Math.max(0, afterPlatform - agencyShareCents);
        const memberCount = Math.max(1, input.rosterMemberIds.length);
        const baseSplitPct = Math.floor(100 / memberCount);
        const creatorSplits: AgencyCreatorSplit[] =
          input.rosterMemberIds.length > 0
            ? input.rosterMemberIds.map((rid, idx) => {
                const sharePct =
                  idx === input.rosterMemberIds.length - 1
                    ? 100 - baseSplitPct * (input.rosterMemberIds.length - 1)
                    : baseSplitPct;
                const amountCents = Math.round((creatorPoolCents * sharePct) / 100);
                return {
                  rosterMemberId: rid,
                  creatorName: input.rosterMemberNames[idx] || "Creator",
                  sharePct,
                  amountCents,
                  paid: false,
                };
              })
            : [];
        const defaultChecklist: AgencyDeliverableItem[] =
          input.deliverableChecklist && input.deliverableChecklist.length > 0
            ? input.deliverableChecklist
            : [
                { id: `chk-1-${Date.now()}`, label: "Signed brief & usage rights confirmed", done: false },
                { id: `chk-2-${Date.now()}`, label: "Draft script / creative approved by brand", done: false },
                { id: `chk-3-${Date.now()}`, label: "#ad / #sponsored disclosure verified", done: false },
                { id: `chk-4-${Date.now()}`, label: "Live link submitted & tracking checked", done: false },
              ];
        const deal: AgencyDeal = {
          id: `agd-${Date.now()}`,
          brandName: input.brandName,
          campaignTitle: input.campaignTitle,
          platform: input.platform,
          rosterMemberIds: input.rosterMemberIds,
          rosterMemberNames: input.rosterMemberNames,
          currency: input.currency,
          grossBudgetCents: input.grossBudgetCents,
          agencyCommissionPct: pct,
          agencyShareCents,
          creatorPoolCents,
          platformFeePct: platPct,
          platformFeeCents,
          escrowStatus: "UNFUNDED",
          invoiceNumber: `DGP-AG-${Date.now().toString().slice(-6)}`,
          revisionsUsed: 0,
          contractTerms: input.contractTerms ?? {
            usageRightsDays: 30,
            whitelistingIncluded: false,
            exclusivityCategory: "",
            exclusivityDays: 30,
            revisionLimit: 2,
            adDisclosureRequired: true,
            paymentNetDays: 7,
          },
          deliverableChecklist: defaultChecklist,
          creatorSplits,
          deadlineLabel: input.deadlineLabel,
          deliverables: input.deliverables,
          notes: input.notes,
          status: input.status ?? "PROPOSAL",
          createdAt: new Date().toISOString().slice(0, 10),
        };
        created = deal;
        return { ...prev, agencyDeals: [deal, ...(prev.agencyDeals ?? [])] };
      });
      return created!;
    },
    [update]
  );

  const updateAgencyDeal = useCallback(
    (id: string, patch: Partial<Omit<AgencyDeal, "id">>) => {
      update((prev) => ({
        ...prev,
        agencyDeals: (prev.agencyDeals ?? []).map((d) =>
          d.id === id
            ? { ...d, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
            : d
        ),
      }));
    },
    [update]
  );

  const fundAgencyDealEscrow = useCallback(
    (id: string, paymentMethod: BrandPaymentMethod, paymentReference?: string) => {
      update((prev) => ({
        ...prev,
        agencyDeals: (prev.agencyDeals ?? []).map((d) =>
          d.id === id
            ? {
                ...d,
                escrowStatus: "FUNDED_IN_ESCROW",
                paymentMethod,
                paymentReference:
                  paymentReference?.trim() || `AG-ESC-${Date.now().toString().slice(-6)}`,
                status: d.status === "PROPOSAL" ? "ACTIVE" : d.status,
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : d
        ),
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: "Agency Deal Funded in Escrow",
            body: `Escrow deposit verified for deal ${id}.`,
            read: false,
            createdAt: "Just now",
          },
          ...prev.notifications,
        ],
      }));
    },
    [update]
  );

  const updateAgencyPlatformFeePct = useCallback(
    (pct: number) => {
      const clamped = Math.max(0, Math.min(20, Math.round(pct * 10) / 10));
      update((prev) => ({ ...prev, agencyPlatformFeePct: clamped }));
    },
    [update]
  );

  const respondToAgencyInvite = useCallback(
    (id: string, decision: "AUTHORIZED" | "DECLINED") => {
      update((prev) => ({
        ...prev,
        agencyRoster:
          decision === "DECLINED"
            ? prev.agencyRoster.filter((m) => m.id !== id)
            : prev.agencyRoster.map((m) =>
                m.id === id ? { ...m, consentStatus: "AUTHORIZED" } : m
              ),
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: decision === "AUTHORIZED" ? "Creator Authorized Roster" : "Roster Invite Declined",
            body:
              decision === "AUTHORIZED"
                ? "Creator explicitly authorized agency representation."
                : "Creator declined the pending agency roster invitation.",
            read: false,
            createdAt: "Just now",
          },
          ...prev.notifications,
        ],
      }));
    },
    [update]
  );

  const addAgencyPitchDeck = useCallback(
    (input: Omit<AgencyPitchDeck, "id" | "shareCode" | "status" | "createdAt">) => {
      const deck: AgencyPitchDeck = {
        ...input,
        id: `deck-${Date.now()}`,
        shareCode: `DGP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        status: "DRAFT",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({
        ...prev,
        agencyPitchDecks: [deck, ...(prev.agencyPitchDecks ?? [])],
      }));
      return deck;
    },
    [update]
  );

  const updateAgencyPitchDeck = useCallback(
    (id: string, patch: Partial<Omit<AgencyPitchDeck, "id">>) => {
      update((prev) => ({
        ...prev,
        agencyPitchDecks: (prev.agencyPitchDecks ?? []).map((d) =>
          d.id === id ? { ...d, ...patch } : d
        ),
      }));
    },
    [update]
  );

  const deleteAgencyPitchDeck = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        agencyPitchDecks: (prev.agencyPitchDecks ?? []).filter((d) => d.id !== id),
      }));
    },
    [update]
  );

  const updateAgencyDealStatus = useCallback(
    (id: string, status: AgencyDealStatus, extra?: { proofUrl?: string; notes?: string }) => {
      update((prev) => ({
        ...prev,
        agencyDeals: (prev.agencyDeals ?? []).map((d) =>
          d.id === id
            ? {
                ...d,
                status,
                proofUrl: extra?.proofUrl !== undefined ? extra.proofUrl : d.proofUrl,
                notes: extra?.notes !== undefined ? extra.notes : d.notes,
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : d
        ),
      }));
    },
    [update]
  );

  const deleteAgencyDeal = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        agencyDeals: (prev.agencyDeals ?? []).filter((d) => d.id !== id),
      }));
    },
    [update]
  );

  const addAdCampaign = useCallback(
    (input: Omit<AdvertiserCampaign, "id" | "spentCents" | "usedCredits" | "impressions" | "validClicks" | "invalidClicksBlocked" | "createdAt">) => {
      const camp: AdvertiserCampaign = {
        ...input,
        id: `adc-${Date.now()}`,
        spentCents: 0,
        usedCredits: 0,
        impressions: 0,
        validClicks: 0,
        invalidClicksBlocked: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({
        ...prev,
        adCampaigns: [camp, ...(prev.adCampaigns ?? [])],
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: "Ad Campaign Created",
            body: `"${input.title}" (${input.placement}) is now ${input.status}.`,
            read: false,
            createdAt: "Just now",
          },
          ...prev.notifications,
        ],
      }));
      return camp;
    },
    [update]
  );

  const updateAdCampaign = useCallback(
    (id: string, patch: Partial<Omit<AdvertiserCampaign, "id">>) => {
      update((prev) => ({
        ...prev,
        adCampaigns: (prev.adCampaigns ?? []).map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },
    [update]
  );

  const toggleAdCampaignStatus = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        adCampaigns: (prev.adCampaigns ?? []).map((c) => {
          if (c.id !== id || c.status === "EXHAUSTED") return c;
          return { ...c, status: c.status === "ACTIVE" ? "PAUSED" : "ACTIVE" };
        }),
      }));
    },
    [update]
  );

  const deleteAdCampaign = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        adCampaigns: (prev.adCampaigns ?? []).filter((c) => c.id !== id),
      }));
    },
    [update]
  );

  const purchaseCpcCredits = useCallback(
    (credits: number, packageName: string) => {
      update((prev) => ({
        ...prev,
        advertiserCredits: (prev.advertiserCredits ?? 0) + Math.max(0, credits),
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            title: "CPC Credits Added",
            body: `+${credits.toLocaleString()} verified click credits from ${packageName}.`,
            read: false,
            createdAt: "Just now",
          },
          ...prev.notifications,
        ],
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
    updateBrandCampaign,
    deleteBrandCampaign,
    applyToBrandCampaign,
    reviewBrandApplication,
    createBrandDeal,
    fundBrandDeal,
    submitBrandDealProof,
    approveBrandDealWork,
    disputeBrandDeal,
    adminSettleBrandDeal,
    updateBrandPlatformFeePct,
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
    updateAgencyMember,
    deleteAgencyMember,
    toggleAgencyConsent,
    addAgencyProfile,
    updateAgencyProfile,
    submitAgencyInquiry,
    updateAgencyInquiryStatus,
    addAgencyDeal,
    updateAgencyDeal,
    fundAgencyDealEscrow,
    updateAgencyPlatformFeePct,
    respondToAgencyInvite,
    addAgencyPitchDeck,
    updateAgencyPitchDeck,
    deleteAgencyPitchDeck,
    updateAgencyDealStatus,
    deleteAgencyDeal,
    addAdCampaign,
    updateAdCampaign,
    toggleAdCampaignStatus,
    deleteAdCampaign,
    purchaseCpcCredits,
    markAllNotificationsRead,
  };
}
