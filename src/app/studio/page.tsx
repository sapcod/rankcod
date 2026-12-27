import { redirect } from "next/navigation";

const TAB_MAP: Record<string, string> = {
  "digital-products": "digital-products",
  courses: "courses",
  store: "store",
  payments: "studio-payments",
  refer: "affiliate",
};

/**
 * All Creator Studio tools are now unified inside the main Creator Panel (/dashboard).
 * Redirect cleanly so creators never have to jump between separate panels.
 */
export default async function CreatorStudioRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const target = (sp.tab && TAB_MAP[sp.tab]) || "digital-products";
  redirect(`/dashboard?tab=${target}`);
}
