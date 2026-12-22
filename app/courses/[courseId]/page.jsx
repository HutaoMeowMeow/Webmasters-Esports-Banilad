import CourseDetailPage from '../../../src/components/CourseDetailPage';
import { buildPageMetadata } from '../../../src/lib/seo';
import { getServerSupabase } from '../../../src/lib/supabaseServer';

export async function generateMetadata({ params }) {
  const { courseId } = await params;
  let courseKey = courseId;
  try {
    courseKey = decodeURIComponent(courseId);
  } catch {
    courseKey = courseId;
  }
  let name = courseKey.startsWith('dept:') ? courseKey.slice(5) : 'Course Esports Teams';
  let description = '';
  try {
    if (!courseKey.startsWith('dept:')) {
      const supabase = getServerSupabase();
      if (supabase) {
        const { data } = await supabase
          .from('courses')
          .select('name, abbreviation, description')
          .eq('id', courseKey)
          .maybeSingle();
        if (data?.name) name = data.name;
        if (data?.description) description = data.description;
      }
    }
  } catch {
    // Fall back to a generic title if metadata lookup fails.
  }
  return buildPageMetadata({
    title: `${name} — Esports Teams & Player Roster`,
    description:
      description ||
      `Meet the ${name} esports teams and player roster competing in the Webmasters Esports Banilad Intramurals 2026.`,
    path: `/courses/${encodeURIComponent(courseKey)}`,
  });
}

export default function Page() {
  return <CourseDetailPage />;
}
