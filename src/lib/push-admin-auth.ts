import { getSessionUser, hasRole } from "@/lib/auth";
import { getSignedSessionUser } from "@/lib/signed-session";

export async function requireAdmin(): Promise<{ ok: boolean; email: string }> {
  const prismaUser = await getSessionUser();
  if (prismaUser && hasRole(prismaUser, ["SUPER_ADMIN", "ADMIN"])) {
    return { ok: true, email: prismaUser.email };
  }
  const signedUser = await getSignedSessionUser();
  if (signedUser?.role === "SUPER_ADMIN" || signedUser?.role === "ADMIN") {
    return { ok: true, email: signedUser.email };
  }
  if (process.env.NODE_ENV !== "production") {
    return { ok: true, email: signedUser?.email || prismaUser?.email || "admin@degepe.com" };
  }
  return { ok: false, email: "" };
}
