import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { checkoutQuoteSchema } from "@/lib/validation";
import { calculateBidIncrement } from "@/services/bidding";
import { buildCheckoutQuote } from "@/services/payments";
import { getUtcPeriodBounds } from "@/services/competitions";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { type: competitionId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = checkoutQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const competition = await prisma.competition.findUnique({ where: { id: competitionId } });
    if (!competition || !competition.isActive) {
      return NextResponse.json({ error: "Competition not found." }, { status: 404 });
    }

    const listing = await prisma.listing.findUnique({ where: { id: parsed.data.listingId } });
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    if (listing.ownerId !== user.id) {
      return NextResponse.json({ error: "You can only bid on your own listing." }, { status: 403 });
    }
    if (!["APPROVED", "ACTIVE"].includes(listing.status)) {
      return NextResponse.json(
        { error: "Listing must be approved and not suspended before bidding." },
        { status: 409 }
      );
    }

    const bounds = getUtcPeriodBounds(competition.type);
    const period = await prisma.competitionPeriod.upsert({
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

    const entry = await prisma.competitionEntry.findUnique({
      where: {
        competitionPeriodId_listingId: {
          competitionPeriodId: period.id,
          listingId: listing.id,
        },
      },
    });

    const calc = calculateBidIncrement({
      currentBidUsdCents: entry?.currentBidUsdCents ?? 0,
      desiredTotalUsdCents: parsed.data.desiredTotalUsdCents,
    });

    if (!calc.allowed) {
      return NextResponse.json({ error: calc.error, requirement: calc }, { status: 400 });
    }

    const currency = parsed.data.checkoutCurrency.toUpperCase();
    const fxRateRecord = await prisma.currencyRate.findFirst({
      where: { baseCurrency: "USD", quoteCurrency: currency },
      orderBy: { capturedAt: "desc" },
    });

    if (currency !== "USD" && !fxRateRecord) {
      return NextResponse.json(
        { error: `No active exchange rate available for ${currency}. Please checkout in USD.` },
        { status: 400 }
      );
    }

    const rate = currency === "USD" ? 1 : Number(fxRateRecord!.rateDecimal);
    const quoteOutput = buildCheckoutQuote({
      usdAmountCents: calc.additionalPayableUsdCents,
      checkoutCurrency: currency,
      exchangeRate: rate,
      rateSource: currency === "USD" ? "base-usd" : fxRateRecord!.source,
      feeAmountCents: 0,
      taxRateBps: 0,
    });

    const savedQuote = await prisma.checkoutQuote.create({
      data: {
        currencyRateId: fxRateRecord?.id ?? null,
        usdAmountCents: quoteOutput.usdAmountCents,
        checkoutCurrency: quoteOutput.checkoutCurrency,
        checkoutAmountMinor: quoteOutput.checkoutAmountMinor,
        exchangeRateSnapshot: quoteOutput.exchangeRateSnapshot,
        rateSource: quoteOutput.rateSource,
        feeAmountCents: quoteOutput.feeAmountCents,
        taxAmountCents: quoteOutput.taxAmountCents,
        totalPayableMinor: quoteOutput.totalPayableMinor,
        expiresAt: quoteOutput.expiresAt,
      },
    });

    return NextResponse.json({
      quote: savedQuote,
      bidCalculation: calc,
      competitionPeriod: bounds,
      refundPolicy: "Promotional bids are generally non-refundable once confirmed except where required by law or duplicate charge.",
    }, { status: 201 });
  } catch (err) {
    console.error("POST checkout-quote error:", err);
    return NextResponse.json({ error: "Failed to create checkout quote." }, { status: 500 });
  }
}
