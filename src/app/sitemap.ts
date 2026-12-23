import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.degepe.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/creators",
    "/battles",
    "/battles/calendar",
    "/battles/tournaments",
    "/battles/nominate",
    "/battles/crown",
    "/battles/challenge",
    "/categories",
    "/brands",
    "/agencies",
    "/advertise",
    "/ecosystem",
    "/challenges",
    "/launchpad",
    "/marketplace",
    "/collaborations",
    "/jobs",
    "/academy",
    "/events",
    "/community",
    "/awards",
    "/compare",
    "/ai-assistant",
    "/trending",
    "/hall-of-fame",
    "/winners",
    "/about",
    "/contact",
    "/faq",
    "/rules",
    "/terms",
    "/privacy",
    "/cookies",
    "/refund-policy",
  ];

  const now = new Date();
  return routes.map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/creators" || path === "/battles" ? "daily" : "weekly",
    priority: path === "" ? 1.0 : 0.7,
  }));
}
