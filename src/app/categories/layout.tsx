import { buildPageMetadata } from "@/lib/seo";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildItemListJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "All Categories & Social Platforms";
const description =
  "Browse creator leaderboards across YouTube, Instagram, TikTok, X, LinkedIn, GitHub, Twitch, Spotify, and more.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/categories",
  badge: "CATEGORIES",
  keywords: ["social media categories", "YouTube leaderboard", "Instagram creators", "Degepe"],
});

export default function CategoriesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/categories" })} />
      <JsonLd
        data={buildItemListJsonLd({
          name: title,
          description,
          path: "/categories",
          items: INITIAL_CATEGORIES.map((c) => ({
            name: `${c.name} Creators`,
            url: `/categories/${c.slug}`,
            description: c.description,
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
        ])}
      />
      {children}
    </>
  );
}
