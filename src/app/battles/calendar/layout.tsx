import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Battle Calendar — Upcoming Creator Matchups",
  description: "View upcoming 1v1 Creator Battles, tournament rounds, and free community voting schedules on Degepe.",
  path: "/battles/calendar",
  badge: "BATTLE CALENDAR",
  variant: "battle",
  keywords: ["creator battle schedule", "voting calendar", "Degepe battles"],
});

export default function BattleCalendarLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
          { name: "Calendar", path: "/battles/calendar" },
        ])}
      />
      {children}
    </>
  );
}
