import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { reportListingSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`report:${ip}`, 5, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reportListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) return NextResponse.json({ error: "Listing not found." }, { status: 404 });

    const report = await prisma.listingReport.create({
      data: {
        listingId: id,
        reporterEmail: parsed.data.reporterEmail ?? null,
        reason: parsed.data.reason,
        details: parsed.data.details,
      },
    });

    return NextResponse.json({ report, message: "Thank you. Our moderation team will review this report." }, { status: 201 });
  } catch (err) {
    console.error("POST /listings/:id/report error:", err);
    return NextResponse.json({ error: "Failed to submit report." }, { status: 500 });
  }
}
