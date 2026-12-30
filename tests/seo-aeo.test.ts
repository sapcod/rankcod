import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { BRAND } from "@/config/brand";
import { INDEXNOW_KEY } from "@/lib/indexnow";
import { buildPageMetadata, escapeXml, toAbsoluteUrl } from "@/lib/seo";
import {
  ALL_FAQ_ITEMS,
  FAQ_SEGMENTS,
  TOTAL_FAQ_COUNT,
  TOTAL_FAQ_SEGMENTS,
} from "@/data/faq-data";
import {
  DEGEPE_HOME_FAQS,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildOrganizationAndSiteGraph,
  buildProductOrCourseJsonLd,
  buildProfilePageJsonLd,
} from "@/lib/aeo";

describe("SEO & AEO Infrastructure", () => {
  it("normalizes canonical URLs and escapes XML entities safely", () => {
    expect(toAbsoluteUrl("/sell")).toMatch(/^https?:\/\/.+\/sell$/);
    expect(toAbsoluteUrl("faq")).toMatch(/^https?:\/\/.+\/faq$/);
    expect(escapeXml(`A & B <tag> "x" 'y'`)).toBe("A &amp; B &lt;tag&gt; &quot;x&quot; &apos;y&apos;");
  });

  it("sets strict noindex/nofollow on both robots and googleBot when noIndex is true", () => {
    const meta = buildPageMetadata({
      title: "Private Page",
      path: "/dashboard",
      noIndex: true,
    });
    expect(meta.robots).toMatchObject({
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    });
  });

  it("configures robots.txt with AI crawler access, private disallows, Content-Signal, no deprecated Host directive, and sitemap", () => {
    const r = robots();
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);
    expect(r.host).toBeUndefined();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const wildcard = rules.find((rule) => rule.userAgent === "*");
    expect(wildcard?.other?.["Content-Signal"]).toContain("search=yes");
    expect(wildcard?.allow).toContain("/llms.txt");
    expect(wildcard?.disallow).toContain("/admin/");
    expect(wildcard?.disallow).toContain("/checkout");

    const aiRule = rules.find((rule) => Array.isArray(rule.userAgent));
    expect(aiRule?.userAgent).toContain("OAI-SearchBot");
    expect(aiRule?.userAgent).toContain("PerplexityBot");
    expect(aiRule?.userAgent).toContain("Claude-SearchBot");
  });

  it("keeps default meta description within Bing/Google 25–160 char window and defines valid IndexNow key", () => {
    expect(BRAND.description.length).toBeGreaterThanOrEqual(25);
    expect(BRAND.description.length).toBeLessThanOrEqual(160);
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
  });

  it("generates a deduplicated sitemap excluding private/auth routes", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.some((u) => u.endsWith("/sell"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/methodology"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/battles/champions"))).toBe(true);
    expect(urls.some((u) => u.includes("/admin"))).toBe(false);
    expect(urls.some((u) => u.includes("/dashboard"))).toBe(false);
    expect(urls.some((u) => u.includes("/checkout"))).toBe(false);
    expect(urls.some((u) => u.includes("/studio"))).toBe(false);
    expect(urls.some((u) => u.includes("/login"))).toBe(false);
    expect(urls.some((u) => u.includes("/me/"))).toBe(false);
  });

  it("builds valid Schema.org JSON-LD graphs for Organization, FAQ, Breadcrumb, Profile, and Product/Course", () => {
    const orgGraph = buildOrganizationAndSiteGraph();
    expect(orgGraph["@context"]).toBe("https://schema.org");
    expect(Array.isArray(orgGraph["@graph"])).toBe(true);

    const faq = buildFaqJsonLd(DEGEPE_HOME_FAQS);
    expect(faq["@type"]).toBe("FAQPage");
    expect((faq.mainEntity as unknown[]).length).toBe(DEGEPE_HOME_FAQS.length);

    const bc = buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Sell", path: "/sell" },
    ]);
    expect(bc["@type"]).toBe("BreadcrumbList");
    expect((bc.itemListElement as unknown[]).length).toBe(2);

    const profile = buildProfilePageJsonLd({
      handle: "creator1",
      name: "Creator One",
      description: "Test creator",
      path: "/creator/creator1",
      isVerified: true,
    });
    expect(profile["@type"]).toBe("ProfilePage");

    const course = buildProductOrCourseJsonLd({
      handle: "creator1",
      creatorName: "Creator One",
      title: "Growth Course",
      description: "Learn growth",
      path: "/store/creator1/p/growth-course",
      priceMinor: 49900,
      currency: "INR",
      isCourse: true,
    });
    expect(course["@type"]).toBe("Course");
    expect((course.offers as { price: string }).price).toBe("499.00");
  });

  it("exposes comprehensive, concise, unique FAQs across all segments for /faq AEO & SEO", () => {
    expect(TOTAL_FAQ_SEGMENTS).toBeGreaterThanOrEqual(10);
    expect(TOTAL_FAQ_COUNT).toBeGreaterThanOrEqual(100);

    const segmentIds = FAQ_SEGMENTS.map((s) => s.id);
    expect(new Set(segmentIds).size).toBe(segmentIds.length);

    const itemIds = ALL_FAQ_ITEMS.map((i) => i.id);
    expect(new Set(itemIds).size).toBe(itemIds.length);

    const questions = ALL_FAQ_ITEMS.map((i) => i.q.toLowerCase().trim());
    expect(new Set(questions).size).toBe(questions.length);

    for (const seg of FAQ_SEGMENTS) {
      expect(seg.items.length).toBeGreaterThan(0);
      expect(seg.relatedHref.startsWith("/")).toBe(true);
      for (const item of seg.items) {
        expect(item.q.endsWith("?")).toBe(true);
        expect(item.a.length).toBeGreaterThan(20);
        expect(item.a.length).toBeLessThanOrEqual(220);
      }
    }

    const fullFaqJsonLd = buildFaqJsonLd(ALL_FAQ_ITEMS);
    expect(fullFaqJsonLd["@type"]).toBe("FAQPage");
    expect((fullFaqJsonLd.mainEntity as unknown[]).length).toBe(TOTAL_FAQ_COUNT);
  });
});
