import { NextRequest, NextResponse } from "next/server";
import { loadStudioServerState } from "@/services/creator-studio/server-state";
import { buildSafeContactsCsv } from "@/services/creator-studio/security";
import { formatStudioMoney } from "@/services/creator-studio/pricing";

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get("storeId") || "";
  const state = await loadStudioServerState();
  const rows = state.contacts
    .filter((c) => !storeId || c.storeId === storeId)
    .map((c) => ({
      name: c.name,
      email: c.email,
      source: c.source,
      tags: c.tags,
      totalSpent: formatStudioMoney(c.totalSpentMinor, "INR"),
      ordersCount: c.ordersCount,
      marketingConsent: c.marketingConsent,
      unsubscribed: c.unsubscribed,
      createdAt: c.createdAt,
    }));

  const csv = buildSafeContactsCsv(rows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="degepe-studio-contacts.csv"',
      "Cache-Control": "no-store",
    },
  });
}
