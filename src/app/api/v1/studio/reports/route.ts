import { NextRequest, NextResponse } from "next/server";
import { loadStudioServerState } from "@/services/creator-studio/server-state";
import { computeStudioFunnel } from "@/services/creator-studio/workflow";

export async function GET(req: NextRequest) {
  const storeId = req.nextUrl.searchParams.get("storeId");
  const state = await loadStudioServerState();
  const orders = storeId
    ? state.orders.filter((o) => o.storeId === storeId)
    : state.orders;

  const storeOrders = orders.filter((o) => o.purpose === "STORE_ORDER" && o.status === "SUCCEEDED");
  const gmvInrMinor = storeOrders
    .filter((o) => o.currency === "INR")
    .reduce((sum, o) => sum + o.totalPayableMinor, 0);
  const platformFeesInrMinor = storeOrders
    .filter((o) => o.currency === "INR")
    .reduce((sum, o) => sum + o.platformFeeMinor, 0);
  const sellerNetInrMinor = storeOrders
    .filter((o) => o.currency === "INR")
    .reduce((sum, o) => sum + o.sellerNetMinor, 0);

  const funnel = storeId
    ? computeStudioFunnel({
        events: state.analyticsEvents,
        orders: state.orders,
        storeId,
        baselineVisits: state.stores[storeId]?.lifetimeVisits ?? 0,
      })
    : null;

  return NextResponse.json({
    ok: true,
    reportingNote: "Store GMV, Degepe platform fees, and sponsored promotions are strictly separated.",
    currency: "INR",
    gmvMinor: gmvInrMinor,
    platformFeesMinor: platformFeesInrMinor,
    sellerNetMinor: sellerNetInrMinor,
    ordersCount: storeOrders.length,
    funnel,
  });
}
