import { PlayerProfilePage } from '../../../src/components/TeamsPage';
import { buildPageMetadata } from '../../../src/lib/seo';
import { getServerSupabase } from '../../../src/lib/supabaseServer';

export async function generateMetadata({ params }) {
  const { playerId } = await params;
  let name = 'Player Profile';
  let ign = '';
  try {
    const supabase = getServerSupabase();
    if (supabase) {
      const { data } = await supabase
        .from('players')
        .select('full_name, in_game_name')
        .eq('id', playerId)
        .maybeSingle();
      if (data?.full_name) name = data.full_name;
      if (data?.in_game_name) ign = data.in_game_name;
    }
  } catch {
    // Fall back to a generic title if metadata lookup fails.
  }
  const fallback = name === 'Player Profile';
  return buildPageMetadata({
    title: fallback
      ? 'Player Profile — Roster & Team Details'
      : `${name}${ign ? ` (${ign})` : ''} — Player Profile`,
    description: fallback
      ? "View this player's team roster profile, role, in-game name and team details in the Webmasters Esports Banilad Intramurals."
      : `View ${name}'s team roster profile, role, in-game name and team details in the Webmasters Esports Banilad Intramurals.`,
    path: `/player/${encodeURIComponent(playerId)}`,
  });
}

export default function Page() {
  return <PlayerProfilePage />;
}
