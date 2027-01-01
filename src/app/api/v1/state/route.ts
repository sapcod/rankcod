import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_STATE_KEYS,
  isAllowedStateKey,
  readAllStateSnapshots,
  readStateMeta,
  readStateSnapshot,
  writeStateSnapshot,
} from "@/lib/mysql-state";
import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const meta = req.nextUrl.searchParams.get("meta");
    if (meta === "1") {
      const result = await readStateMeta();
      return NextResponse.json(
        { ok: true, ...result },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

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

    const keysParam = req.nextUrl.searchParams.get("keys");
    if (keysParam) {
      const requested = keysParam
        .split(",")
        .map((k) => k.trim())
        .filter((k) => isAllowedStateKey(k));
      if (requested.length === 0) {
        return NextResponse.json(
          { error: "No valid state keys provided", allowedKeys: ALLOWED_STATE_KEYS },
          { status: 400 }
        );
      }
      const items: Record<string, { value: unknown; version: number; updatedAt: string }> = {};
      let connected = false;
      const results = await Promise.all(
        requested.map(async (k) => ({ key: k, data: await readStateSnapshot(k) }))
      );
      for (const { key: k, data } of results) {
        if (data.connected) connected = true;
        if (data.found && data.value !== undefined) {
          items[k] = {
            value: data.value,
            version: data.version ?? 1,
            updatedAt: data.updatedAt ?? new Date().toISOString(),
          };
        }
      }
      return NextResponse.json(
        { ok: true, connected, items },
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
  const isProd = process.env.NODE_ENV === "production";
  const allowDemoSync = process.env.ALLOW_UNAUTHENTICATED_STATE_SYNC === "true";

  try {
    const body = (await req.json()) as {
      key?: string;
      value?: unknown;
      expectedVersion?: number;
    };
    const key = typeof body?.key === "string" ? body.key.trim() : "";

    if (!key || !isAllowedStateKey(key)) {
      return NextResponse.json(
        { error: "Invalid or missing state key", allowedKeys: ALLOWED_STATE_KEYS },
        { status: 400 }
      );
    }

    if (isProd && !allowDemoSync) {
      const prismaUser = await getSessionUser();
      const signedUser = prismaUser ? null : await getSignedSessionUser();
      if (!prismaUser && !signedUser) {
        return NextResponse.json(
          { error: "Authentication required to persist state snapshots." },
          { status: 401 }
        );
      }
      const isAdmin = prismaUser
        ? hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])
        : signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN";
      if (
        (key === "app_version_config" ||
          key === "degepe_promo_popups_v1" ||
          key === "degepe_gallery_v1" ||
          key === "degepe_site_background_v1") &&
        !isAdmin
      ) {
        return NextResponse.json(
          { error: "Admin role required to update this configuration." },
          { status: 403 }
        );
      }
      // Note: creators/users update their own bioPages / creatorMedia inside crestrank_platform_v1
      // while privileged keys stay restricted to authenticated sessions.
    }

    if (body.value === undefined) {
      return NextResponse.json({ error: "Missing value payload" }, { status: 400 });
    }

    const expectedVersion =
      typeof body.expectedVersion === "number" && Number.isFinite(body.expectedVersion)
        ? body.expectedVersion
        : undefined;

    const result = await writeStateSnapshot(key, body.value, expectedVersion);
    if (result.conflict) {
      return NextResponse.json(
        {
          ok: false,
          key,
          ...result,
        },
        { status: 409 }
      );
    }
    if (!result.saved) {
      const isValidation = result.reason?.includes("empty object");
      return NextResponse.json(
        {
          ok: false,
          saved: false,
          error: result.reason ?? "Database unavailable",
        },
        { status: isValidation ? 400 : 503 }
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
