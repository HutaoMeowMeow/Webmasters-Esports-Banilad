import LeagueStandingsPage from '../../src/components/LeagueStandingsPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Match Center & Standings",
  description: "Live Match Center for Webmasters Esports Banilad intramurals: group standings, power rankings, upcoming fixtures, results and playoff bracket.",
  path: "/standings",
});

export default function Page() {
  return <LeagueStandingsPage />;
}
