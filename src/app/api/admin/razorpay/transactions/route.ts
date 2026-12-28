import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";
import { listRazorpayTransactions } from "@/lib/razorpay-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production") return true;
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) return true;
  const signedUser = await getSignedSessionUser();
  return signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const sp = req.nextUrl.searchParams;
  const result = await listRazorpayTransactions({
    status: sp.get("status") || "ALL",
    mode: sp.get("mode") || "ALL",
    purpose: sp.get("purpose") || "ALL",
    q: sp.get("q") || "",
    limit: Number(sp.get("limit") || 200),
  });
  return NextResponse.json({ ok: true, ...result });
}
