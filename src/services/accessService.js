import { supabase, isSupabaseReady } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseReady() || !supabase) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  return supabase;
};

const ROLE_PRIORITY = ['admin', 'organizer', 'student'];

const sortRoles = (roles) => {
  const list = Array.isArray(roles) ? [...roles] : [];
  return [...new Set(list)].sort((a, b) => {
    const ai = ROLE_PRIORITY.indexOf(a);
    const bi = ROLE_PRIORITY.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
  });
};

const mapDirectoryRow = (row) => {
  const roles = sortRoles(row?.roles);
  return {
    id: row.user_id,
    uid: row.user_id,
    email: row.email || '',
    lastSignInAt: row.last_sign_in_at || null,
    organizer: roles.includes('organizer') || roles.includes('admin'),
    roles,
  };
};

export const accessService = {
  async getDirectory() {
    if (!isSupabaseReady()) return [];
    const { data, error } = await requireClient().rpc('list_account_directory');
    if (error) throw new Error(error.message || 'Could not load the account directory.');
    return (data || []).map(mapDirectoryRow);
  },

  subscribeToDirectory(onData, onError) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const refresh = () => {
      accessService
        .getDirectory()
        .then((rows) => {
          if (active) onData(rows);
        })
        .catch((error) => {
          if (active) onError?.(error);
        });
    };
    const channel = client
      .channel('access-directory')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, refresh)
      .subscribe();
    refresh();
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async getOrganizers() {
    const directory = await accessService.getDirectory();
    return directory
      .filter((entry) => entry.organizer)
      .map((entry) => ({
        id: entry.uid,
        uid: entry.uid,
        email: entry.email,
        lastSignInAt: entry.lastSignInAt,
        organizer: true,
        roles: entry.roles,
        fullName: null,
        role: entry.roles.includes('admin') ? 'admin' : 'organizer',
        createdAt: null,
      }));
  },

  subscribeToOrganizers(onData, onError) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const refresh = () => {
      accessService
        .getOrganizers()
        .then((rows) => {
          if (active) onData(rows);
        })
        .catch((error) => {
          if (active) onError?.(error);
        });
    };
    const channel = client
      .channel('access-organizers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, refresh)
      .subscribe();
    refresh();
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async grantOrganizer(userId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { data, error } = await requireClient()
      .rpc('grant_organizer', { target_user_id: userId });
    if (error) throw new Error(error.message || 'Could not grant organizer access.');
    return data;
  },

  async revokeOrganizer(userId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { data, error } = await requireClient()
      .rpc('revoke_organizer', { target_user_id: userId });
    if (error) throw new Error(error.message || 'Could not revoke organizer access.');
    return data;
  },
};

export const getDirectory = () => accessService.getDirectory();
export const getOrganizers = () => accessService.getOrganizers();

export const grantOrganizer = async (userId) => {
  return accessService.grantOrganizer(userId);
};

export const revokeOrganizer = async (userId) => {
  return accessService.revokeOrganizer(userId);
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

const fetchIsOrganizer = async () => {
  if (!isSupabaseReady()) return false;
  const { data, error } = await requireClient().rpc('is_organizer');
  if (error) throw new Error(error.message);
  return data === true;
};

export const subscribeToOrganizerStatus = (userId, onData, onError) => {
  if (!isSupabaseReady() || !userId) {
    onData?.(false);
    return () => {};
  }
  const client = requireClient();
  let active = true;
  const refresh = () => {
    fetchIsOrganizer()
      .then((value) => {
        if (active) onData?.(value);
      })
      .catch((error) => {
        if (active) onError?.(error);
      });
  };
  const channel = client
    .channel(`organizer-status-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, refresh)
    .subscribe();
  refresh();
  return () => {
    active = false;
    client.removeChannel(channel);
  };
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
