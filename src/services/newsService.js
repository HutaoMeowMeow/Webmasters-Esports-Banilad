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

const ANNOUNCEMENT_COLUMNS =
  'id, title, slug, excerpt, content, image_url, published, category, featured, created_at, updated_at';

const sortNewestFirst = (items) =>
  [...items].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

export const createAnnouncement = (payload, authorId) => newsService.createAnnouncement(payload, authorId);
export const updateAnnouncement = (announcementId, payload) => newsService.updateAnnouncement(announcementId, payload);
export const deleteAnnouncement = (announcementId) => newsService.deleteAnnouncement(announcementId);

export const newsService = {
  async listAnnouncements({ publishedOnly = true } = {}) {
    if (!isSupabaseReady()) return [];
    let query = requireClient()
      .from('announcements')
      .select(ANNOUNCEMENT_COLUMNS)
      .order('created_at', { ascending: false });
    if (publishedOnly) query = query.eq('published', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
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
    }));
  },

  subscribeToAnnouncements(onData, onError, { publishedOnly = true } = {}) {
    if (!isSupabaseReady()) {
      onError?.(new Error('Supabase is not configured.'));
      return () => {};
    }
    const client = requireClient();
    let active = true;
    const channel = client
      .channel(`announcements-${publishedOnly ? 'public' : 'admin'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'announcements' },
        () => {
          newsService
            .listAnnouncements({ publishedOnly })
            .then(onData)
            .catch(onError);
        }
      )
      .subscribe();
    if (active) {
      newsService.listAnnouncements({ publishedOnly }).then(onData).catch(onError);
    }
    return () => {
      active = false;
      client.removeChannel(channel);
    };
  },

  async createAnnouncement(payload, authorId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('announcements')
        .insert({
          title: payload.title,
          slug: payload.slug,
          excerpt: payload.excerpt || null,
          content: payload.body || null,
          image_url: payload.image || null,
          published: Boolean(payload.published),
          author_id: authorId || null,
          category: payload.category || 'Announcement',
        })
        .select(ANNOUNCEMENT_COLUMNS)
        .single(),
      'create announcement'
    );
    return { id: row.id, ...row };
  },

  async updateAnnouncement(announcementId, payload) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const row = await unwrap(
      await requireClient()
        .from('announcements')
        .update({
          title: payload.title,
          slug: payload.slug,
          excerpt: payload.excerpt || null,
          content: payload.body || null,
          image_url: payload.image || null,
          published: Boolean(payload.published),
          category: payload.category || 'Announcement',
        })
        .eq('id', announcementId)
        .select(ANNOUNCEMENT_COLUMNS)
        .single(),
      'update announcement'
    );
    return row;
  },

  async deleteAnnouncement(announcementId) {
    if (!isSupabaseReady()) throw new Error('Supabase is not configured.');
    const { error } = await requireClient()
      .from('announcements')
      .delete()
      .eq('id', announcementId);
    if (error) throw new Error(error.message);
  },
};

export const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `announcement-${Date.now()}`;