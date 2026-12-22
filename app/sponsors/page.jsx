import SponsorsPage from '../../src/components/SponsorsPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Official Sponsors & Partners",
  description: "Meet the official sponsors and partners supporting Webmasters Esports Banilad, campus esports and the University of Cebu – Banilad intramurals.",
  path: "/sponsors",
});

export default function Page() {
  return <SponsorsPage />;
}
