import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState, saveStudioServerState } from "@/services/creator-studio/server-state";
import { hasStorePermission } from "@/services/creator-studio/workflow";
import { getAllUnifiedPlans } from "@/lib/unified-plans-server";
import { checkBioSellingLimit } from "@/lib/unified-plans";

const offerSchema = z.object({
  storeId: z.string().min(2),
  actorEmail: z.string().email(),
  title: z.string().min(2).max(120),
  subtitle: z.string().max(120).default(""),
  description: z.string().max(2000).default(""),
  type: z.enum(["DIGITAL_DOWNLOAD", "COURSE", "BOOKING", "EVENT", "MEMBERSHIP", "LEAD_MAGNET", "TIP"]),
  priceMinor: z.number().int().nonnegative().max(10_000_000_00),
  currency: z.enum(["INR", "USD"]).default("INR"),
  status: z.enum(["DRAFT", "READY", "LIVE", "PAUSED", "SOLD_OUT", "ARCHIVED"]).default("DRAFT"),
});

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get("storeId");
  const state = await loadStudioServerState();
  const offers = storeId ? state.offers.filter((o) => o.storeId === storeId) : state.offers;
  return NextResponse.json({ ok: true, offers });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = offerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid offer payload." }, { status: 422 });
  }

  const state = await loadStudioServerState();
  const store = state.stores[parsed.data.storeId];
  if (!store) return NextResponse.json({ ok: false, error: "Store not found." }, { status: 404 });

  if (
    !hasStorePermission({
      actorEmail: parsed.data.actorEmail,
      storeOwnerEmail: store.ownerEmail,
      permission: "MANAGE_OFFERS",
      teamGrants: state.teamGrants.filter((g) => g.storeId === store.id),
    })
  ) {
    return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }

  // Enforce Bio Plan limits on Digital Products & Courses
  if (parsed.data.type === "DIGITAL_DOWNLOAD" || parsed.data.type === "COURSE") {
    const { plans } = await getAllUnifiedPlans();
    const storeOffers = state.offers.filter((o) => o.storeId === store.id);
    const productCount = storeOffers.filter((o) => o.type === "DIGITAL_DOWNLOAD").length;
    const courseCount = storeOffers.filter((o) => o.type === "COURSE").length;
    const ownerSub = state.subscriptions[store.ownerEmail] ?? Object.values(state.subscriptions).find((s) => s.coveredStoreIds?.includes(store.id));
    const limitCheck = checkBioSellingLimit({
      planTierOrSlug: ownerSub?.planCode || "FREE",
      offerType: parsed.data.type,
      currentProductCount: productCount,
      currentCourseCount: courseCount,
      plans,
    });
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { ok: false, error: limitCheck.reason || "Bio plan selling limit reached.", code: "PLAN_LIMIT_REACHED" },
        { status: 403 }
      );
    }
  }

  const slug = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || `offer-${Date.now().toString(36)}`;

  const now = new Date().toISOString();
  const offer = {
    id: `offer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    storeId: store.id,
    slug,
    type: parsed.data.type,
    title: parsed.data.title,
    subtitle: parsed.data.subtitle,
    description: parsed.data.description,
    currency: parsed.data.currency,
    priceMinor: parsed.data.priceMinor,
    priceVersion: 1,
    status: parsed.data.status,
    fulfillmentNote: "Configured in Creator Studio.",
    accessDuration: "Per offer terms",
    refundPolicy: "See seller policy before checkout.",
    salesCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await saveStudioServerState({
    ...state,
    offers: [offer, ...state.offers],
  });

  return NextResponse.json({ ok: true, offer }, { status: 201 });
}
