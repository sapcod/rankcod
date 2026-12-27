import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState, saveStudioServerState } from "@/services/creator-studio/server-state";
import { hasStorePermission } from "@/services/creator-studio/workflow";

const draftSchema = z.object({
  storeId: z.string().min(2),
  actorEmail: z.string().email(),
  expectedVersion: z.number().int().nonnegative().optional(),
  displayName: z.string().min(1).max(80).optional(),
  bio: z.string().max(300).optional(),
  blocks: z.array(z.any()).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = draftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid draft payload." }, { status: 422 });
  }

  const state = await loadStudioServerState();
  const store = state.stores[parsed.data.storeId];
  if (!store) {
    return NextResponse.json({ ok: false, error: "Store not found." }, { status: 404 });
  }

  const allowed = hasStorePermission({
    actorEmail: parsed.data.actorEmail,
    storeOwnerEmail: store.ownerEmail,
    permission: "EDIT_DRAFT",
    teamGrants: state.teamGrants.filter((g) => g.storeId === store.id),
  });
  if (!allowed) {
    return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }

  if (
    typeof parsed.data.expectedVersion === "number" &&
    parsed.data.expectedVersion !== store.draftVersion
  ) {
    return NextResponse.json(
      {
        ok: false,
        conflict: true,
        error: "Draft was modified in another tab. Refresh before saving.",
        currentVersion: store.draftVersion,
      },
      { status: 409 }
    );
  }

  const nextStore = {
    ...store,
    displayName: parsed.data.displayName ?? store.displayName,
    bio: parsed.data.bio ?? store.bio,
    blocks: parsed.data.blocks ?? store.blocks,
    draftVersion: store.draftVersion + 1,
    hasUnpublishedChanges: true,
    updatedAt: new Date().toISOString(),
  };

  await saveStudioServerState({
    ...state,
    stores: { ...state.stores, [store.id]: nextStore },
  });

  return NextResponse.json({
    ok: true,
    draftVersion: nextStore.draftVersion,
    updatedAt: nextStore.updatedAt,
  });
}
