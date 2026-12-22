'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';
import AdminLayout from './admin/AdminLayout';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';

// Protected admin routes always re-check the Supabase session and the
// organizer/admin row in user_roles. This is UI gating only — Supabase RLS
// remains the actual write authorization boundary.
export default function AdminGate({ children }) {
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const {
    user,
    loading: authLoading,
    isOrganizer,
    rolesLoading,
  } = useSupabaseAuth();

  const isAuthorized = Boolean(user && isOrganizer);
  const checking = authLoading || (user && rolesLoading);

  useEffect(() => {
    if (checking || isAuthorized) return;
    const target = pathname && pathname !== '/admin' ? `?from=${encodeURIComponent(pathname)}` : '';
    router.replace(`/admin${target}`);
  }, [checking, isAuthorized, pathname, router]);

  if (checking) {
    return (
      <div role="status" className="grid min-h-[50vh] place-items-center px-4 text-center text-sm text-slate-400">
        {user ? 'Checking organizer access...' : 'Redirecting to organizer sign in...'}
      </div>
    );
  }

  if (!isAuthorized) return null;

  return <AdminLayout>{children}</AdminLayout>;
}

export function AdminAccessMessage() {
  const {
    user,
    loading: authLoading,
    isOrganizer,
    rolesLoading,
    roleError,
    refreshRoles,
    signOut,
  } = useSupabaseAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut();
      router.replace('/');
    } catch (error) {
      console.error('Could not sign out of Supabase', error);
    }
  };

  if (authLoading || (user && rolesLoading)) {
    return (
      <div role="status" className="grid min-h-[50vh] place-items-center px-4 text-center text-sm text-slate-400">
        Checking organizer access...
      </div>
    );
  }

  if (!user || isOrganizer) return null;

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-lg place-items-center px-4 py-12">
      <section className="esports-card w-full p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-md border border-amber-400/30 bg-amber-400/10 text-amber-300">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <p className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300">
          Organizer access required
        </p>
        <h1 className="mt-2 font-display text-xl font-black text-white">Account not authorized</h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          Signed in as <span className="font-semibold text-slate-200">{user.email}</span>. This account
          does not have an organizer entry, so admin tools stay locked. Ask an existing organizer to
          grant access from the Access Control page.
        </p>
        {roleError && (
          <p role="alert" className="mt-3 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
            {roleError}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => refreshRoles()}
            className="esports-btn inline-flex items-center gap-2 border border-white/15 px-4 py-2 text-slate-200 hover:border-[#1e63ff] hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Re-check access
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-4 py-2 text-white hover:bg-[#1d4ed8]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </section>
    </div>
  );
}
