import { NextRequest, NextResponse } from "next/server";
import { verifySignedDownloadToken } from "@/services/creator-studio/server-crypto";
import { loadStudioServerState } from "@/services/creator-studio/server-state";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const secret = process.env.STUDIO_DOWNLOAD_SECRET || "dev-local-studio-download-secret";
  const check = verifySignedDownloadToken(token, secret);
  if (!check.valid || !check.payload) {
    return NextResponse.json(
      { ok: false, error: check.reason ?? "Invalid or expired download link." },
      { status: 403 }
    );
  }

  const state = await loadStudioServerState();
  const ent = state.entitlements.find(
    (e) =>
      e.id === check.payload!.entitlementId &&
      e.buyerEmail.toLowerCase() === check.payload!.buyerEmail.toLowerCase() &&
      e.status === "ACTIVE"
  );
  if (!ent) {
    return NextResponse.json(
      { ok: false, error: "Access revoked or entitlement not found." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    entitlementId: ent.id,
    offerTitle: ent.offerTitle,
    note: "Verified entitlement. Private R2/S3 signed stream activates once bucket credentials are configured.",
  });
}
