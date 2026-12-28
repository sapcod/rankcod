"use client";

import { useState, useEffect, useCallback } from "react";
import { scheduleDbSync } from "@/lib/db-sync";
import {
  INITIAL_DEMO_STATE,
  EXCHANGE_RATES,
  type DemoAppState,
  type DemoAdBanner,
  type DemoListing,
  type DemoTransaction,
  type ArenaKey,
  type PaymentGateway,
  type TxStatus,
} from "@/data/demo-data";

const STORAGE_KEY = "crestrank_demo_state_v5";

let lastInMemoryDemoState: DemoAppState | null = null;
let localStorageQuotaFailed = false;

function normalizeListing(raw: DemoListing & { bids: Partial<Record<ArenaKey | "YEARLY" | "HALF_YEARLY" | "ALL_TIME", number>> }): DemoListing {
  const quarterly = Math.max(
    raw.bids?.QUARTERLY ?? 0,
    raw.bids?.HALF_YEARLY ?? 0,
    raw.bids?.YEARLY ?? 0,
    raw.bids?.ALL_TIME ?? 0
  );
  const monthly = raw.bids?.MONTHLY ?? 0;
  const weekly = raw.bids?.WEEKLY ?? 0;
  const daily = raw.bids?.DAILY ?? 0;
  const now = Date.now();
  const hasBid = quarterly > 0 || monthly > 0 || weekly > 0 || daily > 0;
  let sponsoredExpiresAt = raw.sponsoredExpiresAt;
  let sponsoredTier: DemoListing["sponsoredTier"] = hasBid ? "QUARTERLY" : raw.sponsoredTier;
  let sponsoredStartedAt = raw.sponsoredStartedAt;
  if (hasBid && !sponsoredExpiresAt) {
    const startMs = Date.parse(raw.firstPaidAt || raw.createdAt) || now;
    sponsoredStartedAt = new Date(startMs).toISOString();
    sponsoredTier = "QUARTERLY";
    sponsoredExpiresAt = new Date(startMs + 90 * 24 * 60 * 60 * 1000).toISOString();
  }
  const expired = sponsoredExpiresAt ? Date.parse(sponsoredExpiresAt) <= now : false;
  const listingMode: DemoListing["listingMode"] =
    raw.listingMode === "FREE_ONLY" || (hasBid && expired)
      ? "FREE_ONLY"
      : hasBid
        ? "SPONSORED"
        : "FREE_ONLY";
  const autoShiftedToFreeAt =
    raw.autoShiftedToFreeAt ?? (hasBid && expired ? new Date(now).toISOString() : undefined);

  return {
    ...raw,
    bids: {
      QUARTERLY: quarterly,
      MONTHLY: monthly,
      WEEKLY: weekly,
      DAILY: daily,
    },
    sponsoredTier,
    sponsoredStartedAt,
    sponsoredExpiresAt,
    listingMode,
    autoShiftedToFreeAt,
  };
}

function normalizeArenaKey(arena: ArenaKey | "YEARLY" | "HALF_YEARLY" | "ALL_TIME" | string): ArenaKey {
  if (arena === "ALL_TIME" || arena === "YEARLY" || arena === "HALF_YEARLY") return "QUARTERLY";
  if (arena === "DAILY" || arena === "WEEKLY" || arena === "MONTHLY" || arena === "QUARTERLY") {
    return arena;
  }
  return "QUARTERLY";
}

function loadState(): DemoAppState {
  if (typeof window === "undefined") return INITIAL_DEMO_STATE;
  if (localStorageQuotaFailed && lastInMemoryDemoState) return lastInMemoryDemoState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_STATE;
    const parsed = JSON.parse(raw) as Partial<DemoAppState>;
    const savedGateways = parsed.gateways ?? [];
    const mergedGateways = [
      ...savedGateways,
      ...INITIAL_DEMO_STATE.gateways.filter((dg) => !savedGateways.some((sg) => sg.id === dg.id)),
    ];
    const migratedListings = (parsed.listings ?? INITIAL_DEMO_STATE.listings).map((l) =>
      normalizeListing(l as DemoListing & { bids: Partial<Record<ArenaKey | "ALL_TIME", number>> })
    );
    const migratedTxs = (parsed.transactions ?? INITIAL_DEMO_STATE.transactions).map((t) => ({
      ...t,
      arena: normalizeArenaKey(t.arena),
    }));
    const migratedActivities = (parsed.activities ?? INITIAL_DEMO_STATE.activities).map((a) => ({
      ...a,
      arena: normalizeArenaKey(a.arena),
    }));
    return {
      ...INITIAL_DEMO_STATE,
      ...parsed,
      listings: migratedListings,
      ads: parsed.ads ?? INITIAL_DEMO_STATE.ads,
      transactions: migratedTxs,
      gateways: mergedGateways,
      auditLogs: parsed.auditLogs ?? INITIAL_DEMO_STATE.auditLogs,
      activities: migratedActivities,
      requirePaymentApproval:
        typeof parsed.requirePaymentApproval === "boolean"
          ? parsed.requirePaymentApproval
          : true,
    };
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

function persistState(state: DemoAppState) {
  lastInMemoryDemoState = state;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorageQuotaFailed = false;
  } catch {
    localStorageQuotaFailed = true;
    console.warn("localStorage quota reached; state kept in memory and still syncing to MySQL.");
  }
  window.dispatchEvent(new CustomEvent("crestrank-state-updated"));
  scheduleDbSync(STORAGE_KEY, state);
}

export function useDemoStore() {
  const [state, setState] = useState<DemoAppState>(INITIAL_DEMO_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
    const onSync = () => setState(loadState());
    const onVisible = () => {
      if (document.visibilityState === "visible") onSync();
    };
    window.addEventListener("crestrank-state-updated", onSync);
    window.addEventListener("storage", onSync);
    window.addEventListener("focus", onSync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("crestrank-state-updated", onSync);
      window.removeEventListener("storage", onSync);
      window.removeEventListener("focus", onSync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const update = useCallback((updater: (prev: DemoAppState) => DemoAppState) => {
    const latest = loadState();
    const next = updater(latest);
    persistState(next);
    setState(next);
  }, []);

  const addListing = useCallback(
    (input: {
      displayName: string;
      title: string;
      description: string;
      platform: string;
      handle: string;
      category: string;
      categorySlug: string;
      countryCode: string;
      publicUrl: string;
      autoApprove?: boolean;
      ownerEmail?: string;
    }) => {
      const id = `lst-${Date.now()}`;
      const resolvedOwner = input.ownerEmail || state.currentUserEmail || "creator@degepe.com";
      const initials = input.displayName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      const palettes = [
        "from-blue-600 to-indigo-600",
        "from-emerald-500 to-teal-600",
        "from-violet-600 to-purple-600",
        "from-rose-500 to-orange-500",
        "from-cyan-500 to-blue-600",
      ];
      const newListing: DemoListing = {
        id,
        slug: `${input.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36).slice(-3)}`,
        ownerEmail: resolvedOwner,
        displayName: input.displayName,
        title: input.title,
        description: input.description,
        platform: input.platform,
        platformSlug: input.platform.toLowerCase().replace(/\s+/g, "-"),
        handle: input.handle,
        category: input.category,
        categorySlug: input.categorySlug,
        countryCode: input.countryCode.toUpperCase() || "US",
        publicUrl: input.publicUrl,
        accentColor: palettes[Math.floor(Math.random() * palettes.length)],
        initials: initials || "CR",
        isVerified: false,
        status: input.autoApprove ? "APPROVED" : "PENDING_REVIEW",
        outboundClicks: 0,
        bids: { QUARTERLY: 0, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
        listingMode: "FREE_ONLY",
        firstPaidAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      update((prev) => ({
        ...prev,
        listings: [newListing, ...prev.listings],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: prev.currentUserEmail,
            action: "LISTING_SUBMITTED",
            target: newListing.displayName,
            details: `Added ${newListing.platform} account (${newListing.handle}).`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));
      return newListing;
    },
    [state.currentUserEmail, update]
  );

  const setListingStatus = useCallback(
    (listingId: string, status: DemoListing["status"], reason?: string) => {
      update((prev) => {
        const target = prev.listings.find((l) => l.id === listingId);
        return {
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId
              ? { ...l, status, rejectionReason: reason ?? l.rejectionReason }
              : l
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: `LISTING_${status}`,
              target: target?.displayName ?? listingId,
              details: reason || `Status updated to ${status}.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const toggleListingVerified = useCallback(
    (listingId: string) => {
      update((prev) => ({
        ...prev,
        listings: prev.listings.map((l) =>
          l.id === listingId ? { ...l, isVerified: !l.isVerified } : l
        ),
      }));
    },
    [update]
  );

  const updateAdBanner = useCallback(
    (adId: string, patch: Partial<DemoAdBanner>) => {
      update((prev) => {
        const target = prev.ads.find((a) => a.id === adId);
        return {
          ...prev,
          ads: prev.ads.map((a) => (a.id === adId ? { ...a, ...patch } : a)),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: "AD_BANNER_UPDATED",
              target: `${target?.placement ?? "AD"} #${target?.slotIndex ?? ""}`,
              details: `Updated ad "${patch.title ?? target?.title}".`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const setPlacementAdsActive = useCallback(
    (placement: DemoAdBanner["placement"], isActive: boolean) => {
      update((prev) => {
        const affected = prev.ads.filter((a) => a.placement === placement).length;
        return {
          ...prev,
          ads: prev.ads.map((a) =>
            a.placement === placement ? { ...a, isActive } : a
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: isActive ? "AD_PLACEMENT_ACTIVATED" : "AD_PLACEMENT_PAUSED",
              target: placement,
              details: `${isActive ? "Activated" : "Paused"} all ${affected} slot(s) in ${placement}.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const toggleGateway = useCallback(
    (
      gatewayId: PaymentGateway,
      patch: {
        enabled?: boolean;
        mode?: "SANDBOX" | "LIVE";
        publishableKey?: string;
        secretKey?: string;
        webhookSecret?: string;
        merchantEmail?: string;
        webhookStatus?: "CONNECTED" | "PENDING";
      }
    ) => {
      const safeKeys = Object.keys(patch).join(", ");
      update((prev) => ({
        ...prev,
        gateways: prev.gateways.map((g) => (g.id === gatewayId ? { ...g, ...patch } : g)),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "admin@degepe.com",
            action: "GATEWAY_UPDATED",
            target: gatewayId,
            details: `Updated ${gatewayId} fields (${safeKeys}). Secrets redacted from audit log.`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));
    },
    [update]
  );

  const refundTransaction = useCallback(
    (txId: string) => {
      update((prev) => {
        const tx = prev.transactions.find((t) => t.id === txId);
        if (!tx || tx.status === "REFUNDED") return prev;
        return {
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === txId ? { ...t, status: "REFUNDED", note: "Refunded by admin" } : t
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: "PAYMENT_REFUNDED",
              target: tx.invoiceNumber,
              details: `Refunded $${(tx.amountUsdCents / 100).toFixed(2)} USD via ${tx.gateway}.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const setRequirePaymentApproval = useCallback(
    (enabled: boolean) => {
      update((prev) => ({
        ...prev,
        requirePaymentApproval: enabled,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "admin@degepe.com",
            action: enabled ? "PAYMENT_APPROVAL_ENABLED" : "PAYMENT_APPROVAL_DISABLED",
            target: "Payment Settings",
            details: enabled
              ? "Admin payment approval is now REQUIRED before bids go live."
              : "Admin payment approval turned OFF (auto-confirm mode).",
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));
    },
    [update]
  );

  const approvePendingTransaction = useCallback(
    (txId: string, actorEmail = "admin@degepe.com"): DemoTransaction | null => {
      let approvedTx: DemoTransaction | null = null;
      update((prev) => {
        const tx = prev.transactions.find((t) => t.id === txId || t.invoiceNumber === txId);
        if (!tx || tx.status !== "PENDING") return prev;

        const now = new Date().toISOString();
        const updatedTx: DemoTransaction = {
          ...tx,
          status: "SUCCEEDED",
          reviewedBy: actorEmail,
          reviewedAt: now,
          note: tx.note ? `${tx.note} · Approved by admin` : "Approved by admin",
        };
        approvedTx = updatedTx;

        const txTier = "QUARTERLY" as const;
        const txDays = tx.durationDays ?? 90;
        const expiresIso = new Date(Date.now() + txDays * 24 * 60 * 60 * 1000).toISOString();

        const updatedListings = prev.listings.map((l) =>
          l.id === tx.listingId
            ? {
                ...l,
                status: "ACTIVE" as const,
                listingMode: "SPONSORED" as const,
                sponsoredTier: txTier,
                sponsoredStartedAt: now,
                sponsoredExpiresAt: expiresIso,
                autoShiftedToFreeAt: undefined,
                bids: {
                  ...l.bids,
                  [tx.arena]: Math.max(l.bids[tx.arena] ?? 0, tx.newBidCents),
                },
              }
            : l
        );

        const rankedForArena = [...updatedListings]
          .filter((l) => l.bids[tx.arena] > 0)
          .sort((a, b) => b.bids[tx.arena] - a.bids[tx.arena]);
        const newRank = rankedForArena.findIndex((l) => l.id === tx.listingId) + 1;

        return {
          ...prev,
          listings: updatedListings,
          transactions: prev.transactions.map((t) => (t.id === tx.id ? updatedTx : t)),
          activities: [
            {
              id: `act-${Date.now()}`,
              label: tx.listingName,
              arena: tx.arena,
              amountCents: tx.newBidCents,
              rank: Math.max(1, newRank),
              timeAgo: "just now",
              gateway: tx.gateway,
            },
            ...prev.activities.slice(0, 14),
          ],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: actorEmail,
              action: "PAYMENT_APPROVED",
              target: tx.invoiceNumber,
              details: `Approved $${(tx.amountUsdCents / 100).toFixed(2)} USD for ${tx.listingName} (${tx.arena}). Bid activated at $${(tx.newBidCents / 100).toFixed(2)}.`,
              createdAt: now,
            },
            ...prev.auditLogs,
          ],
        };
      });
      return approvedTx;
    },
    [update]
  );

  const rejectPendingTransaction = useCallback(
    (txId: string, reason = "Payment could not be verified.", actorEmail = "admin@degepe.com"): DemoTransaction | null => {
      let rejectedTx: DemoTransaction | null = null;
      update((prev) => {
        const tx = prev.transactions.find((t) => t.id === txId || t.invoiceNumber === txId);
        if (!tx || tx.status !== "PENDING") return prev;

        const now = new Date().toISOString();
        const updatedTx: DemoTransaction = {
          ...tx,
          status: "FAILED",
          rejectionReason: reason,
          reviewedBy: actorEmail,
          reviewedAt: now,
          note: `Rejected: ${reason}`,
        };
        rejectedTx = updatedTx;

        return {
          ...prev,
          transactions: prev.transactions.map((t) => (t.id === tx.id ? updatedTx : t)),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: actorEmail,
              action: "PAYMENT_REJECTED",
              target: tx.invoiceNumber,
              details: `Rejected payment for ${tx.listingName}. Reason: ${reason}`,
              createdAt: now,
            },
            ...prev.auditLogs,
          ],
        };
      });
      return rejectedTx;
    },
    [update]
  );

  const completeBidCheckout = useCallback(
    (input: {
      listingId: string;
      arena: ArenaKey;
      newBidUsdCents: number;
      gateway: PaymentGateway;
      currency: string;
      sponsorshipTier?: "QUARTERLY";
      userEmail?: string;
      paymentRef?: string;
      payerName?: string;
      discountUsdCents?: number;
      taxUsdCents?: number;
      exchangeRateOverride?: number;
      invoiceNumberOverride?: string;
      forceConfirmed?: boolean;
    }): DemoTransaction | null => {
      let createdTx: DemoTransaction | null = null;
      update((prev) => {
        const listing = prev.listings.find((l) => l.id === input.listingId);
        if (!listing) return prev;
        const requireApproval = input.forceConfirmed
          ? false
          : prev.requirePaymentApproval !== false;
        const tier = "QUARTERLY" as const;
        const minEntryCents = 100;
        const durationDays = 90;
        const previousBidCents = listing.bids[input.arena] ?? 0;
        const deltaCents = Math.max(minEntryCents, input.newBidUsdCents - previousBidCents);
        const appliedNewBid = previousBidCents + deltaCents;
        const netDeltaCents = Math.max(0, deltaCents - (input.discountUsdCents ?? 0));
        const rate = input.exchangeRateOverride && input.exchangeRateOverride > 0
          ? input.exchangeRateOverride
          : EXCHANGE_RATES[input.currency] ?? 1;
        const feeUsdCents =
          netDeltaCents <= 0
            ? 0
            : input.gateway === "RAZORPAY"
              ? Math.round(netDeltaCents * 0.0236)
              : input.gateway === "CASHFREE"
                ? Math.round(netDeltaCents * 0.023)
                : input.gateway === "STRIPE"
                  ? Math.round(netDeltaCents * 0.029 + 30)
                  : input.gateway === "SKRILL"
                    ? Math.round(netDeltaCents * 0.0299 + 25)
                    : Math.round(netDeltaCents * 0.0349 + 49);
        const taxUsdCents = Math.max(0, input.taxUsdCents ?? 0);
        const totalUsd = netDeltaCents + feeUsdCents + taxUsdCents;
        const checkoutAmountMinor =
          input.currency === "USD" ? totalUsd : Math.ceil(totalUsd * rate);
        const invoiceNumber =
          input.invoiceNumberOverride?.trim() || `DG-2026-${1006 + prev.transactions.length}`;
        const actorEmail = input.userEmail?.trim() || prev.currentUserEmail || "support@degepe.com";
        const nowIso = new Date().toISOString();
        const expiresIso = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

        const tx: DemoTransaction = {
          id: `tx-${Date.now()}`,
          invoiceNumber,
          userEmail: actorEmail,
          listingId: listing.id,
          listingName: listing.displayName,
          platform: listing.platform,
          arena: input.arena,
          gateway: input.gateway,
          status: requireApproval ? "PENDING" : "SUCCEEDED",
          sponsorshipTier: tier,
          durationDays,
          previousBidCents,
          newBidCents: appliedNewBid,
          amountUsdCents: netDeltaCents,
          checkoutCurrency: input.currency,
          checkoutAmountMinor,
          exchangeRate: rate.toFixed(4),
          feeUsdCents,
          taxUsdCents,
          paymentRef: input.paymentRef?.trim() || undefined,
          payerName: input.payerName?.trim() || undefined,
          note: requireApproval
            ? `3-Month ($1+) sponsored plan · Awaiting admin approval${input.paymentRef ? ` · Ref: ${input.paymentRef.trim()}` : ""}`
            : `Confirmed via ${input.gateway} · 3-Month sponsored${input.paymentRef ? ` · Ref: ${input.paymentRef.trim()}` : ""}`,
          createdAt: nowIso,
        };
        createdTx = tx;

        if (requireApproval) {
          return {
            ...prev,
            transactions: [tx, ...prev.transactions],
            auditLogs: [
              {
                id: `aud-${Date.now()}`,
                actor: actorEmail,
                action: `BID_PENDING_APPROVAL_${input.gateway}`,
                target: invoiceNumber,
                details: `${listing.displayName} submitted $${(appliedNewBid / 100).toFixed(2)} in ${input.arena} (3 Months) — pending admin approval.`,
                createdAt: nowIso,
              },
              ...prev.auditLogs,
            ],
          };
        }

        const updatedListings = prev.listings.map((l) =>
          l.id === listing.id
            ? {
                ...l,
                status: "ACTIVE" as const,
                listingMode: "SPONSORED" as const,
                sponsoredTier: tier,
                sponsoredStartedAt: nowIso,
                sponsoredExpiresAt: expiresIso,
                autoShiftedToFreeAt: undefined,
                bids: { ...l.bids, [input.arena]: appliedNewBid },
              }
            : l
        );

        const rankedForArena = [...updatedListings]
          .filter((l) => l.bids[input.arena] > 0)
          .sort((a, b) => b.bids[input.arena] - a.bids[input.arena]);
        const newRank = rankedForArena.findIndex((l) => l.id === listing.id) + 1;

        return {
          ...prev,
          listings: updatedListings,
          transactions: [tx, ...prev.transactions],
          activities: [
            {
              id: `act-${Date.now()}`,
              label: listing.displayName,
              arena: input.arena,
              amountCents: appliedNewBid,
              rank: Math.max(1, newRank),
              timeAgo: "just now",
              gateway: input.gateway,
            },
            ...prev.activities.slice(0, 14),
          ],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: actorEmail,
              action: `BID_PAID_${input.gateway}`,
              target: invoiceNumber,
              details: `${listing.displayName} bid updated to $${(appliedNewBid / 100).toFixed(2)} in ${input.arena}.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
      return createdTx;
    },
    [update]
  );

  const recordOrderTransaction = useCallback(
    (input: {
      userEmail: string;
      listingId: string;
      listingName: string;
      platform: string;
      amountUsdCents: number;
      gateway: PaymentGateway;
      currency: string;
      label: string;
      note?: string;
      status?: TxStatus;
      arena?: ArenaKey;
      invoiceNumber?: string;
      exchangeRateOverride?: number;
    }): DemoTransaction => {
      const rate =
        input.exchangeRateOverride && input.exchangeRateOverride > 0
          ? input.exchangeRateOverride
          : EXCHANGE_RATES[input.currency] ?? 1;
      const feeUsdCents =
        input.amountUsdCents <= 0
          ? 0
          : input.gateway === "RAZORPAY"
            ? Math.round(input.amountUsdCents * 0.0236)
            : input.gateway === "CASHFREE"
              ? Math.round(input.amountUsdCents * 0.023)
              : input.gateway === "STRIPE"
                ? Math.round(input.amountUsdCents * 0.029 + 30)
                : input.gateway === "PAYPAL"
                  ? Math.round(input.amountUsdCents * 0.0349 + 49)
                  : Math.round(input.amountUsdCents * 0.025 + 25);
      const totalUsd = input.amountUsdCents + feeUsdCents;
      const checkoutAmountMinor =
        input.currency === "USD" ? totalUsd : Math.ceil(totalUsd * rate);
      const invoiceNumber =
        input.invoiceNumber?.trim() || `DG-2026-${1100 + Math.floor(Math.random() * 8900)}`;

      const tx: DemoTransaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        invoiceNumber,
        userEmail: input.userEmail,
        listingId: input.listingId,
        listingName: input.listingName,
        platform: input.platform,
        arena: input.arena ?? "QUARTERLY",
        gateway: input.gateway,
        status: input.status ?? "SUCCEEDED",
        previousBidCents: 0,
        newBidCents: input.amountUsdCents,
        amountUsdCents: input.amountUsdCents,
        checkoutCurrency: input.currency,
        checkoutAmountMinor,
        exchangeRate: rate.toFixed(4),
        feeUsdCents,
        taxUsdCents: 0,
        note: input.note ?? input.label,
        createdAt: new Date().toISOString(),
      };

      update((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        activities: [
          {
            id: `act-${Date.now()}`,
            label: `${input.listingName} (${input.label})`,
            arena: input.arena ?? "QUARTERLY",
            amountCents: input.amountUsdCents,
            gateway: input.gateway,
            rank: 1,
            timeAgo: "just now",
          },
          ...prev.activities.slice(0, 19),
        ],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: input.userEmail,
            action: "PACKAGE_ORDER_PAID",
            target: tx.invoiceNumber,
            details: `${input.label} · $${(input.amountUsdCents / 100).toFixed(2)} USD via ${input.gateway}.`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));

      return tx;
    },
    [update]
  );

  const updateTransactionStatus = useCallback(
    (invoiceOrId: string, status: TxStatus, note?: string) => {
      update((prev) => {
        const target = prev.transactions.find(
          (t) => t.id === invoiceOrId || t.invoiceNumber === invoiceOrId
        );
        if (!target) return prev;
        return {
          ...prev,
          transactions: prev.transactions.map((t) =>
            t.id === target.id ? { ...t, status, note: note ?? t.note } : t
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: `PAYMENT_${status}`,
              target: target.invoiceNumber,
              details: note ?? `Transaction status updated to ${status}.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const updateListing = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          DemoListing,
          | "displayName"
          | "title"
          | "description"
          | "platform"
          | "handle"
          | "publicUrl"
          | "category"
          | "categorySlug"
          | "isVerified"
          | "verificationMethod"
          | "verifiedAt"
          | "verifiedHost"
          | "detectedType"
          | "sponsoredTier"
          | "sponsoredStartedAt"
          | "sponsoredExpiresAt"
          | "listingMode"
          | "autoShiftedToFreeAt"
        >
      >
    ) => {
      update((prev) => ({
        ...prev,
        listings: prev.listings.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    },
    [update]
  );

  const deleteListing = useCallback(
    (id: string) => {
      update((prev) => {
        const target = prev.listings.find((l) => l.id === id);
        return {
          ...prev,
          listings: prev.listings.filter((l) => l.id !== id),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: "LISTING_DELETED",
              target: target?.displayName ?? id,
              details: `Deleted listing ${target ? `${target.platform} (${target.handle})` : id} and cascaded linked data.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const deleteListingsByIds = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      update((prev) => {
        const removedNames = prev.listings
          .filter((l) => idSet.has(l.id))
          .map((l) => l.displayName);
        return {
          ...prev,
          listings: prev.listings.filter((l) => !idSet.has(l.id)),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: "admin@degepe.com",
              action: "LISTINGS_BULK_DELETED",
              target: `${removedNames.length} listing(s)`,
              details: `Removed: ${removedNames.slice(0, 5).join(", ")}${removedNames.length > 5 ? ` (+${removedNames.length - 5} more)` : ""}.`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const restoreStarterListings = useCallback(() => {
    let addedCount = 0;
    update((prev) => {
      const existingIds = new Set(prev.listings.map((l) => l.id));
      const existingSlugs = new Set(prev.listings.map((l) => l.slug));
      const missing = INITIAL_DEMO_STATE.listings.filter(
        (l) => !existingIds.has(l.id) && !existingSlugs.has(l.slug)
      );
      addedCount = missing.length;
      if (missing.length === 0) return prev;
      return {
        ...prev,
        listings: [...prev.listings, ...missing],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            actor: "admin@degepe.com",
            action: "STARTER_LISTINGS_RESTORED",
            target: `${missing.length} listing(s)`,
            details: `Restored ${missing.length} missing starter listing(s) without overwriting existing data.`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      };
    });
    return addedCount;
  }, [update]);

  const expireSponsorshipToFree = useCallback(
    (listingId: string, actorEmail = "support@degepe.com") => {
      const nowIso = new Date().toISOString();
      update((prev) => {
        const target = prev.listings.find((l) => l.id === listingId);
        if (!target) return prev;
        return {
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId
              ? {
                  ...l,
                  listingMode: "FREE_ONLY" as const,
                  sponsoredExpiresAt: nowIso,
                  autoShiftedToFreeAt: nowIso,
                }
              : l
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: actorEmail,
              action: "SPONSORSHIP_SHIFTED_TO_FREE",
              target: target.displayName,
              details: `Sponsorship ended and listing automatically moved to People's Choice — Free.`,
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const extendSponsorship = useCallback(
    (listingId: string, tier: "QUARTERLY" = "QUARTERLY", actorEmail = "support@degepe.com") => {
      const days = 90;
      const nowIso = new Date().toISOString();
      update((prev) => {
        const target = prev.listings.find((l) => l.id === listingId);
        if (!target) return prev;
        const currentExpMs = target.sponsoredExpiresAt ? Date.parse(target.sponsoredExpiresAt) : 0;
        const baseMs = Math.max(Date.now(), Number.isFinite(currentExpMs) ? currentExpMs : 0);
        const nextExpIso = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
        return {
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId
              ? {
                  ...l,
                  listingMode: "SPONSORED" as const,
                  sponsoredTier: tier,
                  sponsoredStartedAt: l.sponsoredStartedAt ?? nowIso,
                  sponsoredExpiresAt: nextExpIso,
                  autoShiftedToFreeAt: undefined,
                }
              : l
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              actor: actorEmail,
              action: "SPONSORSHIP_EXTENDED",
              target: target.displayName,
              details: `Extended sponsorship by ${days} days (3 Months) until ${nextExpIso.slice(0, 10)}.`,
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [update]
  );

  const resetDemoData = useCallback(() => {
    persistState(INITIAL_DEMO_STATE);
    setState(INITIAL_DEMO_STATE);
  }, []);

  return {
    state,
    hydrated,
    addListing,
    updateListing,
    deleteListing,
    deleteListingsByIds,
    setListingStatus,
    toggleListingVerified,
    expireSponsorshipToFree,
    extendSponsorship,
    updateAdBanner,
    setPlacementAdsActive,
    toggleGateway,
    setRequirePaymentApproval,
    approvePendingTransaction,
    rejectPendingTransaction,
    refundTransaction,
    recordOrderTransaction,
    updateTransactionStatus,
    completeBidCheckout,
    restoreStarterListings,
    resetDemoData,
  };
}
