import { NextResponse } from "next/server";
import { loadStudioServerState } from "@/services/creator-studio/server-state";

export async function GET() {
  const state = await loadStudioServerState();
  return NextResponse.json({
    ok: true,
    flags: state.flags,
    planVersions: state.planVersions,
    storesCount: Object.keys(state.stores).length,
    offersCount: state.offers.length,
  });
}
