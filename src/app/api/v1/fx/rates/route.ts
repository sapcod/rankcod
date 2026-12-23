import { NextResponse } from "next/server";
import { EXCHANGE_RATES } from "@/data/demo-data";

export const revalidate = 600; // 10-minute server cache

interface LiveFxResponse {
  source: string;
  isLive: boolean;
  updatedAt: string;
  rates: Record<string, number>;
}

const TRACKED_CURRENCIES = ["USD", "INR", "EUR", "GBP", "CAD", "AUD", "AED", "SGD", "JPY"];

export async function GET() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: controller.signal,
      next: { revalidate: 600 },
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        result?: string;
        time_last_update_utc?: string;
        rates?: Record<string, number>;
      };
      if (json.result === "success" && json.rates) {
        const picked: Record<string, number> = { USD: 1 };
        for (const code of TRACKED_CURRENCIES) {
          const val = json.rates[code];
          if (typeof val === "number" && Number.isFinite(val) && val > 0) {
            picked[code] = Number(val.toFixed(4));
          }
        }
        const payload: LiveFxResponse = {
          source: "open.er-api.com (Live USD FX)",
          isLive: true,
          updatedAt: json.time_last_update_utc ?? new Date().toISOString(),
          rates: picked,
        };
        return NextResponse.json(payload);
      }
    }
  } catch {
    // Graceful fallback when network is unavailable
  }

  const fallback: LiveFxResponse = {
    source: "Cached Snapshot (FX feed offline)",
    isLive: false,
    updatedAt: new Date().toISOString(),
    rates: {
      ...EXCHANGE_RATES,
      AED: 3.6725,
      SGD: 1.34,
      JPY: 155,
    },
  };
  return NextResponse.json(fallback);
}
