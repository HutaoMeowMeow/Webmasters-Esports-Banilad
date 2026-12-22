import LeagueStandingsPage from '../../src/components/LeagueStandingsPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Matches & Fixtures",
  description: "Browse Intramurals 2026 MLBB and Valorant fixtures, round schedules, verified match results and playoff brackets in the WEBMASTERS ESPORTS BANILAD Match Center.",
  path: "/matches",
});

export default function Page() {
  return <LeagueStandingsPage />;
}
