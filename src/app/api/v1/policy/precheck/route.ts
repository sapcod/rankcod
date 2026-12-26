import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { detectAndValidateDestination, getEnabledPlatformCount } from "@/services/destination-registry";
import { evaluateContentPolicy } from "@/services/policy-engine";
import { canAcceptPaymentInCountry } from "@/services/country-matrix";

const PrecheckSchema = z.object({
  url: z.string().min(1),
  selectedPlatform: z.string().optional().nullable(),
  title: z.string().optional().default("Public Listing Preview"),
  description: z.string().optional().default("Public listing submitted for pre-payment policy check."),
  ownershipVerified: z.boolean().optional().default(false),
  targetCountries: z.array(z.string()).optional().default(["US", "IN"]),
  contentVersion: z.string().optional().default("v1"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = PrecheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid precheck payload.", details: parsed.error.flatten() }, { status: 422 });
    }

    const detection = detectAndValidateDestination(parsed.data.url, parsed.data.selectedPlatform);
    const policy = evaluateContentPolicy({
      contentVersion: parsed.data.contentVersion,
      destinationUrl: parsed.data.url,
      selectedPlatform: parsed.data.selectedPlatform,
      ownerId: "precheck-actor",
      ownershipVerified: parsed.data.ownershipVerified,
      targetCountries: parsed.data.targetCountries,
      title: parsed.data.title,
      description: parsed.data.description,
    });

    const marketChecks = parsed.data.targetCountries.map((code) => ({
      country: code.toUpperCase(),
      ...canAcceptPaymentInCountry(code),
    }));

    return NextResponse.json({
      detection: {
        ...detection,
        adapter: detection.adapter
          ? {
              id: detection.adapter.id,
              name: detection.adapter.name,
              slug: detection.adapter.slug,
              destinationType: detection.adapter.destinationType,
              categoryGroup: detection.adapter.categoryGroup,
              verificationMethods: detection.adapter.verificationMethods,
              apiAvailability: detection.adapter.apiAvailability,
              regionalStatus: detection.adapter.regionalStatus,
            }
          : null,
      },
      policy,
      marketChecks,
      enabledPlatformCount: getEnabledPlatformCount(),
    });
  } catch {
    return NextResponse.json({ error: "Policy precheck failed." }, { status: 400 });
  }
}
