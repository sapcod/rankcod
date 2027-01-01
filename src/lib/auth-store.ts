import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { DEMO_ACCOUNTS } from "@/config/demo-accounts";
import type { PlatformRole } from "@/services/ecosystem";

export interface StoredAuthUser {
  id: string;
  email: string;
  phone: string | null;
  displayName: string;
  role: PlatformRole;
  passwordHash: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StoredEmailOtp {
  id: string;
  email: string;
  otpHash: string;
  purpose: string;
  expiresAt: string;
  attempts: number;
  verifiedAt: string | null;
  consumedAt: string | null;
  createdAt: string;
}

interface StoredResetToken {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

const memoryUsers = new Map<string, StoredAuthUser>();
const memoryResetTokens = new Map<string, StoredResetToken>();
const memoryEmailOtps = new Map<string, StoredEmailOtp>();

let authTablesEnsured = false;
const AUTH_DB_TIMEOUT_MS = 3500;

async function withDbTimeout<T>(promise: Promise<T>, fallback: T, ms = AUTH_DB_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[^\d+]/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("+")) {
    return "+" + cleaned.slice(1).replace(/\D/g, "");
  }
  const digits = cleaned.replace(/\D/g, "");
  return digits;
}

/**
 * Returns the last 10 digits for loose comparison across formats like
 * "+91 98765 43210" vs "9876543210".
 */
function phoneTail10(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isValidPhoneNumber(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function hashOtp(email: string, otp: string): string {
  return crypto.createHash("sha256").update(`${normalizeEmail(email)}:${otp.trim()}`).digest("hex");
}

function getOtpTokenSecret(): string {
  const seed =
    process.env.AUTH_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "degepe-otp-local";
  return crypto.createHash("sha256").update(`degepe-email-otp-v1:${seed}`).digest("hex");
}

export function createOtpVerifiedToken(email: string, ttlSeconds = 60 * 20): string {
  const payload = {
    email: normalizeEmail(email),
    purpose: "register_email_verified",
    exp: Date.now() + ttlSeconds * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getOtpTokenSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOtpVerifiedToken(token: string | undefined | null, expectedEmail: string): boolean {
  if (!token || !token.includes(".")) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getOtpTokenSecret())
    .update(encoded)
    .digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      email?: string;
      purpose?: string;
      exp?: number;
    };
    if (parsed.purpose !== "register_email_verified") return false;
    if (normalizeEmail(parsed.email || "") !== normalizeEmail(expectedEmail)) return false;
    if (typeof parsed.exp !== "number" || Date.now() >= parsed.exp) return false;
    return true;
  } catch {
    return false;
  }
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export async function ensureAuthTables(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (authTablesEnsured) return true;
  try {
    const ok = await withDbTimeout(
      (async () => {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS \`degepe_users\` (
            \`id\` VARCHAR(64) NOT NULL,
            \`email\` VARCHAR(191) NOT NULL,
            \`phone\` VARCHAR(32) NULL,
            \`display_name\` VARCHAR(191) NOT NULL,
            \`role\` VARCHAR(32) NOT NULL DEFAULT 'USER',
            \`password_hash\` VARCHAR(255) NOT NULL,
            \`email_verified\` TINYINT(1) NOT NULL DEFAULT 0,
            \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
            PRIMARY KEY (\`id\`),
            UNIQUE KEY \`uq_degepe_users_email\` (\`email\`),
            KEY \`idx_degepe_users_phone\` (\`phone\`)
          ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
        `);
        // Safely add phone column for existing deployments
        try {
          await prisma.$executeRawUnsafe(
            `ALTER TABLE \`degepe_users\` ADD COLUMN \`phone\` VARCHAR(32) NULL AFTER \`email\``
          );
        } catch {
          // column already exists
        }
        try {
          await prisma.$executeRawUnsafe(
            `CREATE INDEX \`idx_degepe_users_phone\` ON \`degepe_users\` (\`phone\`)`
          );
        } catch {
          // index already exists
        }
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS \`degepe_email_otps\` (
            \`id\` VARCHAR(64) NOT NULL,
            \`email\` VARCHAR(191) NOT NULL,
            \`otp_hash\` VARCHAR(128) NOT NULL,
            \`purpose\` VARCHAR(32) NOT NULL DEFAULT 'REGISTER',
            \`expires_at\` DATETIME(3) NOT NULL,
            \`attempts\` INT NOT NULL DEFAULT 0,
            \`verified_at\` DATETIME(3) NULL,
            \`consumed_at\` DATETIME(3) NULL,
            \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            PRIMARY KEY (\`id\`),
            KEY \`idx_degepe_otps_email\` (\`email\`)
          ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
        `);
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS \`degepe_password_resets\` (
            \`id\` VARCHAR(64) NOT NULL,
            \`email\` VARCHAR(191) NOT NULL,
            \`token_hash\` VARCHAR(128) NOT NULL,
            \`expires_at\` DATETIME(3) NOT NULL,
            \`used_at\` DATETIME(3) NULL,
            \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            PRIMARY KEY (\`id\`),
            UNIQUE KEY \`uq_degepe_resets_token\` (\`token_hash\`),
            KEY \`idx_degepe_resets_email\` (\`email\`)
          ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
        `);
        return true;
      })(),
      false,
      4000
    );
    if (ok) authTablesEnsured = true;
    return ok;
  } catch (err) {
    console.error("[AuthStore] Failed to ensure auth tables:", err);
    return false;
  }
}

function mapDbRowToUser(row: {
  id: string;
  email: string;
  phone?: string | null;
  display_name: string;
  role: string;
  password_hash: string;
  email_verified: number | boolean;
  created_at: Date | string;
  updated_at: Date | string;
}): StoredAuthUser {
  return {
    id: row.id,
    email: row.email.toLowerCase(),
    phone: row.phone ?? null,
    displayName: row.display_name,
    role: (row.role as PlatformRole) || "USER",
    passwordHash: row.password_hash,
    emailVerified: Boolean(row.email_verified),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export async function findRegisteredUserByEmail(email: string): Promise<StoredAuthUser | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      try {
        const rows = await prisma.$queryRawUnsafe<
          Array<{
            id: string;
            email: string;
            phone: string | null;
            display_name: string;
            role: string;
            password_hash: string;
            email_verified: number | boolean;
            created_at: Date | string;
            updated_at: Date | string;
          }>
        >(
          `SELECT id, email, phone, display_name, role, password_hash, email_verified, created_at, updated_at
           FROM \`degepe_users\` WHERE email = ? LIMIT 1`,
          normalized
        );
        if (rows && rows.length > 0) {
          return mapDbRowToUser(rows[0]);
        }
        return null;
      } catch (err) {
        console.error("[AuthStore] Failed to query degepe_users:", err);
        authTablesEnsured = false;
      }
    }
  }

  return memoryUsers.get(normalized) ?? null;
}

export async function findRegisteredUserByPhone(phone: string): Promise<StoredAuthUser | null> {
  const normalized = normalizePhone(phone);
  if (!normalized || !isValidPhoneNumber(normalized)) return null;
  const tail = phoneTail10(normalized);

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      try {
        const rows = await prisma.$queryRawUnsafe<
          Array<{
            id: string;
            email: string;
            phone: string | null;
            display_name: string;
            role: string;
            password_hash: string;
            email_verified: number | boolean;
            created_at: Date | string;
            updated_at: Date | string;
          }>
        >(
          `SELECT id, email, phone, display_name, role, password_hash, email_verified, created_at, updated_at
           FROM \`degepe_users\`
           WHERE phone = ? OR (phone IS NOT NULL AND RIGHT(REPLACE(REPLACE(REPLACE(phone, '+', ''), ' ', ''), '-', ''), 10) = ?)
           LIMIT 1`,
          normalized,
          tail
        );
        if (rows && rows.length > 0) {
          return mapDbRowToUser(rows[0]);
        }
        return null;
      } catch (err) {
        console.error("[AuthStore] Failed to query degepe_users by phone:", err);
      }
    }
  }

  for (const user of memoryUsers.values()) {
    if (!user.phone) continue;
    if (user.phone === normalized || phoneTail10(user.phone) === tail) {
      return user;
    }
  }
  return null;
}

export async function phoneAlreadyExists(phone: string): Promise<boolean> {
  const existing = await findRegisteredUserByPhone(phone);
  return Boolean(existing);
}

export async function createEmailOtp(
  email: string,
  purpose = "REGISTER"
): Promise<
  | { ok: true; otp: string; expiresAt: string }
  | { ok: false; error: string; retryAfterSeconds?: number }
> {
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes("@")) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const nowMs = Date.now();
  const cooldownMs = 30_000;

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      try {
        const recent = await prisma.$queryRawUnsafe<Array<{ created_at: Date | string }>>(
          `SELECT created_at FROM \`degepe_email_otps\`
           WHERE email = ? AND purpose = ?
           ORDER BY created_at DESC LIMIT 1`,
          normalized,
          purpose
        );
        if (recent && recent.length > 0) {
          const lastMs = new Date(recent[0].created_at).getTime();
          if (nowMs - lastMs < cooldownMs) {
            const wait = Math.ceil((cooldownMs - (nowMs - lastMs)) / 1000);
            return {
              ok: false,
              error: `Just sent one! Give it ${wait}s before requesting a new code.`,
              retryAfterSeconds: wait,
            };
          }
        }
        const otp = String(crypto.randomInt(100000, 999999));
        const otpHash = hashOtp(normalized, otp);
        const id = `otp-${crypto.randomUUID()}`;
        const expiresDate = new Date(nowMs + 10 * 60 * 1000);

        // Invalidate previous unconsumed codes for this email & purpose
        await prisma.$executeRawUnsafe(
          `UPDATE \`degepe_email_otps\` SET consumed_at = NOW(3)
           WHERE email = ? AND purpose = ? AND consumed_at IS NULL`,
          normalized,
          purpose
        );
        await prisma.$executeRawUnsafe(
          `INSERT INTO \`degepe_email_otps\` (id, email, otp_hash, purpose, expires_at)
           VALUES (?, ?, ?, ?, ?)`,
          id,
          normalized,
          otpHash,
          purpose,
          expiresDate
        );
        return { ok: true, otp, expiresAt: expiresDate.toISOString() };
      } catch (err) {
        console.error("[AuthStore] createEmailOtp error:", err);
      }
    }
  }

  // In-memory fallback
  const existing = memoryEmailOtps.get(`${purpose}:${normalized}`);
  if (existing && nowMs - new Date(existing.createdAt).getTime() < cooldownMs) {
    const wait = Math.ceil((cooldownMs - (nowMs - new Date(existing.createdAt).getTime())) / 1000);
    return {
      ok: false,
      error: `Just sent one! Give it ${wait}s before requesting a new code.`,
      retryAfterSeconds: wait,
    };
  }
  const otp = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(nowMs + 10 * 60 * 1000).toISOString();
  memoryEmailOtps.set(`${purpose}:${normalized}`, {
    id: `otp-${crypto.randomUUID()}`,
    email: normalized,
    otpHash: hashOtp(normalized, otp),
    purpose,
    expiresAt,
    attempts: 0,
    verifiedAt: null,
    consumedAt: null,
    createdAt: new Date(nowMs).toISOString(),
  });
  return { ok: true, otp, expiresAt };
}

export async function verifyEmailOtp(
  email: string,
  otp: string,
  purpose = "REGISTER"
): Promise<{ ok: true; verificationToken: string } | { ok: false; error: string }> {
  const normalized = normalizeEmail(email);
  const cleanOtp = otp.trim().replace(/\D/g, "");
  if (!normalized || cleanOtp.length !== 6) {
    return { ok: false, error: "Please enter the 6-digit code from your inbox." };
  }
  const candidateHash = hashOtp(normalized, cleanOtp);

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      try {
        const rows = await prisma.$queryRawUnsafe<
          Array<{
            id: string;
            otp_hash: string;
            expires_at: Date | string;
            attempts: number;
            consumed_at: Date | string | null;
          }>
        >(
          `SELECT id, otp_hash, expires_at, attempts, consumed_at
           FROM \`degepe_email_otps\`
           WHERE email = ? AND purpose = ? AND consumed_at IS NULL
           ORDER BY created_at DESC LIMIT 1`,
          normalized,
          purpose
        );
        if (!rows || rows.length === 0) {
          return { ok: false, error: "That code has expired or wasn't found. Try sending a fresh one." };
        }
        const row = rows[0];
        if (new Date(row.expires_at).getTime() < Date.now()) {
          return { ok: false, error: "That code expired. Let's send you a fresh one." };
        }
        if (row.attempts >= 5) {
          return { ok: false, error: "Too many wrong tries. Please request a new code." };
        }
        const a = Buffer.from(candidateHash, "utf8");
        const b = Buffer.from(row.otp_hash, "utf8");
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          await prisma.$executeRawUnsafe(
            `UPDATE \`degepe_email_otps\` SET attempts = attempts + 1 WHERE id = ?`,
            row.id
          );
          return { ok: false, error: "Hmm, that code doesn't match. Double-check and try again." };
        }
        await prisma.$executeRawUnsafe(
          `UPDATE \`degepe_email_otps\` SET verified_at = NOW(3), consumed_at = NOW(3) WHERE id = ?`,
          row.id
        );
        return { ok: true, verificationToken: createOtpVerifiedToken(normalized) };
      } catch (err) {
        console.error("[AuthStore] verifyEmailOtp error:", err);
      }
    }
  }

  // In-memory fallback
  const rec = memoryEmailOtps.get(`${purpose}:${normalized}`);
  if (!rec || rec.consumedAt) {
    return { ok: false, error: "That code has expired or wasn't found. Try sending a fresh one." };
  }
  if (new Date(rec.expiresAt).getTime() < Date.now()) {
    return { ok: false, error: "That code expired. Let's send you a fresh one." };
  }
  if (rec.attempts >= 5) {
    return { ok: false, error: "Too many wrong tries. Please request a new code." };
  }
  if (rec.otpHash !== candidateHash) {
    rec.attempts += 1;
    memoryEmailOtps.set(`${purpose}:${normalized}`, rec);
    return { ok: false, error: "Hmm, that code doesn't match. Double-check and try again." };
  }
  rec.verifiedAt = new Date().toISOString();
  rec.consumedAt = new Date().toISOString();
  memoryEmailOtps.set(`${purpose}:${normalized}`, rec);
  return { ok: true, verificationToken: createOtpVerifiedToken(normalized) };
}

export async function emailAlreadyExists(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  if (DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === normalized)) {
    return true;
  }
  const existing = await findRegisteredUserByEmail(normalized);
  if (existing) return true;

  if (isDatabaseConfigured()) {
    try {
      const prismaUser = await prisma.user.findUnique({ where: { email: normalized } });
      if (prismaUser) return true;
    } catch {
      // ignore if prisma.user table is not migrated
    }
  }
  return false;
}

export async function registerUserAccount(input: {
  email: string;
  phone?: string;
  password: string;
  displayName: string;
  role?: PlatformRole;
  emailVerified?: boolean;
}): Promise<
  | { ok: true; user: Omit<StoredAuthUser, "passwordHash"> }
  | { ok: false; code: "DUPLICATE" | "INVALID" | "DB_ERROR"; error: string }
> {
  const normalized = normalizeEmail(input.email);
  if (!normalized || !normalized.includes("@")) {
    return { ok: false, code: "INVALID", error: "Please enter a valid email address." };
  }
  const normalizedPhone = input.phone ? normalizePhone(input.phone) : "";
  if (input.phone && !isValidPhoneNumber(normalizedPhone)) {
    return { ok: false, code: "INVALID", error: "Please enter a valid mobile number." };
  }
  if (!input.password || input.password.length < 8) {
    return { ok: false, code: "INVALID", error: "Password must be at least 8 characters long." };
  }

  const exists = await emailAlreadyExists(normalized);
  if (exists) {
    return {
      ok: false,
      code: "DUPLICATE",
      error: "Looks like that email already has an account. Want to sign in instead?",
    };
  }
  if (normalizedPhone) {
    const phoneTaken = await phoneAlreadyExists(normalizedPhone);
    if (phoneTaken) {
      return {
        ok: false,
        code: "DUPLICATE",
        error: "That mobile number is already linked to another account. Try signing in with it!",
      };
    }
  }

  const safeRole: PlatformRole =
    input.role && ["USER", "CREATOR", "BRAND", "AGENCY", "ADVERTISER"].includes(input.role)
      ? input.role
      : "USER";
  const displayName = input.displayName.trim() || normalized.split("@")[0];
  const id = `usr-${crypto.randomUUID()}`;
  const passwordHash = await bcrypt.hash(input.password, 12);
  const emailVerified = Boolean(input.emailVerified);
  const now = new Date().toISOString();

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      try {
        await prisma.$executeRawUnsafe(
          `INSERT INTO \`degepe_users\` (id, email, phone, display_name, role, password_hash, email_verified)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          id,
          normalized,
          normalizedPhone || null,
          displayName,
          safeRole,
          passwordHash,
          emailVerified ? 1 : 0
        );
        return {
          ok: true,
          user: {
            id,
            email: normalized,
            phone: normalizedPhone || null,
            displayName,
            role: safeRole,
            emailVerified,
            createdAt: now,
            updatedAt: now,
          },
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/duplicate|unique|1062/i.test(msg)) {
          return {
            ok: false,
            code: "DUPLICATE",
            error: "Looks like that email already has an account. Want to sign in instead?",
          };
        }
        console.error("[AuthStore] Failed to register user:", err);
        return { ok: false, code: "DB_ERROR", error: "Could not save account. Please try again." };
      }
    }
  }

  const stored: StoredAuthUser = {
    id,
    email: normalized,
    phone: normalizedPhone || null,
    displayName,
    role: safeRole,
    passwordHash,
    emailVerified,
    createdAt: now,
    updatedAt: now,
  };
  memoryUsers.set(normalized, stored);
  return {
    ok: true,
    user: {
      id: stored.id,
      email: stored.email,
      phone: stored.phone,
      displayName: stored.displayName,
      role: stored.role,
      emailVerified: stored.emailVerified,
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
    },
  };
}

export async function authenticateUserCredentials(
  identifier: string,
  password: string
): Promise<
  | {
      ok: true;
      user: {
        id: string;
        email: string;
        phone?: string | null;
        displayName: string;
        role: PlatformRole;
      };
    }
  | { ok: false; error: string }
> {
  const rawId = identifier.trim();
  if (!rawId || !password) {
    return { ok: false, error: "Please enter your email or mobile number and password." };
  }

  const looksLikeEmail = rawId.includes("@");
  const normalized = looksLikeEmail ? normalizeEmail(rawId) : "";

  // 1. Check demo accounts immediately if logging in by email
  const demoMatch = looksLikeEmail
    ? DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalized)
    : undefined;
  if (demoMatch && demoMatch.password === password) {
    return {
      ok: true,
      user: {
        id: `demo-${demoMatch.role.toLowerCase()}`,
        email: demoMatch.email,
        phone: null,
        displayName: demoMatch.displayName,
        role: demoMatch.role,
      },
    };
  }

  // 2. Check degepe_users by email OR mobile number
  const stored = looksLikeEmail
    ? await withDbTimeout(findRegisteredUserByEmail(normalized), null)
    : await withDbTimeout(findRegisteredUserByPhone(rawId), null);
  if (stored) {
    const valid = await bcrypt.compare(password, stored.passwordHash);
    if (valid) {
      return {
        ok: true,
        user: {
          id: stored.id,
          email: stored.email,
          phone: stored.phone,
          displayName: stored.displayName,
          role: stored.role,
        },
      };
    }
    if (!demoMatch) {
      return { ok: false, error: "That password didn't match. Want to try again or reset it?" };
    }
  }

  // 3. Fallback: check prisma.user if migrated (email login)
  if (looksLikeEmail && isDatabaseConfigured()) {
    const prismaUser = await withDbTimeout(
      prisma.user.findUnique({
        where: { email: normalized },
        include: {
          profile: true,
          roleAssignments: { include: { role: true } },
        },
      }),
      null
    );
    if (prismaUser && prismaUser.passwordHash && prismaUser.isActive) {
      const ok = await bcrypt.compare(password, prismaUser.passwordHash);
      if (ok) {
        const firstRole = prismaUser.roleAssignments[0]?.role.name as PlatformRole | undefined;
        return {
          ok: true,
          user: {
            id: prismaUser.id,
            email: prismaUser.email,
            phone: null,
            displayName: prismaUser.profile?.displayName ?? prismaUser.email.split("@")[0],
            role: firstRole ?? "USER",
          },
        };
      }
    }
  }

  return {
    ok: false,
    error: looksLikeEmail
      ? "We couldn't find an account with that email and password."
      : "We couldn't find an account with that mobile number and password.",
  };
}

export async function createPasswordResetToken(
  email: string,
  ttlMinutes = 60
): Promise<{
  registered: boolean;
  displayName?: string;
  rawToken?: string;
  expiresAt?: string;
}> {
  const normalized = normalizeEmail(email);
  if (!normalized) return { registered: false };

  const stored = await findRegisteredUserByEmail(normalized);
  const demo = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalized);
  let displayName = stored?.displayName || demo?.displayName;
  let exists = Boolean(stored || demo);

  if (!exists && isDatabaseConfigured()) {
    try {
      const prismaUser = await prisma.user.findUnique({
        where: { email: normalized },
        include: { profile: true },
      });
      if (prismaUser) {
        exists = true;
        displayName = prismaUser.profile?.displayName ?? normalized.split("@")[0];
      }
    } catch {
      // ignore
    }
  }

  if (!exists) return { registered: false };

  const rawToken = generateResetToken();
  const tokenHash = hashResetToken(rawToken);
  const id = `rst-${crypto.randomUUID()}`;
  const expiresAtDate = new Date(Date.now() + ttlMinutes * 60 * 1000);
  const expiresAt = expiresAtDate.toISOString();

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      // Invalidate any previous unused reset tokens for this email
      await prisma.$executeRawUnsafe(
        `UPDATE \`degepe_password_resets\` SET used_at = NOW(3) WHERE email = ? AND used_at IS NULL`,
        normalized
      );
      await prisma.$executeRawUnsafe(
        `INSERT INTO \`degepe_password_resets\` (id, email, token_hash, expires_at)
         VALUES (?, ?, ?, ?)`,
        id,
        normalized,
        tokenHash,
        expiresAtDate
      );
      return { registered: true, displayName: displayName || normalized.split("@")[0], rawToken, expiresAt };
    }
  }

  for (const [k, v] of memoryResetTokens.entries()) {
    if (v.email === normalized && !v.usedAt) {
      memoryResetTokens.set(k, { ...v, usedAt: new Date().toISOString() });
    }
  }
  memoryResetTokens.set(tokenHash, {
    id,
    email: normalized,
    tokenHash,
    expiresAt,
    usedAt: null,
    createdAt: new Date().toISOString(),
  });
  return { registered: true, displayName: displayName || normalized.split("@")[0], rawToken, expiresAt };
}

export async function consumePasswordResetToken(input: {
  email: string;
  token: string;
  newPassword: string;
}): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const normalized = normalizeEmail(input.email);
  const rawToken = input.token.trim();
  if (!normalized || !rawToken) {
    return { ok: false, error: "Invalid or missing password reset link." };
  }
  if (!input.newPassword || input.newPassword.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters long." };
  }

  const tokenHash = hashResetToken(rawToken);
  const newHash = await bcrypt.hash(input.newPassword, 12);

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      const rows = await prisma.$queryRawUnsafe<
        Array<{ id: string; email: string; expires_at: Date | string; used_at: Date | string | null }>
      >(
        `SELECT id, email, expires_at, used_at FROM \`degepe_password_resets\`
         WHERE token_hash = ? LIMIT 1`,
        tokenHash
      );
      if (!rows || rows.length === 0) {
        return { ok: false, error: "This reset link is invalid or has already been used." };
      }
      const row = rows[0];
      if (row.email.toLowerCase() !== normalized) {
        return { ok: false, error: "This reset link does not match the provided email." };
      }
      if (row.used_at) {
        return { ok: false, error: "This reset link has already been used. Please request a new one." };
      }
      const expiresMs = new Date(row.expires_at).getTime();
      if (Number.isNaN(expiresMs) || expiresMs < Date.now()) {
        return { ok: false, error: "This reset link has expired. Please request a new one." };
      }

      // Mark token used
      await prisma.$executeRawUnsafe(
        `UPDATE \`degepe_password_resets\` SET used_at = NOW(3) WHERE id = ?`,
        row.id
      );

      // Update degepe_users (or insert override row for demo/prisma user)
      const existing = await findRegisteredUserByEmail(normalized);
      if (existing) {
        await prisma.$executeRawUnsafe(
          `UPDATE \`degepe_users\` SET password_hash = ? WHERE email = ?`,
          newHash,
          normalized
        );
      } else {
        const demo = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalized);
        await prisma.$executeRawUnsafe(
          `INSERT INTO \`degepe_users\` (id, email, display_name, role, password_hash, email_verified)
           VALUES (?, ?, ?, ?, ?, 1)`,
          `usr-${crypto.randomUUID()}`,
          normalized,
          demo?.displayName ?? normalized.split("@")[0],
          demo?.role ?? "USER",
          newHash
        );
      }

      // Also sync prisma.user if it exists
      try {
        await prisma.user.updateMany({
          where: { email: normalized },
          data: { passwordHash: newHash },
        });
      } catch {
        // ignore if prisma.user table is absent
      }

      return { ok: true, email: normalized };
    }
  }

  // In-memory fallback (local dev / tests)
  const memToken = memoryResetTokens.get(tokenHash);
  if (!memToken || memToken.email !== normalized) {
    return { ok: false, error: "This reset link is invalid or has already been used." };
  }
  if (memToken.usedAt) {
    return { ok: false, error: "This reset link has already been used. Please request a new one." };
  }
  if (new Date(memToken.expiresAt).getTime() < Date.now()) {
    return { ok: false, error: "This reset link has expired. Please request a new one." };
  }
  memoryResetTokens.set(tokenHash, { ...memToken, usedAt: new Date().toISOString() });

  const existing = memoryUsers.get(normalized);
  if (existing) {
    memoryUsers.set(normalized, {
      ...existing,
      passwordHash: newHash,
      updatedAt: new Date().toISOString(),
    });
  } else {
    const demo = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalized);
    const now = new Date().toISOString();
    memoryUsers.set(normalized, {
      id: `usr-${crypto.randomUUID()}`,
      email: normalized,
      phone: null,
      displayName: demo?.displayName ?? normalized.split("@")[0],
      role: demo?.role ?? "USER",
      passwordHash: newHash,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  }
  return { ok: true, email: normalized };
}
