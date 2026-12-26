import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { safePublicHttpsFetch } from "@/lib/url-security";

const VerifySchema = z.object({
  url: z.string().min(5),
  code: z.string().regex(/^(CR|DG)-[A-Z0-9]{5,12}$/i, "Invalid verification code format."),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { verified: false, error: "Please provide a valid public HTTPS URL and verification code." },
        { status: 400 }
      );
    }

    // Hop-by-hop DNS + IPv4/IPv6 SSRF-safe public HTTPS fetch (zero cookies, capped redirects & bytes)
    const fetchResult = await safePublicHttpsFetch(parsed.data.url, {
      maxRedirects: 3,
      timeoutMs: 4500,
      maxBytes: 200_000,
      userAgent: "DegepeVerifyBot/1.0 (+https://www.degepe.com)",
    });

    if (!fetchResult.ok || !fetchResult.text) {
      return NextResponse.json({
        verified: false,
        reason:
          fetchResult.error ??
          "Could not read public page. Keep the profile public or request manual review.",
      });
    }

    const html = fetchResult.text;
    const codeUpper = parsed.data.code.toUpperCase();
    const htmlUpper = html.toUpperCase();

    const metaTagRegex = new RegExp(
      `<meta[^>]+name=["'](degepe-verify|crestrank-verify)["'][^>]+content=["']${codeUpper}["']`,
      "i"
    );
    const foundInMeta = metaTagRegex.test(html);
    const foundInPage = htmlUpper.includes(codeUpper);

    if (foundInMeta || foundInPage) {
      return NextResponse.json({
        verified: true,
        method: foundInMeta ? "META_TAG" : "BIO_CODE",
        finalUrl: fetchResult.finalUrl,
        message: "Ownership verified! You may now remove the temporary verification token.",
      });
    }

    return NextResponse.json({
      verified: false,
      reason: `Code ${parsed.data.code} was not found on the public page yet. Wait a minute after saving your bio/meta tag and try again, or request manual review.`,
    });
  } catch {
    return NextResponse.json({
      verified: false,
      reason:
        "Could not fetch this profile automatically (platform may restrict server access). Request manual review via /contact or /report-abuse.",
    });
  }
}
