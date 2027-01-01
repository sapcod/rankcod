"use client";

import { useState, useMemo, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  ShieldCheck,
  Lock,
  ArrowLeft,
  Wallet,
  ChevronDown,
  RefreshCw,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Globe,
  Search,
  Plus,
  Trophy,
  ExternalLink,
  Check,
  LogIn,
  X,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { CouponInputBox, type AppliedCouponInfo } from "@/components/coupon-celebration";
import { CreatorAvatar, CreatorAvatarWithBadge } from "@/components/creator-media";
import { EXCHANGE_RATES, type ArenaKey, type PaymentGateway } from "@/data/demo-data";
import { buildRankQuote } from "@/services/bidding";
import { getUtcPeriodBounds } from "@/services/competitions";
import { detectOwnershipTarget } from "@/services/ownership";
import { PLATFORM_GROUPS, INITIAL_CATEGORIES } from "@/data/catalog";
import { formatUsdCents, formatCurrencyMinor, cn } from "@/lib/utils";

const ALL_PLATFORMS = [...PLATFORM_GROUPS.flatMap((g) => g.items), "Website"];

function slugToArena(slug: string | null): ArenaKey {
  const s = (slug ?? "").toLowerCase();
  if (s === "daily") return "DAILY";
  if (s === "weekly") return "WEEKLY";
  if (s === "monthly") return "MONTHLY";
  return "QUARTERLY";
}

function calcGatewayFeeCents(baseCents: number, gw: PaymentGateway): number {
  if (baseCents <= 0) return 0;
  if (gw === "RAZORPAY") return Math.round(baseCents * 0.0236);
  if (gw === "CASHFREE") return Math.round(baseCents * 0.023);
  if (gw === "STRIPE") return Math.round(baseCents * 0.029 + 30);
  if (gw === "SKRILL") return Math.round(baseCents * 0.0299 + 25);
  return Math.round(baseCents * 0.0349 + 49);
}

interface FxState {
  rates: Record<string, number>;
  source: string;
  isLive: boolean;
  updatedAt: string | null;
}

const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar ($)",
  INR: "Indian Rupee (₹)",
  EUR: "Euro (€)",
  GBP: "British Pound (£)",
  CAD: "Canadian Dollar (CA$)",
  AUD: "Australian Dollar (A$)",
  AED: "UAE Dirham",
  SGD: "Singapore Dollar",
  JPY: "Japanese Yen (¥)",
};

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useLocalAuth();
  const { state, hydrated, addListing, completeBidCheckout } = useDemoStore();
  const { platform, setCreatorMedia } = usePlatformStore();
  const { incrementCouponRedemption } = useCreatorStudioStore();

  const paramListingId = searchParams.get("listing");
  const paramPlatform = searchParams.get("platform");
  const paramArena = searchParams.get("arena");
  const paramPlan = searchParams.get("plan");
  const paramBid = searchParams.get("bid");

  const [typeFilter, setTypeFilter] = useState<"ALL" | "SOCIAL" | "WEBSITE">(
    paramPlatform?.toLowerCase() === "website" ? "WEBSITE" : "ALL"
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const pickerRef = useRef<HTMLDivElement>(null);
  const pickerSearchRef = useRef<HTMLInputElement>(null);

  const [showAddDrawer, setShowAddDrawer] = useState<"NONE" | "SOCIAL" | "WEBSITE">("NONE");
  const [newPropUrl, setNewPropUrl] = useState("");
  const [newPropName, setNewPropName] = useState("");
  const [newPropPlatform, setNewPropPlatform] = useState(
    paramPlatform && ALL_PLATFORMS.includes(paramPlatform) ? paramPlatform : "YouTube"
  );
  const [addingProp, setAddingProp] = useState(false);
  const [propNotice, setPropNotice] = useState<string | null>(null);

  const isPrivilegedUser =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "ADMIN" ||
    user?.role === "STAFF";

  // Global approved listings — used ONLY for public leaderboard comparison (Live Top 3 & Beat #1)
  const publicApprovedListings = useMemo(
    () => state.listings.filter((l) => l.status === "ACTIVE" || l.status === "APPROVED"),
    [state.listings]
  );

  // Owned listings — strictly scoped to the currently logged-in creator/user (admins see all)
  const allApprovedListings = useMemo(() => {
    if (!user?.email) return [];
    const email = user.email.trim().toLowerCase();
    if (isPrivilegedUser) return publicApprovedListings;
    return publicApprovedListings.filter(
      (l) => (l.ownerEmail || "").trim().toLowerCase() === email
    );
  }, [publicApprovedListings, user?.email, isPrivilegedUser]);

  const eligibleListings = useMemo(
    () =>
      allApprovedListings.filter((l) => {
        const isWeb = l.platform.toLowerCase() === "website" || l.categorySlug === "website";
        if (typeFilter === "WEBSITE") return isWeb;
        if (typeFilter === "SOCIAL") return !isWeb;
        return true;
      }),
    [allApprovedListings, typeFilter]
  );

  const searchedListings = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return eligibleListings;
    return eligibleListings.filter((l) =>
      `${l.displayName} ${l.platform} ${l.handle} ${l.category} ${l.publicUrl}`
        .toLowerCase()
        .includes(q)
    );
  }, [eligibleListings, pickerSearch]);

  const [listingId, setListingId] = useState<string>(paramListingId ?? "");
  const [arena, setArena] = useState<ArenaKey>(slugToArena(paramArena));
  const [sponsorshipTier, setSponsorshipTier] = useState<"QUARTERLY">("QUARTERLY");
  const [currency, setCurrency] = useState("INR");
  const [gateway, setGateway] = useState<PaymentGateway>("RAZORPAY");
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const initializedFromParamsRef = useRef(false);

  // Payment reference / payer details (never stored raw card numbers)
  const [cardName, setCardName] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInfo | null>(null);
  const [cardNumber, setCardNumber] = useState("");
  const [walletEmail, setWalletEmail] = useState("");
  const [paymentRef, setPaymentRef] = useState("");

  // Live Razorpay gateway config (mode, taxPercent, enabled state)
  const [rzpMeta, setRzpMeta] = useState<{
    loaded: boolean;
    enabled: boolean;
    configured: boolean;
    mode: "TEST" | "LIVE";
    taxPercent: number;
  }>({
    loaded: false,
    enabled: true,
    configured: false,
    mode: "TEST",
    taxPercent: 0,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/razorpay/config")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            config?: {
              enabled?: boolean;
              configured?: boolean;
              mode?: "TEST" | "LIVE";
              taxPercent?: number;
            };
          } | null
        ) => {
          if (!active || !data?.config) return;
          setRzpMeta({
            loaded: true,
            enabled: data.config.enabled !== false,
            configured: Boolean(data.config.configured),
            mode: data.config.mode === "LIVE" ? "LIVE" : "TEST",
            taxPercent: Math.max(0, Math.min(50, Number(data.config.taxPercent ?? 0))),
          });
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Auto-prefill payer/billing name from authenticated user profile
  useEffect(() => {
    if (user?.displayName && !cardName) {
      setCardName(user.displayName);
    }
  }, [user?.displayName, cardName]);

  // Razorpay verifies payments automatically via HMAC-SHA256 signature — no manual admin approval needed!
  const requireApproval =
    gateway !== "RAZORPAY" && state.requirePaymentApproval !== false;

  // Live FX feed state (fetched from /api/v1/fx/rates)
  const [fx, setFx] = useState<FxState>({
    rates: { ...EXCHANGE_RATES, AED: 3.6725, SGD: 1.34, JPY: 155 },
    source: "Loading live FX rates...",
    isLive: false,
    updatedAt: null,
  });
  const [fxLoading, setFxLoading] = useState(false);

  async function loadLiveFx() {
    setFxLoading(true);
    try {
      const res = await fetch("/api/v1/fx/rates");
      if (res.ok) {
        const data = (await res.json()) as FxState;
        if (data.rates && data.rates.USD === 1) {
          setFx(data);
        }
      }
    } catch {
      // keep fallback snapshot
    } finally {
      setFxLoading(false);
    }
  }

  useEffect(() => {
    void loadLiveFx();
  }, []);

  // Close custom picker on outside click or Escape
  useEffect(() => {
    if (!pickerOpen) return;
    setTimeout(() => pickerSearchRef.current?.focus(), 20);
    const onPointerDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pickerOpen]);

  const [desiredBidInput, setDesiredBidInput] = useState<string>("1");

  // Resolve initial selection once hydrated (supports ?listing= and ?platform= query params!)
  useEffect(() => {
    if (!hydrated || eligibleListings.length === 0) return;

    if (!initializedFromParamsRef.current) {
      let match = paramListingId
        ? allApprovedListings.find((l) => l.id === paramListingId || l.slug === paramListingId)
        : undefined;
      if (!match && paramPlatform) {
        match = allApprovedListings.find(
          (l) => l.platform.toLowerCase() === paramPlatform.toLowerCase()
        );
      }
      const chosen = match ?? eligibleListings[0];
      if (chosen) {
        initializedFromParamsRef.current = true;
        setListingId(chosen.id);
        const minForChosen = Math.max(1, Math.floor((chosen.bids[arena] ?? 0) / 100) + 1);
        const parsedParam = Number(paramBid);
        if (Number.isFinite(parsedParam) && parsedParam >= minForChosen) {
          setDesiredBidInput(String(Math.trunc(parsedParam)));
        } else {
          setDesiredBidInput(String(minForChosen));
        }
        return;
      }
    }

    // Keep selection valid after switching filter tabs (ALL / SOCIAL / WEBSITE)
    if (!eligibleListings.some((l) => l.id === listingId)) {
      const fallback = eligibleListings[0];
      setListingId(fallback.id);
      const nextMin = Math.max(1, Math.floor((fallback.bids[arena] ?? 0) / 100) + 1);
      setDesiredBidInput(String(nextMin));
    }
  }, [hydrated, eligibleListings, allApprovedListings, paramListingId, paramPlatform, paramBid, arena, listingId]);

  const selectedListing =
    eligibleListings.find((l) => l.id === listingId) ?? eligibleListings[0];

  const currentBidCents = selectedListing?.bids[arena] ?? 0;
  const planMinDollars = 1;
  const minNewBidDollars = Math.max(planMinDollars, Math.floor(currentBidCents / 100) + 1);
  const projectedExpiryLabel = useMemo(() => {
    const days = 90;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }, []);

  function flashNotice(text: string) {
    setPropNotice(text);
    setTimeout(() => setPropNotice(null), 4000);
  }

  function handleListingChange(nextId: string) {
    setListingId(nextId);
    setCheckoutError(null);
    const nextListing = allApprovedListings.find((l) => l.id === nextId);
    const nextMin = Math.max(1, Math.floor((nextListing?.bids[arena] ?? 0) / 100) + 1);
    setDesiredBidInput(String(nextMin));
    setPickerOpen(false);
    setPickerSearch("");
  }

  function handleArenaChange(nextArena: ArenaKey) {
    setArena(nextArena);
    setCheckoutError(null);
    setSponsorshipTier("QUARTERLY");
    const nextMin = Math.max(1, Math.floor((selectedListing?.bids[nextArena] ?? 0) / 100) + 1);
    setDesiredBidInput(String(nextMin));
  }

  function handleUrlInputChange(val: string) {
    setNewPropUrl(val);
    if (showAddDrawer === "SOCIAL" && val.includes(".")) {
      const detected = detectOwnershipTarget(val);
      if (detected.platform && detected.targetType !== "WEBSITE") {
        setNewPropPlatform(detected.platform);
      }
    }
  }

  async function handleQuickAddProperty() {
    const raw = newPropUrl.trim();
    if (!raw || !raw.includes(".")) {
      setCheckoutError("Please enter a valid URL or domain (e.g. https://youtube.com/@handle or https://yoursite.com).");
      return;
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let host = raw;
    try {
      host = new URL(normalized).hostname.replace(/^www\./, "");
    } catch {
      setCheckoutError("That URL does not look valid. Please include a valid domain.");
      return;
    }

    const isWebsite = showAddDrawer === "WEBSITE";
    const detected = detectOwnershipTarget(normalized);
    const chosenPlatform = isWebsite ? "Website" : newPropPlatform || detected.platform || "YouTube";
    const cat =
      INITIAL_CATEGORIES.find(
        (c) =>
          c.slug === (isWebsite ? "website" : detected.categorySlug) ||
          c.name.toLowerCase() === chosenPlatform.toLowerCase()
      ) ?? INITIAL_CATEGORIES[0];

    setAddingProp(true);
    setCheckoutError(null);
    try {
      const created = addListing({
        displayName: newPropName.trim() || (isWebsite ? host : detected.handle || host),
        title: isWebsite ? `${host} — Official Website` : `${chosenPlatform} Creator Channel`,
        description: isWebsite
          ? `Promoted official website (${normalized}).`
          : `Promoted ${chosenPlatform} profile (${normalized}).`,
        platform: chosenPlatform,
        handle: isWebsite ? host : detected.handle || `@${host.split(".")[0]}`,
        category: isWebsite ? "Website" : cat.name,
        categorySlug: isWebsite ? "website" : cat.slug,
        countryCode: "US",
        publicUrl: normalized,
        autoApprove: true,
        ownerEmail: user?.email,
      });

      // Auto-fetch website favicon/logo OR social profile avatar immediately
      try {
        const endpoint = isWebsite
          ? `/api/v1/website/icon?url=${encodeURIComponent(normalized)}`
          : `/api/v1/social/avatar?url=${encodeURIComponent(normalized)}`;
        const res = await fetch(endpoint);
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            iconUrl?: string;
            avatarUrl?: string;
            kind?: string;
          };
          const srcUrl = data?.iconUrl ?? data?.avatarUrl;
          if (data?.ok && srcUrl && created?.slug) {
            setCreatorMedia(created.slug, {
              imageType: data.kind === "logo" ? "LOGO" : "SOCIAL_IMAGE",
              src: srcUrl,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      } catch {
        // non-blocking icon fetch
      }

      if (created?.id) {
        initializedFromParamsRef.current = true;
        setTypeFilter("ALL");
        setListingId(created.id);
        setDesiredBidInput("1");
        flashNotice(`Added "${created.displayName}" (${created.platform}) and selected it for promotion!`);
      }
      setNewPropUrl("");
      setNewPropName("");
      setShowAddDrawer("NONE");
    } finally {
      setAddingProp(false);
    }
  }

  // LIVE computation straight from desiredBidInput
  const parsedInput = Number(desiredBidInput);
  const isBidValid =
    Boolean(selectedListing) &&
    Number.isFinite(parsedInput) &&
    Math.trunc(parsedInput) >= minNewBidDollars;
  const liveBidDollars =
    Number.isFinite(parsedInput) && parsedInput > 0 ? Math.trunc(parsedInput) : 0;
  const liveBidCents = liveBidDollars * 100;
  const additionalUsdCents = Math.max(0, liveBidCents - currentBidCents);
  const netUsdCents = Math.max(0, additionalUsdCents - (appliedCoupon?.discountMinor ?? 0));

  const feeUsdCents = calcGatewayFeeCents(netUsdCents, gateway);
  const taxUsdCents =
    gateway === "RAZORPAY" && rzpMeta.taxPercent > 0 && netUsdCents > 0
      ? Math.round((netUsdCents * rzpMeta.taxPercent) / 100)
      : 0;
  const totalUsdCents = netUsdCents + feeUsdCents + taxUsdCents;
  const fxRate = fx.rates[currency] ?? 1;
  const totalLocalMinor =
    currency === "USD" ? totalUsdCents : Math.ceil(totalUsdCents * fxRate);

  // Exact Razorpay charge units (INR paise or supported international minor units)
  const rzpUsesInr =
    currency === "INR" ||
    !["USD", "EUR", "GBP", "SGD", "AUD", "CAD"].includes(currency);
  const rzpChargeCurrency = rzpUsesInr ? "INR" : currency;
  const rzpChargeRate = rzpUsesInr ? (fx.rates.INR ?? 84.5) : fxRate;
  const rzpAmountMinor =
    totalUsdCents <= 0
      ? 0
      : rzpUsesInr
        ? Math.round((totalUsdCents / 100) * rzpChargeRate * 100)
        : totalLocalMinor;
  const isBelowRazorpayMin =
    gateway === "RAZORPAY" && rzpAmountMinor > 0 && rzpAmountMinor < 100;

  const periodBounds = useMemo(() => getUtcPeriodBounds(arena), [arena]);

  // Top 3 standings in selected Arena for live jump preview (uses PUBLIC leaderboard, not just owned listings)
  const arenaTopListings = useMemo(
    () =>
      [...publicApprovedListings]
        .filter((l) => l.bids[arena] > 0)
        .sort((a, b) => {
          if (b.bids[arena] !== a.bids[arena]) return b.bids[arena] - a.bids[arena];
          return Date.parse(a.firstPaidAt) - Date.parse(b.firstPaidAt);
        }),
    [publicApprovedListings, arena]
  );

  const leaderBidDollars = arenaTopListings[0]
    ? Math.floor(arenaTopListings[0].bids[arena] / 100) + 1
    : 1;

  const liveRankQuote = useMemo(() => {
    if (!selectedListing) return null;
    const rankedBoard = arenaTopListings.map((l) => ({
      id: l.id,
      listingId: l.id,
      currentBidUsdCents: l.bids[arena],
      firstConfirmedPaymentAt: new Date(l.firstPaidAt),
    }));
    return buildRankQuote({
      listingId: selectedListing.id,
      rankedBoard,
      targetMode: "CUSTOM",
      customTotalUsdCents: Math.max(minNewBidDollars * 100, liveBidCents),
      wholeDollarsOnly: true,
    });
  }, [selectedListing, arenaTopListings, arena, minNewBidDollars, liveBidCents]);

  const availableCurrencies = Object.keys(fx.rates);
  const enabledGateways = (["RAZORPAY", "CASHFREE", "STRIPE", "PAYPAL", "SKRILL"] as const).filter((gwId) => {
    const cfg = state.gateways.find((g) => g.id === gwId);
    return !cfg || cfg.enabled;
  });

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    if (!selectedListing) {
      setCheckoutError("Please select or add an Account / Property first.");
      return;
    }
    if (!isBidValid) {
      setCheckoutError(`Minimum new total bid is $${minNewBidDollars} USD.`);
      return;
    }
    if (isBelowRazorpayMin) {
      setCheckoutError(
        `Razorpay minimum charge is ${formatCurrencyMinor(100, rzpChargeCurrency)}. Current payable after coupon is ${formatCurrencyMinor(rzpAmountMinor, rzpChargeCurrency)}. Remove the coupon or increase your bid.`
      );
      return;
    }
    if ((gateway === "STRIPE" || gateway === "RAZORPAY" || gateway === "CASHFREE") && !cardName.trim()) {
      setCheckoutError("Please enter the payer / billing name.");
      return;
    }
    if ((gateway === "PAYPAL" || gateway === "SKRILL") && !walletEmail.trim().includes("@")) {
      setCheckoutError(`Please enter a valid ${gateway === "SKRILL" ? "Skrill" : "PayPal"} account email.`);
      return;
    }
    if (requireApproval && !paymentRef.trim()) {
      setCheckoutError("Please enter your Payment Reference / Transaction ID so the admin can verify and approve your payment.");
      return;
    }
    setProcessing(true);
    const fallbackInvoice = `DG-2026-${1006 + state.transactions.length}`;
    const isWallet = gateway === "PAYPAL" || gateway === "SKRILL";
    const payerEmail = user?.email || (isWallet ? walletEmail.trim() : "") || state.currentUserEmail;

    let rzpInvoice: string | undefined;
    let rzpOrderId: string | undefined;
    let rzpPaymentId: string | undefined;
    let rzpMode: string | undefined;

    if (gateway === "RAZORPAY" && rzpAmountMinor > 0) {
      const rzpResult = await openRazorpayCheckout({
        amountMinor: rzpAmountMinor,
        currency: rzpChargeCurrency,
        purpose: "LEADERBOARD_SPONSORSHIP",
        itemTitle: `${selectedListing.displayName} — ${arena.replace("_", " ")} Sponsorship`,
        itemRefId: selectedListing.id,
        usdAmountCents: totalUsdCents,
        subtotalMinor: Math.round((netUsdCents / 100) * rzpChargeRate * 100),
        taxMinor: Math.round((taxUsdCents / 100) * rzpChargeRate * 100),
        feeMinor: Math.round((feeUsdCents / 100) * rzpChargeRate * 100),
        payerName: cardName.trim() || user?.displayName || "",
        payerEmail,
        description: `${selectedListing.platform} · ${arena.replace("_", " ")} Leaderboard`,
        metadata: {
          listingSlug: selectedListing.slug,
          arena,
          sponsorshipTier,
          newBidUsdCents: liveBidCents,
          couponCode: appliedCoupon?.code,
          discountUsdCents: appliedCoupon?.discountMinor ?? 0,
        },
      });

      if (!rzpResult.ok) {
        setProcessing(false);
        if (rzpResult.cancelled) {
          setCheckoutError("Payment window was closed. You were not charged — try again whenever you're ready.");
          return;
        }
        const failRef = rzpResult.invoiceNumber || `FAIL-${Date.now().toString(36).toUpperCase()}`;
        const localLabel = formatCurrencyMinor(rzpAmountMinor, rzpChargeCurrency);
        if (payerEmail.includes("@")) {
          void fetch("/api/v1/payments/order-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event: "FAILED",
              to: payerEmail,
              buyerName: cardName.trim() || user?.displayName || undefined,
              invoiceNumber: failRef,
              orderId: rzpResult.orderId,
              paymentId: rzpResult.paymentId,
              purpose: "LEADERBOARD_SPONSORSHIP",
              itemTitle: `${selectedListing.displayName} (${selectedListing.platform})`,
              itemTypeLabel: `${arena.replace("_", " ")} Leaderboard Sponsorship`,
              amountLabel: localLabel,
              gateway: "RAZORPAY",
              mode: rzpResult.mode,
              reason: rzpResult.error || "Razorpay payment was not completed.",
              retryUrl: `/checkout?listing=${encodeURIComponent(selectedListing.id)}&arena=${encodeURIComponent(arena.toLowerCase())}&bid=${liveBidDollars}`,
            }),
          }).catch(() => {});
        }
        const failQs = new URLSearchParams({
          invoice: failRef,
          listing: selectedListing.displayName,
          platform: selectedListing.platform,
          arena,
          bid: String(liveBidDollars),
          paidLocal: localLabel,
          paidUsd: (totalUsdCents / 100).toFixed(2),
          currency: rzpChargeCurrency,
          gateway: "RAZORPAY",
          email: payerEmail,
          reason: rzpResult.error || "Razorpay payment was not completed.",
          retryUrl: `/checkout?listing=${encodeURIComponent(selectedListing.id)}&arena=${encodeURIComponent(arena.toLowerCase())}&bid=${liveBidDollars}`,
          ...(rzpResult.orderId ? { rzpOrder: rzpResult.orderId } : {}),
          ...(rzpResult.paymentId ? { rzpPayment: rzpResult.paymentId } : {}),
          ...(rzpResult.mode ? { mode: rzpResult.mode } : {}),
        });
        router.push(`/payment/failure?${failQs.toString()}`);
        return;
      }

      rzpInvoice = rzpResult.invoiceNumber;
      rzpOrderId = rzpResult.orderId;
      rzpPaymentId = rzpResult.paymentId;
      rzpMode = rzpResult.mode;
    } else if (gateway !== "RAZORPAY") {
      await new Promise((r) => setTimeout(r, 450));
    }

    const isRazorpayConfirmed =
      gateway === "RAZORPAY" && (Boolean(rzpPaymentId) || rzpAmountMinor === 0);

    const tx = completeBidCheckout({
      listingId: selectedListing.id,
      arena,
      sponsorshipTier,
      newBidUsdCents: liveBidCents,
      gateway,
      currency: gateway === "RAZORPAY" ? rzpChargeCurrency : currency,
      userEmail: payerEmail,
      paymentRef:
        rzpPaymentId ||
        paymentRef.trim() ||
        (gateway === "STRIPE" && cardNumber
          ? `Card •••• ${cardNumber.replace(/\D/g, "").slice(-4)}`
          : rzpAmountMinor === 0 && appliedCoupon
            ? `COUPON-${appliedCoupon.code}`
            : undefined),
      payerName: isWallet ? walletEmail.trim() : cardName.trim(),
      discountUsdCents: appliedCoupon?.discountMinor ?? 0,
      taxUsdCents,
      exchangeRateOverride: gateway === "RAZORPAY" ? rzpChargeRate : fxRate,
      invoiceNumberOverride: rzpInvoice,
      forceConfirmed: isRazorpayConfirmed,
    });
    const invoiceNum = rzpInvoice ?? tx?.invoiceNumber ?? fallbackInvoice;
    if (appliedCoupon) {
      incrementCouponRedemption(appliedCoupon.id, appliedCoupon.code);
    }
    const isPending = isRazorpayConfirmed ? false : (tx?.status === "PENDING" || requireApproval);

    if (isPending && payerEmail.includes("@")) {
      void fetch("/api/v1/payments/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "SUBMITTED",
          to: payerEmail,
          invoiceNumber: invoiceNum,
          listingName: selectedListing.displayName,
          arena,
          amountUsd: (totalUsdCents / 100).toFixed(2),
          gateway,
        }),
      }).catch(() => {});
    }

    const qs = new URLSearchParams({
      status: "success",
      kind: "LEADERBOARD",
      invoice: invoiceNum,
      listing: selectedListing.displayName,
      platform: selectedListing.platform,
      arena,
      bid: String(liveBidDollars),
      paidUsd: (totalUsdCents / 100).toFixed(2),
      currency: gateway === "RAZORPAY" ? rzpChargeCurrency : currency,
      local: formatCurrencyMinor(
        gateway === "RAZORPAY" ? rzpAmountMinor : totalLocalMinor,
        gateway === "RAZORPAY" ? rzpChargeCurrency : currency
      ),
      gateway,
      ...(payerEmail ? { email: payerEmail } : {}),
      ...(cardName.trim() ? { name: cardName.trim() } : {}),
      ...(appliedCoupon ? { coupon: appliedCoupon.code, discount: `$${(appliedCoupon.discountMinor / 100).toFixed(2)}` } : {}),
      ...(rzpOrderId ? { rzpOrder: rzpOrderId } : {}),
      ...(rzpPaymentId ? { rzpPayment: rzpPaymentId } : {}),
      ...(rzpMode ? { mode: rzpMode } : {}),
      ...(isPending ? { pending: "1" } : {}),
    });
    router.push(`/payment/success?${qs.toString()}`);
  }

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Leaderboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Promotional Checkout
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Pick any Social Channel or Website, preview your live leaderboard jump, and pay only the USD difference.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold",
              rzpMeta.loaded && rzpMeta.mode === "LIVE"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            )}
          >
            <Lock className="h-3.5 w-3.5" />
            {rzpMeta.loaded
              ? rzpMeta.mode === "LIVE"
                ? "Razorpay Live"
                : "Razorpay Test Mode"
              : "Secured by Razorpay"}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold",
              fx.isLive
                ? "border-emerald-500/30 bg-emerald-500/10 text-[#10B981]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
            )}
          >
            <Globe className="h-3.5 w-3.5" /> {fx.isLive ? "Live FX" : "Cached FX"}
          </span>
        </div>
      </div>

      {/* Sign-In Notice so data persists permanently to Hostinger MySQL */}
      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              <strong>You are not signed in.</strong> Sign in before adding a property or paying so changes save permanently to Hostinger MySQL.
            </span>
          </div>
          <Link
            href="/login?next=/checkout"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            <LogIn className="h-3.5 w-3.5" /> Sign In
          </Link>
        </div>
      )}

      {propNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {propNotice}
        </div>
      )}

      {checkoutError && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-600">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {checkoutError}
          </span>
          <button type="button" onClick={() => setCheckoutError(null)} aria-label="Dismiss error" className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Live Position Banner */}
      {liveRankQuote && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[var(--fg)] inline-flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              {liveRankQuote.alreadyFirst
                ? "Already #1 — voluntary raise only"
                : `Estimated position: #${liveRankQuote.estimatedPosition} in ${arena.replace("_", " ")}`}
            </span>
            <span className="text-[11px] text-[var(--fg-muted)]">
              Period: {periodBounds.periodKey}
              {periodBounds.endsAt
                ? ` (ends ${periodBounds.endsAt.toISOString().slice(0, 16).replace("T", " ")} UTC)`
                : " (never resets)"}
            </span>
          </div>
          <p className="text-[11px] text-[var(--fg-muted)]">{liveRankQuote.disclaimer}</p>
        </div>
      )}

      <form onSubmit={handlePay} className="grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* Step 1: Account / Property, Arena & Bid */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold flex items-center gap-2.5 text-[var(--fg)]">
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  1
                </span>
                Select Account / Property, Arena &amp; Bid
              </h2>
              <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
                {eligibleListings.length} active propert{eligibleListings.length === 1 ? "y" : "ies"}
              </span>
            </div>

            {/* Filter & Quick Add Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1 text-[11px] font-bold">
                {(
                  [
                    { id: "ALL" as const, label: `All (${allApprovedListings.length})` },
                    {
                      id: "SOCIAL" as const,
                      label: `Social (${allApprovedListings.filter((l) => l.platform.toLowerCase() !== "website" && l.categorySlug !== "website").length})`,
                    },
                    {
                      id: "WEBSITE" as const,
                      label: `Websites (${allApprovedListings.filter((l) => l.platform.toLowerCase() === "website" || l.categorySlug === "website").length})`,
                    },
                  ]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTypeFilter(f.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 cursor-pointer transition-colors",
                      typeFilter === f.id ? "text-white" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    )}
                    style={typeFilter === f.id ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAddDrawer((v) => (v === "SOCIAL" ? "NONE" : "SOCIAL"))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold cursor-pointer hover:opacity-90",
                    showAddDrawer === "SOCIAL"
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)]"
                  )}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Social Channel
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddDrawer((v) => (v === "WEBSITE" ? "NONE" : "WEBSITE"))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold cursor-pointer hover:opacity-90",
                    showAddDrawer === "WEBSITE"
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--accent)]/40 bg-[var(--accent-soft)]"
                  )}
                  style={showAddDrawer !== "WEBSITE" ? { color: "var(--accent)" } : undefined}
                >
                  <Globe className="h-3.5 w-3.5" /> Add Website
                </button>
              </div>
            </div>

            {/* Inline Quick-Add Drawer (Social Channel OR Website) */}
            {showAddDrawer !== "NONE" && (
              <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--bg)] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-[var(--fg)]">
                    {showAddDrawer === "WEBSITE"
                      ? "Add a Website (Auto-fetches Favicon / Logo)"
                      : "Add a Social Channel (Auto-detects Platform & Profile Pic)"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddDrawer("NONE")}
                    className="rounded-lg p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                    aria-label="Close drawer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className={cn("grid gap-2.5", showAddDrawer === "SOCIAL" ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
                  {showAddDrawer === "SOCIAL" && (
                    <select
                      aria-label="Social Platform"
                      value={newPropPlatform}
                      onChange={(e) => setNewPropPlatform(e.target.value)}
                      className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg)]"
                    >
                      {ALL_PLATFORMS.filter((p) => p !== "Website").map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    placeholder={
                      showAddDrawer === "WEBSITE"
                        ? "https://yourwebsite.com"
                        : "https://youtube.com/@yourchannel"
                    }
                    value={newPropUrl}
                    onChange={(e) => handleUrlInputChange(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)]"
                  />
                  <input
                    placeholder={showAddDrawer === "WEBSITE" ? "Website Name (optional)" : "Channel Name (optional)"}
                    value={newPropName}
                    onChange={(e) => setNewPropName(e.target.value)}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--fg)]"
                  />
                </div>
                <button
                  type="button"
                  disabled={addingProp || !newPropUrl.includes(".")}
                  onClick={() => void handleQuickAddProperty()}
                  className="h-9 rounded-xl px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-50 hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {addingProp
                    ? "Adding & Fetching Icon..."
                    : showAddDrawer === "WEBSITE"
                      ? "Add Website & Select"
                      : "Add Channel & Select"}
                </button>
              </div>
            )}

            {/* Empty Database Helper Banner */}
            {hydrated && allApprovedListings.length === 0 && (
              <div className="rounded-2xl border border-dashed border-amber-500/40 bg-amber-500/5 p-5 text-xs space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-[var(--fg)]">
                      {user
                        ? "No channels or websites linked to your account yet"
                        : "Sign in to view your own channels & websites"}
                    </p>
                    <p className="text-[var(--fg-muted)]">
                      {user
                        ? "For security and privacy, only channels associated with your account appear here. Add your Social Channel or Website below to promote it."
                        : "To protect creator privacy, checkout only shows channels belonging to the signed-in account."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!user ? (
                    <Link
                      href="/login?next=/checkout"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <LogIn className="h-3.5 w-3.5" /> Sign In to Continue
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowAddDrawer("SOCIAL")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Social Channel
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddDrawer("WEBSITE")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
                      >
                        <Globe className="h-3.5 w-3.5" /> Add Website
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Custom Searchable Account / Property Dropdown */}
              <div ref={pickerRef} className="relative">
                <label
                  htmlFor="co-listing-btn"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
                >
                  Account / Property
                </label>
                <button
                  id="co-listing-btn"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={pickerOpen}
                  onClick={() => setPickerOpen((o) => !o)}
                  className={cn(
                    "flex h-12 w-full items-center justify-between gap-2.5 rounded-xl border bg-[var(--bg)] px-3 text-left transition-colors cursor-pointer",
                    pickerOpen
                      ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/30"
                      : "border-[var(--border)] hover:border-[var(--accent)]/50"
                  )}
                >
                  {selectedListing ? (
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CreatorAvatarWithBadge
                        name={selectedListing.displayName}
                        initials={selectedListing.initials}
                        src={platform.creatorMedia[selectedListing.slug]?.src}
                        imageType={platform.creatorMedia[selectedListing.slug]?.imageType ?? "INITIALS"}
                        accentGradient={selectedListing.accentColor}
                        sizePx={28}
                        roundedClass="rounded-lg"
                        platform={selectedListing.platform}
                        badgeSizePx={12}
                        surfaceClassName="bg-[var(--bg)]"
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 text-xs font-bold text-[var(--fg)] truncate">
                          {selectedListing.displayName}
                          {selectedListing.isVerified && (
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                          )}
                        </span>
                        <span className="block text-[10.5px] text-[var(--fg-muted)] truncate">
                          {selectedListing.platform} · Current {formatUsdCents(selectedListing.bids[arena], { compact: true })}
                        </span>
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[var(--fg-muted)]">
                      {hydrated ? "Click to select or add a property…" : "Loading properties…"}
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform",
                      pickerOpen && "rotate-180"
                    )}
                  />
                </button>

                {pickerOpen && (
                  <div
                    role="listbox"
                    aria-label="Choose Account or Property"
                    className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
                  >
                    <div className="border-b border-[var(--border)] p-2.5">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
                        <input
                          ref={pickerSearchRef}
                          value={pickerSearch}
                          onChange={(e) => setPickerSearch(e.target.value)}
                          placeholder="Search name, @handle, platform, domain…"
                          className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
                      {searchedListings.length === 0 ? (
                        <div className="p-4 text-center space-y-2.5">
                          <p className="text-xs text-[var(--fg-muted)]">
                            {eligibleListings.length === 0
                              ? "No properties available in this filter yet."
                              : `No matches for "${pickerSearch}".`}
                          </p>
                          <div className="flex flex-wrap justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setPickerOpen(false);
                                setShowAddDrawer("SOCIAL");
                              }}
                              className="rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                              style={{ backgroundColor: "var(--accent)" }}
                            >
                              + Add Social
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPickerOpen(false);
                                setShowAddDrawer("WEBSITE");
                              }}
                              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fg)] cursor-pointer"
                            >
                              + Add Website
                            </button>
                          </div>
                        </div>
                      ) : (
                        searchedListings.map((l) => {
                          const isSelected = l.id === selectedListing?.id;
                          return (
                            <button
                              key={l.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleListingChange(l.id)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                                isSelected
                                  ? "bg-[var(--accent-soft)]"
                                  : "hover:bg-[var(--surface-muted)]"
                              )}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <CreatorAvatarWithBadge
                                  name={l.displayName}
                                  initials={l.initials}
                                  src={platform.creatorMedia[l.slug]?.src}
                                  imageType={platform.creatorMedia[l.slug]?.imageType ?? "INITIALS"}
                                  accentGradient={l.accentColor}
                                  sizePx={30}
                                  roundedClass="rounded-lg"
                                  platform={l.platform}
                                  badgeSizePx={12}
                                  surfaceClassName="bg-[var(--surface)]"
                                />
                                <span className="min-w-0">
                                  <span className="flex items-center gap-1 text-xs font-bold text-[var(--fg)] truncate">
                                    {l.displayName}
                                    {l.isVerified && (
                                      <ShieldCheck className="h-3 w-3 shrink-0 text-[#10B981]" />
                                    )}
                                  </span>
                                  <span className="block text-[10.5px] text-[var(--fg-muted)] truncate">
                                    {l.platform} · {l.handle}
                                  </span>
                                </span>
                              </span>
                              <span className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10.5px] font-extrabold tabular-nums text-[var(--fg-muted)]">
                                  {formatUsdCents(l.bids[arena], { compact: true })}
                                </span>
                                {isSelected && (
                                  <Check className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Independent Arena */}
              <div>
                <label
                  htmlFor="co-arena"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
                >
                  Independent Arena
                </label>
                <div className="relative">
                  <select
                    id="co-arena"
                    name="arena"
                    value={arena}
                    onChange={(e) => handleArenaChange(e.target.value as ArenaKey)}
                    className="h-12 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="QUARTERLY">3 Months (90 Days · $1+ min)</option>
                    <option value="MONTHLY">Monthly (UTC Month)</option>
                    <option value="WEEKLY">Weekly (Mon–Sun UTC)</option>
                    <option value="DAILY">Daily (Max 1 Day #1 · UTC)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
              </div>

              {/* Bid Amount */}
              <div>
                <label
                  htmlFor="co-bid"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
                >
                  New Total Bid (USD)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[var(--fg-muted)]">
                    $
                  </span>
                  <input
                    id="co-bid"
                    name="desiredBid"
                    type="number"
                    min={1}
                    step={1}
                    value={desiredBidInput}
                    onChange={(e) => setDesiredBidInput(e.target.value)}
                    className={cn(
                      "h-11 w-full rounded-xl border bg-[var(--bg)] pl-7 pr-3.5 text-base font-extrabold tabular-nums focus:outline-none",
                      !selectedListing || isBidValid
                        ? "border-[var(--border)] text-[var(--fg)] focus:border-[var(--accent)]"
                        : "border-rose-500 text-rose-500"
                    )}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {selectedListing && !liveRankQuote?.alreadyFirst && leaderBidDollars > minNewBidDollars && (
                    <button
                      type="button"
                      onClick={() => setDesiredBidInput(String(leaderBidDollars))}
                      className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10.5px] font-bold text-amber-600 cursor-pointer tabular-nums hover:bg-amber-500/20 whitespace-nowrap"
                    >
                      Beat #1 (${leaderBidDollars})
                    </button>
                  )}
                  {[1, 10, 25, 50, 100].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() =>
                        setDesiredBidInput(
                          String(
                            Math.max(minNewBidDollars, liveBidDollars) +
                              (inc === 1 && !isBidValid ? 0 : inc)
                          )
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[10.5px] font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer tabular-nums whitespace-nowrap"
                    >
                      +${inc}
                    </button>
                  ))}
                </div>
                {selectedListing && !isBidValid ? (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-rose-500">
                    <AlertCircle className="h-3.5 w-3.5" /> Minimum new total bid is $
                    {minNewBidDollars.toLocaleString("en-US")} USD.
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[var(--fg-muted)] tabular-nums">
                    Current bid: <strong>{formatUsdCents(currentBidCents, { compact: true })}</strong>{" "}
                    · Min new total: <strong>${minNewBidDollars.toLocaleString("en-US")}</strong>
                  </p>
                )}
              </div>

              {/* Currency */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="co-currency"
                    className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]"
                  >
                    Checkout Currency
                  </label>
                  <button
                    type="button"
                    onClick={() => void loadLiveFx()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
                    style={{ color: "var(--accent)" }}
                  >
                    <RefreshCw className={cn("h-3 w-3", fxLoading && "animate-spin")} /> Refresh FX
                  </button>
                </div>
                <div className="relative">
                  <select
                    id="co-currency"
                    name="currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer focus:border-[var(--accent)] focus:outline-none"
                  >
                    {availableCurrencies.map((code) => (
                      <option key={code} value={code}>
                        {code} — {CURRENCY_LABELS[code] ?? code} (1 USD = {fx.rates[code]})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                </div>
                <p className="mt-1.5 text-[11px] text-[var(--fg-muted)]">{fx.source}</p>
              </div>
            </div>
            {/* Sponsorship Term Selector — Clear Global & Gateway Compliance Disclosure */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Sponsored Listing Duration
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Auto-shifts to Free after {projectedExpiryLabel}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-1">
                {[
                  {
                    tier: "QUARTERLY" as const,
                    title: "3 Months Sponsored",
                    price: "$1.00 min",
                    duration: "90 Days",
                    note: "Standard 3-month (90-day) sponsored duration. Excluded from People's Choice — Free while active; automatically moves to Free after 3 months.",
                  },
                ].map((plan) => {
                  const active = sponsorshipTier === plan.tier;
                  return (
                    <button
                      key={plan.tier}
                      type="button"
                      onClick={() => {
                        setSponsorshipTier(plan.tier);
                        if (liveBidDollars < 1) setDesiredBidInput("1");
                      }}
                      className={cn(
                        "rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]/30"
                          : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[var(--fg)]">{plan.title}</span>
                        <span className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
                          {plan.price}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] font-semibold" style={{ color: "var(--accent)" }}>
                        {plan.duration} · Max #1 Hold: 1 Day (24h, outbiddable anytime)
                      </p>
                      <p className="mt-1 text-[10.5px] text-[var(--fg-muted)] leading-snug">{plan.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 2: Payment Method */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold flex items-center gap-2.5 text-[var(--fg)]">
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  2
                </span>
                {enabledGateways.length === 1
                  ? "Payment Method (Razorpay Secure Checkout)"
                  : "Choose Payment Method (Fee Comparison)"}
              </h2>
              {gateway === "RAZORPAY" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Instant Verification
                </span>
              )}
            </div>

            <div
              className={cn(
                "grid gap-3",
                enabledGateways.length <= 1
                  ? "grid-cols-1"
                  : enabledGateways.length === 2
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-2 lg:grid-cols-3"
              )}
            >
              {enabledGateways.map((gwId) => {
                const active = gateway === gwId;
                const gwFee = calcGatewayFeeCents(netUsdCents, gwId);
                const meta =
                  gwId === "RAZORPAY"
                    ? {
                        label: "Razorpay",
                        desc: "UPI, RuPay, Credit/Debit Cards, NetBanking & Wallets · 2% + GST",
                        color: "#0C63E7",
                        Icon: CreditCard,
                      }
                    : gwId === "CASHFREE"
                      ? {
                          label: "Cashfree",
                          desc: "UPI, Cards, NetBanking & Intl · 1.95% + GST",
                          color: "#6938EF",
                          Icon: Wallet,
                        }
                      : gwId === "STRIPE"
                        ? {
                            label: "Stripe",
                            desc: "Cards, Apple/Google Pay · 2.9% + $0.30",
                            color: "#635BFF",
                            Icon: CreditCard,
                          }
                        : gwId === "SKRILL"
                          ? {
                              label: "Skrill",
                              desc: "Wallet & Global Cards · 2.99% + $0.25",
                              color: "#811E68",
                              Icon: Wallet,
                            }
                          : {
                              label: "PayPal",
                              desc: "Balance & Protection · 3.49% + $0.49",
                              color: "#0070BA",
                              Icon: Wallet,
                            };
                const Icon = meta.Icon;
                const singleRazorpay = enabledGateways.length === 1 && gwId === "RAZORPAY";
                return (
                  <button
                    key={gwId}
                    type="button"
                    onClick={() => setGateway(gwId)}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-all cursor-pointer",
                      singleRazorpay ? "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" : "",
                      active
                        ? "bg-[#0C63E7]/[0.04] ring-1"
                        : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/40"
                    )}
                    style={active ? { borderColor: meta.color } : undefined}
                  >
                    <div className={cn(singleRazorpay ? "flex items-center gap-3.5" : "")}>
                      <div className={cn("flex items-center justify-between", singleRazorpay ? "" : "mb-2")}>
                        <span
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white shrink-0"
                          style={{ backgroundColor: meta.color }}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        {!singleRazorpay && active && (
                          <CheckCircle2 className="h-4 w-4" style={{ color: meta.color }} />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--fg)] flex items-center gap-1.5">
                          {meta.label}
                          {singleRazorpay && active && (
                            <CheckCircle2 className="h-4 w-4" style={{ color: meta.color }} />
                          )}
                        </p>
                        <p className="text-[11px] text-[var(--fg-muted)]">{meta.desc}</p>
                        {singleRazorpay && (
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold text-[var(--fg-muted)]">
                            {["UPI", "GPay", "PhonePe", "Visa/Mastercard", "RuPay", "NetBanking"].map((m) => (
                              <span
                                key={m}
                                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <p
                      className={cn(
                        "text-[11px] font-bold text-[var(--fg)] tabular-nums shrink-0",
                        singleRazorpay ? "sm:text-right" : "mt-2 pt-2 border-t border-[var(--border)]/60"
                      )}
                    >
                      Est. fee: {formatUsdCents(gwFee)}
                    </p>
                  </button>
                );
              })}
            </div>

            {gateway === "RAZORPAY" ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="st-name" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                      Billing / Payer Name *
                    </label>
                    <input
                      id="st-name"
                      required
                      placeholder="Full name for invoice"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                      Receipt Email
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={user?.email || state.currentUserEmail || ""}
                      placeholder="Sign in to set email"
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 text-sm text-[var(--fg-muted)]"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  Clicking <strong>Pay with Razorpay</strong> opens the official Razorpay popup (UPI QR, Cards, NetBanking &amp; Wallets). Your bid goes live immediately after server-side signature verification.
                </p>
              </div>
            ) : gateway === "STRIPE" || gateway === "CASHFREE" ? (
              <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div>
                  <label htmlFor="st-name" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                    Payer / Billing Name *
                  </label>
                  <input
                    id="st-name"
                    required
                    placeholder="Full name as on payment"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label htmlFor="st-num" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                    UPI / Card Last 4 / Ref (optional)
                  </label>
                  <input
                    id="st-num"
                    placeholder="e.g. 4242 or UPI handle"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-mono text-[var(--fg)]"
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <label htmlFor="pp-email" className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">
                  {gateway === "SKRILL" ? "Skrill Wallet Email *" : "PayPal Account Email *"}
                </label>
                <input
                  id="pp-email"
                  type="email"
                  required
                  placeholder="arjun.sharma@gmail.com"
                  value={walletEmail}
                  onChange={(e) => setWalletEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)]"
                />
              </div>
            )}

            {isBelowRazorpayMin && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Below Razorpay Minimum:</strong> Razorpay requires at least{" "}
                  <strong>{formatCurrencyMinor(100, rzpChargeCurrency)}</strong> per payment. Your total after coupon is{" "}
                  <strong>{formatCurrencyMinor(rzpAmountMinor, rzpChargeCurrency)}</strong>. Please remove the coupon or increase your bid.
                </p>
              </div>
            )}

            {requireApproval && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-2.5 text-xs">
                <div className="flex items-start gap-2 text-amber-800 dark:text-amber-200">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <p>
                    <strong>Admin Payment Verification Enabled:</strong> Submitting this form does <strong>not</strong> auto-confirm your bid. Enter your payment reference / UTR / transaction ID below — your rank goes live after admin approval.
                  </p>
                </div>
                <div>
                  <label htmlFor="co-pay-ref" className="block text-[11px] font-bold text-[var(--fg)] mb-1">
                    Payment Reference / Transaction ID / UTR *
                  </label>
                  <input
                    id="co-pay-ref"
                    required={requireApproval}
                    placeholder="e.g. TXN-8392014 / UTR / PayPal Order ID"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-mono text-[var(--fg)]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Updating Order Summary + Arena Standings Preview */}
        <aside className="lg:sticky lg:top-6 space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--fg)]">Order Summary</h2>
              <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
            </div>

            {selectedListing && (
              <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CreatorAvatar
                    name={selectedListing.displayName}
                    initials={selectedListing.initials}
                    src={platform.creatorMedia[selectedListing.slug]?.src}
                    imageType={platform.creatorMedia[selectedListing.slug]?.imageType ?? "INITIALS"}
                    accentGradient={selectedListing.accentColor}
                    sizePx={34}
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--fg)]">{selectedListing.displayName}</p>
                    <p className="truncate text-[10.5px] text-[var(--fg-muted)]">
                      {selectedListing.platform} · {selectedListing.handle}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/creator/${selectedListing.slug}`}
                  className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  title="Preview Profile"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <CouponInputBox
              subtotalMinor={additionalUsdCents}
              currencySymbol="$"
              planCategory="PROMOTION"
              planId={`promo-${arena.toLowerCase()}`}
              applied={appliedCoupon}
              onApply={setAppliedCoupon}
              onClear={() => setAppliedCoupon(null)}
            />

            <div className="space-y-2.5 border-y border-[var(--border)] py-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Competition</span>
                <strong className="text-[var(--fg)]">
                  {arena === "QUARTERLY"
                    ? "3 Months (90 Days)"
                    : arena === "MONTHLY"
                      ? "Monthly"
                      : arena === "WEEKLY"
                        ? "Weekly"
                        : "Daily (Max 1 Day #1)"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Sponsored Term</span>
                <strong className="text-[var(--fg)]">
                  3 Months (90d · $1+)
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Auto-Shift to Free</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{projectedExpiryLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">Previous Bid</span>
                <span className="tabular-nums text-[var(--fg)]">{formatUsdCents(currentBidCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">New Total Bid</span>
                <strong className="tabular-nums" style={{ color: !selectedListing || isBidValid ? "var(--accent)" : "#ef4444" }}>
                  {formatUsdCents(liveBidCents)}
                </strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border)]/60">
                <span className="text-[var(--fg-muted)]">Bid Increment (Base)</span>
                <strong className="tabular-nums text-[var(--fg)]">{formatUsdCents(additionalUsdCents)}</strong>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span className="tabular-nums">-{formatUsdCents(appliedCoupon.discountMinor)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">
                  {gateway} Processing Fee
                </span>
                <span className="tabular-nums text-[var(--fg)]">{formatUsdCents(feeUsdCents)}</span>
              </div>
              {taxUsdCents > 0 && (
                <div className="flex justify-between">
                  <span className="text-[var(--fg-muted)]">GST / Tax ({rzpMeta.taxPercent}%)</span>
                  <span className="tabular-nums text-[var(--fg)]">{formatUsdCents(taxUsdCents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[var(--fg-muted)]">FX Rate Snapshot</span>
                <span className="tabular-nums text-[var(--fg)]">
                  1 USD = {gateway === "RAZORPAY" ? rzpChargeRate : fxRate}{" "}
                  {gateway === "RAZORPAY" ? rzpChargeCurrency : currency}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Total Payable
              </p>
              <p className="text-3xl font-extrabold tabular-nums text-[var(--fg)]">
                {formatCurrencyMinor(
                  gateway === "RAZORPAY" ? rzpAmountMinor : totalLocalMinor,
                  gateway === "RAZORPAY" ? rzpChargeCurrency : currency
                )}
              </p>
              <p className="text-xs text-[var(--fg-muted)] tabular-nums">
                ≈ {formatUsdCents(totalUsdCents)} USD (base + fee{taxUsdCents > 0 ? " + tax" : ""})
              </p>
            </div>

            <button
              type="submit"
              disabled={!selectedListing || !isBidValid || isBelowRazorpayMin || processing}
              className={cn(
                "h-12 w-full rounded-xl text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95",
                requireApproval
                  ? "bg-amber-600 hover:bg-amber-700"
                  : gateway === "RAZORPAY"
                    ? "bg-[#0C63E7] hover:bg-[#0A55C6]"
                    : gateway === "CASHFREE"
                      ? "bg-[#6938EF]"
                      : gateway === "STRIPE"
                        ? "bg-[#635BFF]"
                        : gateway === "SKRILL"
                          ? "bg-[#811E68]"
                          : "bg-[#0070BA]"
              )}
            >
              {!selectedListing
                ? user
                  ? "Select or Add a Property First"
                  : "Sign In to Continue"
                : processing
                  ? requireApproval
                    ? "Submitting for Approval..."
                    : gateway === "RAZORPAY"
                      ? "Opening Razorpay..."
                      : "Processing Payment..."
                  : isBelowRazorpayMin
                    ? `Minimum Razorpay Charge: ${formatCurrencyMinor(100, rzpChargeCurrency)}`
                    : gateway === "RAZORPAY" && rzpAmountMinor === 0
                      ? "Confirm Free Sponsored Bid"
                      : requireApproval
                        ? `Submit for Admin Approval (${formatCurrencyMinor(totalLocalMinor, currency)})`
                        : `Pay ${formatCurrencyMinor(
                            gateway === "RAZORPAY" ? rzpAmountMinor : totalLocalMinor,
                            gateway === "RAZORPAY" ? rzpChargeCurrency : currency
                          )} with ${gateway === "RAZORPAY" ? "Razorpay" : gateway}`}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-[var(--fg-muted)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
              <p>
                {requireApproval
                  ? "Your payment stays PENDING until our admin team verifies your transaction reference and approves it. You will be notified by email."
                  : gateway === "RAZORPAY"
                    ? "Secured by Razorpay with server-side HMAC-SHA256 verification. Your bid & invoice activate instantly after payment."
                    : "Auto-confirm mode is active. Production uses signed HMAC-SHA256 webhooks & integer USD cents."}
              </p>
            </div>
          </div>

          {/* Live Top 3 Arena Standings Preview */}
          {arenaTopListings.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5 text-xs">
              <p className="font-bold text-[var(--fg)] flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                Live Top 3 — {arena.replace("_", " ")}
              </p>
              <div className="space-y-1.5">
                {arenaTopListings.slice(0, 3).map((item, i) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg)] px-3 py-2"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[10.5px] font-black text-[var(--fg-muted)]">
                        #{i + 1}
                      </span>
                      <span className="truncate font-semibold text-[var(--fg)]">
                        {item.displayName}
                      </span>
                    </span>
                    <span className="font-extrabold tabular-nums text-[var(--fg)] shrink-0">
                      {formatUsdCents(item.bids[arena], { compact: true })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1360px] px-4 py-16 text-center text-sm text-[var(--fg-muted)]">
          Loading checkout…
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
