import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const missingSupabaseConfig = [supabaseUrl, supabaseAnonKey]
  .map((value, index) => (value ? null : ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'][index]))
  .filter(Boolean);

export const isSupabaseConfigured = missingSupabaseConfig.length === 0;

const looksLikeSupabaseUrl = (value) => /^https?:\/\/[a-z0-9.-]+\.supabase\.co/i.test(value || '');

export const supabaseConfigError = (() => {
  if (!supabaseUrl) return 'VITE_SUPABASE_URL is missing.';
  if (!looksLikeSupabaseUrl(supabaseUrl)) {
    return 'VITE_SUPABASE_URL must look like https://<project-ref>.supabase.co.';
  }
  if (!supabaseAnonKey) return 'VITE_SUPABASE_ANON_KEY is missing.';
  return null;
})();

if (!isSupabaseConfigured && typeof window !== 'undefined') {
  console.warn(
    'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.'
  );
}

export const supabase = isSupabaseConfigured && !supabaseConfigError
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      realtime: {
        params: { transports: ['websocket', 'polling'] },
      },
    })
  : null;

export const isSupabaseReady = () => Boolean(supabase);