import { NextRequest, NextResponse } from "next/server";
import { loadStudioServerState } from "@/services/creator-studio/server-state";

/**
 * Public published bio page endpoint.
 * NEVER leaks drafts, unpublished revisions, private asset keys, or contact emails.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle } = await context.params;
  const norm = handle.trim().toLowerCase();
  const state = await loadStudioServerState();

  const store = Object.values(state.stores).find(
    (s) =>
      s.handle.toLowerCase() === norm ||
      s.aliases.some((a) => a.toLowerCase() === norm)
  );

  if (!store || store.status !== "LIVE" || !store.publishedSnapshot) {
    return NextResponse.json(
      { ok: false, error: "Published page not found." },
      { status: 404 }
    );
  }

  const snap = store.publishedSnapshot;
  const publicOffers = state.offers
    .filter((o) => o.storeId === store.id && o.status === "LIVE")
    .map((o) => ({
      id: o.id,
      slug: o.slug,
      type: o.type,
      title: o.title,
      subtitle: o.subtitle,
      description: o.description,
      coverUrl: o.coverUrl,
      currency: o.currency,
      priceMinor: o.priceMinor,
      fulfillmentNote: o.fulfillmentNote,
      accessDuration: o.accessDuration,
      refundPolicy: o.refundPolicy,
      ctaLabel: o.ctaLabel,
    }));

  return NextResponse.json({
    ok: true,
    redirectToHandle: store.handle !== norm ? store.handle : undefined,
    page: {
      handle: store.handle,
      displayName: snap.displayName,
      bio: snap.bio,
      avatarUrl: snap.avatarUrl,
      coverUrl: snap.coverUrl,
      template: snap.template,
      themePalette: snap.themePalette,
      themeMode: snap.themeMode,
      buttonShape: snap.buttonShape,
      hideBranding: snap.hideBranding,
      isVerified: store.isVerified,
      socialLinks: snap.socialLinks,
      blocks: snap.blocks.filter((b) => b.isVisible),
      publishedAt: snap.publishedAt,
    },
    offers: publicOffers,
  });
}
