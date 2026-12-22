import TeamDetailPage from '../../../src/components/TeamDetailPage';
import { buildPageMetadata } from '../../../src/lib/seo';
import { getServerSupabase } from '../../../src/lib/supabaseServer';

export async function generateMetadata({ params }) {
  const { teamId } = await params;
  let name = 'Team Profile';
  try {
    const supabase = getServerSupabase();
    if (supabase) {
      const { data } = await supabase.from('teams').select('name').eq('id', teamId).maybeSingle();
      if (data?.name) name = data.name;
    }
  } catch {
    // Fall back to a generic title if metadata lookup fails.
  }
  const fallback = name === 'Team Profile';
  return buildPageMetadata({
    title: fallback ? 'Team Profile — Roster & Match History' : `${name} — Team Roster & Match History`,
    description: fallback
      ? 'Official team roster, season record, match history and standings for this team in the WEBMASTERS ESPORTS BANILAD Intramurals.'
      : `Official team roster, season record, match history and standings for ${name} in the WEBMASTERS ESPORTS BANILAD Intramurals.`,
    path: `/team/${encodeURIComponent(teamId)}`,
  });
}

export default function Page() {
  return <TeamDetailPage />;
}
