import NewsPage from '../../src/components/NewsPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "News & Announcements",
  description: "Read official announcements, tournament updates, match highlights and partner news published by the WEBMASTERS ESPORTS BANILAD organizers.",
  path: "/news",
});

export default function Page() {
  return <NewsPage />;
}
