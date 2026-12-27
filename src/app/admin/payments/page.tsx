import { redirect } from "next/navigation";

/**
 * Payment Gateways are now managed directly inside the main Admin Panel at /admin?tab=gateways.
 */
export default function AdminPaymentsRedirectPage() {
  redirect("/admin?tab=gateways");
}
