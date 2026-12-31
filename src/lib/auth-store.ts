import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { DEMO_ACCOUNTS } from "@/config/demo-accounts";
import type { PlatformRole } from "@/services/ecosystem";

export interface StoredAuthUser {
  id: string;
  email: string;
  displayName: string;
  role: PlatformRole;
  passwordHash: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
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
            \`display_name\` VARCHAR(191) NOT NULL,
            \`role\` VARCHAR(32) NOT NULL DEFAULT 'USER',
            \`password_hash\` VARCHAR(255) NOT NULL,
            \`email_verified\` TINYINT(1) NOT NULL DEFAULT 0,
            \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
            \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
            PRIMARY KEY (\`id\`),
            UNIQUE KEY \`uq_degepe_users_email\` (\`email\`)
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
            display_name: string;
            role: string;
            password_hash: string;
            email_verified: number | boolean;
            created_at: Date | string;
            updated_at: Date | string;
          }>
        >(
          `SELECT id, email, display_name, role, password_hash, email_verified, created_at, updated_at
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
  password: string;
  displayName: string;
  role?: PlatformRole;
}): Promise<
  | { ok: true; user: Omit<StoredAuthUser, "passwordHash"> }
  | { ok: false; code: "DUPLICATE" | "INVALID" | "DB_ERROR"; error: string }
> {
  const normalized = normalizeEmail(input.email);
  if (!normalized || !normalized.includes("@")) {
    return { ok: false, code: "INVALID", error: "Please enter a valid email address." };
  }
  if (!input.password || input.password.length < 8) {
    return { ok: false, code: "INVALID", error: "Password must be at least 8 characters long." };
  }

  const exists = await emailAlreadyExists(normalized);
  if (exists) {
    return {
      ok: false,
      code: "DUPLICATE",
      error: "This email is already registered. Please sign in or use Forgot Password.",
    };
  }

  const safeRole: PlatformRole =
    input.role && ["USER", "CREATOR", "BRAND", "AGENCY", "ADVERTISER"].includes(input.role)
      ? input.role
      : "USER";
  const displayName = input.displayName.trim() || normalized.split("@")[0];
  const id = `usr-${crypto.randomUUID()}`;
  const passwordHash = await bcrypt.hash(input.password, 12);
  const now = new Date().toISOString();

  if (isDatabaseConfigured()) {
    const ok = await ensureAuthTables();
    if (ok) {
      try {
        await prisma.$executeRawUnsafe(
          `INSERT INTO \`degepe_users\` (id, email, display_name, role, password_hash, email_verified)
           VALUES (?, ?, ?, ?, ?, 0)`,
          id,
          normalized,
          displayName,
          safeRole,
          passwordHash
        );
        return {
          ok: true,
          user: {
            id,
            email: normalized,
            displayName,
            role: safeRole,
            emailVerified: false,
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
            error: "This email is already registered. Please sign in or use Forgot Password.",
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
    displayName,
    role: safeRole,
    passwordHash,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
  };
  memoryUsers.set(normalized, stored);
  return {
    ok: true,
    user: {
      id: stored.id,
      email: stored.email,
      displayName: stored.displayName,
      role: stored.role,
      emailVerified: stored.emailVerified,
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
    },
  };
}

export async function authenticateUserCredentials(
  email: string,
  password: string
): Promise<
  | { ok: true; user: { id: string; email: string; displayName: string; role: PlatformRole } }
  | { ok: false; error: string }
> {
  const normalized = normalizeEmail(email);
  if (!normalized || !password) {
    return { ok: false, error: "Invalid email or password. Check credentials and try again." };
  }

  // 1. Check demo accounts immediately if password matches (zero cold-start DB stall on first login!)
  const demoMatch = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalized);
  if (demoMatch && demoMatch.password === password) {
    return {
      ok: true,
      user: {
        id: `demo-${demoMatch.role.toLowerCase()}`,
        email: demoMatch.email,
        displayName: demoMatch.displayName,
        role: demoMatch.role,
      },
    };
  }

  // 2. Check degepe_users (registered accounts & password-reset overrides) with fast timeout
  const stored = await withDbTimeout(findRegisteredUserByEmail(normalized), null);
  if (stored) {
    const valid = await bcrypt.compare(password, stored.passwordHash);
    if (valid) {
      return {
        ok: true,
        user: {
          id: stored.id,
          email: stored.email,
          displayName: stored.displayName,
          role: stored.role,
        },
      };
    }
    if (!demoMatch) {
      return { ok: false, error: "Invalid email or password. Check credentials and try again." };
    }
  }

  // 3. Fallback: check prisma.user if migrated
  if (isDatabaseConfigured()) {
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
            displayName: prismaUser.profile?.displayName ?? prismaUser.email.split("@")[0],
            role: firstRole ?? "USER",
          },
        };
      }
    }
  }

  return { ok: false, error: "Invalid email or password. Check credentials and try again." };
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
