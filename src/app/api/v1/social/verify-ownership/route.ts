import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateExternalLinkSafety } from "@/services/trust-safety";

const VerifySchema = z.object({
  url: z.string().min(5),
  code: z.string().regex(/^CR-\d{5}$/, "Invalid verification code format."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { verified: false, error: "Please provide a valid public URL and CR-XXXXX code." },
        { status: 400 }
      );
    }

    const safety = validateExternalLinkSafety(parsed.data.url);
    if (!safety.safe || !safety.normalizedUrl) {
      return NextResponse.json(
        { verified: false, error: safety.reason ?? "Unsafe or invalid URL." },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(safety.normalizedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({
        verified: false,
        reason: `Could not read public page (HTTP ${res.status}). Keep the profile public or request manual review.`,
      });
    }

    const html = (await res.text()).slice(0, 200_000);
    const codeUpper = parsed.data.code.toUpperCase();
    const htmlUpper = html.toUpperCase();

    // Match either in visible bio/meta description or website verification meta tag
    const metaTagRegex = new RegExp(
      `<meta[^>]+name=["']crestrank-verify["'][^>]+content=["']${codeUpper}["']`,
      "i"
    );
    const foundInMeta = metaTagRegex.test(html);
    const foundInPage = htmlUpper.includes(codeUpper);

    if (foundInMeta || foundInPage) {
      return NextResponse.json({
        verified: true,
        method: foundInMeta ? "META_TAG" : "BIO_CODE",
        message: "Ownership verified! You may now remove the temporary code.",
      });
    }

    return NextResponse.json({
      verified: false,
      reason: `Code ${parsed.data.code} was not found on the public profile yet. Wait a minute after saving your bio/meta tag and try again, or contact support for manual review.`,
    });
  } catch {
    return NextResponse.json({
      verified: false,
      reason:
        "Could not fetch this profile automatically (platform may restrict server access). Request manual review via /contact or /report-abuse.",
    });
  }
}
