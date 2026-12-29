"use client";

import { useState, useEffect, useCallback } from "react";
import {
  DEFAULT_UNIFIED_PLANS,
  type PlanCategory,
  type UnifiedPlanDef,
} from "@/lib/unified-plans";

const PLANS_UPDATED_EVENT = "degepe:unified-plans-updated";

export function notifyUnifiedPlansUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PLANS_UPDATED_EVENT));
  }
}

export function useUnifiedPlans(category?: PlanCategory) {
  const [allPlans, setAllPlans] = useState<UnifiedPlanDef[]>(DEFAULT_UNIFIED_PLANS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const qs = category ? `?category=${encodeURIComponent(category)}` : "";
      const res = await fetch(`/api/v1/plans${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; plans?: UnifiedPlanDef[] };
      if (data.ok && Array.isArray(data.plans) && data.plans.length > 0) {
        setAllPlans(data.plans);
      }
    } catch {
      // Keep default fallback
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void refresh();
    const handler = () => void refresh();
    window.addEventListener(PLANS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(PLANS_UPDATED_EVENT, handler);
  }, [refresh]);

  const plans = category
    ? allPlans
        .filter((p) => p.category === category && p.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : allPlans;

  return { plans, loading, refresh };
}

const ACTIVE_PLAN_STORAGE_KEY = "degepe_active_role_plans_v1";

export function readActiveRolePlanId(category: PlanCategory, ownerEmail: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_PLAN_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[`${category}:${ownerEmail.toLowerCase()}`] || null;
  } catch {
    return null;
  }
}

export function saveActiveRolePlanId(
  category: PlanCategory,
  ownerEmail: string,
  planId: string
) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(ACTIVE_PLAN_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[`${category}:${ownerEmail.toLowerCase()}`] = planId;
    window.localStorage.setItem(ACTIVE_PLAN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
