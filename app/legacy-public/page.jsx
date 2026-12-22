import PublicTournamentView from '../../src/components/PublicTournamentView';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Tournament Public View",
  description: "Spectator view of the WEBMASTERS ESPORTS BANILAD tournament with team listings, standings and match information.",
  path: "/legacy-public",
});

export default function Page() {
  return <PublicTournamentView />;
}
