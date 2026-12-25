import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_STATE_KEYS,
  isAllowedStateKey,
  readAllStateSnapshots,
  readStateSnapshot,
  writeStateSnapshot,
} from "@/lib/mysql-state";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const key = req.nextUrl.searchParams.get("key");
    if (key) {
      if (!isAllowedStateKey(key)) {
        return NextResponse.json(
          { error: "Invalid state key", allowedKeys: ALLOWED_STATE_KEYS },
          { status: 400 }
        );
      }
      const result = await readStateSnapshot(key);
      return NextResponse.json(
        { ok: true, key, ...result },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    const result = await readAllStateSnapshots();
    return NextResponse.json(
      { ok: true, ...result },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("[GET /api/v1/state] error:", err);
    return NextResponse.json(
      {
        ok: false,
        connected: false,
        error: "Database read failed",
        details: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 503 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as { key?: string; value?: unknown };
    const key = typeof body?.key === "string" ? body.key.trim() : "";

    if (!key || !isAllowedStateKey(key)) {
      return NextResponse.json(
        { error: "Invalid or missing state key", allowedKeys: ALLOWED_STATE_KEYS },
        { status: 400 }
      );
    }

    if (body.value === undefined) {
      return NextResponse.json({ error: "Missing value payload" }, { status: 400 });
    }

    const result = await writeStateSnapshot(key, body.value);
    if (!result.saved) {
      return NextResponse.json(
        {
          ok: false,
          saved: false,
          error: result.reason ?? "Database unavailable",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      key,
      ...result,
    });
  } catch (err) {
    console.error("[PUT /api/v1/state] error:", err);
    return NextResponse.json(
      {
        ok: false,
        saved: false,
        error: "Database write failed",
        details: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 503 }
    );
  }
}
