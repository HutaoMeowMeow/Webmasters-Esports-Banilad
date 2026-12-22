import IntramuralsSection from '../../../src/components/IntramuralsSection';
import { buildPageMetadata } from '../../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Intramurals Playoff Bracket",
  description: "Follow the Intramurals 2026 playoff bracket as the top MLBB and Valorant teams advance toward the WEBMASTERS ESPORTS BANILAD grand finals.",
  path: "/intramurals/bracket",
});

export default function Page() {
  return (
    <IntramuralsSection
      title={<>INTRAMURALS <span className="wm-hero-title">BRACKET</span></>}
      eyebrow="Intramurals 2026 · Playoffs"
      initialView="BRACKET"
          initialPhase="Playoffs"
    />
  );
}
