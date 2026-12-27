import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRecoveryRateLimit } from "@/services/creator-studio/server-state";

const schema = z.object({ email: z.string().email() });

/**
 * Always returns a generic success message to avoid leaking whether an email has orders.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 422 });
  }

  const allowed = checkRecoveryRateLimit(`recover:${parsed.data.email.toLowerCase()}`, 5, 60_000);
  if (!allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many recovery attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  return NextResponse.json({
    ok: true,
    message:
      "If any purchases match that email address, a single-use access link has been queued.",
  });
}
