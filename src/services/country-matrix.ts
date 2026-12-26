/**
 * Country Capability Matrix
 * Unknown capabilities disable the affected transaction with an explicit explanation
 * while preserving permitted browsing.
 */

export interface CountryCapability {
  code: string;
  name: string;
  registration: boolean;
  listingVisibility: boolean;
  adEligibility: "ALLOWED" | "RESTRICTED_REVIEW" | "DISABLED";
  paymentAcceptance: boolean;
  marketplacePayouts: boolean;
  taxLabel: string;
  supportedLanguages: string[];
  minAge: number;
  providerStatus: "CONFIGURED_SANDBOX" | "UNSUPPORTED" | "REQUIRES_PROVIDER_APPROVAL";
  currency: string;
  note?: string;
}

export const COUNTRY_MATRIX: Record<string, CountryCapability> = {
  US: {
    code: "US",
    name: "United States",
    registration: true,
    listingVisibility: true,
    adEligibility: "ALLOWED",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "Sales tax where applicable",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "CONFIGURED_SANDBOX",
    currency: "USD",
    note: "Marketplace payouts gated until Stripe Connect approval.",
  },
  IN: {
    code: "IN",
    name: "India",
    registration: true,
    listingVisibility: true,
    adEligibility: "ALLOWED",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "GST (18% when applicable)",
    supportedLanguages: ["en", "hi"],
    minAge: 18,
    providerStatus: "CONFIGURED_SANDBOX",
    currency: "INR",
    note: "Marketplace payouts gated until Razorpay Route approval.",
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    registration: true,
    listingVisibility: true,
    adEligibility: "ALLOWED",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "VAT where applicable",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "CONFIGURED_SANDBOX",
    currency: "GBP",
  },
  DE: {
    code: "DE",
    name: "Germany",
    registration: true,
    listingVisibility: true,
    adEligibility: "ALLOWED",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "VAT where applicable",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "CONFIGURED_SANDBOX",
    currency: "EUR",
  },
  CA: {
    code: "CA",
    name: "Canada",
    registration: true,
    listingVisibility: true,
    adEligibility: "ALLOWED",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "GST/HST where applicable",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "CONFIGURED_SANDBOX",
    currency: "CAD",
  },
  AU: {
    code: "AU",
    name: "Australia",
    registration: true,
    listingVisibility: true,
    adEligibility: "ALLOWED",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "GST where applicable",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "CONFIGURED_SANDBOX",
    currency: "AUD",
  },
  SG: {
    code: "SG",
    name: "Singapore",
    registration: true,
    listingVisibility: true,
    adEligibility: "RESTRICTED_REVIEW",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "GST where applicable",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "REQUIRES_PROVIDER_APPROVAL",
    currency: "USD",
  },
  AE: {
    code: "AE",
    name: "United Arab Emirates",
    registration: true,
    listingVisibility: true,
    adEligibility: "RESTRICTED_REVIEW",
    paymentAcceptance: true,
    marketplacePayouts: false,
    taxLabel: "VAT where applicable",
    supportedLanguages: ["en", "ar"],
    minAge: 18,
    providerStatus: "REQUIRES_PROVIDER_APPROVAL",
    currency: "USD",
    note: "Arabic RTL locale ready for layout testing.",
  },
};

export function getCountryCapability(countryCode: string): CountryCapability {
  const code = countryCode.trim().toUpperCase();
  const known = COUNTRY_MATRIX[code];
  if (known) return known;

  // Fail closed for transactions in unknown countries while allowing public browsing
  return {
    code: code || "XX",
    name: code || "Unknown Region",
    registration: false,
    listingVisibility: true,
    adEligibility: "DISABLED",
    paymentAcceptance: false,
    marketplacePayouts: false,
    taxLabel: "Tax rules not configured",
    supportedLanguages: ["en"],
    minAge: 18,
    providerStatus: "UNSUPPORTED",
    currency: "USD",
    note: `Transactions are disabled for ${code || "this region"} until compliance and payment provider support are configured. Public browsing remains available.`,
  };
}

export function canAcceptPaymentInCountry(countryCode: string): { allowed: boolean; reason?: string } {
  const cap = getCountryCapability(countryCode);
  if (!cap.paymentAcceptance || cap.providerStatus === "UNSUPPORTED") {
    return {
      allowed: false,
      reason: cap.note ?? `Payments are not currently enabled for ${cap.name}.`,
    };
  }
  return { allowed: true };
}
