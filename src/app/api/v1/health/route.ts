import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { ensureAppStateTable } from "@/lib/mysql-state";
import { APP_VERSION_CONFIG } from "@/config/app-version";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDatabase = isDatabaseConfigured();
  const hasRedis = Boolean(process.env.REDIS_URL);
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);
  const hasPayPal = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const hasAiKey = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  let databaseReachable = false;
  let stateSnapshotsCount = 0;
  let databaseError: string | undefined;

  if (hasDatabase) {
    try {
      const ensured = await ensureAppStateTable();
      if (ensured) {
        stateSnapshotsCount = await prisma.appStateSnapshot.count();
        databaseReachable = true;
      } else {
        databaseError = "Could not verify or create app_state_snapshots table.";
      }
    } catch (err) {
      databaseError = err instanceof Error ? err.message : "Database ping failed";
    }
  }

  return NextResponse.json(
    {
      status: "ok",
      service: "degepe-ecosystem",
      version: APP_VERSION_CONFIG.version,
      build: APP_VERSION_CONFIG.build,
      timestamp: new Date().toISOString(),
      runtime: {
        node: process.version,
        mode: databaseReachable ? "mysql-connected" : hasDatabase ? "mysql-error" : "local-demo-mode",
      },
      integrations: {
        database: hasDatabase ? "configured" : "not_configured",
        databaseReachable,
        databaseDialect: "mysql",
        stateSnapshotsCount,
        ...(databaseError ? { databaseError } : {}),
        redis: hasRedis ? "configured" : "not_configured",
        stripe: hasStripe ? "configured" : "not_configured",
        paypal: hasPayPal ? "configured" : "not_configured",
        razorpay: hasRazorpay ? "configured" : "not_configured",
        aiProvider: hasAiKey ? "configured" : "local_template_mode",
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
