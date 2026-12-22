import LeagueStandingsPage from '../../src/components/LeagueStandingsPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Public Match Center",
  description: "Public tournament view of WEBMASTERS ESPORTS BANILAD intramurals with live group standings, fixtures, results and playoff brackets.",
  path: "/public",
});

export default function Page() {
  return <LeagueStandingsPage />;
}
