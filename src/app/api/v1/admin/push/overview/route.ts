import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/push-admin-auth";
import {
  getPushStats,
  listPushCampaigns,
  listSubscriptionsAdmin,
} from "@/lib/push-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  try {
    const [stats, campaigns, subscriptions] = await Promise.all([
      getPushStats(),
      listPushCampaigns(50),
      listSubscriptionsAdmin(200),
    ]);
    return NextResponse.json({ ok: true, stats, campaigns, subscriptions });
  } catch (err) {
    console.error("[GET /api/v1/admin/push/overview] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not load push notification overview." },
      { status: 500 }
    );
  }
}
