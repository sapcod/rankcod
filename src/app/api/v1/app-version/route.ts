import { NextResponse } from "next/server";
import { APP_VERSION_CONFIG, type AppVersionPayload } from "@/config/app-version";
import { readStateSnapshot } from "@/lib/mysql-state";

export const dynamic = "force-dynamic";

export async function GET() {
  let payload: AppVersionPayload = { ...APP_VERSION_CONFIG };

  try {
    const remote = await readStateSnapshot("app_version_config");
    if (remote.found && remote.value && typeof remote.value === "object") {
      const override = remote.value as Partial<AppVersionPayload>;
      payload = {
        version: typeof override.version === "string" ? override.version : payload.version,
        build: typeof override.build === "number" ? override.build : payload.build,
        minSupportedBuild:
          typeof override.minSupportedBuild === "number"
            ? override.minSupportedBuild
            : payload.minSupportedBuild,
        releaseNotes:
          typeof override.releaseNotes === "string"
            ? override.releaseNotes
            : payload.releaseNotes,
        androidDownloadUrl:
          typeof override.androidDownloadUrl === "string"
            ? override.androidDownloadUrl
            : payload.androidDownloadUrl,
        releasedAt:
          typeof override.releasedAt === "string" ? override.releasedAt : payload.releasedAt,
      };
    }
  } catch {
    // Fall back to static APP_VERSION_CONFIG if DB is unreachable
  }

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
