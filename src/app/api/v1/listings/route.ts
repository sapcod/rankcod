import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createListingSchema } from "@/lib/validation";
import { validateAndNormalizePublicUrl } from "@/lib/url-security";
import { slugify } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const platform = searchParams.get("platform");
  const country = searchParams.get("country");
  const search = searchParams.get("search");
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 50)));
  const offset = Math.max(0, Number(searchParams.get("offset") || 0));

  try {
    const listings = await prisma.listing.findMany({
      where: {
        status: { in: ["APPROVED", "ACTIVE"] },
        ...(category ? { primaryCategory: { slug: category } } : {}),
        ...(platform ? { platform: { slug: platform } } : {}),
        ...(country ? { countryCode: country.toUpperCase() } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: "insensitive" } },
                { displayName: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        platform: { select: { name: true, slug: true } },
        primaryCategory: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    });

    return NextResponse.json({
      listings,
      pagination: { limit, offset, count: listings.length },
      sponsoredDisclosure: "Active leaderboard positions reflect paid promotional bids.",
    });
  } catch (err) {
    console.error("GET /listings error:", err);
    return NextResponse.json({ error: "Database unavailable.", listings: [] }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const rl = checkRateLimit(`create-listing:${user.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  try {
    const platform = await prisma.platform.findUnique({ where: { id: parsed.data.platformId } });
    if (!platform || platform.status !== "ACTIVE") {
      return NextResponse.json({ error: "Selected platform is unavailable." }, { status: 400 });
    }

    const blockedDomains = await prisma.blockedDomain.findMany({
      where: { isActive: true },
      select: { domain: true },
    });

    const urlCheck = validateAndNormalizePublicUrl(parsed.data.publicUrl, {
      expectedDomain: platform.officialDomain || null,
      blockedDomains: blockedDomains.map((b) => b.domain),
    });

    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      return NextResponse.json({ error: urlCheck.error ?? "Invalid URL." }, { status: 400 });
    }

    const duplicate = await prisma.listing.findUnique({
      where: { normalizedUrl: urlCheck.normalizedUrl },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "A listing for this normalized URL already exists." },
        { status: 409 }
      );
    }

    const initialStatus = parsed.data.submitImmediately ? "PENDING_REVIEW" : "DRAFT";
    const slug = `${slugify(parsed.data.displayName)}-${Date.now().toString(36)}`;

    const listing = await prisma.$transaction(async (tx) => {
      const created = await tx.listing.create({
        data: {
          ownerId: user.id,
          platformId: parsed.data.platformId,
          primaryCategoryId: parsed.data.primaryCategoryId,
          subcategoryId: parsed.data.subcategoryId ?? null,
          slug,
          title: parsed.data.title,
          displayName: parsed.data.displayName,
          description: parsed.data.description,
          publicUrl: parsed.data.publicUrl,
          normalizedUrl: urlCheck.normalizedUrl!,
          countryCode: parsed.data.countryCode,
          languageCode: parsed.data.languageCode,
          logoUrl: parsed.data.logoUrl ?? null,
          bannerUrl: parsed.data.bannerUrl ?? null,
          privateContactEmail: parsed.data.privateContactEmail,
          ownershipConfirmed: parsed.data.ownershipConfirmed,
          status: initialStatus,
        },
      });

      await tx.listingStatusHistory.create({
        data: {
          listingId: created.id,
          fromStatus: null,
          toStatus: initialStatus,
          changedBy: user.id,
          reason: "Initial submission",
        },
      });

      return created;
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    console.error("POST /listings error:", err);
    return NextResponse.json({ error: "Failed to create listing." }, { status: 500 });
  }
}
