import { getSiteUrl } from '../src/lib/seo';
import { getServerSupabase } from '../src/lib/supabaseServer';

// Re-generate hourly so teams, players, courses and published news added in
// Supabase appear in the sitemap without a redeploy.
export const revalidate = 3600;

const STATIC_PATHS = [
  { path: '/', priority: 1.0, changeFrequency: 'weekly' },
  { path: '/matches', priority: 0.9, changeFrequency: 'daily' },
  { path: '/standings', priority: 0.9, changeFrequency: 'daily' },
  { path: '/teams', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/courses', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/sponsors', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/news', priority: 0.8, changeFrequency: 'daily' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/rules', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/intramurals', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/intramurals/schedule', priority: 0.8, changeFrequency: 'daily' },
  { path: '/intramurals/standings', priority: 0.8, changeFrequency: 'daily' },
  { path: '/intramurals/bracket', priority: 0.8, changeFrequency: 'daily' },
  { path: '/intramurals/results', priority: 0.8, changeFrequency: 'daily' },
  { path: '/public', priority: 0.5, changeFrequency: 'daily' },
  { path: '/legacy-public', priority: 0.4, changeFrequency: 'weekly' },
];

const toIso = (value) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();
  const entries = STATIC_PATHS.map((entry) => ({
    url: `${siteUrl}${entry.path}`,
    lastModified,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));

  const supabase = getServerSupabase();
  if (!supabase) return entries;

  // Best-effort dynamic public entries. A database/RLS failure must never
  // break the static sitemap or expose non-public records.
  const [teams, players, courses, announcements] = await Promise.allSettled([
    supabase.from('teams').select('id, updated_at').limit(2000),
    supabase.from('players').select('id, updated_at').limit(5000),
    supabase.from('courses').select('id, updated_at').limit(500),
    supabase
      .from('announcements')
      .select('id, updated_at, created_at')
      .eq('published', true)
      .limit(1000),
  ]);

  const pushRows = (result, pathPrefix, priority, changeFrequency) => {
    if (result.status !== 'fulfilled' || result.value.error) return;
    for (const row of result.value.data || []) {
      if (!row?.id) continue;
      entries.push({
        url: `${siteUrl}${pathPrefix}${encodeURIComponent(row.id)}`,
        lastModified: toIso(row.updated_at || row.created_at) || lastModified,
        changeFrequency,
        priority,
      });
    }
  };

  pushRows(teams, '/team/', 0.7, 'weekly');
  pushRows(players, '/player/', 0.5, 'weekly');
  pushRows(courses, '/courses/', 0.6, 'weekly');
  pushRows(announcements, '/news/', 0.6, 'weekly');

  return entries;
}
