import { createClient } from '@supabase/supabase-js';

// Browser-side Supabase client. Next.js exposes only NEXT_PUBLIC_* variables to
// the browser, so the publishable/anon key is the only credential used here.
// Authorization is still enforced by Supabase Row Level Security; this client
// must never be given a service-role key.
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

export const missingSupabaseConfig = [
  supabaseUrl ? null : 'NEXT_PUBLIC_SUPABASE_URL',
  supabaseAnonKey ? null : 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
].filter(Boolean);

export const isSupabaseConfigured = missingSupabaseConfig.length === 0;

const looksLikeSupabaseUrl = (value) => /^https?:\/\/[a-z0-9.-]+\.supabase\.co/i.test(value || '');

export const supabaseConfigError = (() => {
  if (!supabaseUrl) return 'NEXT_PUBLIC_SUPABASE_URL is missing.';
  if (!looksLikeSupabaseUrl(supabaseUrl)) {
    return 'NEXT_PUBLIC_SUPABASE_URL must look like https://<project-ref>.supabase.co.';
  }
  if (!supabaseAnonKey) return 'NEXT_PUBLIC_SUPABASE_ANON_KEY is missing.';
  return null;
})();

const isBrowser = typeof window !== 'undefined';

if (!isSupabaseConfigured && isBrowser) {
  console.warn(
    'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.'
  );
}

export const supabase =
  isSupabaseConfigured && !supabaseConfigError
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: isBrowser,
          autoRefreshToken: isBrowser,
          detectSessionInUrl: isBrowser,
          flowType: 'pkce',
        },
        realtime: {
          params: { transports: ['websocket', 'polling'] },
        },
      })
    : null;

export const isSupabaseReady = () => Boolean(supabase);
