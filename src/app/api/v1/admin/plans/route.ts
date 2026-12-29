import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import {
  getAllUnifiedPlans,
  saveAllUnifiedPlans,
} from "@/lib/unified-plans-server";
import {
  DEFAULT_UNIFIED_PLANS,
  type UnifiedPlanDef,
} from "@/lib/unified-plans";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

const NullableNonNegInt = z.number().int().min(0).nullable().optional();

const PlanLimitsSchema = z
  .object({
    maxSocialAccounts: NullableNonNegInt,
    maxDigitalProducts: NullableNonNegInt,
    maxCourses: NullableNonNegInt,
    maxTotalOffers: NullableNonNegInt,
    maxFileSizeMb: NullableNonNegInt,
    allowsPaidSelling: z.boolean().optional(),
    allowsCustomDomain: z.boolean().optional(),
    allowsRemoveBranding: z.boolean().optional(),
    allowsAdvancedAnalytics: z.boolean().optional(),
    allowsAutomation: z.boolean().optional(),
    clickCredits: NullableNonNegInt,
    durationDays: NullableNonNegInt,
    maxActiveCampaigns: NullableNonNegInt,
    maxImpressions: NullableNonNegInt,
    allowedAdFormats: z.array(z.string()).optional(),
    platformFeePercent: z.number().min(0).max(100).nullable().optional(),
    maxManagedCreators: NullableNonNegInt,
    maxTeamSeats: NullableNonNegInt,
    maxMonthlyOutreach: NullableNonNegInt,
    verifiedBadgeIncluded: z.boolean().optional(),
    prioritySupport: z.boolean().optional(),
  })
  .default({});

const PlanSchema = z.object({
  id: z.string().min(2).max(120).optional(),
  slug: z.string().min(1).max(80),
  category: z.enum(["BIO", "CPC", "PROMOTION", "BRAND", "AGENCY", "ADVERTISER"]),
  name: z.string().min(2).max(100),
  tagline: z.string().max(260).default(""),
  badge: z.string().max(40).optional(),
  priceUsdCents: z.number().int().min(0).max(100_000_000),
  priceInrPaise: z.number().int().min(0).max(1_000_000_000),
  offerEnabled: z.boolean().optional().default(false),
  offerPriceUsdCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
  offerPriceInrPaise: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  offerLabel: z.string().max(50).optional(),
  offerEndsAt: z.string().max(64).nullable().optional(),
  billingInterval: z.enum(["MONTHLY", "QUARTERLY", "ANNUAL", "ONE_TIME"]),
  recommended: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(1),
  features: z.array(z.string().min(1).max(200)).default([]),
  limits: PlanLimitsSchema,
  ctaLabel: z.string().max(60).optional(),
});

export async function GET() {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { plans, source } = await getAllUnifiedPlans();
  return NextResponse.json({ ok: true, source, plans });
}

export async function POST(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();

    if (body?.action === "reset_defaults") {
      const saved = await saveAllUnifiedPlans(DEFAULT_UNIFIED_PLANS);
      return NextResponse.json({ ok: true, plans: saved, reset: true });
    }

    const parsed = PlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid plan details." },
        { status: 400 }
      );
    }

    const { plans } = await getAllUnifiedPlans();
    const id =
      parsed.data.id?.trim() ||
      `${parsed.data.category.toLowerCase()}-${parsed.data.slug
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")}-${Date.now().toString(36)}`;

    const newPlan: UnifiedPlanDef = {
      ...parsed.data,
      id,
      badge: parsed.data.badge?.trim() || undefined,
      offerLabel: parsed.data.offerLabel?.trim() || undefined,
      offerEndsAt: parsed.data.offerEndsAt?.trim() || null,
      ctaLabel: parsed.data.ctaLabel?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    const existingIdx = plans.findIndex((p) => p.id === id);
    const nextPlans =
      existingIdx >= 0
        ? plans.map((p, i) => (i === existingIdx ? newPlan : p))
        : [...plans, newPlan];

    const saved = await saveAllUnifiedPlans(nextPlans);
    return NextResponse.json({ ok: true, plan: newPlan, plans: saved }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/v1/admin/plans] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not save plan." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const parsed = PlanSchema.extend({ id: z.string().min(2) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid plan update." },
        { status: 400 }
      );
    }

    const { plans } = await getAllUnifiedPlans();
    const idx = plans.findIndex((p) => p.id === parsed.data.id);
    if (idx < 0) {
      return NextResponse.json({ ok: false, error: "Plan not found." }, { status: 404 });
    }

    const updated: UnifiedPlanDef = {
      ...parsed.data,
      badge: parsed.data.badge?.trim() || undefined,
      offerLabel: parsed.data.offerLabel?.trim() || undefined,
      offerEndsAt: parsed.data.offerEndsAt?.trim() || null,
      ctaLabel: parsed.data.ctaLabel?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    const nextPlans = plans.map((p, i) => (i === idx ? updated : p));
    const saved = await saveAllUnifiedPlans(nextPlans);
    return NextResponse.json({ ok: true, plan: updated, plans: saved });
  } catch (err) {
    console.error("[PUT /api/v1/admin/plans] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not update plan." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ ok: false, error: "Plan ID is required." }, { status: 400 });
    }
    const { plans } = await getAllUnifiedPlans();
    const nextPlans = plans.filter((p) => p.id !== id);
    if (nextPlans.length === plans.length) {
      return NextResponse.json({ ok: false, error: "Plan not found." }, { status: 404 });
    }
    const saved = await saveAllUnifiedPlans(nextPlans);
    return NextResponse.json({ ok: true, plans: saved });
  } catch (err) {
    console.error("[DELETE /api/v1/admin/plans] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not delete plan." },
      { status: 500 }
    );
  }
}
