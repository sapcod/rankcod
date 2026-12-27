import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState, saveStudioServerState } from "@/services/creator-studio/server-state";
import { canHoldBookingSlot } from "@/services/creator-studio/workflow";

const schema = z.object({
  offerId: z.string().min(2),
  slotStart: z.string().min(10),
  slotEnd: z.string().min(10),
  buyerEmail: z.string().email(),
  holdMinutes: z.number().int().min(1).max(30).default(10),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid slot hold request." }, { status: 422 });
  }

  const state = await loadStudioServerState();
  const offer = state.offers.find((o) => o.id === parsed.data.offerId && o.type === "BOOKING");
  if (!offer) {
    return NextResponse.json({ ok: false, error: "Booking offer not found." }, { status: 404 });
  }

  const check = canHoldBookingSlot({
    offerId: offer.id,
    slotStartIso: parsed.data.slotStart,
    slotEndIso: parsed.data.slotEnd,
    buyerEmail: parsed.data.buyerEmail,
    existingHolds: state.slotHolds,
    confirmedOrderSlots: state.orders
      .filter((o) => o.items.some((i) => i.offerId === offer.id))
      .map((o) => ({ offerId: offer.id, slotStart: o.slotStart, slotEnd: o.slotEnd, status: o.status })),
  });
  if (!check.allowed) {
    return NextResponse.json({ ok: false, error: check.reason }, { status: 409 });
  }

  const expiresAt = new Date(Date.now() + parsed.data.holdMinutes * 60_000).toISOString();
  const hold = {
    id: `hold-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    offerId: offer.id,
    slotStart: parsed.data.slotStart,
    slotEnd: parsed.data.slotEnd,
    buyerEmail: parsed.data.buyerEmail.toLowerCase(),
    status: "HELD" as const,
    expiresAt,
  };

  await saveStudioServerState({
    ...state,
    slotHolds: [hold, ...state.slotHolds.filter((h) => new Date(h.expiresAt).getTime() > Date.now())],
  });

  return NextResponse.json({ ok: true, hold });
}
