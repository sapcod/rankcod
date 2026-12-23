import { NextResponse } from "next/server";
import { SUBSCRIPTION_PLANS } from "@/services/subscriptions";

export async function GET() {
  return NextResponse.json({
    currency: "USD",
    billingCycle: "MONTHLY",
    downgradePolicy:
      "Excess social accounts are preserved and hidden after the grace period, never deleted.",
    plans: SUBSCRIPTION_PLANS,
  });
}
