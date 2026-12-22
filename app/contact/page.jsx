import ContactPage from '../../src/components/ContactPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Contact the Organizers",
  description: "Reach the WEBMASTERS ESPORTS BANILAD organizing team through official Facebook and Discord channels for registration, match and partnership support.",
  path: "/contact",
});

export default function Page() {
  return <ContactPage />;
}
