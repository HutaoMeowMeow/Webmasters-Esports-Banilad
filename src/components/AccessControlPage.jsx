'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  KeyRound,
  Mail,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import { useToast } from './ui/Toast';
import ConfirmModal from './ui/ConfirmModal';
import { isSupabaseReady } from '../lib/supabase';
import {
  getDirectory,
  getOrganizers,
  grantOrganizer,
  revokeOrganizer,
  subscribeToDirectory,
  subscribeToOrganizers,
} from '../services/accessService';

const formatLastSeen = (timestamp) => {
  if (!timestamp) return 'Never signed in';
  const date = typeof timestamp?.toDate === 'function' ? timestamp.toDate() : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Never signed in';
  return date.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

function OrganizerSwitch({ checked, disabled, busy, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled || busy}
      onClick={onToggle}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
        checked ? 'border-emerald-500/50 bg-emerald-600' : 'border-slate-600 bg-slate-800'
      } ${disabled || busy ? 'cursor-not-allowed opacity-40' : 'hover:brightness-110'}`}
    >
      <span
        className={`absolute top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 rounded-full bg-white shadow transition-all ${
          checked ? 'left-[calc(100%-1.25rem)]' : 'left-0.5'
        }`}
      />
    </button>
  );
}

export default function AccessControlPage() {
  const { user, isAdmin } = useSupabaseAuth();
  const toast = useToast();
  const [directory, setDirectory] = useState(null);
  const [organizers, setOrganizers] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [revokeTarget, setRevokeTarget] = useState(null);

  useEffect(() => {
    if (!isSupabaseReady()) return undefined;
    const onError = (error) => {
      console.error('Access Control feed failed', error);
      setLoadError(error.message || 'Could not load access data.');
    };
    const unsubDirectory = subscribeToDirectory(setDirectory, onError);
    const unsubOrganizers = subscribeToOrganizers(setOrganizers, onError);
    return () => {
      unsubDirectory();
      unsubOrganizers();
    };
  }, []);

  // Merge the sign-in directory with organizer docs (an organizer who has
  // not signed in since the directory existed still appears).
  const accounts = useMemo(() => {
    const map = new Map();
    (directory || []).forEach((entry) => {
      const uid = entry.uid || entry.id;
      if (!uid) return;
      map.set(uid, {
        uid,
        email: entry.email || '',
        lastSignInAt: entry.lastSignInAt || null,
        organizer: Boolean(entry.organizer),
        roles: entry.roles || [],
      });
    });
    (organizers || []).forEach((entry) => {
      const uid = entry.uid || entry.id;
      if (!uid) return;
      const existing = map.get(uid);
      map.set(uid, {
        uid,
        email: existing?.email || entry.email || '',
        lastSignInAt: existing?.lastSignInAt || entry.lastSignInAt || null,
        organizer: true,
        roles: existing?.roles || entry.roles || [entry.role].filter(Boolean),
      });
    });
    return [...map.values()].sort((a, b) => a.email.localeCompare(b.email));
  }, [directory, organizers]);

  const organizerCount = accounts.filter((account) => account.organizer).length;

  const refreshAccounts = async () => {
    const [nextDirectory, nextOrganizers] = await Promise.all([
      getDirectory(),
      getOrganizers(),
    ]);
    setDirectory(nextDirectory);
    setOrganizers(nextOrganizers);
  };

  const handleToggle = (account) => {
    if (account.uid === user?.id) return;
    const isAdminAccount = account.roles?.includes('admin');
    if (isAdminAccount && !isAdmin) return;
    if (account.organizer) {
      if (organizerCount <= 1) return;
      setRevokeTarget(account);
      return;
    }
    setBusyId(account.uid);
    grantOrganizer(account.uid)
      .then(async () => {
        toast.success(`${account.email || account.uid} is now an organizer.`);
        try {
          await refreshAccounts();
        } catch (refreshError) {
          console.warn('Could not refresh access directory', refreshError);
        }
      })
      .catch((error) => {
        console.error('Could not grant organizer', error);
        toast.error(error.message || 'Could not grant organizer access.');
      })
      .finally(() => setBusyId(''));
  };

  const handleRevokeConfirm = async () => {
    if (!revokeTarget) return;
    setBusyId(revokeTarget.uid);
    try {
      await revokeOrganizer(revokeTarget.uid);
      toast.success(`${revokeTarget.email || revokeTarget.uid} is no longer an organizer.`);
      try {
        await refreshAccounts();
      } catch (refreshError) {
        console.warn('Could not refresh access directory', refreshError);
      }
    } catch (error) {
      console.error('Could not revoke organizer', error);
      toast.error(error.message || 'Could not revoke organizer access.');
    } finally {
      setBusyId('');
      setRevokeTarget(null);
    }
  };

  const loading = directory === null || organizers === null;

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-5 sm:px-6 sm:py-7 animate-fadeIn">
      <ConfirmModal
        isOpen={Boolean(revokeTarget)}
        title="Remove organizer access?"
        message={`${revokeTarget?.email || revokeTarget?.uid} will immediately lose Control Room and cloud-save access. Their tournament changes will stay local to their device.`}
        confirmText="Remove organizer"
        isDestructive
        onConfirm={handleRevokeConfirm}
        onCancel={() => setRevokeTarget(null)}
      />

      {/* Header */}
      <div className="rounded-lg border border-[#252a31] bg-[#101317] p-4">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md border border-[#35495d] bg-[#172431] p-2 text-sky-300">
            <UserCog className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-slate-100 sm:text-xl">Access Control</h1>
            <p className="text-xs text-slate-500">
              Toggle who is an organizer. Organizers can use the Control Room, approve OIC
              registrations, and save to the cloud.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
            {organizerCount} organizer{organizerCount === 1 ? '' : 's'}
          </span>
          <span className="rounded-full border border-[#35495d] bg-[#172431] px-2.5 py-1 text-sky-300">
            {accounts.length} known account{accounts.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {loadError && (
        <p className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {loadError} This dashboard requires organizer access — sign in with an organizer
          account, and make sure the latest Supabase migrations are applied.
        </p>
      )}

      {/* Accounts list */}
      {loading && !loadError ? (
        <div role="status" className="grid min-h-[30vh] place-items-center text-sm text-slate-400">
          Loading accounts…
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#252a31] bg-[#101317]">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-3 border-b border-[#252a31] px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:grid">
            <span>Account</span>
            <span>Last sign-in</span>
            <span className="text-right">Organizer</span>
          </div>
          {accounts.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-slate-500">
              No accounts yet. Anyone who signs in to the admin area appears here automatically.
            </p>
          ) : (
            accounts.map((account) => {
              const isSelf = account.uid === user?.id;
              const isAdminAccount = account.roles?.includes('admin');
              const isLastOrganizer = account.organizer && organizerCount <= 1;
              const locked = isSelf || isLastOrganizer || (isAdminAccount && !isAdmin);
              return (
                <div
                  key={account.uid}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[#1b2027] px-4 py-3 last:border-0 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-xs font-semibold text-slate-100">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                      <span className="truncate">{account.email || '(no email recorded)'}</span>
                      {isSelf && (
                        <span className="shrink-0 rounded border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-sky-300">
                          You
                        </span>
                      )}
                      {account.organizer && (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-label="Organizer" />
                      )}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-slate-600">
                      uid: {account.uid}
                    </p>
                  </div>
                  <p className="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:flex">
                    <Clock className="h-3 w-3 shrink-0" />
                    {formatLastSeen(account.lastSignInAt)}
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    {locked && (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-600">
                        {isSelf ? 'Locked (you)' : isAdminAccount && !isAdmin ? 'Admin only' : 'Last one'}
                      </span>
                    )}
                    <OrganizerSwitch
                      checked={account.organizer}
                      disabled={locked}
                      busy={busyId === account.uid}
                      onToggle={() => handleToggle(account)}
                      label={`Toggle organizer for ${account.email || account.uid}`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Help card */}
      <div className="rounded-lg border border-[#252a31] bg-[#101317] p-4 text-[11px] leading-relaxed text-slate-500">
        <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-slate-300">
          <KeyRound className="h-3.5 w-3.5 text-sky-300" /> How access works
        </p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>New staff must first have a Supabase Authentication account, then sign in to the admin area once — they appear in this list automatically.</li>
          <li>Flick the switch to grant or revoke organizer access. Changes apply on their next action or sign-in.</li>
          <li>You cannot remove yourself or the last remaining organizer, so you can never lock everyone out.</li>
        </ul>
      </div>
    </div>
  );
}
