import { NextRequest, NextResponse } from "next/server";
import { validateExternalLinkSafety } from "@/services/trust-safety";
import { detectOwnershipTarget } from "@/services/ownership";
import { GET as getWebsiteIcon } from "@/app/api/v1/website/icon/route";
import { fetchSocialProfileAvatar } from "@/lib/social-avatar-fetcher";

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") ?? "";
  const safety = validateExternalLinkSafety(rawUrl);
  if (!safety.safe || !safety.normalizedUrl) {
    return NextResponse.json({ ok: false, error: safety.reason }, { status: 400 });
  }

  // For custom websites, automatically fetch favicon first and fall back to logo
  const detected = detectOwnershipTarget(safety.normalizedUrl);
  if (detected.targetType === "WEBSITE") {
    const iconReq = new NextRequest(
      `${req.nextUrl.origin}/api/v1/website/icon?url=${encodeURIComponent(safety.normalizedUrl)}`
    );
    const iconRes = await getWebsiteIcon(iconReq);
    if (iconRes.ok) {
      const iconData = (await iconRes.json()) as {
        ok?: boolean;
        iconUrl?: string;
        kind?: "favicon" | "logo";
        source?: string;
      };
      if (iconData?.ok && iconData.iconUrl) {
        return NextResponse.json(
          {
            ok: true,
            avatarUrl: iconData.iconUrl,
            kind: iconData.kind ?? "favicon",
            source: iconData.source ?? "website-icon",
          },
          { headers: { "Cache-Control": "public, max-age=3600" } }
        );
      }
    }
    return NextResponse.json({ ok: false });
  }

  const result = await fetchSocialProfileAvatar(safety.normalizedUrl);
  if (result.ok && result.avatarUrl) {
    return NextResponse.json(
      {
        ok: true,
        avatarUrl: result.avatarUrl,
        kind: result.kind ?? "avatar",
        source: result.source ?? "social",
      },
      { headers: { "Cache-Control": "public, max-age=3600" } }
    );
  }

  return NextResponse.json({ ok: false });
}
