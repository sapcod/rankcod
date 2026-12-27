import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState } from "@/services/creator-studio/server-state";
import { matchAutomationRule } from "@/services/creator-studio/workflow";

const schema = z.object({
  storeId: z.string().min(2),
  commentText: z.string().min(1).max(500),
  commenterHandle: z.string().min(1).max(80),
  triggerType: z.enum(["COMMENT", "INBOUND_DM", "STORY_REPLY"]).default("COMMENT"),
});

/**
 * Development-only simulator. NEVER calls external Meta APIs or sends real messages.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid simulator input." }, { status: 422 });
  }

  const state = await loadStudioServerState();
  const store = state.stores[parsed.data.storeId];
  if (!store) return NextResponse.json({ ok: false, error: "Store not found." }, { status: 404 });

  const result = matchAutomationRule({
    commentText: parsed.data.commentText,
    commenterHandle: parsed.data.commenterHandle,
    creatorHandle: store.handle,
    rules: state.automations.filter((a) => a.storeId === store.id),
    triggerType: parsed.data.triggerType,
  });

  return NextResponse.json({
    ok: true,
    simulatedOnly: true,
    externalMessageSent: false,
    ...result,
  });
}
