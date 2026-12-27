import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { loadStudioServerState, saveStudioServerState } from "@/services/creator-studio/server-state";
import { hasStorePermission } from "@/services/creator-studio/workflow";

const publishSchema = z.object({
  storeId: z.string().min(2),
  actorEmail: z.string().email(),
  action: z.enum(["PUBLISH", "UNPUBLISH", "ROLLBACK"]),
  revisionId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid publish request." }, { status: 422 });
  }

  const state = await loadStudioServerState();
  const store = state.stores[parsed.data.storeId];
  if (!store) return NextResponse.json({ ok: false, error: "Store not found." }, { status: 404 });

  if (
    !hasStorePermission({
      actorEmail: parsed.data.actorEmail,
      storeOwnerEmail: store.ownerEmail,
      permission: "PUBLISH",
      teamGrants: state.teamGrants.filter((g) => g.storeId === store.id),
    })
  ) {
    return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }

  const now = new Date().toISOString();
  if (parsed.data.action === "UNPUBLISH") {
    const updated = { ...store, status: "UNPUBLISHED" as const, updatedAt: now };
    await saveStudioServerState({ ...state, stores: { ...state.stores, [store.id]: updated } });
    return NextResponse.json({ ok: true, status: updated.status });
  }

  if (parsed.data.action === "ROLLBACK" && parsed.data.revisionId) {
    const rev = store.revisions.find((r) => r.id === parsed.data.revisionId);
    if (!rev) return NextResponse.json({ ok: false, error: "Revision not found." }, { status: 404 });
    const nextRev = {
      ...rev,
      id: `rev-${Date.now().toString(36)}`,
      revisionNumber: store.publishedVersion + 1,
      publishedAt: now,
      publishedBy: parsed.data.actorEmail,
      status: "PUBLISHED" as const,
    };
    const updated = {
      ...store,
      displayName: rev.displayName,
      bio: rev.bio,
      blocks: rev.blocks,
      template: rev.template,
      status: "LIVE" as const,
      publishedSnapshot: nextRev,
      publishedVersion: nextRev.revisionNumber,
      hasUnpublishedChanges: false,
      revisions: [nextRev, ...store.revisions],
      updatedAt: now,
    };
    await saveStudioServerState({ ...state, stores: { ...state.stores, [store.id]: updated } });
    return NextResponse.json({ ok: true, status: "LIVE", publishedVersion: nextRev.revisionNumber });
  }

  const nextRev = {
    id: `rev-${Date.now().toString(36)}`,
    revisionNumber: store.publishedVersion + 1,
    createdAt: now,
    publishedAt: now,
    publishedBy: parsed.data.actorEmail,
    status: "PUBLISHED" as const,
    displayName: store.displayName,
    bio: store.bio,
    avatarUrl: store.avatarUrl,
    coverUrl: store.coverUrl,
    template: store.template,
    themePalette: store.themePalette,
    themeMode: store.themeMode,
    buttonShape: store.buttonShape,
    hideBranding: store.hideBranding,
    socialLinks: { ...store.socialLinks },
    blocks: store.blocks.map((b) => ({ ...b })),
  };
  const updated = {
    ...store,
    status: "LIVE" as const,
    publishedSnapshot: nextRev,
    publishedVersion: nextRev.revisionNumber,
    hasUnpublishedChanges: false,
    revisions: [nextRev, ...store.revisions],
    updatedAt: now,
  };
  await saveStudioServerState({ ...state, stores: { ...state.stores, [store.id]: updated } });
  return NextResponse.json({ ok: true, status: "LIVE", publishedVersion: nextRev.revisionNumber });
}
