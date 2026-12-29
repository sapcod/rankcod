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
  services: [
    {
      id: "srv-demo-1",
      creatorName: "Rohan Tech",
      creatorSlug: "rohan-tech",
      title: "Dedicated 60s YouTube Integration",
      description: "High-retention mid-roll sponsor segment tailored for SaaS, AI, and productivity tools.",
      platform: "YouTube",
      category: "Tech & SaaS",
      currency: "USD",
      priceCents: 45000,
      deliveryDays: 5,
      revisions: 2,
      deliverables: "1x 60s HD YouTube integration + pinned comment link + #ad disclosure",
    },
    {
      id: "srv-demo-2",
      creatorName: "Ananya Glow",
      creatorSlug: "ananya-glow",
      title: "Instagram Product Reel + 2 Stories",
      description: "Studio-lit vertical Reel showcasing skincare, lifestyle, or fashion products authentically.",
      platform: "Instagram",
      category: "Beauty & Lifestyle",
      currency: "INR",
      priceCents: 1850000,
      deliveryDays: 4,
      revisions: 2,
      deliverables: "1x 30s Instagram Reel + 2 Story frames with swipe-up link",
    },
    {
      id: "srv-demo-3",
      creatorName: "Vikram Builds",
      creatorSlug: "vikram-builds",
      title: "Viral X Thread & Launch Breakdown",
      description: "7-post storytelling thread covering your product launch, metrics, and user benefits.",
      platform: "X",
      category: "Startup & Fintech",
      currency: "USD",
      priceCents: 18000,
      deliveryDays: 2,
      revisions: 3,
      deliverables: "1x 7-post X thread + 1 quote repost + link preview",
    },
    {
      id: "srv-demo-4",
      creatorName: "Meera Studio",
      creatorSlug: "meera-studio",
      title: "Website UX Review & SEO Feature",
      description: "Full teardown video and written editorial feature highlighting your web app or store.",
      platform: "Website",
      category: "Design & SaaS",
      currency: "USD",
      priceCents: 29000,
      deliveryDays: 3,
      revisions: 1,
      deliverables: "1x editorial feature + 3-min walkthrough clip + backlink",
    },
  ],
  orders: [
    {
      id: "ORD-1041",
      serviceId: "srv-demo-1",
      serviceTitle: "Dedicated 60s YouTube Integration",
      creatorName: "Rohan Tech",
      buyerName: "NovaCloud AI",
      currency: "USD",
      amountCents: 45000,
      commissionCents: 4500,
      status: "IN_PROGRESS",
      note: "Q1 AI workflow launch video featuring editing automation demo.",
      createdAt: "2026-12-27",
    },
    {
      id: "ORD-1042",
      serviceId: "srv-demo-2",
      serviceTitle: "Instagram Product Reel + 2 Stories",
      creatorName: "Ananya Glow",
      buyerName: "GlowPure Skincare",
      currency: "INR",
      amountCents: 1850000,
      commissionCents: 185000,
      status: "SUBMITTED",
      note: "Winter hydration morning routine with #sponsored disclosure.",
      createdAt: "2026-12-28",
    },
  ],
  campaigns: [
    {
      id: "cmp-nike-1",
      brandName: "Nike Running Lab",
      brandWebsite: "https://www.nike.com/running",
      brandDescription:
        "Global athletic footwear & performance innovation brand partnering with runners, fitness creators, and sports storytellers.",
      bannerImage: "/campaigns/nike-air-run.jpg",
      currency: "USD",
      title: "Air Momentum Drop — Run Test & Reel",
      objective:
        "Film an authentic 60-second road-test review or 5K run challenge wearing the Air Momentum series. Highlight cushioning, speed return, and everyday comfort (#ad #sponsored).",
      platform: "Instagram",
      category: "Sportswear & Footwear",
      budgetCents: 450000,
      deadlineLabel: "Apr 15, 2027",
      deliverables: "1x Instagram Reel (60s) + 3x Story Frames with Product Link",
      requirements: "Min 15K followers, Running / Fitness / Streetwear creators",
      approvalMode: "MANUAL",
      spotsTotal: 12,
      applicants: ["Aarav Runs"],
      applications: [
        {
          id: "bapp-nike-1",
          campaignId: "cmp-nike-1",
          creatorName: "Aarav Runs",
          creatorHandle: "@aaravruns",
          platform: "Instagram",
          followersCount: "64K",
          pitch: "Half-marathon creator posting daily 5K pace tests and sneaker breakdowns. Would love to feature the Air Momentum launch!",
          portfolioUrl: "https://instagram.com/aaravruns",
          status: "PENDING",
          createdAt: "2026-12-28T09:00:00.000Z",
        },
      ],
      status: "OPEN",
    },
    {
      id: "cmp-demo-1",
      brandName: "NovaCloud AI",
      brandWebsite: "https://novacloud.ai",
      title: "AI Workflow Launch — Creator Walkthrough",
      objective: "Showcase how creators automate editing & publishing with NovaCloud AI (#ad).",
      platform: "YouTube",
      category: "Tech & SaaS",
      budgetCents: 250000,
      deadlineLabel: "Feb 28, 2027",
      deliverables: "1x 60s YouTube Integration + Pinned Comment Link",
      requirements: "Min 10K subscribers, Tech/Productivity niche",
      approvalMode: "DIRECT_APPROVED",
      spotsTotal: 15,
      applicants: ["Rohan Tech"],
      applications: [
        {
          id: "bapp-demo-1",
          campaignId: "cmp-demo-1",
          creatorName: "Rohan Tech",
          creatorHandle: "@rohantech",
          platform: "YouTube",
          followersCount: "48K",
          pitch: "I cover AI productivity tools weekly and can feature NovaCloud AI in my upcoming workflow video.",
          status: "APPROVED",
          brandNote: "Directly approved campaign",
          createdAt: "2026-12-27T10:00:00.000Z",
          reviewedAt: "2026-12-27T10:00:00.000Z",
        },
      ],
      status: "OPEN",
    },
    {
      id: "cmp-demo-2",
      brandName: "GlowPure Skincare",
      brandWebsite: "https://glowpure.co",
      title: "Winter Hydration Routine Reels",
      objective: "Authentic 30-second skincare routine featuring GlowPure Vitamin C Serum (#sponsored).",
      platform: "Instagram",
      category: "Beauty & Lifestyle",
      budgetCents: 120000,
      deadlineLabel: "Mar 10, 2027",
      deliverables: "1x Instagram Reel + 2x Story Frames with Swipe Link",
      requirements: "Min 5K followers, Lifestyle/Skincare creators",
      approvalMode: "MANUAL",
      spotsTotal: 10,
      applicants: ["Ananya Glow"],
      applications: [
        {
          id: "bapp-demo-2",
          campaignId: "cmp-demo-2",
          creatorName: "Ananya Glow",
          creatorHandle: "@ananyaglow",
          platform: "Instagram",
          followersCount: "32K",
          pitch: "My audience loves honest morning skincare routines. I can deliver a clean Reel within 5 days.",
          portfolioUrl: "https://instagram.com/ananyaglow",
          status: "PENDING",
          createdAt: "2026-12-28T08:30:00.000Z",
        },
      ],
      status: "OPEN",
    },
    {
      id: "cmp-demo-3",
      brandName: "VoltFit Wearables",
      brandWebsite: "https://voltfit.io",
      title: "30-Day Fitness Challenge — Smart Band",
      objective: "Demonstrate sleep & step tracking accuracy during daily workouts (#ad).",
      platform: "TikTok",
      category: "Fitness & Health",
      budgetCents: 180000,
      deadlineLabel: "Mar 15, 2027",
      deliverables: "2x Short-form TikTok Videos + Bio Link",
      requirements: "Active fitness/running creators, any region",
      approvalMode: "DIRECT_APPROVED",
      spotsTotal: 20,
      applicants: [],
      applications: [],
      status: "OPEN",
    },
    {
      id: "cmp-demo-4",
      brandName: "FinFlow Pay",
      brandWebsite: "https://finflow.app",
      title: "Zero-Fee Global Creator Payouts",
      objective: "Educate freelancers and creators on instant cross-border USD/INR settlements (#sponsored).",
      platform: "X",
      category: "Fintech",
      budgetCents: 300000,
      deadlineLabel: "Mar 25, 2027",
      deliverables: "1x Thread (5+ posts) + 1x Quote Repost",
      requirements: "Verified X account, Startup/Creator Economy audience",
      approvalMode: "MANUAL",
      spotsTotal: 8,
      applicants: ["Vikram Builds"],
      applications: [
        {
          id: "bapp-demo-3",
          campaignId: "cmp-demo-4",
          creatorName: "Vikram Builds",
          creatorHandle: "@vikrambuilds",
          platform: "X",
          followersCount: "19K",
          pitch: "I write threads for indie founders & remote freelancers. Happy to break down FinFlow's fee savings.",
          status: "PENDING",
          createdAt: "2026-12-28T09:15:00.000Z",
        },
      ],
      status: "OPEN",
    },
    {
      id: "cmp-demo-5",
      brandName: "PixelForge Studio",
      brandWebsite: "https://pixelforge.design",
      title: "Design Systems for Modern Teams",
      objective: "Highlight PixelForge UI kit & Figma tokens in a real client project breakdown (#ad).",
      platform: "LinkedIn",
      category: "Design & Creative",
      budgetCents: 200000,
      deadlineLabel: "Apr 05, 2027",
      deliverables: "1x LinkedIn Carousel Post + Case Study Link",
      requirements: "UI/UX Designers or Product Builders",
      approvalMode: "MANUAL",
      spotsTotal: 6,
      applicants: [],
      applications: [],
      status: "OPEN",
    },
  ],
  brandPlatformFeePct: 10,
  brandDeals: [
    {
      id: "deal-demo-1",
      campaignId: "cmp-demo-1",
      campaignTitle: "AI Workflow Launch — Creator Walkthrough",
      applicationId: "bapp-demo-1",
      brandName: "NovaCloud AI",
      creatorName: "Rohan Tech",
      creatorHandle: "@rohantech",
      platform: "YouTube",
      currency: "USD",
      amountCents: 250000,
      platformFeePct: 10,
      platformFeeCents: 25000,
      creatorNetCents: 225000,
      paymentMethod: "STRIPE_CARD",
      paymentReference: "pi_3QxEscrow9821",
      status: "FUNDED_IN_ESCROW",
      createdAt: "2026-12-27T10:05:00.000Z",
      fundedAt: "2026-12-27T10:12:00.000Z",
    },
    {
      id: "deal-demo-2",
      campaignId: "cmp-demo-2",
      campaignTitle: "Winter Hydration Routine Reels",
      brandName: "GlowPure Skincare",
      creatorName: "Ananya Glow",
      creatorHandle: "@ananyaglow",
      platform: "Instagram",
      currency: "INR",
      amountCents: 8500000,
      platformFeePct: 10,
      platformFeeCents: 850000,
      creatorNetCents: 7650000,
      paymentMethod: "RAZORPAY_UPI",
      paymentReference: "pay_RzpEscrow4410",
      proofUrl: "https://instagram.com/reel/glowpure-winter-demo",
      proofNote: "Published Reel with #sponsored tag and pinned swipe-up link.",
      status: "WORK_SUBMITTED",
      createdAt: "2026-12-26T08:30:00.000Z",
      fundedAt: "2026-12-26T09:00:00.000Z",
      submittedAt: "2026-12-28T07:45:00.000Z",
    },
    {
      id: "deal-demo-3",
      campaignId: "cmp-demo-3",
      campaignTitle: "30-Day Fitness Challenge — Smart Band",
      brandName: "VoltFit Wearables",
      creatorName: "Vikram Builds",
      creatorHandle: "@vikrambuilds",
      platform: "TikTok",
      currency: "USD",
      amountCents: 180000,
      platformFeePct: 10,
      platformFeeCents: 18000,
      creatorNetCents: 162000,
      paymentMethod: "BANK_ESCROW",
      paymentReference: "WIRE-VF-77201",
      proofUrl: "https://tiktok.com/@vikrambuilds/video/voltfit-30day",
      proofNote: "2 TikTok videos live + link in bio updated for 7 days.",
      status: "APPROVED_PAYOUT_PENDING",
      createdAt: "2026-12-24T11:00:00.000Z",
      fundedAt: "2026-12-24T12:10:00.000Z",
      submittedAt: "2026-12-27T14:20:00.000Z",
      approvedAt: "2026-12-28T06:00:00.000Z",
    },
  ],
  agencyRoster: [
    {
      id: "ag-demo-1",
      creatorName: "Rohan Tech",
      platform: "YouTube",
      handle: "@rohantech",
      consentStatus: "AUTHORIZED",
      commissionPct: 15,
      category: "Tech & SaaS",
      followersCount: "142K",
      engagementRate: "6.4%",
      monthlyReach: "1.8M",
      email: "rohan@rohantech.in",
      tier: "FLAGSHIP",
      currency: "USD",
      baseRateCents: 180000,
      mediaKitSlug: "novapulse-ai",
      joinedAt: "2026-10-12",
      notes: "Strong retention on AI SaaS deep dives & product launches.",
    },
    {
      id: "ag-demo-2",
      creatorName: "Ananya Glow",
      platform: "Instagram",
      handle: "@ananyaglow",
      consentStatus: "AUTHORIZED",
      commissionPct: 12,
      category: "Beauty & Lifestyle",
      followersCount: "88K",
      engagementRate: "5.2%",
      monthlyReach: "940K",
      email: "ananya@glowstudio.co",
      tier: "PRO",
      currency: "INR",
      baseRateCents: 3500000,
      mediaKitSlug: "novapulse-ai",
      joinedAt: "2026-11-03",
      notes: "Top converter for skincare Reels & seasonal festive drops.",
    },
    {
      id: "ag-demo-3",
      creatorName: "Vikram Builds",
      platform: "X",
      handle: "@vikrambuilds",
      consentStatus: "AUTHORIZED",
      commissionPct: 10,
      category: "Fintech & Startups",
      followersCount: "54K",
      engagementRate: "4.8%",
      monthlyReach: "620K",
      email: "vikram@builds.dev",
      tier: "PRO",
      currency: "USD",
      baseRateCents: 85000,
      joinedAt: "2026-11-18",
      notes: "High-trust B2B founder threads and launch teardowns.",
    },
    {
      id: "ag-demo-4",
      creatorName: "Aarav Runs",
      platform: "Instagram",
      handle: "@aaravruns",
      consentStatus: "PENDING_CONSENT",
      commissionPct: 15,
      category: "Fitness & Sportswear",
      followersCount: "64K",
      engagementRate: "7.1%",
      monthlyReach: "780K",
      email: "aarav@runs.fit",
      tier: "RISING",
      currency: "USD",
      baseRateCents: 110000,
      joinedAt: "2026-12-26",
      notes: "Invited for Q1 sportswear & running apparel campaigns.",
    },
  ],
  agencyProfiles: [
    {
      id: "agp-demo-1",
      name: "Apex Talent Collective",
      slug: "apex-talent-collective",
      tagline: "Full-service creator management for Tech, AI & SaaS launches",
      description:
        "We represent 40+ high-retention YouTube, X, and LinkedIn creators across India, US, and Europe. Transparent commission splits, consent-first onboarding, and end-to-end brand deal execution.",
      location: "Bengaluru, India · San Francisco, USA",
      website: "https://apextalent.co",
      bannerImage: "/campaigns/audio-upgrade.jpg",
      verified: true,
      specialties: ["Tech & SaaS", "AI Tools", "B2B Fintech"],
      primaryPlatform: "YouTube",
      rosterSize: 42,
      avgCommissionPct: 15,
      currency: "USD",
      startingRetainerCents: 350000,
      responseSla: "< 4 hrs",
      completedCampaigns: 128,
      rating: 4.9,
      approvalMode: "DIRECT_PARTNER",
      contactEmail: "partnerships@apextalent.co",
      featuredRoster: [
        { name: "Rohan Tech", platform: "YouTube", followers: "142K", niche: "AI & SaaS" },
        { name: "Vikram Builds", platform: "X", followers: "54K", niche: "Startups" },
      ],
      status: "ACTIVE",
    },
    {
      id: "agp-demo-2",
      name: "Velvet Frame Media",
      slug: "velvet-frame-media",
      tagline: "Premium Beauty, Fashion & D2C Reels talent studio",
      description:
        "Specialized in vertical storytelling across Instagram Reels and YouTube Shorts for high-growth D2C skincare, wellness, and lifestyle brands with full creative direction.",
      location: "Mumbai, India",
      website: "https://velvetframe.in",
      bannerImage: "/campaigns/filmmaker-reels.jpg",
      verified: true,
      specialties: ["Beauty & Lifestyle", "D2C Fashion", "Skincare"],
      primaryPlatform: "Instagram",
      rosterSize: 34,
      avgCommissionPct: 12,
      currency: "INR",
      startingRetainerCents: 12500000,
      responseSla: "< 6 hrs",
      completedCampaigns: 96,
      rating: 4.8,
      approvalMode: "MANUAL",
      contactEmail: "hello@velvetframe.in",
      featuredRoster: [
        { name: "Ananya Glow", platform: "Instagram", followers: "88K", niche: "Skincare" },
        { name: "Meera Studio", platform: "Instagram", followers: "71K", niche: "Design" },
      ],
      status: "ACTIVE",
    },
    {
      id: "agp-demo-3",
      name: "Stride Sports Partners",
      slug: "stride-sports-partners",
      tagline: "Fitness, running & athletic footwear creator representation",
      description:
        "Connecting marathoners, gym coaches, and streetwear creators with global sportswear brands for authentic product road-tests, challenge series, and retail drops.",
      location: "London, UK · New Delhi, India",
      website: "https://stridesports.agency",
      bannerImage: "/campaigns/nike-air-run.jpg",
      verified: true,
      specialties: ["Fitness & Health", "Sportswear", "Outdoor"],
      primaryPlatform: "Instagram",
      rosterSize: 28,
      avgCommissionPct: 15,
      currency: "USD",
      startingRetainerCents: 280000,
      responseSla: "< 12 hrs",
      completedCampaigns: 74,
      rating: 4.9,
      approvalMode: "DIRECT_PARTNER",
      contactEmail: "deals@stridesports.agency",
      featuredRoster: [
        { name: "Aarav Runs", platform: "Instagram", followers: "64K", niche: "Running" },
      ],
      status: "ACTIVE",
    },
    {
      id: "agp-demo-4",
      name: "Northstar Creator Guild",
      slug: "northstar-creator-guild",
      tagline: "Cross-platform campaign ops for TikTok, X & LinkedIn",
      description:
        "Dedicated brand partnership managers handling briefs, contracts, #ad disclosures, and transparent per-creator settlement splits across multi-market creator rosters.",
      location: "New York, USA · Remote",
      website: "https://northstarguild.io",
      bannerImage: "/banners/novapulse-ai.webp",
      verified: true,
      specialties: ["Fintech", "Productivity", "Creator Economy"],
      primaryPlatform: "TikTok",
      rosterSize: 56,
      avgCommissionPct: 14,
      currency: "USD",
      startingRetainerCents: 450000,
      responseSla: "< 8 hrs",
      completedCampaigns: 162,
      rating: 4.7,
      approvalMode: "MANUAL",
      contactEmail: "roster@northstarguild.io",
      featuredRoster: [
        { name: "Vikram Builds", platform: "X", followers: "54K", niche: "Fintech" },
        { name: "Rohan Tech", platform: "YouTube", followers: "142K", niche: "SaaS" },
      ],
      status: "ACTIVE",
    },
  ],
  agencyInquiries: [
    {
      id: "agi-demo-1",
      agencyId: "agp-demo-1",
      agencyName: "Apex Talent Collective",
      senderName: "Priya Kapoor",
      senderEmail: "priya@novacloud.ai",
      senderType: "BRAND",
      companyOrHandle: "NovaCloud AI",
      platform: "YouTube",
      currency: "USD",
      budgetCents: 650000,
      message: "Looking for 3 tech YouTube creators for our Q1 AI Studio launch integration package.",
      status: "PENDING",
      createdAt: "2026-12-28T07:30:00.000Z",
    },
    {
      id: "agi-demo-2",
      agencyId: "agp-demo-1",
      agencyName: "Apex Talent Collective",
      senderName: "Kabir Mehta",
      senderEmail: "kabir@devflow.co",
      senderType: "CREATOR",
      companyOrHandle: "@kabirdev",
      platform: "YouTube",
      currency: "USD",
      budgetCents: 150000,
      message: "42K tech subscribers focused on Next.js & AI agents. Interested in joining your roster.",
      status: "REVIEWED",
      agencyNote: "Strong ER — scheduled intro call.",
      createdAt: "2026-12-27T14:20:00.000Z",
      reviewedAt: "2026-12-27T16:10:00.000Z",
    },
  ],
  agencyDeals: [
    {
      id: "agd-demo-1",
      brandName: "NovaCloud AI",
      campaignTitle: "Q1 AI Workflow Multi-Creator Push",
      platform: "YouTube",
      rosterMemberIds: ["ag-demo-1", "ag-demo-3"],
      rosterMemberNames: ["Rohan Tech", "Vikram Builds"],
      currency: "USD",
      grossBudgetCents: 500000,
      agencyCommissionPct: 15,
      agencyShareCents: 75000,
      creatorPoolCents: 425000,
      deadlineLabel: "Feb 28, 2027",
      deliverables: "2x YouTube integrations + 1x X launch thread",
      status: "ACTIVE",
      createdAt: "2026-12-26",
    },
    {
      id: "agd-demo-2",
      brandName: "GlowPure Skincare",
      campaignTitle: "Winter Hydration Reels Bundle",
      platform: "Instagram",
      rosterMemberIds: ["ag-demo-2"],
      rosterMemberNames: ["Ananya Glow"],
      currency: "INR",
      grossBudgetCents: 12000000,
      agencyCommissionPct: 12,
      agencyShareCents: 1440000,
      creatorPoolCents: 10560000,
      deadlineLabel: "Mar 10, 2027",
      deliverables: "2x Instagram Reels + 4x Stories with #sponsored tag",
      proofUrl: "https://instagram.com/reel/glowpure-winter-bundle",
      status: "PROOF_SUBMITTED",
      createdAt: "2026-12-22",
    },
    {
      id: "agd-demo-3",
      brandName: "FinFlow Pay",
      campaignTitle: "Global Payouts Launch Series",
      platform: "X",
      rosterMemberIds: ["ag-demo-3"],
      rosterMemberNames: ["Vikram Builds"],
      currency: "USD",
      grossBudgetCents: 220000,
      agencyCommissionPct: 10,
      agencyShareCents: 22000,
      creatorPoolCents: 198000,
      deadlineLabel: "Jan 18, 2027",
      deliverables: "1x 7-post X thread + quote repost",
      status: "SETTLED",
      createdAt: "2026-12-10",
    },
  ],
  adCampaigns: [
    {
      id: "adc-demo-1",
      advertiserName: "NovaCloud AI",
      title: "Q1 AI Studio — Featured Discovery Boost",
      format: "CPC_FEATURED",
      placement: "Creators Directory (Top Row)",
      targetUrl: "https://novacloud.ai",
      bannerImage: "/campaigns/audio-upgrade.jpg",
      currency: "USD",
      budgetCents: 2000,
      spentCents: 1180,
      totalCredits: 6000,
      usedCredits: 3540,
      impressions: 84200,
      validClicks: 3540,
      invalidClicksBlocked: 412,
      deadlineLabel: "Feb 28, 2027",
      status: "ACTIVE",
      notes: "High CTR on Tech & SaaS creator categories.",
      createdAt: "2026-12-18",
    },
    {
      id: "adc-demo-2",
      advertiserName: "Velvet Frame Media",
      title: "Winter Reels Showcase — Display Banner",
      format: "DISPLAY_BANNER",
      placement: "Bottom Featured Banner (1200×600)",
      targetUrl: "https://velvetframe.in",
      bannerImage: "/campaigns/filmmaker-reels.jpg",
      currency: "INR",
      budgetCents: 420000,
      spentCents: 265000,
      totalCredits: 2500,
      usedCredits: 1580,
      impressions: 61500,
      validClicks: 1580,
      invalidClicksBlocked: 196,
      deadlineLabel: "Mar 10, 2027",
      status: "ACTIVE",
      notes: "2:1 responsive creative performing strongly on mobile.",
      createdAt: "2026-12-20",
    },
    {
      id: "adc-demo-3",
      advertiserName: "Nike Running Lab",
      title: "Air Momentum Drop — Inline Feed Slot",
      format: "INLINE_FEED",
      placement: "Inline Feed (Every 10 Items)",
      targetUrl: "https://www.nike.com/running",
      bannerImage: "/campaigns/nike-air-run.jpg",
      currency: "USD",
      budgetCents: 5000,
      spentCents: 1950,
      totalCredits: 20000,
      usedCredits: 7800,
      impressions: 194000,
      validClicks: 7800,
      invalidClicksBlocked: 934,
      deadlineLabel: "Apr 15, 2027",
      status: "ACTIVE",
      notes: "Broad reach across fitness & lifestyle creators.",
      createdAt: "2026-12-22",
    },
    {
      id: "adc-demo-4",
      advertiserName: "FinFlow Pay",
      title: "Zero-Fee Payouts — Sponsored Arena",
      format: "SPONSORED_LEADERBOARD",
      placement: "Monthly Sponsored Leaderboard",
      targetUrl: "https://finflow.app",
      bannerImage: "/banners/novapulse-ai.webp",
      currency: "USD",
      budgetCents: 1000,
      spentCents: 1000,
      totalCredits: 2500,
      usedCredits: 2500,
      impressions: 43800,
      validClicks: 1290,
      invalidClicksBlocked: 164,
      deadlineLabel: "Dec 27, 2026",
      status: "EXHAUSTED",
      notes: "Completed cycle; ready to renew with Growth Boost.",
      createdAt: "2026-11-28",
    },
  ],
  advertiserCredits: 15620,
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
      services:
        Array.isArray(parsed.services) && parsed.services.length > 0
          ? parsed.services
          : INITIAL_ECOSYSTEM_STATE.services,
      orders:
        Array.isArray(parsed.orders) && parsed.orders.length > 0
          ? parsed.orders
          : INITIAL_ECOSYSTEM_STATE.orders,
      campaigns: (() => {
        const saved = Array.isArray(parsed.campaigns) ? parsed.campaigns : INITIAL_ECOSYSTEM_STATE.campaigns;
        const nikeSeed = INITIAL_ECOSYSTEM_STATE.campaigns.find((c) => c.id === "cmp-nike-1");
        if (nikeSeed && !saved.some((c) => c.id === "cmp-nike-1")) {
          return [nikeSeed, ...saved];
        }
        return saved;
      })(),
      brandDeals: Array.isArray(parsed.brandDeals) ? parsed.brandDeals : INITIAL_ECOSYSTEM_STATE.brandDeals,
      brandPlatformFeePct:
        typeof parsed.brandPlatformFeePct === "number" ? parsed.brandPlatformFeePct : 10,
      agencyRoster:
        Array.isArray(parsed.agencyRoster) && parsed.agencyRoster.length > 0
          ? parsed.agencyRoster
          : INITIAL_ECOSYSTEM_STATE.agencyRoster,
      agencyProfiles:
        Array.isArray(parsed.agencyProfiles) && parsed.agencyProfiles.length > 0
          ? parsed.agencyProfiles
          : INITIAL_ECOSYSTEM_STATE.agencyProfiles,
      agencyInquiries:
        Array.isArray(parsed.agencyInquiries) && parsed.agencyInquiries.length > 0
          ? parsed.agencyInquiries
          : INITIAL_ECOSYSTEM_STATE.agencyInquiries,
      agencyDeals:
        Array.isArray(parsed.agencyDeals) && parsed.agencyDeals.length > 0
          ? parsed.agencyDeals
          : INITIAL_ECOSYSTEM_STATE.agencyDeals,
      adCampaigns:
        Array.isArray(parsed.adCampaigns) && parsed.adCampaigns.length > 0
          ? parsed.adCampaigns
          : INITIAL_ECOSYSTEM_STATE.adCampaigns,
      advertiserCredits:
        typeof parsed.advertiserCredits === "number"
          ? parsed.advertiserCredits
          : INITIAL_ECOSYSTEM_STATE.advertiserCredits,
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
    }) => {
      const pct = Math.max(0, Math.min(50, Math.round(input.agencyCommissionPct)));
      const agencyShareCents = Math.round((input.grossBudgetCents * pct) / 100);
      const creatorPoolCents = Math.max(0, input.grossBudgetCents - agencyShareCents);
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
        deadlineLabel: input.deadlineLabel,
        deliverables: input.deliverables,
        notes: input.notes,
        status: input.status ?? "PROPOSAL",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({ ...prev, agencyDeals: [deal, ...(prev.agencyDeals ?? [])] }));
      return deal;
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
