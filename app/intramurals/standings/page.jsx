import IntramuralsSection from '../../../src/components/IntramuralsSection';
import { buildPageMetadata } from '../../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Intramurals Standings",
  description: "Intramurals 2026 group standings, points, win records and power rankings for Mobile Legends: Bang Bang and Valorant teams.",
  path: "/intramurals/standings",
});

export default function Page() {
  return (
    <IntramuralsSection
      title={<>INTRAMURALS <span className="wm-hero-title">STANDINGS</span></>}
      eyebrow="Intramurals 2026 · Tables"
      initialView="STANDINGS"
    />
  );
}
