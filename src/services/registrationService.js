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

// Submits an OIC registration on behalf of an authenticated organizer.
// There is no public registration form. PostgreSQL accepts rows only when the
// caller is an organizer and the row carries the required roster/OIC metadata.
export const submitRegistration = async (payload) => {
  if (!isSupabaseReady()) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  const data = payload?.registrationData ?? payload ?? {};
  const oic = data.oic ?? {};
  const roster = Array.isArray(data.roster) ? data.roster : [];
  if (roster.length < 5) {
    throw new Error('A roster with at least 5 players is required.');
  }
  if (!data.teamName || !String(data.teamName).trim()) {
    throw new Error('Team name is required.');
  }
  if (!data.game) {
    throw new Error('Select a game title.');
  }
  const { data: row, error } = await requireClient()
    .from('registrations')
    .insert({
      team_name: data.teamName.trim(),
      course_id: data.courseId ?? null,
      game_id: data.game,
      registration_data: data,
      status: 'pending',
    })
    .select('id, status, created_at')
    .single();
  if (error) throw new Error(error.message || 'Could not submit registration.');
  return { id: row.id, status: row.status ?? 'pending', createdAt: row.created_at };
};

export const registrationService = {
  async listRegistrations() {
    if (!isSupabaseReady()) return [];
    const { data, error } = await requireClient()
      .from('registrations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id,
      userId: row.user_id ?? null,
      teamName: row.team_name,
      courseId: row.course_id ?? null,
      game: row.game_id,
      data: row.registration_data ?? {},
      status: row.status ?? 'pending',
      reviewedBy: row.reviewed_by ?? null,
      reviewedAt: row.reviewed_at ?? null,
      rejectionReason: row.rejection_reason ?? null,
      createdAt: row.created_at ?? null,
    }));
  },

  subscribeToRegistrations(onData, onError) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const channel = client
      .channel('registrations-organizer')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => {
        registrationService.listRegistrations().then(onData).catch(onError);
      })
      .subscribe();
    if (active) {
      registrationService.listRegistrations().then(onData).catch(onError);
    }
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async updateRegistrationStatus(registrationId, status, extra = {}) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('registrations')
        .update({
          status,
          reviewed_at: new Date().toISOString(),
          reviewed_by: extra.reviewedBy || null,
          rejection_reason: extra.rejectionReason || null,
        })
        .eq('id', registrationId)
        .select('*')
        .single(),
      'update registration'
    );
    return {
      id: row.id,
      status: row.status,
      reviewedAt: row.reviewed_at ?? null,
      rejectionReason: row.rejection_reason ?? null,
    };
  },
};