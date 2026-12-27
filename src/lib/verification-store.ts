import crypto from "crypto";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { normalizeSocialUrlForLock } from "@/services/ownership";

export type VerificationCodeStatus = "ACTIVE" | "DESTROYED";

export interface VerificationCodeRecord {
  id: string;
  listingId: string;
  normalizedUrl: string;
  platform: string;
  code: string;
  status: VerificationCodeStatus;
  manualReviewRequested: boolean;
  verifiedVia?: string | null;
  createdAt: string;
  verifiedAt?: string | null;
  destroyedAt?: string | null;
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // Easy-to-read uppercase letters (no I/O)
const DIGITS = "0123456789";
const SPECIALS = "!$%*+~^="; // Bio, HTML meta, JSON & DNS safe (avoids &, ?, #, @, quotes, angle brackets)

const memoryCodesByCode = new Map<string, VerificationCodeRecord>();
const memoryActiveByListing = new Map<string, string>();
let tableEnsured = false;

function randomChar(charset: string): string {
  const idx = crypto.randomInt(0, charset.length);
  return charset[idx];
}

/**
 * Generates a cryptographically strong, unique verification code containing:
 * - 3 random uppercase letters
 * - 3 random digits
 * - 3 random bio/HTML/DNS-safe special characters
 * All 9 characters are Fisher-Yates shuffled and prefixed with `DG-`.
 * Total combinations > 15 billion — zero practical chance of collision.
 */
export function generateStrongVerificationCode(): string {
  const chars: string[] = [
    randomChar(LETTERS),
    randomChar(LETTERS),
    randomChar(LETTERS),
    randomChar(DIGITS),
    randomChar(DIGITS),
    randomChar(DIGITS),
    randomChar(SPECIALS),
    randomChar(SPECIALS),
    randomChar(SPECIALS),
  ];

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return `DG-${chars.join("")}`;
}

export async function ensureVerificationCodesTable(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (tableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`degepe_verification_codes\` (
        \`id\` VARCHAR(64) NOT NULL,
        \`listing_id\` VARCHAR(128) NOT NULL,
        \`normalized_url\` VARCHAR(512) NOT NULL,
        \`platform\` VARCHAR(64) NOT NULL,
        \`code\` VARCHAR(32) NOT NULL,
        \`status\` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
        \`manual_review_requested\` TINYINT(1) NOT NULL DEFAULT 0,
        \`verified_via\` VARCHAR(128) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`verified_at\` DATETIME(3) NULL,
        \`destroyed_at\` DATETIME(3) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_degepe_verify_code\` (\`code\`),
        KEY \`idx_degepe_verify_listing\` (\`listing_id\`, \`status\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
    return true;
  } catch (err) {
    console.error("[VerificationStore] Failed to ensure table:", err);
    return false;
  }
}

export async function getOrCreateVerificationCode(input: {
  listingId: string;
  url: string;
  platform: string;
  regenerate?: boolean;
}): Promise<VerificationCodeRecord> {
  const normalizedUrl = normalizeSocialUrlForLock(input.url) || input.url.trim().toLowerCase();
  const listingKey = input.listingId.trim() || normalizedUrl;

  if (isDatabaseConfigured()) {
    const ok = await ensureVerificationCodesTable();
    if (ok) {
      if (!input.regenerate) {
        const existing = await prisma.$queryRawUnsafe<
          Array<{
            id: string;
            listing_id: string;
            normalized_url: string;
            platform: string;
            code: string;
            status: string;
            manual_review_requested: number | boolean;
            verified_via: string | null;
            created_at: Date | string;
            verified_at: Date | string | null;
            destroyed_at: Date | string | null;
          }>
        >(
          `SELECT * FROM \`degepe_verification_codes\`
           WHERE listing_id = ? AND status = 'ACTIVE'
           ORDER BY created_at DESC LIMIT 1`,
          listingKey
        );
        if (existing && existing.length > 0) {
          const r = existing[0];
          return {
            id: r.id,
            listingId: r.listing_id,
            normalizedUrl: r.normalized_url,
            platform: r.platform,
            code: r.code,
            status: r.status as VerificationCodeStatus,
            manualReviewRequested: Boolean(r.manual_review_requested),
            verifiedVia: r.verified_via,
            createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
            verifiedAt: r.verified_at ? new Date(r.verified_at).toISOString() : null,
            destroyedAt: r.destroyed_at ? new Date(r.destroyed_at).toISOString() : null,
          };
        }
      } else {
        // Destroy any prior active code for this listing before issuing a new one
        await prisma.$executeRawUnsafe(
          `UPDATE \`degepe_verification_codes\`
           SET status = 'DESTROYED', destroyed_at = NOW(3)
           WHERE listing_id = ? AND status = 'ACTIVE'`,
          listingKey
        );
      }

      // Retry loop guarantees DB-level uniqueness
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const id = `vc-${crypto.randomUUID()}`;
        const code = generateStrongVerificationCode();
        try {
          await prisma.$executeRawUnsafe(
            `INSERT INTO \`degepe_verification_codes\`
             (id, listing_id, normalized_url, platform, code, status, manual_review_requested)
             VALUES (?, ?, ?, ?, ?, 'ACTIVE', 0)`,
            id,
            listingKey,
            normalizedUrl.slice(0, 500),
            input.platform.slice(0, 60),
            code
          );
          return {
            id,
            listingId: listingKey,
            normalizedUrl,
            platform: input.platform,
            code,
            status: "ACTIVE",
            manualReviewRequested: false,
            createdAt: new Date().toISOString(),
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (!/duplicate|unique|1062/i.test(msg)) throw err;
        }
      }
      throw new Error("Could not allocate a unique verification code.");
    }
  }

  // In-memory fallback
  if (!input.regenerate) {
    const existingCode = memoryActiveByListing.get(listingKey);
    if (existingCode) {
      const rec = memoryCodesByCode.get(existingCode);
      if (rec && rec.status === "ACTIVE") return rec;
    }
  } else {
    const prevCode = memoryActiveByListing.get(listingKey);
    if (prevCode) {
      const prev = memoryCodesByCode.get(prevCode);
      if (prev) {
        memoryCodesByCode.set(prevCode, {
          ...prev,
          status: "DESTROYED",
          destroyedAt: new Date().toISOString(),
        });
      }
    }
  }

  let code = generateStrongVerificationCode();
  while (memoryCodesByCode.has(code)) {
    code = generateStrongVerificationCode();
  }
  const rec: VerificationCodeRecord = {
    id: `vc-${crypto.randomUUID()}`,
    listingId: listingKey,
    normalizedUrl,
    platform: input.platform,
    code,
    status: "ACTIVE",
    manualReviewRequested: false,
    createdAt: new Date().toISOString(),
  };
  memoryCodesByCode.set(code, rec);
  memoryActiveByListing.set(listingKey, code);
  return rec;
}

export async function isVerificationCodeDestroyed(code: string): Promise<boolean> {
  const clean = code.trim().toUpperCase();
  if (!clean) return false;

  if (isDatabaseConfigured()) {
    const ok = await ensureVerificationCodesTable();
    if (ok) {
      const rows = await prisma.$queryRawUnsafe<Array<{ status: string }>>(
        `SELECT status FROM \`degepe_verification_codes\` WHERE code = ? LIMIT 1`,
        clean
      );
      if (rows && rows.length > 0 && rows[0].status === "DESTROYED") {
        return true;
      }
      return false;
    }
  }

  const mem = memoryCodesByCode.get(clean);
  return Boolean(mem && mem.status === "DESTROYED");
}

export async function destroyVerificationCode(input: {
  code: string;
  verifiedVia: string;
}): Promise<boolean> {
  const clean = input.code.trim().toUpperCase();
  if (!clean) return false;

  if (isDatabaseConfigured()) {
    const ok = await ensureVerificationCodesTable();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `UPDATE \`degepe_verification_codes\`
         SET status = 'DESTROYED',
             verified_via = ?,
             verified_at = NOW(3),
             destroyed_at = NOW(3)
         WHERE code = ?`,
        input.verifiedVia.slice(0, 120),
        clean
      );
      return true;
    }
  }

  const mem = memoryCodesByCode.get(clean);
  if (mem) {
    const now = new Date().toISOString();
    memoryCodesByCode.set(clean, {
      ...mem,
      status: "DESTROYED",
      verifiedVia: input.verifiedVia,
      verifiedAt: now,
      destroyedAt: now,
    });
    if (memoryActiveByListing.get(mem.listingId) === clean) {
      memoryActiveByListing.delete(mem.listingId);
    }
    return true;
  }
  return false;
}

export async function markManualReviewRequested(input: {
  code: string;
  listingId?: string;
}): Promise<boolean> {
  const clean = input.code.trim().toUpperCase();
  if (isDatabaseConfigured()) {
    const ok = await ensureVerificationCodesTable();
    if (ok) {
      await prisma.$executeRawUnsafe(
        `UPDATE \`degepe_verification_codes\`
         SET manual_review_requested = 1
         WHERE code = ? ${input.listingId ? "OR listing_id = ?" : ""}`,
        ...(input.listingId ? [clean, input.listingId] : [clean])
      );
      return true;
    }
  }
  const mem = memoryCodesByCode.get(clean);
  if (mem) {
    memoryCodesByCode.set(clean, { ...mem, manualReviewRequested: true });
    return true;
  }
  return false;
}
