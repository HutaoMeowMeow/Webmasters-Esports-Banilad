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

// Called when a signed-in account appears in the Access Control directory.
// The profiles upsert policy allows a user to write their own row.
export const upsertProfile = (userId) => {
  if (!isSupabaseReady() || !userId) return Promise.resolve(null);
  return requireClient()
    .from('profiles')
    .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true })
    .then(() => null)
    .catch((error) => {
      // Sign-in directory failures must never break authentication.
      console.warn('Could not create sign-in directory entry', error?.message || error);
      return null;
    });
};

const directoryRows = (rows) =>
  (rows || []).map((row) => ({
    uid: row.id,
    email: row.email ?? null,
    lastSignInAt: row.last_sign_in_at ?? null,
    organizer: Boolean(row.organizer),
    roles: row.roles ?? [],
  }));

export const accessService = {
  async getDirectory() {
    if (!isSupabaseReady()) return [];
    const { data: profiles, error: profileError } = await requireClient()
      .from('profiles')
      .select('id, full_name, username, avatar_url, created_at')
      .order('full_name', { ascending: true });
    if (profileError) throw new Error(profileError.message);

    const { data: roles, error: roleError } = await requireClient()
      .from('user_roles')
      .select('user_id, role');
    if (roleError) throw new Error(roleError.message);

    const roleMap = new Map();
    (roles || []).forEach((row) => {
      if (!roleMap.has(row.user_id)) roleMap.set(row.user_id, []);
      roleMap.get(row.user_id).push(row.role);
    });

    // The sign-in directory is built from auth.users so it includes accounts
    // that have never created a profile. Only organizers can read this table.
    const { data: authUsers, error: authError } = await requireClient()
      .from('auth.users')
      .select('id, email, last_sign_in_at')
      .order('last_sign_in_at', { ascending: false, nullsFirst: false });
    if (authError) throw new Error(authError.message);

    const byId = new Map((profiles || []).map((row) => [row.id, row]));
    const merged = (authUsers || []).map((user) => {
      const profile = byId.get(user.id);
      return {
        uid: user.id,
        email: user.email ?? profile?.username ?? null,
        lastSignInAt: user.last_sign_in_at ?? null,
        organizer: (roleMap.get(user.id) || []).includes('organizer')
          || (roleMap.get(user.id) || []).includes('admin'),
        roles: roleMap.get(user.id) || [],
        profile,
      };
    });

    const known = merged.filter((entry) => entry.email || entry.profile);
    return directoryRows(known);
  },

  subscribeToDirectory(onData, onError) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const channel = client
      .channel('access-directory')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        accessService.getDirectory().then(onData).catch(onError);
      })
      .subscribe();
    if (active) {
      accessService.getDirectory().then(onData).catch(onError);
    }
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async getOrganizers() {
    if (!isSupabaseReady()) return [];
    const { data, error } = await requireClient()
      .from('user_roles')
      .select('user_id, role, created_at')
      .in('role', ['organizer', 'admin'])
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);

    const { data: profiles } = await requireClient()
      .from('profiles')
      .select('id, full_name, username, avatar_url');
    const profileMap = new Map((profiles || []).map((row) => [row.id, row]));

    return (data || []).map((row) => ({
      uid: row.user_id,
      email: profileMap.get(row.user_id)?.username ?? null,
      fullName: profileMap.get(row.user_id)?.full_name ?? null,
      role: row.role,
      createdAt: row.created_at ?? null,
    }));
  },

  subscribeToOrganizers(onData, onError) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const channel = client
      .channel('access-organizers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, () => {
        accessService.getOrganizers().then(onData).catch(onError);
      })
      .subscribe();
    if (active) {
      accessService.getOrganizers().then(onData).catch(onError);
    }
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async grantOrganizer(userId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { data, error } = await requireClient()
      .rpc('grant_organizer', { target_user_id: userId });
    if (error) throw new Error(error.message);
    return data;
  },

  async revokeOrganizer(userId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { data, error } = await requireClient()
      .rpc('revoke_organizer', { target_user_id: userId });
    if (error) throw new Error(error.message);
    return data;
  },
};

export const grantOrganizer = async (userId) => {
  if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
  const { data, error } = await requireClient()
    .rpc('grant_organizer', { target_user_id: userId });
  if (error) throw new Error(error.message);
  return data;
};

export const revokeOrganizer = async (userId) => {
  if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
  const { data, error } = await requireClient()
    .rpc('revoke_organizer', { target_user_id: userId });
  if (error) throw new Error(error.message);
  return data;
};

export const subscribeToDirectory = (onData, onError) => accessService.subscribeToDirectory(onData, onError);

export const subscribeToOrganizers = (onData, onError) => accessService.subscribeToOrganizers(onData, onError);

export const describeCloudError = (error) => {
  const code = error?.code || '';
  if (code === '42501' || /permission denied/i.test(error?.message || '')) {
    return 'Supabase blocked the request (RLS). Deploy the latest migration and make sure this account has an organizer/admin role.';
  }
  if (code === '23514') {
    return 'A constraint rejected this change (check required fields and references).';
  }
  if (code === 'PGRST301' || /network/i.test(error?.message || '')) {
    return 'Cannot reach Supabase (network, offline, or a content blocker).';
  }
  return error?.message || 'Unknown cloud sync problem.';
};

export const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
};

const fetchIsOrganizer = async (userId) => {
  if (!isSupabaseReady() || !userId) return false;
  const { data, error } = await requireClient()
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .in('role', ['organizer', 'admin'])
    .limit(1);
  if (error) throw new Error(error.message);
  return (data || []).length > 0;
};

export const subscribeToOrganizerStatus = (userId, onData, onError) => {
  if (!isSupabaseReady() || !userId) {
    onData?.(false);
    return () => {};
  }
  const client = requireClient();
  let active = true;
  const channel = client
    .channel(`organizer-status-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles', filter: `user_id=eq.${userId}` }, () => {
      fetchIsOrganizer(userId).then(onData).catch(onError);
    })
    .subscribe();
  if (active) {
    fetchIsOrganizer(userId).then(onData).catch(onError);
  }
  return () => {
    active = false;
    client.removeChannel(channel);
  };
};