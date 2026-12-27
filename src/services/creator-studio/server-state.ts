import { readStateSnapshot, writeStateSnapshot } from "@/lib/mysql-state";
import { buildAnanyaFixtureState, buildEmptyStudioState, isDevFixtureEnabled } from "./fixture";
import type { StudioState } from "./types";

const STATE_KEY = "degepe_creator_studio_v1" as const;

let memoryFallback: StudioState | null = null;
const processedWebhookEvents = new Set<string>();
const recoveryRateLimits = new Map<string, number[]>();

export async function loadStudioServerState(): Promise<StudioState> {
  const snap = await readStateSnapshot(STATE_KEY);
  if (snap.connected && snap.found && snap.value && typeof snap.value === "object") {
    return snap.value as StudioState;
  }
  if (!memoryFallback) {
    memoryFallback = isDevFixtureEnabled() ? buildAnanyaFixtureState() : buildEmptyStudioState();
  }
  return memoryFallback;
}

export async function saveStudioServerState(next: StudioState): Promise<{ saved: boolean; version?: number }> {
  memoryFallback = next;
  const res = await writeStateSnapshot(STATE_KEY, next);
  return { saved: res.saved, version: res.version };
}

export function isDuplicateWebhookEvent(provider: string, accountId: string, eventId: string): boolean {
  const key = `${provider}:${accountId}:${eventId}`;
  if (processedWebhookEvents.has(key)) return true;
  processedWebhookEvents.add(key);
  return false;
}

export function checkRecoveryRateLimit(key: string, maxRequests = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  const prev = (recoveryRateLimits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (prev.length >= maxRequests) {
    recoveryRateLimits.set(key, prev);
    return false;
  }
  prev.push(now);
  recoveryRateLimits.set(key, prev);
  return true;
}
