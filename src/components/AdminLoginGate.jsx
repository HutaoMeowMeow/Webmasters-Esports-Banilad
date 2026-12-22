'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLoginPage from './AdminLoginPage';
import AdminLayout from './admin/AdminLayout';
import AdminDashboardPage from './admin/AdminDashboardPage';
import { AdminAccessMessage } from './AdminGate';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';

const isSupabaseConfiguredEnv = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const SAFE_ADMIN_PATHS = new Set([
  '/admin',
  '/admin/control-room',
  '/admin/matches',
  '/admin/courses',
  '/admin/news',
  '/admin/sponsors',
  '/registrations',
  '/access',
  '/setup',
  '/manage-teams',
  '/schedule',
]);

function readSafeFrom() {
  if (typeof window === 'undefined') return null;
  const from = new URLSearchParams(window.location.search).get('from');
  if (!from || !SAFE_ADMIN_PATHS.has(from) || from === '/admin') return null;
  return from;
}

export default function AdminLoginGate() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const {
    user,
    loading: authLoading,
    isOrganizer,
    rolesLoading,
    signIn,
    resetPassword,
  } = useSupabaseAuth();

  const isConfigured = isSupabaseConfiguredEnv();

  // A signed-in organizer arriving from a protected route returns to that
  // route; everyone else continues to the dashboard rendered below.
  useEffect(() => {
    if (authLoading || (user && rolesLoading)) return;
    if (user && isOrganizer) {
      const from = readSafeFrom();
      if (from) router.replace(from);
    }
  }, [authLoading, isOrganizer, rolesLoading, router, user]);

  const handleLogin = async (email, password) => {
    setError('');
    setNotice('');
    try {
      const signedInUser = await signIn(email.trim(), password);
      // Passing the id explicitly avoids a stale closure where context `user`
      // is still null right after the sign-in call resolves.
      await refreshRoles(signedInUser?.id);
      const from = readSafeFrom();
      if (from) router.replace(from);
    } catch (loginError) {
      const messages = {
        invalid_credentials: 'That email or password did not match. Try again.',
        invalid_email: 'Enter a valid email address.',
        over_request_rate_limit: 'Too many sign-in attempts. Try again later.',
        network_error: 'Could not reach Supabase. Check your connection and try again.',
        missing_supabase_config: 'Supabase is not configured. Add the Supabase URL and anon key to .env.local.',
      };
      setError(
        messages[loginError.code] ||
          (loginError.message || 'Sign-in failed. Check your Supabase Authentication configuration.')
      );
    }
  };

  const handlePasswordReset = async (email) => {
    if (!email) {
      setError('Enter your organizer email first, then choose "Forgot your password?".');
      return;
    }
    try {
      await resetPassword(email);
      setError('');
      setNotice('Password reset email sent. Check your inbox.');
    } catch (resetError) {
      setError(resetError.message || 'Could not send the password reset email.');
    }
  };

  if (!isConfigured) {
    return (
      <AdminLoginPage
        onLogin={handleLogin}
        onLoginPasswordReset={handlePasswordReset}
        error={error}
        isConfigured={false}
        loading={false}
      />
    );
  }

  if (authLoading || (user && rolesLoading)) {
    return (
      <div role="status" className="grid min-h-[60vh] place-items-center text-sm text-slate-400">
        Checking organizer access...
      </div>
    );
  }

  if (user && isOrganizer) {
    return (
      <AdminLayout>
        <AdminDashboardPage />
      </AdminLayout>
    );
  }

  if (user) return <AdminAccessMessage />;

  return (
    <AdminLoginPage
      onLogin={handleLogin}
      onLoginPasswordReset={handlePasswordReset}
      error={error || notice}
      isConfigured={isConfigured}
      loading={authLoading}
    />
  );
}
