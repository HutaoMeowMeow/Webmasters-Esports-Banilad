import IntramuralsSection from '../../../src/components/IntramuralsSection';
import { buildPageMetadata } from '../../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Intramurals Schedule",
  description: "Official Intramurals 2026 match schedule for MLBB and Valorant group-stage fixtures and playoff rounds, with dates and venues.",
  path: "/intramurals/schedule",
});

export default function Page() {
  return (
    <IntramuralsSection
      title={<>INTRAMURALS <span className="wm-hero-title">SCHEDULE</span></>}
      eyebrow="Intramurals 2026 · Fixtures"
      initialView="MATCHES"
    />
  );
}
