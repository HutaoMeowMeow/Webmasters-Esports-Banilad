import CoursesPage from '../../src/components/CoursesPage';
import { buildPageMetadata } from '../../src/lib/seo';

export const metadata = buildPageMetadata({
  title: "Participating Courses",
  description: "See the University of Cebu – Banilad courses and departments represented in the WEBMASTERS ESPORTS BANILAD Intramurals, with their teams and players.",
  path: "/courses",
});

export default function Page() {
  return <CoursesPage />;
}
