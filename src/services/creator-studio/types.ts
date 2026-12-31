export type StudioTemplateId = "STOREFRONT" | "MINIMAL" | "BOLD";
export type StudioThemePalette = "ivory-orange" | "slate-blue" | "forest-cream" | "charcoal-amber";
export type StudioButtonShape = "rounded" | "pill" | "sharp";
export type StudioStoreStatus = "DRAFT" | "LIVE" | "UNPUBLISHED" | "SUSPENDED";
export type StudioPlanCode = "FREE" | "PRO" | "AGENCY";
export type StudioBillingInterval = "MONTHLY" | "ANNUAL";

export type StudioBlockType =
  | "PROFILE"
  | "OFFER"
  | "LINK"
  | "HEADLINE"
  | "TEXT"
  | "IMAGE"
  | "VIDEO"
  | "LEAD_FORM"
  | "NEWSLETTER"
  | "WORK_WITH_ME";

export type StudioOfferType =
  | "DIGITAL_DOWNLOAD"
  | "COURSE"
  | "BOOKING"
  | "EVENT"
  | "MEMBERSHIP"
  | "LEAD_MAGNET"
  | "TIP";

export type StudioOfferStatus =
  | "DRAFT"
  | "READY"
  | "LIVE"
  | "PAUSED"
  | "SOLD_OUT"
  | "ARCHIVED";

export type StudioOrderPurpose = "STORE_ORDER" | "STUDIO_SUBSCRIPTION";
export type StudioOrderStatus =
  | "CREATED"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "DISPUTED";

export type StudioCurrency = "INR" | "USD";

export type StudioAgencyPermission =
  | "EDIT_DRAFT"
  | "PUBLISH"
  | "MANAGE_OFFERS"
  | "VIEW_REPORTS";

export interface StudioFeatureFlags {
  pages: boolean;
  selling: boolean;
  providerSettlement: boolean;
  memberships: boolean;
  customDomains: boolean;
  socialAutomation: boolean;
  liveCheckoutEnabled: boolean;
}

export const DEFAULT_STUDIO_FEATURE_FLAGS: StudioFeatureFlags = {
  pages: true,
  selling: true, // Sandbox selling enabled; live gated by processor credentials
  providerSettlement: false,
  memberships: true,
  customDomains: false,
  socialAutomation: false, // Local simulator works in dev; real Meta sends disabled
  liveCheckoutEnabled: false,
};

export interface StudioSocialLinks {
  instagram?: string;
  youtube?: string;
  x?: string;
  email?: string;
  website?: string;
  linkedin?: string;
}

export interface StudioBlock {
  id: string;
  type: StudioBlockType;
  title: string;
  subtitle: string;
  offerId?: string;
  targetUrl?: string;
  thumbnailUrl?: string;
  displayOrder: number;
  isVisible: boolean;
  isFeatured?: boolean;
  scheduledAt?: string;
  focalPoint?: { x: number; y: number };
}

export interface StudioUploadedFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

export interface StudioCourseLesson {
  id: string;
  sectionTitle: string;
  title: string;
  description?: string;
  isSample: boolean;
  displayOrder: number;
  durationLabel?: string;
  liveUrl?: string;
  attachments?: StudioUploadedFile[];
  releaseAt?: string;
}

export interface StudioBookingSettings {
  durationMinutes: number;
  timezone: string;
  bufferMinutes: number;
  minNoticeHours: number;
  cancelCutoffHours: number;
  availableDays: number[]; // 0=Sun..6=Sat
  startHour: number;
  endHour: number;
  meetingUrl?: string;
}

export interface StudioEventSettings {
  startsAt: string;
  endsAt: string;
  timezone: string;
  capacity: number;
  bookedCount: number;
  meetingUrl?: string;
  replayUrl?: string;
  recurringLabel?: string;
}

export interface StudioMembershipSettings {
  billingLabel: string;
  durationDays: number;
  telegramEnabled: boolean;
  telegramChannelLabel?: string;
  webContentSummary?: string;
}

export type StudioPaymentMode = "DEGEPE_CHECKOUT" | "PAYMENT_LINK" | "BOTH";

export interface StudioAutomationConfig {
  autoApproveOffers: boolean;
  autoFulfillDownloads: boolean;
  autoQueueReceiptEmails: boolean;
  autoCaptureLeads: boolean;
  autoRunAutoDmMatcher: boolean;
  autoAcceptPaymentLinks: boolean;
  defaultUpiId?: string;
  defaultPaymentLinkUrl?: string;
  lastAutomationRunAt?: string;
}

export const DEFAULT_STUDIO_AUTOMATION_CONFIG: StudioAutomationConfig = {
  autoApproveOffers: true,
  autoFulfillDownloads: true,
  autoQueueReceiptEmails: true,
  autoCaptureLeads: true,
  autoRunAutoDmMatcher: true,
  autoAcceptPaymentLinks: true,
};

export interface StudioOfferFaq {
  id: string;
  question: string;
  answer: string;
}

export interface StudioOfferTestimonial {
  id: string;
  author: string;
  role?: string;
  quote: string;
  rating?: number;
}

export interface StudioOfferAboutMe {
  enabled: boolean;
  heading?: string;
  bio?: string;
  imageUrl?: string;
}

export interface StudioOffer {
  id: string;
  storeId: string;
  slug: string;
  type: StudioOfferType;
  title: string;
  subtitle: string;
  description: string;
  coverUrl?: string;
  galleryUrls?: string[];
  uploadedFiles?: StudioUploadedFile[];
  faqs?: StudioOfferFaq[];
  testimonials?: StudioOfferTestimonial[];
  aboutMe?: StudioOfferAboutMe;
  showcaseProductIds?: string[];
  currency: StudioCurrency;
  priceMinor: number; // integer paise (INR) or cents (USD)
  compareAtPriceMinor?: number; // optional MRP / strike-through price
  priceVersion: number;
  status: StudioOfferStatus;
  sku?: string;
  tags?: string[];
  highlights?: string[];
  maxSales?: number | null;
  licenseType?: string;
  allowCoupons?: boolean;
  isFeatured?: boolean;
  supportEmail?: string;
  seoTitle?: string;
  paymentMode?: StudioPaymentMode;
  paymentLinkUrl?: string; // Razorpay/Stripe/PayPal.me/UPI payment link pasted by creator
  paymentLinkLabel?: string;
  deliveryUrl?: string; // External file/course/Zoom link delivered after checkout
  fulfillmentNote: string;
  accessDuration: string;
  refundPolicy: string;
  ctaLabel?: string;
  addOnOfferId?: string;
  privateAssetName?: string;
  privateAssetSizeLabel?: string;
  lessons?: StudioCourseLesson[];
  booking?: StudioBookingSettings;
  event?: StudioEventSettings;
  membership?: StudioMembershipSettings;
  salesCount: number;
  adminApproved?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudioCoupon {
  id: string;
  storeId: string;
  code: string;
  description?: string;
  discountType: "PERCENT" | "FIXED_MINOR";
  discountValue: number;
  maxRedemptions: number | null;
  perCustomerLimit: number;
  redeemedCount: number;
  expiresAt?: string;
  isActive: boolean;
  /** Applicable scopes: "ALL" | "BIO" | "CPC" | "PROMOTION" | "BRAND" | "AGENCY" | "ADVERTISER" | "STORE" */
  applicableCategories?: string[];
  /** Optional specific unified plan IDs; empty/omitted means all plans in selected categories */
  applicablePlanIds?: string[];
  updatedAt?: string;
}

export interface StudioPageRevision {
  id: string;
  revisionNumber: number;
  createdAt: string;
  publishedAt?: string;
  publishedBy?: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  displayName: string;
  bio: string;
  avatarUrl?: string;
  coverUrl?: string;
  template: StudioTemplateId;
  themePalette: StudioThemePalette;
  themeMode: "light" | "dark";
  buttonShape: StudioButtonShape;
  hideBranding: boolean;
  socialLinks: StudioSocialLinks;
  blocks: StudioBlock[];
}

export interface StudioCustomDomain {
  id: string;
  domain: string;
  verificationToken: string;
  verificationState: "PENDING_DNS" | "VERIFIED" | "ACTIVE" | "FAILED" | "DETACHED";
  tlsStatus: "UNPROVISIONED" | "PENDING" | "ACTIVE" | "EXPIRED";
  createdAt: string;
}

export interface StudioStore {
  id: string;
  ownerEmail: string;
  handle: string;
  aliases: string[];
  displayName: string;
  bio: string;
  avatarUrl?: string;
  coverUrl?: string;
  template: StudioTemplateId;
  themePalette: StudioThemePalette;
  themeMode: "light" | "dark";
  buttonShape: StudioButtonShape;
  hideBranding: boolean;
  isVerified: boolean;
  status: StudioStoreStatus;
  currency: StudioCurrency;
  payoutConnected: boolean;
  payoutStatusLabel: string;
  socialLinks: StudioSocialLinks;
  blocks: StudioBlock[];
  publishedSnapshot?: StudioPageRevision;
  revisions: StudioPageRevision[];
  draftVersion: number;
  publishedVersion: number;
  hasUnpublishedChanges: boolean;
  lifetimeVisits: number;
  customDomains: StudioCustomDomain[];
  onboardingCompleted: boolean;
  isDevFixture?: boolean;
  legacyBioUsername?: string;
  /** When false, /bio/[handle] shows only Bio & Links (with link to /store/[handle]) */
  showStoreTabOnBio?: boolean;
  /** Optional custom headline displayed on the dedicated /store/[handle] page */
  storeHeadline?: string;
  updatedAt: string;
  createdAt: string;
}

export interface StudioOrderItem {
  offerId: string;
  slug: string;
  title: string;
  type: StudioOfferType;
  priceMinor: number;
  priceVersion: number;
  isAddOn: boolean;
}

export interface StudioOrder {
  id: string;
  orderNumber: string;
  storeId: string;
  sellerHandle: string;
  purpose: StudioOrderPurpose;
  idempotencyKey: string;
  buyerEmail: string;
  buyerName: string;
  currency: StudioCurrency;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  feeBasisMinor: number;
  platformFeeBps: number;
  platformFeeMinor: number;
  providerFeeMinor: number;
  sellerNetMinor: number;
  totalPayableMinor: number;
  couponCode?: string;
  planCodeSnapshot: StudioPlanCode;
  planVersionSnapshot: number;
  status: StudioOrderStatus;
  attributionSource: string;
  items: StudioOrderItem[];
  slotStart?: string;
  slotEnd?: string;
  buyerTimezone?: string;
  marketingOptIn: boolean;
  paidAt?: string;
  createdAt: string;
}

export interface StudioEntitlement {
  id: string;
  orderId: string;
  storeId: string;
  offerId: string;
  offerTitle: string;
  offerType: StudioOfferType;
  sellerHandle: string;
  sellerName: string;
  buyerEmail: string;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  downloadCount: number;
  completedLessonIds: string[];
  bookingSlot?: { start: string; end: string; timezone: string; meetingUrl?: string };
  telegramBoundUserId?: string;
  grantedAt: string;
  expiresAt?: string;
  revokedAt?: string;
}

export interface StudioLedgerEntry {
  id: string;
  orderId: string;
  storeId: string;
  entryType: "GROSS_CREDIT" | "PLATFORM_FEE" | "PROVIDER_FEE" | "SELLER_NET" | "REFUND_DEBIT" | "FEE_REVERSAL";
  amountMinor: number;
  currency: StudioCurrency;
  description: string;
  createdAt: string;
}

export interface StudioSlotHold {
  id: string;
  offerId: string;
  slotStart: string;
  slotEnd: string;
  buyerEmail: string;
  status: "HELD" | "CONFIRMED" | "EXPIRED" | "RELEASED";
  expiresAt: string;
}

export interface StudioContact {
  id: string;
  storeId: string;
  email: string;
  name: string;
  source: "BUYER" | "LEAD_MAGNET" | "NEWSLETTER" | "AUTO_DM" | "MANUAL";
  tags: string[];
  totalSpentMinor: number;
  ordersCount: number;
  marketingConsent: boolean;
  consentEvidence?: string;
  unsubscribed: boolean;
  createdAt: string;
}

export interface StudioAutomationRule {
  id: string;
  storeId: string;
  name: string;
  triggerType: "COMMENT" | "INBOUND_DM" | "STORY_REPLY";
  postLabel: string;
  keywords: string[];
  replyMessage: string;
  offerId?: string;
  priority: number;
  status: "DRAFT" | "ENABLED" | "PAUSED";
  stats: {
    triggered: number;
    sent: number;
    clicked: number;
    failed: number;
    suppressed: number;
    attributedOrders: number;
  };
  createdAt: string;
}

export interface StudioTeamGrant {
  id: string;
  storeId: string;
  granteeEmail: string;
  granteeName: string;
  permissions: StudioAgencyPermission[];
  consented: boolean;
  revokedAt?: string;
  createdAt: string;
}

export interface StudioSubscription {
  ownerEmail: string;
  planCode: StudioPlanCode;
  planVersion: number;
  interval: StudioBillingInterval;
  status: "ACTIVE" | "PAST_DUE" | "GRACE_PERIOD" | "CANCELLED";
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  coveredStoreIds: string[];
}

export interface StudioAuditEvent {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  createdAt: string;
}

export interface StudioAnalyticsEvent {
  id: string;
  storeId: string;
  eventType: "PAGE_VIEW" | "OFFER_CLICK" | "CHECKOUT_START" | "ORDER_CAPTURED" | "REFUND";
  offerId?: string;
  visitorId: string;
  source: string;
  createdAt: string;
}

export interface StudioOutboxJob {
  id: string;
  jobType: "GRANT_ENTITLEMENT" | "SEND_RECEIPT_EMAIL" | "SETTLEMENT_TRANSFER" | "TELEGRAM_SYNC";
  businessKey: string;
  orderId: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "DEAD_LETTER";
  attempts: number;
  lastError?: string;
  createdAt: string;
}

export interface StudioPlanVersionDef {
  code: StudioPlanCode;
  version: number;
  name: string;
  currency: "INR";
  priceMonthlyMinor: number; // paise
  priceAnnualMinor: number; // paise
  platformFeeBps: number; // 500 = 5%, 200 = 2%, 100 = 1%
  maxPublishedOffers: number | null; // null = unlimited (with safety cap)
  maxManagedCreators: number;
  tagline: string;
  features: string[];
  allowsBrandingRemoval: boolean;
  allowsPremiumThemes: boolean;
  allowsCustomDomain: boolean;
  allowsAutomation: boolean;
  isActive: boolean;
}

import type {
  ReferralCampaign,
  ReferralEvent,
  ReferralPayoutRequest,
  ReferralProgramSettings,
} from "./referrals";

export interface StudioReferralRecord {
  id: string;
  referrerHandle: string;
  referredEmail: string;
  referredName: string;
  status: "JOINED" | "UPGRADED" | "PAID";
  commissionMinor: number;
  createdAt: string;
}

export interface StudioState {
  schemaVersion: number;
  flags: StudioFeatureFlags;
  automationConfig?: StudioAutomationConfig;
  referralSettings?: ReferralProgramSettings;
  referralCampaigns?: ReferralCampaign[];
  referralEvents?: ReferralEvent[];
  referralPayouts?: ReferralPayoutRequest[];
  planVersions: StudioPlanVersionDef[];
  stores: Record<string, StudioStore>; // keyed by store.id
  offers: StudioOffer[];
  coupons: StudioCoupon[];
  orders: StudioOrder[];
  entitlements: StudioEntitlement[];
  ledgerEntries: StudioLedgerEntry[];
  slotHolds: StudioSlotHold[];
  contacts: StudioContact[];
  automations: StudioAutomationRule[];
  teamGrants: StudioTeamGrant[];
  subscriptions: Record<string, StudioSubscription>; // keyed by lower(ownerEmail)
  analyticsEvents: StudioAnalyticsEvent[];
  outboxJobs: StudioOutboxJob[];
  auditEvents: StudioAuditEvent[];
  referrals?: StudioReferralRecord[];
}
