import { NextRequest, NextResponse } from "next/server";
import { getAllUnifiedPlans } from "@/lib/unified-plans-server";
import type { PlanCategory } from "@/lib/unified-plans";

const VALID_CATEGORIES = new Set<PlanCategory>([
  "BIO",
  "CPC",
  "PROMOTION",
  "BRAND",
  "AGENCY",
  "ADVERTISER",
]);

export async function GET(req: NextRequest) {
  try {
    const catParam = (req.nextUrl.searchParams.get("category") || "").toUpperCase() as PlanCategory;
    const { plans, source } = await getAllUnifiedPlans();
    const active = plans.filter((p) => p.isActive);
    const filtered =
      catParam && VALID_CATEGORIES.has(catParam)
        ? active.filter((p) => p.category === catParam)
        : active;

    return NextResponse.json({
      ok: true,
      source,
      plans: filtered.sort((a, b) => a.sortOrder - b.sortOrder),
    });
  } catch (err) {
    console.error("[GET /api/v1/plans] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not load plans." },
      { status: 500 }
    );
  }
}
