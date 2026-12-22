import { createClient } from '@supabase/supabase-js';

// Read-only server client for public metadata/sitemap lookups. It uses the
// public anon/publishable key and an isolated, non-persistent session so it
// never shares or exposes a browser user session. Privileged organizer writes
// stay in the browser client and remain protected by RLS.
let serverClient = null;

export function getServerSupabase() {
  if (serverClient) return serverClient;
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key || !/^https?:\/\/[a-z0-9.-]+\.supabase\.co/i.test(url)) return null;

  serverClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return serverClient;
}
