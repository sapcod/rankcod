import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createCheckoutSchema } from "@/lib/validation";
import { getUtcPeriodBounds } from "@/services/competitions";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 422 });
  }

  try {
    // Idempotency check
    const existingOrder = await prisma.paymentOrder.findUnique({
      where: { idempotencyKey: parsed.data.idempotencyKey },
    });
    if (existingOrder) {
      return NextResponse.json({ paymentOrder: existingOrder, idempotentReplay: true });
    }

    const quote = await prisma.checkoutQuote.findUnique({ where: { id: parsed.data.quoteId } });
    if (!quote || quote.expiresAt < new Date()) {
      return NextResponse.json({ error: "Checkout quote is invalid or expired." }, { status: 409 });
    }

    const competition = await prisma.competition.findUnique({ where: { id: parsed.data.competitionId } });
    if (!competition) return NextResponse.json({ error: "Competition not found." }, { status: 404 });

    const listing = await prisma.listing.findUnique({ where: { id: parsed.data.listingId } });
    if (!listing || listing.ownerId !== user.id) {
      return NextResponse.json({ error: "Listing not found or unauthorized." }, { status: 403 });
    }
    if (!["APPROVED", "ACTIVE"].includes(listing.status)) {
      return NextResponse.json({ error: "Listing is not eligible to accept bids." }, { status: 409 });
    }

    const bounds = getUtcPeriodBounds(competition.type);
    const providerCode = parsed.data.provider ?? process.env.PAYMENT_DEFAULT_PROVIDER ?? "sandbox";

    const paymentOrder = await prisma.$transaction(async (tx) => {
      const period = await tx.competitionPeriod.upsert({
        where: {
          competitionId_periodKey: {
            competitionId: competition.id,
            periodKey: bounds.periodKey,
          },
        },
        update: {},
        create: {
          competitionId: competition.id,
          periodKey: bounds.periodKey,
          startsAt: bounds.startsAt,
          endsAt: bounds.endsAt,
          status: "ACTIVE",
        },
      });

      const entry = await tx.competitionEntry.upsert({
        where: {
          competitionPeriodId_listingId: {
            competitionPeriodId: period.id,
            listingId: listing.id,
          },
        },
        update: {},
        create: {
          competitionPeriodId: period.id,
          listingId: listing.id,
        },
      });

      // Enforce ONE pending checkout per listing and competition period
      const existingPending = await tx.paymentOrder.findFirst({
        where: {
          competitionEntryId: entry.id,
          status: { in: ["CREATED", "PENDING"] },
        },
      });
      if (existingPending) {
        throw new Error("PENDING_CHECKOUT_EXISTS");
      }

      return tx.paymentOrder.create({
        data: {
          userId: user.id,
          competitionEntryId: entry.id,
          checkoutQuoteId: quote.id,
          provider: providerCode,
          idempotencyKey: parsed.data.idempotencyKey,
          status: "PENDING",
          usdAmountCents: quote.usdAmountCents,
          checkoutCurrency: quote.checkoutCurrency,
          checkoutAmountMinor: quote.checkoutAmountMinor,
          exchangeRateSnapshot: quote.exchangeRateSnapshot,
          feeAmountCents: quote.feeAmountCents,
          taxAmountCents: quote.taxAmountCents,
        },
      });
    });

    return NextResponse.json({ paymentOrder }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "PENDING_CHECKOUT_EXISTS") {
      return NextResponse.json(
        { error: "A pending checkout already exists for this listing and competition period." },
        { status: 409 }
      );
    }
    console.error("POST /payments/create-checkout error:", err);
    return NextResponse.json({ error: "Failed to initiate checkout." }, { status: 500 });
  }
}
