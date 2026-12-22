import { supabase, isSupabaseReady } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseReady() || !supabase) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  return supabase;
};

const unwrap = (response, action) => {
  if (!response) throw new Error(`${action} failed: empty response.`);
  if (response.error) {
    const message = response.error.message || `${action} failed.`;
    const code = response.error.code || '';
    if (code === '42501' || /permission denied/i.test(message)) {
      throw new Error(`${message} If this keeps happening, verify the Supabase RLS policies for this table.`);
    }
    throw new Error(message);
  }
  return response.data;
};

const mapProfile = (row) => row
  ? {
      id: row.id,
      fullName: row.full_name ?? null,
      username: row.username ?? null,
      avatarUrl: row.avatar_url ?? null,
      courseId: row.course_id ?? null,
      createdAt: row.created_at ?? null,
      updatedAt: row.updated_at ?? null,
    }
  : null;

const mapCourse = (row) => row
  ? {
      id: row.id,
      name: row.name,
      abbr: row.abbreviation,
      description: row.description ?? '',
      logo: row.logo_url ?? null,
      createdAt: row.created_at ?? null,
      updatedAt: row.updated_at ?? null,
    }
  : null;

const mapAnnouncement = (row) => row
  ? {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt ?? '',
      body: row.content ?? '',
      image: row.image_url ?? null,
      published: Boolean(row.published),
      author: null, // internal auth column is not exposed to public reads
      category: row.category ?? 'Announcement',
      createdAt: row.created_at ?? null,
      updatedAt: row.updated_at ?? null,
    }
  : null;

const mapRegistration = (row) => row
  ? {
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
      updatedAt: row.updated_at ?? null,
    }
  : null;

export const authService = {
  async getSession() {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient().auth.getSession();
    if (error) throw new Error(error.message);
    return data.session ?? null;
  },

  async getCurrentUser() {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient().auth.getUser();
    if (error) return null;
    return data.user ?? null;
  },

  async signIn(email, password) {
    if (!isSupabaseReady()) {
      throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
    }
    const { data, error } = await requireClient().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(mapAuthError(error));
    return data.user ?? null;
  },

  async signUp(email, password, options = {}) {
    if (!isSupabaseReady()) {
      throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
    }
    const { data, error } = await requireClient().auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: options.metadata ?? {},
        emailRedirectTo: options.emailRedirectTo,
      },
    });
    if (error) throw new Error(mapAuthError(error));
    return data.user ?? null;
  },

  async signOut() {
    if (!isSupabaseReady()) return;
    const { error } = await requireClient().auth.signOut();
    if (error) throw new Error(mapAuthError(error));
  },

  async resetPasswordForEmail(email) {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient().auth.resetPasswordForEmail(email.trim());
    if (error) throw new Error(mapAuthError(error));
    return data ?? null;
  },

  async updatePassword(password) {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient().auth.updateUser({ password });
    if (error) throw new Error(mapAuthError(error));
    return data.user ?? null;
  },

  onAuthStateChange(callback) {
    if (!isSupabaseReady()) return () => {};
    const { data } = requireClient().auth.onAuthStateChange((event, session) =>
      callback(event, session)
    );
    return () => data.subscription.unsubscribe();
  },
};

const AUTH_ERRORS = {
  'invalid_credentials': 'Incorrect email or password.',
  'email_not_confirmed': 'Please confirm your email before signing in.',
  'user_not_found': 'No account found for that email.',
  'invalid_email': 'Enter a valid email address.',
  'over_request_rate_limit': 'Too many attempts. Wait a moment and try again.',
  'network_error': 'Could not reach Supabase. Check your connection.',
  'missing_supabase_config': 'Supabase is not configured.',
};

export const mapAuthError = (error) =>
  AUTH_ERRORS[error?.code] || error?.message || 'Sign-in failed.';

export const profileService = {
  async getProfile(userId) {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient()
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return mapProfile(data);
  },

  async ensureProfile(user) {
    if (!isSupabaseReady() || !user) return null;
    const existing = await profileService.getProfile(user.id);
    if (existing) return existing;
    const { data, error } = await requireClient()
      .from('profiles')
      .upsert(
        { id: user.id, full_name: user.user_metadata?.full_name || user.user_metadata?.name || null },
        { onConflict: 'id', ignoreDuplicates: true }
      )
      .select('*')
      .single();
    if (error) {
      // A duplicate profile from a concurrent sign-in is not an error for us.
      if (error.code === '23505') return profileService.getProfile(user.id);
      throw new Error(error.message);
    }
    return mapProfile(data);
  },

  async updateProfile(userId, patch) {
    if (!isSupabaseReady()) return null;
    const { data, error } = await requireClient()
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapProfile(data);
  },

  async getRoles() {
    if (!isSupabaseReady()) return [];
    const { data, error } = await requireClient().rpc('get_my_roles');
    if (error) throw new Error(error.message);
    return (data || [])
      .map((row) => (typeof row === 'string' ? row : row?.role))
      .filter(Boolean);
  },
};