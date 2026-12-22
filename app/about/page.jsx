import AboutPage from '../../src/components/AboutPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "About the Organization",
  description: "Learn about Webmasters Esports Banilad, the official esports organization of University of Cebu – Banilad, its pillars and intramurals season structure.",
  path: "/about",
});

export default function Page() {
  return <AboutPage />;
}
