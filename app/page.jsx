import LandingPage from '../src/components/LandingPage';
import { buildPageMetadata } from '../src/lib/seo';

export const metadata = buildPageMetadata({
  title: null,
  description: "Official home of WEBMASTERS ESPORTS BANILAD. Follow Intramurals 2026 fixtures, featured matches, standings, teams, news and sponsors for MLBB and Valorant.",
  path: "/",
});

export default function Page() {
  return <LandingPage />;
}
