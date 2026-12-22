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

export const createCourse = (payload) => courseService.createCourse(payload);
export const updateCourse = (courseId, payload) => courseService.updateCourse(courseId, payload);
export const deleteCourse = (courseId) => courseService.deleteCourse(courseId);

export const courseService = {
  async listCourses() {
    if (!isSupabaseReady()) return [];
    const { data, error } = await requireClient()
      .from('courses')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      abbr: row.abbreviation,
      description: row.description ?? '',
      logo: row.logo_url ?? null,
      createdAt: row.created_at ?? null,
    }));
  },

  subscribeToCourses(onData, onError) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const channel = client
      .channel('courses-public')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, () => {
        courseService.listCourses().then(onData).catch(onError);
      })
      .subscribe();
    if (active) {
      courseService.listCourses().then(onData).catch(onError);
    }
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async createCourse(payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('courses')
        .insert({
          name: payload.name,
          abbreviation: payload.abbr,
          description: payload.description || null,
          logo_url: payload.logo || null,
        })
        .select('*')
        .single(),
      'create course'
    );
    return { id: row.id, ...row };
  },

  async updateCourse(courseId, payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('courses')
        .update({
          name: payload.name,
          abbreviation: payload.abbr,
          description: payload.description || null,
          logo_url: payload.logo || null,
        })
        .eq('id', courseId)
        .select('*')
        .single(),
      'update course'
    );
    return row;
  },

  async deleteCourse(courseId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient().from('courses').delete().eq('id', courseId);
    if (error) throw new Error(error.message);
  },
};