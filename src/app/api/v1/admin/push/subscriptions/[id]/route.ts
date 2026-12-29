import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/push-admin-auth";
import { removePushSubscriptionById } from "@/lib/push-store";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ ok: false, error: "Subscription id is required." }, { status: 400 });
  }
  const removed = await removePushSubscriptionById(id);
  return NextResponse.json({ ok: true, removed });
}
