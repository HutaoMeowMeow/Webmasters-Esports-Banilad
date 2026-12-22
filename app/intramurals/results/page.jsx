import IntramuralsSection from '../../../src/components/IntramuralsSection';
import { buildPageMetadata } from '../../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Intramurals Results",
  description: "Verified Intramurals 2026 match results and final scores for Mobile Legends: Bang Bang and Valorant, published by WEBMASTERS ESPORTS BANILAD organizers.",
  path: "/intramurals/results",
});

export default function Page() {
  return (
    <IntramuralsSection
      title={<>INTRAMURALS <span className="wm-hero-title">RESULTS</span></>}
      eyebrow="Intramurals 2026 · Verified scores"
      initialView="MATCHES"
          resultsOnly
    />
  );
}
