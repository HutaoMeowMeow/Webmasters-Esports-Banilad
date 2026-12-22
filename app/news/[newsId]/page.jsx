import NewsDetailPage from '../../../src/components/NewsDetailPage';
import { buildPageMetadata } from '../../../src/lib/seo';
import { getServerSupabase } from '../../../src/lib/supabaseServer';

export async function generateMetadata({ params }) {
  const { newsId } = await params;
  let title = 'News & Announcement';
  let description =
    'Official announcement and tournament update from WEBMASTERS ESPORTS BANILAD.';
  let image;
  let publishedTime;
  let modifiedTime;
  let category = 'Announcement';
  try {
    const supabase = getServerSupabase();
    if (supabase) {
      const { data } = await supabase
        .from('announcements')
        .select('title, excerpt, content, category, image_url, published, created_at, updated_at')
        .eq('id', newsId)
        .eq('published', true)
        .maybeSingle();
      if (data) {
        title = data.title || title;
        category = data.category || category;
        description =
          data.excerpt ||
          String(data.content || '').replace(/\s+/g, ' ').trim().slice(0, 160) ||
          description;
        if (data.image_url) image = data.image_url;
        publishedTime = data.created_at || undefined;
        modifiedTime = data.updated_at || undefined;
      }
    }
  } catch {
    // Fall back to generic metadata if the announcement lookup fails.
  }
  return buildPageMetadata({
    title: title === 'News & Announcement' ? title : `${title} — ${category}`,
    description,
    path: `/news/${encodeURIComponent(newsId)}`,
    type: 'article',
    ...(image ? { image } : {}),
    publishedTime,
    modifiedTime,
  });
}

export default function Page() {
  return <NewsDetailPage />;
}
