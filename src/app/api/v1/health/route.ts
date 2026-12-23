import { NextResponse } from "next/server";

export async function GET() {
  const hasDatabase = Boolean(process.env.DATABASE_URL);
  const hasRedis = Boolean(process.env.REDIS_URL);
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY);
  const hasPayPal = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  const hasRazorpay = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const hasAiKey = Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  return NextResponse.json({
    status: "ok",
    service: "degepe-ecosystem",
    timestamp: new Date().toISOString(),
    runtime: {
      node: process.version,
      mode: hasDatabase ? "database-connected" : "local-demo-mode",
    },
    integrations: {
      database: hasDatabase ? "configured" : "not_configured",
      databaseDialect: "mysql",
      redis: hasRedis ? "configured" : "not_configured",
      stripe: hasStripe ? "configured" : "not_configured",
      paypal: hasPayPal ? "configured" : "not_configured",
      razorpay: hasRazorpay ? "configured" : "not_configured",
      aiProvider: hasAiKey ? "configured" : "local_template_mode",
    },
  });
}
