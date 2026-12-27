import { NextRequest, NextResponse } from "next/server";
import { readAllStateSnapshots } from "@/lib/mysql-state";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import {
  generateUniqueUsernameSuggestions,
  normalizeUsername,
  validateUsernameFormat,
} from "@/services/username";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("username") ?? "";
  const current = normalizeUsername(req.nextUrl.searchParams.get("current") ?? "");
  const format = validateUsernameFormat(raw);
  const normalized = format.normalized;

  const taken = new Set<string>();

  // 1. Collect all usernames/slugs from live MySQL app_state_snapshots
  try {
    const snaps = await readAllStateSnapshots();
    const items = snaps.items ?? {};

    const platformVal = items["crestrank_platform_v1"]?.value as
      | { bioPages?: Record<string, { username?: string }> }
      | undefined;
    if (platformVal?.bioPages) {
      for (const [k, page] of Object.entries(platformVal.bioPages)) {
        taken.add(normalizeUsername(k));
        if (page?.username) taken.add(normalizeUsername(page.username));
      }
    }

    const profilesVal = items["degepe_account_profiles_v1"]?.value as
      | Record<string, { username?: string }>
      | undefined;
    if (profilesVal) {
      for (const prof of Object.values(profilesVal)) {
        if (prof?.username) taken.add(normalizeUsername(prof.username));
      }
    }

    const demoVal = items["crestrank_demo_state_v5"]?.value as
      | { listings?: Array<{ slug?: string }> }
      | undefined;
    if (Array.isArray(demoVal?.listings)) {
      for (const l of demoVal.listings) {
        if (l?.slug) taken.add(normalizeUsername(l.slug));
      }
    }
  } catch {
    // Gracefully fall back if snapshot store is offline
  }

  // 2. Also check Prisma listings table if database is configured
  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.listing.findMany({
        select: { slug: true },
        take: 1000,
      });
      for (const row of rows) {
        if (row.slug) taken.add(normalizeUsername(row.slug));
      }
    } catch {
      // Ignore if table doesn't exist in dev
    }
  }

  // User keeping their own current username is always allowed
  if (current) {
    taken.delete(current);
  }

  if (!format.valid) {
    return NextResponse.json(
      {
        ok: true,
        normalized,
        available: false,
        reason: format.reason,
        suggestions: generateUniqueUsernameSuggestions(raw || "creator", taken, 3),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const isTaken = taken.has(normalized);
  if (isTaken) {
    return NextResponse.json(
      {
        ok: true,
        normalized,
        available: false,
        reason: `@${normalized} is already taken. Try one of these unique usernames:`,
        suggestions: generateUniqueUsernameSuggestions(normalized, taken, 3),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      normalized,
      available: true,
      suggestions: generateUniqueUsernameSuggestions(normalized, new Set([...taken, normalized]), 3),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
