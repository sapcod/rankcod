import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email().max(255).toLowerCase(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(2).max(80).trim(),
  countryCode: z.string().length(2).toUpperCase().default("US"),
  acceptTerms: z.boolean().refine((v) => v === true, {
    message: "You must accept the Terms of Service and Privacy Policy.",
  }),
});

export const loginSchema = z.object({
  email: z.string().email().max(255).toLowerCase(),
  password: z.string().min(1).max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10).max(256),
});

export const createListingSchema = z.object({
  platformId: z.string().uuid(),
  primaryCategoryId: z.string().uuid(),
  subcategoryId: z.string().uuid().optional().nullable(),
  title: z.string().min(3).max(100).trim(),
  displayName: z.string().min(2).max(80).trim(),
  description: z.string().min(15).max(1000).trim(),
  publicUrl: z.string().url().max(500),
  countryCode: z.string().length(2).toUpperCase().default("US"),
  languageCode: z.string().min(2).max(10).default("en"),
  logoUrl: z.string().url().max(500).optional().nullable(),
  bannerUrl: z.string().url().max(500).optional().nullable(),
  privateContactEmail: z.string().email().max(255).toLowerCase(),
  ownershipConfirmed: z.boolean().refine((v) => v === true, {
    message: "You must confirm ownership or authorization to promote this property.",
  }),
  submitImmediately: z.boolean().default(true),
});

export const updateListingSchema = z.object({
  title: z.string().min(3).max(100).trim().optional(),
  displayName: z.string().min(2).max(80).trim().optional(),
  description: z.string().min(15).max(1000).trim().optional(),
  logoUrl: z.string().url().max(500).optional().nullable(),
  bannerUrl: z.string().url().max(500).optional().nullable(),
  countryCode: z.string().length(2).toUpperCase().optional(),
  languageCode: z.string().min(2).max(10).optional(),
});

export const reportListingSchema = z.object({
  reporterEmail: z.string().email().optional().nullable(),
  reason: z.enum([
    "SPAM",
    "PHISHING_OR_MALWARE",
    "IMPERSONATION",
    "UNSAFE_CONTENT",
    "COPYRIGHT_OR_TRADEMARK",
    "OTHER",
  ]),
  details: z.string().min(10).max(1000).trim(),
});

export const checkoutQuoteSchema = z.object({
  listingId: z.string().uuid(),
  desiredTotalUsdCents: z.number().int().min(100).max(100_000_000),
  checkoutCurrency: z.string().length(3).toUpperCase().default("USD"),
});

export const createCheckoutSchema = z.object({
  quoteId: z.string().uuid(),
  listingId: z.string().uuid(),
  competitionId: z.string().uuid(),
  idempotencyKey: z.string().min(12).max(128),
  provider: z.string().min(2).max(50).optional(),
});

export const adminRejectSchema = z.object({
  reason: z.string().min(5).max(500).trim(),
});

export const adminSuspendSchema = z.object({
  reason: z.string().min(5).max(500).trim(),
});

export const watchlistToggleSchema = z.object({
  listingId: z.string().uuid(),
  alertRank: z.boolean().default(true),
});
