import FaqPage from '../../src/components/FaqPage';
import { buildPageMetadata } from '../../src/lib/seo';
import { FAQ_GROUPS } from '../../src/modules/siteContent';

export const metadata = buildPageMetadata({
  title: 'Frequently Asked Questions',
  description:
    'Answers to common questions about Intramurals 2026 registration, eligibility, match schedules, scoring, disputes and contacting the organizers.',
  path: '/faq',
});

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_GROUPS.flatMap((group) => group.items || []).map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />
      <FaqPage />
    </>
  );
}
