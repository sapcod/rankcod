import { CrestLeaderboardHome } from "@/components/crest-leaderboard-home";
import { HomeAeoSection } from "@/components/home-aeo-section";
import { JsonLd } from "@/components/json-ld";
import { BRAND } from "@/config/brand";
import { buildItemListJsonLd } from "@/lib/aeo";
import { INITIAL_CATEGORIES } from "@/data/catalog";

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={buildItemListJsonLd({
          name: `${BRAND.name} Top Creator Categories & Arenas`,
          description: BRAND.description,
          path: "/",
          items: [
            { name: "Daily Spotlight Leaderboard", url: "/leaderboard/daily" },
            { name: "Weekly Arena Leaderboard", url: "/leaderboard/weekly" },
            { name: "Monthly Summit Leaderboard", url: "/leaderboard/monthly" },
            { name: "3 Months Board Leaderboard", url: "/leaderboard/3-months" },
            { name: "Sell Digital Products & Courses", url: "/sell" },
            { name: "Creator Battles (Free Voting)", url: "/battles" },
            ...INITIAL_CATEGORIES.slice(0, 10).map((cat) => ({
              name: `${cat.name} Creators`,
              url: `/categories/${cat.slug}`,
              description: cat.description,
            })),
          ],
        })}
      />
      <CrestLeaderboardHome />
      <HomeAeoSection />
    </>
  );
}
