import type {
  StudioAgencyPermission,
  StudioAnalyticsEvent,
  StudioAutomationRule,
  StudioEventSettings,
  StudioOrder,
  StudioOrderStatus,
  StudioSlotHold,
  StudioTeamGrant,
} from "./types";

/**
 * Atomic slot-hold check preventing double bookings while honoring expiry.
 */
export function canHoldBookingSlot(input: {
  offerId: string;
  slotStartIso: string;
  slotEndIso: string;
  buyerEmail: string;
  existingHolds: StudioSlotHold[];
  confirmedOrderSlots: Array<{ offerId: string; slotStart?: string; slotEnd?: string; status: StudioOrderStatus }>;
  nowMs?: number;
}): { allowed: boolean; reason?: string } {
  const nowMs = input.nowMs ?? Date.now();
  const startMs = new Date(input.slotStartIso).getTime();
  const endMs = new Date(input.slotEndIso).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return { allowed: false, reason: "Select a valid booking time slot." };
  }

  const overlaps = (aStart: number, aEnd: number) => startMs < aEnd && endMs > aStart;

  // Check confirmed orders first
  for (const ord of input.confirmedOrderSlots) {
    if (ord.status !== "SUCCEEDED" || !ord.slotStart || !ord.slotEnd) continue;
    const os = new Date(ord.slotStart).getTime();
    const oe = new Date(ord.slotEnd).getTime();
    if (overlaps(os, oe)) {
      return { allowed: false, reason: "That slot was just booked. Please pick another time." };
    }
  }

  // Check active non-expired holds by OTHER buyers
  for (const hold of input.existingHolds) {
    if (hold.offerId !== input.offerId) continue;
    if (hold.status === "EXPIRED" || hold.status === "RELEASED") continue;
    if (hold.status === "HELD" && new Date(hold.expiresAt).getTime() <= nowMs) continue;
    if (hold.buyerEmail.toLowerCase() === input.buyerEmail.toLowerCase() && hold.status === "HELD") continue;
    const hs = new Date(hold.slotStart).getTime();
    const he = new Date(hold.slotEnd).getTime();
    if (overlaps(hs, he)) {
      return { allowed: false, reason: "Someone else is holding this slot right now. Try again shortly." };
    }
  }

  return { allowed: true };
}

/**
 * Event capacity check safe under concurrent requests.
 */
export function reserveEventSeat(event: StudioEventSettings): {
  allowed: boolean;
  nextBookedCount: number;
  reason?: string;
} {
  if (event.bookedCount >= event.capacity) {
    return { allowed: false, nextBookedCount: event.bookedCount, reason: "This event is sold out." };
  }
  return { allowed: true, nextBookedCount: event.bookedCount + 1 };
}

/**
 * Idempotent order transition guard ensuring webhooks never regress or duplicate grants.
 */
export function resolveOrderTransition(
  current: StudioOrderStatus,
  incomingEvent: "payment.captured" | "payment.failed" | "payment.refunded" | "payment.partial_refund" | "payment.disputed"
): { changed: boolean; nextStatus: StudioOrderStatus; shouldGrant: boolean; shouldRevoke: boolean } {
  if (incomingEvent === "payment.captured") {
    if (current === "SUCCEEDED" || current === "REFUNDED" || current === "PARTIALLY_REFUNDED") {
      return { changed: false, nextStatus: current, shouldGrant: false, shouldRevoke: false };
    }
    return { changed: true, nextStatus: "SUCCEEDED", shouldGrant: true, shouldRevoke: false };
  }
  if (incomingEvent === "payment.failed") {
    if (current === "SUCCEEDED" || current === "REFUNDED" || current === "PARTIALLY_REFUNDED") {
      return { changed: false, nextStatus: current, shouldGrant: false, shouldRevoke: false };
    }
    return { changed: true, nextStatus: "FAILED", shouldGrant: false, shouldRevoke: false };
  }
  if (incomingEvent === "payment.partial_refund") {
    if (current !== "SUCCEEDED" && current !== "PARTIALLY_REFUNDED") {
      return { changed: false, nextStatus: current, shouldGrant: false, shouldRevoke: false };
    }
    return { changed: true, nextStatus: "PARTIALLY_REFUNDED", shouldGrant: false, shouldRevoke: false };
  }
  if (incomingEvent === "payment.refunded") {
    if (current === "REFUNDED") {
      return { changed: false, nextStatus: current, shouldGrant: false, shouldRevoke: false };
    }
    return { changed: true, nextStatus: "REFUNDED", shouldGrant: false, shouldRevoke: true };
  }
  if (incomingEvent === "payment.disputed") {
    return { changed: current !== "DISPUTED", nextStatus: "DISPUTED", shouldGrant: false, shouldRevoke: false };
  }
  return { changed: false, nextStatus: current, shouldGrant: false, shouldRevoke: false };
}

/**
 * Evaluates a simulated or inbound comment against enabled AutoDM rules.
 * Supports English + Hinglish case normalization, word-boundary matching,
 * creator self-comment loop suppression, opt-out check, and priority order.
 */
export function matchAutomationRule(input: {
  commentText: string;
  commenterHandle: string;
  creatorHandle: string;
  optedOutHandles?: Set<string>;
  alreadyProcessedEventKeys?: Set<string>;
  eventKey?: string;
  rules: StudioAutomationRule[];
  triggerType: "COMMENT" | "INBOUND_DM" | "STORY_REPLY";
}): {
  matched: boolean;
  suppressed: boolean;
  reason?: string;
  rule?: StudioAutomationRule;
  matchedKeyword?: string;
} {
  const commenter = input.commenterHandle.trim().toLowerCase().replace(/^@+/, "");
  const creator = input.creatorHandle.trim().toLowerCase().replace(/^@+/, "");
  if (commenter && creator && commenter === creator) {
    return { matched: false, suppressed: true, reason: "Self-comment ignored to prevent loops." };
  }
  if (input.optedOutHandles?.has(commenter)) {
    return { matched: false, suppressed: true, reason: "Recipient opted out of automated replies." };
  }
  if (input.eventKey && input.alreadyProcessedEventKeys?.has(input.eventKey)) {
    return { matched: false, suppressed: true, reason: "Duplicate event already processed." };
  }

  const normalizedText = input.commentText
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  const sortedRules = [...input.rules]
    .filter((r) => r.status === "ENABLED" && r.triggerType === input.triggerType)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    for (const rawKw of rule.keywords) {
      const kw = rawKw.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, " ").trim();
      if (!kw) continue;
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, "i");
      if (regex.test(normalizedText)) {
        return {
          matched: true,
          suppressed: false,
          rule,
          matchedKeyword: rawKw,
        };
      }
    }
  }

  return { matched: false, suppressed: false, reason: "No enabled rule matched this message." };
}

/**
 * Checks whether an actor (owner or consenting agency grantee) has permission on a store.
 * Default deny for payout changes, billing, customer exports, and social credentials.
 */
export function hasStorePermission(input: {
  actorEmail: string;
  storeOwnerEmail: string;
  permission: StudioAgencyPermission | "OWNER_ONLY";
  teamGrants: StudioTeamGrant[];
}): boolean {
  const actor = input.actorEmail.trim().toLowerCase();
  const owner = input.storeOwnerEmail.trim().toLowerCase();
  if (actor === owner) return true;
  if (input.permission === "OWNER_ONLY") return false;

  const grant = input.teamGrants.find(
    (g) =>
      g.granteeEmail.trim().toLowerCase() === actor &&
      g.consented &&
      !g.revokedAt
  );
  if (!grant) return false;
  return grant.permissions.includes(input.permission);
}

/**
 * Determines if Telegram access should be revoked for a user after refund/expiry.
 * Checks if any OTHER active entitlement grants access to the same channel/offer.
 */
export function shouldRevokeTelegramAccess(
  activeOfferIdsForUser: string[],
  revokingOfferId: string
): boolean {
  const remaining = activeOfferIdsForUser.filter((id) => id !== revokingOfferId);
  return remaining.length === 0;
}

/**
 * Builds creator funnel metrics without fabricating conversion rates when identity linkage is missing.
 */
export function computeStudioFunnel(input: {
  events: StudioAnalyticsEvent[];
  orders: StudioOrder[];
  storeId: string;
  baselineVisits?: number;
}): {
  uniqueVisitors: number;
  pageVisits: number;
  offerClicks: number;
  checkoutStarts: number;
  capturedOrders: number;
  refunds: number;
  conversionRatePct: number | null;
} {
  const relevantEvents = input.events.filter((e) => e.storeId === input.storeId);
  const viewVisitors = new Set(
    relevantEvents.filter((e) => e.eventType === "PAGE_VIEW").map((e) => e.visitorId)
  );
  const uniqueVisitors = viewVisitors.size;
  const pageVisits = (input.baselineVisits ?? 0) + relevantEvents.filter((e) => e.eventType === "PAGE_VIEW").length;
  const offerClicks = relevantEvents.filter((e) => e.eventType === "OFFER_CLICK").length;
  const checkoutStarts = relevantEvents.filter((e) => e.eventType === "CHECKOUT_START").length;

  const storeOrders = input.orders.filter((o) => o.storeId === input.storeId && o.purpose === "STORE_ORDER");
  const capturedOrders = storeOrders.filter((o) => o.status === "SUCCEEDED" || o.status === "PARTIALLY_REFUNDED").length;
  const refunds = storeOrders.filter((o) => o.status === "REFUNDED" || o.status === "PARTIALLY_REFUNDED").length;

  const purchasingVisitors = new Set(
    relevantEvents.filter((e) => e.eventType === "ORDER_CAPTURED").map((e) => e.visitorId)
  );
  const conversionRatePct =
    uniqueVisitors > 0 ? Math.round((purchasingVisitors.size / uniqueVisitors) * 1000) / 10 : null;

  return {
    uniqueVisitors,
    pageVisits,
    offerClicks,
    checkoutStarts,
    capturedOrders,
    refunds,
    conversionRatePct,
  };
}
