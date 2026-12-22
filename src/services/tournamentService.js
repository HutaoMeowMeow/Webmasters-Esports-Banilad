import { supabase, isSupabaseReady } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseReady() || !supabase) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  return supabase;
};

const unwrap = (response, action) => {
  if (response?.error) throw new Error(response.error.message || `${action} failed.`);
  return response?.data ?? null;
};

const TEAM_COLUMNS = 'id, tournament_id, course_id, game_id, name, logo_url, group_name, created_at, updated_at';
const PLAYER_COLUMNS = 'id, team_id, course_id, full_name, in_game_name, profile_image_url, created_at, updated_at';
const MATCH_RESULT_COLUMNS = 'id, match_id, team_a_score, team_b_score, winner_team_id, result_notes, created_at, updated_at';

const mapGame = (row) =>
  row ? { id: row.id, name: row.name, label: row.name, short: row.id === 'valorant' ? 'VALORANT' : 'MLBB' } : null;

const mapTeam = (row) =>
  row
    ? {
        id: row.id,
        tournamentId: row.tournament_id,
        courseId: row.course_id ?? null,
        game: row.game_id,
        name: row.name,
        logo: row.logo_url ?? null,
        captainId: null, // internal column is not exposed to public reads
        group: row.group_name ?? 'A',
        createdAt: row.created_at ?? null,
        updatedAt: row.updated_at ?? null,
      }
    : null;

const mapPlayer = (row) =>
  row
    ? {
        id: row.id,
        userId: null, // internal auth column is not exposed to public reads
        teamId: row.team_id,
        courseId: row.course_id ?? null,
        name: row.full_name,
        ign: row.in_game_name ?? '',
        photo: row.profile_image_url ?? null,
        createdAt: row.created_at ?? null,
      }
    : null;

const mapMatch = (row) =>
  row
    ? {
        id: row.id,
        tournamentId: row.tournament_id,
        game: row.game_id,
        teamAId: row.team_a_id,
        teamBId: row.team_b_id,
        group: row.group_name ?? 'A',
        roundIndex: row.round_index ?? 0,
        stage: row.stage ?? '',
        scheduledAt: row.scheduled_at ?? null,
        venue: row.venue ?? '',
        bestOf: row.best_of ?? 'BO1',
        status: row.status ?? 'upcoming',
        createdAt: row.created_at ?? null,
        updatedAt: row.updated_at ?? null,
      }
    : null;

const mapResult = (row) =>
  row
    ? {
        id: row.id,
        matchId: row.match_id,
        teamAId: row.match?.team_a_id ?? null,
        teamBId: row.match?.team_b_id ?? null,
        teamAScore: row.team_a_score ?? 0,
        teamBScore: row.team_b_score ?? 0,
        winnerTeamId: row.winner_team_id ?? null,
        notes: row.result_notes ?? '',
        updatedBy: null, // internal auth column is not exposed to public reads
        createdAt: row.created_at ?? null,
        updatedAt: row.updated_at ?? null,
      }
    : null;

export const tournamentService = {
  async getGames() {
    if (!isSupabaseReady()) return [];
    const { data, error } = await requireClient()
      .from('games')
      .select('*')
      .order('id');
    if (error) throw new Error(error.message);
    return (data || []).map(mapGame).filter(Boolean);
  },

  async getTournament() {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient()
      .from('tournaments')
      .select('*')
      .order('start_date', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return {
      id: data.id,
      name: data.name,
      description: data.description ?? '',
      season: data.season ?? '',
      status: data.status ?? 'registration',
      startDate: data.start_date ?? null,
      endDate: data.end_date ?? null,
      createdAt: data.created_at ?? null,
      updatedAt: data.updated_at ?? null,
    };
  },

  async getTournamentDetail(tournamentId) {
    if (!isSupabaseReady()) return null;
    const client = requireClient();
    const [teamsResult, playersResult, matchesResult, resultsResult] = await Promise.all([
      client.from('teams').select(TEAM_COLUMNS).eq('tournament_id', tournamentId),
      client.from('players').select(PLAYER_COLUMNS),
      client.from('matches').select('*').eq('tournament_id', tournamentId),
      client.from('match_results').select(MATCH_RESULT_COLUMNS),
    ]);
    if (teamsResult.error) throw new Error(teamsResult.error.message);
    if (playersResult.error) throw new Error(playersResult.error.message);
    if (matchesResult.error) throw new Error(matchesResult.error.message);
    if (resultsResult.error) throw new Error(resultsResult.error.message);

    const teams = (teamsResult.data || []).map(mapTeam);
    const players = (playersResult.data || []).map(mapPlayer);
    const matches = (matchesResult.data || []).map(mapMatch);
    const results = new Map();
    (resultsResult.data || []).forEach((row) => {
      const result = mapResult({ ...row, match: matches.find((m) => m.id === row.match_id) });
      if (result) results.set(result.matchId, result);
    });

    const playersByTeam = new Map();
    players.forEach((player) => {
      if (!playersByTeam.has(player.teamId)) playersByTeam.set(player.teamId, []);
      playersByTeam.get(player.teamId).push(player);
    });
    const teamsWithPlayers = teams.map((team) => ({ ...team, players: playersByTeam.get(team.id) || [] }));

    return { teams: teamsWithPlayers, matches, results };
  },

  async getSchedule(gameId, tournamentId) {
    if (!isSupabaseReady()) return [];
    let query = requireClient()
      .from('matches')
      .select(`*, match_results(${MATCH_RESULT_COLUMNS})`)
      .eq('game_id', gameId)
      .order('round_index', { ascending: true })
      .order('scheduled_at', { ascending: true, nullsFirst: true });
    if (tournamentId) query = query.eq('tournament_id', tournamentId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map((row) => mapMatch(row));
  },

  async createTeam(payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('teams')
        .insert({
          tournament_id: payload.tournamentId,
          course_id: payload.courseId ?? null,
          game_id: payload.game,
          name: payload.name,
          logo_url: payload.logo ?? null,
          captain_id: payload.captainId ?? null,
          group_name: payload.group ?? 'A',
        })
        .select(TEAM_COLUMNS)
        .single(),
      'create team'
    );
    return mapTeam(row);
  },

  async updateTeam(teamId, payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const patch = {};
    if (payload.name !== undefined) patch.name = payload.name;
    if (payload.game !== undefined) patch.game_id = payload.game;
    if (payload.group !== undefined) patch.group_name = payload.group;
    if (payload.logo !== undefined) patch.logo_url = payload.logo;
    if (payload.courseId !== undefined) patch.course_id = payload.courseId;
    const row = await unwrap(
      await requireClient()
        .from('teams')
        .update(patch)
        .eq('id', teamId)
        .select(TEAM_COLUMNS)
        .single(),
      'update team'
    );
    return mapTeam(row);
  },

  async deleteTeam(teamId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient().from('teams').delete().eq('id', teamId);
    if (error) throw new Error(error.message);
  },

  async deleteTeams(teamIds) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient().from('teams').delete().in('id', teamIds);
    if (error) throw new Error(error.message);
  },

  async saveMatchResult(matchId, result, userId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('match_results')
        .upsert(
          {
            match_id: matchId,
            team_a_score: result.teamAScore ?? 0,
            team_b_score: result.teamBScore ?? 0,
            winner_team_id: result.winnerTeamId ?? null,
            result_notes: result.notes ?? null,
            updated_by: userId ?? null,
          },
          { onConflict: 'match_id' }
        )
        .select(MATCH_RESULT_COLUMNS)
        .single(),
      'save match result'
    );
    return mapResult(row);
  },

  async deleteMatchResult(matchId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient()
      .from('match_results')
      .delete()
      .eq('match_id', matchId);
    if (error) throw new Error(error.message);
  },

  async upsertMatch(match, userId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('matches')
        .upsert(
          {
            id: match.id ?? undefined,
            tournament_id: match.tournamentId,
            game_id: match.game,
            team_a_id: match.teamAId,
            team_b_id: match.teamBId,
            group_name: match.group ?? 'A',
            round_index: Number.isInteger(match.roundIndex) ? match.roundIndex : 0,
            stage: match.stage ?? '',
            scheduled_at: match.scheduledAt ?? null,
            venue: match.venue ?? '',
            best_of: match.bestOf ?? 'BO1',
            status: match.status ?? 'upcoming',
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single(),
      'save match'
    );
    return mapMatch(row);
  },

  async deleteMatch(matchId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient().from('matches').delete().eq('id', matchId);
    if (error) throw new Error(error.message);
  },
};