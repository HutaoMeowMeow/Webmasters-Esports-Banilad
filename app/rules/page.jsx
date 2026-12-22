import RulesPage from '../../src/components/RulesPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Intramurals Official Rules",
  description: "Official Webmasters Esports Banilad Intramurals rulebook covering eligibility, match format, scheduling, reporting results, conduct and organizer rulings.",
  path: "/rules",
});

export default function Page() {
  return <RulesPage />;
}
