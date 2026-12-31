import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildFaqJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Battles — 100% Free Voting Arena & 1v1 Matchups";
const description =
  "Vote 100% free in live 1v1 Creator Battles on Degepe. Filter by closest finish, format or status — protected by anti-bot rate limiting with zero paid advantage.";

const BATTLES_FAQS = [
  {
    q: "Are Degepe Creator Battles completely free to vote in?",
    a: "Yes. Every Creator Battle is 100% free to vote in after signing in, with 1 authenticated vote per battle and zero paid boost option.",
  },
  {
    q: "How does Degepe prevent fake votes and engagement pods in Battles?",
    a: "Each user gets one vote per matchup enforced with account authentication, layered anti-bot rate limiting, and audit tracking so real community preference wins.",
  },
  {
    q: "Can creators challenge each other or get nominated?",
    a: "Yes. Creators can send direct 1v1 challenges at /battles/challenge or be nominated by fans at /battles/nominate to join tournaments and crown defenses.",
  },
] as const;

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/battles",
  badge: "FREE BATTLES ARENA",
  variant: "battle",
  keywords: [
    "creator battles",
    "free creator voting",
    "1v1 influencer battles",
    "anti-bot creator voting",
    "creator tournaments",
    "Degepe",
  ],
});

export default function BattlesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/battles" })} />
      <JsonLd data={buildFaqJsonLd(BATTLES_FAQS)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
        ])}
      />
      {children}
    </>
  );
}
