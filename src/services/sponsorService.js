import { supabase, isSupabaseReady } from '../lib/supabase';
import { storageService } from './storageService';

export const SPONSOR_LOGO_BUCKET = 'sponsor-logos';

const requireClient = () => {
  if (!isSupabaseReady() || !supabase) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  return supabase;
};

const describeSponsorError = (error, action) => {
  const message = error?.message || `${action} failed.`;
  const code = error?.code || '';
  const lower = message.toLowerCase();
  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    (lower.includes('sponsors') && (lower.includes('does not exist') || lower.includes('schema cache'))) ||
    lower.includes('could not find the table')
  ) {
    return 'The sponsors table is not ready. Run supabase/migrations/20261221000200_sponsors.sql in the Supabase SQL Editor.';
  }
  if (lower.includes('bucket not found')) {
    return 'The sponsor-logos Storage bucket is not ready. Run supabase/migrations/20261221000200_sponsors.sql in the Supabase SQL Editor.';
  }
  return message;
};

const unwrap = (response, action) => {
  if (response?.error) throw new Error(describeSponsorError(response.error, action));
  return response?.data ?? null;
};

const mapSponsor = (row) => ({
  id: row.id,
  name: row.name,
  logoUrl: row.logo_url ?? null,
  logoPath: row.logo_path ?? null,
  isActive: row.is_active !== false,
  createdAt: row.created_at ?? null,
  updatedAt: row.updated_at ?? null,
});

// Recover the Storage object path from a public URL when logo_path is empty.
export const extractSponsorLogoPath = (logoUrl) => {
  if (!logoUrl) return null;
  const marker = `/storage/v1/object/public/${SPONSOR_LOGO_BUCKET}/`;
  const index = logoUrl.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(logoUrl.slice(index + marker.length).split('?')[0]);
};

export const createSponsor = (payload) => sponsorService.createSponsor(payload);
export const updateSponsor = (sponsorId, payload) => sponsorService.updateSponsor(sponsorId, payload);
export const deleteSponsor = (sponsorId) => sponsorService.deleteSponsor(sponsorId);

export const sponsorService = {
  async listSponsors({ activeOnly = false } = {}) {
    if (!isSupabaseReady()) return [];
    let query = requireClient()
      .from('sponsors')
      .select('*')
      .order('created_at', { ascending: false });
    if (activeOnly) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(describeSponsorError(error, 'load sponsors'));
    return (data || []).map(mapSponsor);
  },

  subscribeToSponsors(onData, onError, { activeOnly = false } = {}) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const channel = client
      .channel(`sponsors-${activeOnly ? 'public' : 'admin'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sponsors' }, () => {
        sponsorService.listSponsors({ activeOnly }).then((items) => {
          if (active) onData(items);
        }).catch(onError);
      })
      .subscribe();
    if (active) {
      sponsorService.listSponsors({ activeOnly }).then((items) => {
        if (active) onData(items);
      }).catch(onError);
    }
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async createSponsor(payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('sponsors')
        .insert({
          name: payload.name,
          logo_url: payload.logoUrl || null,
          logo_path: payload.logoPath || null,
          is_active: payload.isActive !== false,
        })
        .select('*')
        .single(),
      'create sponsor'
    );
    return mapSponsor(row);
  },

  async updateSponsor(sponsorId, payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const patch = {};
    if (payload.name !== undefined) patch.name = payload.name;
    if (payload.logoUrl !== undefined) patch.logo_url = payload.logoUrl || null;
    if (payload.logoPath !== undefined) patch.logo_path = payload.logoPath || null;
    if (payload.isActive !== undefined) patch.is_active = Boolean(payload.isActive);
    const row = await unwrap(
      await requireClient()
        .from('sponsors')
        .update(patch)
        .eq('id', sponsorId)
        .select('*')
        .single(),
      'update sponsor'
    );
    return mapSponsor(row);
  },

  async setSponsorActive(sponsorId, isActive) {
    return sponsorService.updateSponsor(sponsorId, { isActive: Boolean(isActive) });
  },

  async deleteSponsor(sponsorId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient().from('sponsors').delete().eq('id', sponsorId);
    if (error) throw new Error(describeSponsorError(error, 'delete sponsor'));
  },

  // Count how many sponsor rows still point at a Storage object.
  async countLogoReferences(logoPath, excludeSponsorId = null) {
    if (!isSupabaseReady() || !logoPath) return 0;
    let query = requireClient()
      .from('sponsors')
      .select('id', { count: 'exact', head: true })
      .eq('logo_path', logoPath);
    if (excludeSponsorId) query = query.neq('id', excludeSponsorId);
    const { count, error } = await query;
    if (error) throw new Error(describeSponsorError(error, 'check sponsor logo references'));
    return count ?? 0;
  },

  // Remove a Storage object only when no sponsor row references it any more.
  async removeLogoIfUnused(logoPath, excludeSponsorId = null) {
    if (!isSupabaseReady() || !logoPath) return false;
    const references = await sponsorService.countLogoReferences(logoPath, excludeSponsorId);
    if (references > 0) return false;
    await storageService.remove(logoPath, SPONSOR_LOGO_BUCKET);
    return true;
  },
};
