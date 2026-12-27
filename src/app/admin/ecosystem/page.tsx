import { redirect } from "next/navigation";

/**
 * Ecosystem controls are unified inside the main Admin left sidebar at /admin.
 * Redirect directly so admins never land on a duplicate standalone page.
 */
export default function AdminEcosystemRedirectPage() {
  redirect("/admin");
}
