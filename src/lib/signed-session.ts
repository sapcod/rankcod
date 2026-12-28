import crypto from "crypto";
import { cookies } from "next/headers";

export const SIGNED_SESSION_COOKIE = "dg_session";

export interface SignedSessionPayload {
  email: string;
  displayName: string;
  role: string;
  exp: number; // unix ms
}

let warnedMissingAuthSecret = false;

function getSigningSecret(): string {
  const candidates = [
    process.env.AUTH_SECRET,
    process.env.NEXTAUTH_SECRET,
    process.env.SESSION_SECRET,
  ];
  for (const raw of candidates) {
    if (raw && raw.trim().length >= 16) {
      return raw.trim();
    }
  }

  const fallbackSeed =
    process.env.AUTH_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "local";

  if (process.env.NODE_ENV === "production" && !warnedMissingAuthSecret) {
    warnedMissingAuthSecret = true;
    console.warn(
      "[signed-session] AUTH_SECRET is missing or shorter than 16 characters; using a derived fallback key. Set AUTH_SECRET in production environment variables for full security."
    );
  }

  return crypto
    .createHash("sha256")
    .update(`degepe-session-fallback-v1:${fallbackSeed}`)
    .digest("hex");
}

function sign(encoded: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
}

export function createSignedSessionToken(
  payload: Omit<SignedSessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const full: SignedSessionPayload = {
    ...payload,
    exp: Date.now() + ttlSeconds * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySignedSessionToken(token: string | undefined | null): SignedSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = sign(encoded);

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SignedSessionPayload;
    if (!parsed?.email || !parsed?.role || typeof parsed.exp !== "number") return null;
    if (Date.now() >= parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSignedSessionUser(): Promise<SignedSessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SIGNED_SESSION_COOKIE)?.value;
    return verifySignedSessionToken(raw);
  } catch {
    return null;
  }
}
