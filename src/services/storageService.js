import { supabase, isSupabaseReady } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseReady() || !supabase) {
    throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
  }
  return supabase;
};

const BUCKETS = {
  'team-logos': 'team-logos',
  'course-logos': 'course-logos',
  'player-avatars': 'player-avatars',
  'news-images': 'news-images',
  'sponsor-logos': 'sponsor-logos',
};

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const ALLOWED_TYPES_BY_BUCKET = {
  'sponsor-logos': ['image/png', 'image/jpeg', 'image/webp'],
};
const MAX_SIZES = {
  'team-logos': 2 * 1024 * 1024,
  'course-logos': 2 * 1024 * 1024,
  'player-avatars': 2 * 1024 * 1024,
  'news-images': 5 * 1024 * 1024,
  'sponsor-logos': 2 * 1024 * 1024,
};

const sanitizeFile = (file, bucket) => {
  if (!file) throw new Error('No file selected.');
  const allowed = ALLOWED_TYPES_BY_BUCKET[bucket] || ALLOWED_TYPES;
  if (!allowed.includes(file.type)) {
    throw new Error(
      bucket === 'sponsor-logos'
        ? 'Only PNG, JPG, JPEG or WebP images are allowed.'
        : 'Only PNG, JPG, WEBP or SVG images are allowed.'
    );
  }
  const limit = MAX_SIZES[bucket] ?? 2 * 1024 * 1024;
  if (file.size > limit) {
    throw new Error('That image is too large. Choose a smaller file.');
  }
  return file;
};

const buildPath = (bucket, prefix, fileName) => {
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${String(fileName || 'image')
    .replace(/[^\w.-]+/g, '_')}`;
  return `${prefix || 'uploads'}/${safeName}`;
};

export const storageService = {
  bucketName: BUCKETS,

  async upload({ file, bucket, path, replace = false, oldPath }) {
    if (!isSupabaseReady() || !supabase) {
      throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.');
    }
    const targetBucket = BUCKETS[bucket] || bucket;
    sanitizeFile(file, targetBucket);
    const client = requireClient();
    const filePath = buildPath(targetBucket, path, file.name);

    if (replace && oldPath) {
      await storageService.remove(oldPath, targetBucket);
    }

    const { error } = await client.storage.from(targetBucket).upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
    if (error) throw new Error(error.message || 'Upload failed.');

    const { data } = client.storage.from(targetBucket).getPublicUrl(filePath);
    return {
      path: filePath,
      url: data?.publicUrl ?? null,
    };
  },

  async replace({ file, bucket, path, oldPath }) {
    return this.upload({ file, bucket, path, replace: true, oldPath });
  },

  async remove(oldPath, bucket) {
    if (!isSupabaseReady() || !supabase || !oldPath) return;
    const targetBucket = BUCKETS[bucket] || bucket;
    const { error } = await requireClient().storage.from(targetBucket).remove([oldPath]);
    if (error) console.warn('Could not remove obsolete upload', error.message);
  },

  getPublicUrl(bucket, path) {
    if (!isSupabaseReady() || !supabase || !path) return null;
    const targetBucket = BUCKETS[bucket] || bucket;
    const { data } = supabase.storage.from(targetBucket).getPublicUrl(path);
    return data?.publicUrl ?? null;
  },
};

// Convenience: convert a resized canvas/Data URL from imageUtils into a Blob
// for Storage upload.
export const dataUrlToBlob = async (dataUrl) => {
  const response = await fetch(dataUrl);
  return response.blob();
};

export { BUCKETS };