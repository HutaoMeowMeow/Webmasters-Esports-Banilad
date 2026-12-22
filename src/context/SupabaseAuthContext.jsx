'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseReady } from '../lib/supabase';
import { profileService, authService } from '../services/authService';

const SupabaseAuthContext = createContext(null);

export function SupabaseAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(() => isSupabaseReady());
  const [error, setError] = useState('');
  // Role lookups are a second async step after the session is restored, so the
  // UI needs its own loading/error state. Without it, a legitimate organizer is
  // briefly rendered as "not authorized" while user_roles is still loading.
  const [roleError, setRoleError] = useState('');
  const [rolesLoading, setRolesLoading] = useState(false);

  const resolveRoles = useCallback(async (userId) => {
    const { data, error: rolesError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    if (rolesError) {
      console.error('Could not load user roles', rolesError);
      setRoleError(rolesError.message || 'Could not verify organizer access.');
      return [];
    }
    setRoleError('');
    return (data || []).map((row) => row.role);
  }, []);

  useEffect(() => {
    if (!isSupabaseReady() || !supabase) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    let timeoutId;

    // Fail safe: never leave the app in a permanent "checking session" state.
    // Public pages must render even if the Supabase session/role calls hang.
    timeoutId = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 4000);

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (cancelled) return;
      if (error) {
        console.error('Could not restore session', error);
        setError(error.message);
      }
      setSession(data?.session ?? null);
      setUser(data?.session?.user ?? null);
      setLoading(false);
      if (data?.session?.user) {
        setRolesLoading(true);
        try {
          const [rolesResult, profileResult] = await Promise.all([
            resolveRoles(data.session.user.id),
            profileService.getProfile(data.session.user.id),
          ]);
          if (cancelled) return;
          setRoles(rolesResult);
          setProfile(profileResult);
        } catch (profileError) {
          console.error('Could not load profile/roles', profileError);
        } finally {
          if (!cancelled) setRolesLoading(false);
        }
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (!nextSession?.user) {
        setProfile(null);
        setRoles([]);
        setRoleError('');
        setRolesLoading(false);
        return;
      }
      setRolesLoading(true);
      try {
        const [rolesResult, profileResult] = await Promise.all([
          resolveRoles(nextSession.user.id),
          profileService.getProfile(nextSession.user.id),
        ]);
        setRoles(rolesResult);
        setProfile(profileResult);
      } catch (profileError) {
        console.error('Could not load profile/roles', profileError);
      } finally {
        setRolesLoading(false);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      authListener.subscription.unsubscribe();
    };
  }, [resolveRoles]);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const profile = await profileService.ensureProfile(user);
        if (!cancelled) setProfile(profile);
      } catch (profileError) {
        console.error('Could not create profile', profileError);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user]);

  // Re-run when the authenticated user changes identity (sign-in/out) so a
  // profile lookup never leaks between accounts.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setRoles([]);
      setRoleError('');
      setRolesLoading(false);
    }
  }, [user?.id]);

  // Accept an optional user id so a caller that just signed in can refresh the
  // roles for that account immediately (the context `user` state may not have
  // re-rendered yet at that point).
  const refreshRoles = useCallback(async (userId) => {
    const targetId = userId || user?.id;
    if (!targetId) {
      setRoles([]);
      setRolesLoading(false);
      return [];
    }
    setRolesLoading(true);
    try {
      const next = await resolveRoles(targetId);
      setRoles(next);
      return next;
    } finally {
      setRolesLoading(false);
    }
  }, [resolveRoles, user]);

  const value = useMemo(
    () => ({
      user,
      session,
      profile,
      roles,
      rolesLoading,
      roleError,
      loading,
      error,
      isAuthenticated: Boolean(user),
      isAdmin: roles.includes('admin'),
      isOrganizer: roles.includes('organizer') || roles.includes('admin'),
      refreshRoles,
      signIn: (email, password) => authService.signIn(email, password),
      signUp: (email, password, options) => authService.signUp(email, password, options),
      signOut: () => authService.signOut(),
      resetPassword: (email) => authService.resetPasswordForEmail(email),
      updatePassword: (password) => authService.updatePassword(password),
    }),
    [user, session, profile, roles, rolesLoading, roleError, loading, error, refreshRoles]
  );

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth() {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error('useSupabaseAuth must be used within a SupabaseAuthProvider');
  }
  return context;
}

export const useFirebaseAuth = useSupabaseAuth;