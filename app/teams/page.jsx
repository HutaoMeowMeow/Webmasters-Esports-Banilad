import TeamsPage from '../../src/components/TeamsPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Teams & Player Rosters",
  description: "Explore all competing course teams, complete player rosters and player profiles for the WEBMASTERS ESPORTS BANILAD Intramurals 2026.",
  path: "/teams",
});

export default function Page() {
  return <TeamsPage />;
}
