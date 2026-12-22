import IntramuralsOverview from '../../src/components/IntramuralsOverview';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Intramurals 2026 Overview",
  description: "Intramurals 2026 hub for WEBMASTERS ESPORTS BANILAD: tournament overview, schedule, standings, playoff bracket, results and official rules.",
  path: "/intramurals",
});

export default function Page() {
  return <IntramuralsOverview />;
}
