import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Hourglass,
  MessagesSquare,
  XCircle,
} from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';
import { useToast } from './ui/Toast';
import ConfirmModal from './ui/ConfirmModal';
import { isFirebaseConfigured } from '../modules/firebase';
import {
  subscribeToRegistrations,
  updateRegistrationStatus,
} from '../modules/registrationService';
import { gameShort } from '../modules/games';
import { MAX_TEAMS_PER_GAME, TEAMS_PER_GROUP } from '../modules/tournamentFormat';

const createPlayerId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const STATUS_TABS = [
  { id: 'pending', label: 'Pending', icon: Hourglass },
  { id: 'approved', label: 'Approved', icon: CheckCircle2 },
  { id: 'rejected', label: 'Rejected', icon: XCircle },
];

const STATUS_STYLES = {
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  approved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  rejected: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

const formatSubmittedAt = (createdAt) => {
  const date = createdAt?.toDate?.();
  if (!date) return 'just now';
  return date.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

function RegistrationCard({ registration, busy, onApprove, onReject }) {
  const [expanded, setExpanded] = useState(false);
  const { oic, roster = [] } = registration;
  const starters = roster.filter((player) => player.slot !== 'sub');
  const subs = roster.filter((player) => player.slot === 'sub');
  const statusStyle = STATUS_STYLES[registration.status] || STATUS_STYLES.pending;

  return (
    <article className="rounded-lg border border-[#252a31] bg-[#101317] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {registration.logo ? (
            <img
              src={registration.logo}
              alt=""
              className="h-12 w-12 shrink-0 rounded-lg border border-[#343a43] object-cover"
            />
          ) : (
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-[#343a43] bg-[#181d23] text-xs font-bold text-slate-300">
              {registration.tag?.slice(0, 2) || 'TM'}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-100">
              {registration.teamName}{' '}
              <span className="font-mono text-xs text-slate-400">#{registration.tag}</span>
            </h3>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {registration.department} · {gameShort(registration.game)} ·{' '}
              {starters.length} starters{subs.length ? ` + ${subs.length} subs` : ''}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-600">
              Submitted {formatSubmittedAt(registration.createdAt)}
              {registration.assignedGroup ? ` · Group ${registration.assignedGroup}` : ''}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${statusStyle}`}
        >
          {registration.status}
        </span>
      </div>

      {/* OIC verification block */}
      <div className="mt-3 grid gap-2 rounded-lg border border-[#252a31] bg-[#0b0d10] p-3 text-[11px] text-slate-400 sm:grid-cols-2 lg:grid-cols-3">
        <p className="flex items-center gap-1.5">
          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="truncate">{oic?.fullName} · OIC</span>
        </p>
        <p className="flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="truncate">UC No. {oic?.studentNumber}</span>
        </p>
        <p className="flex items-center gap-1.5">
          <MessagesSquare className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <span className="truncate">discord: {oic?.discordUsername}</span>
        </p>
        <p className="truncate sm:col-span-2 lg:col-span-3">{oic?.email} · {oic?.contactNumber}</p>
      </div>

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="mt-3 text-[11px] font-bold text-sky-300 hover:text-sky-200"
      >
        {expanded ? 'Hide roster' : `View roster (${roster.length})`}
      </button>

      {expanded && (
        <div className="mt-2 space-y-2">
          {registration.teamPhoto && (
            <img
              src={registration.teamPhoto}
              alt={`${registration.teamName} squad`}
              className="h-32 w-full rounded-lg border border-[#252a31] object-cover"
            />
          )}
          <div className="overflow-x-auto rounded-lg border border-[#252a31]">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-[#252a31] text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2">Slot</th>
                  <th className="px-3 py-2">Player</th>
                  <th className="px-3 py-2">UC Student No.</th>
                  <th className="px-3 py-2">IGN</th>
                  <th className="px-3 py-2">Role</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((player, index) => (
                  <tr key={`${player.studentNumber}-${index}`} className="border-b border-[#1b2027] last:border-0">
                    <td className="px-3 py-2 font-bold uppercase text-slate-500">
                      {player.slot === 'sub' ? 'SUB' : `P${starters.indexOf(player) + 1}`}
                    </td>
                    <td className="px-3 py-2 text-slate-200">
                      <span className="flex items-center gap-2">
                        {player.photo ? (
                          <img src={player.photo} alt="" className="h-7 w-7 rounded-full border border-[#39414c] object-cover" />
                        ) : (
                          <span className="grid h-7 w-7 place-items-center rounded-full border border-[#39414c] bg-[#1b2027] text-[9px] font-bold text-slate-300">
                            {player.name?.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        {player.name}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-400">{player.studentNumber}</td>
                    <td className="px-3 py-2 text-sky-300">{player.ign}</td>
                    <td className="px-3 py-2 text-slate-400">
                      {player.role === 'Sub' ? player.customRole || 'Sub (flex)' : player.role}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {registration.status === 'pending' && (
        <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-[#252a31] pt-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => onReject(registration)}
            className="rounded-md border border-rose-500/25 px-4 py-2 text-[11px] font-bold text-rose-300 transition hover:bg-rose-500/10 disabled:opacity-40"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onApprove(registration)}
            className="rounded-md bg-emerald-700 px-4 py-2 text-[11px] font-black text-white transition hover:bg-emerald-600 disabled:opacity-40"
          >
            {busy ? 'Working…' : 'Verify & Approve'}
          </button>
        </div>
      )}
    </article>
  );
}

export default function RegistrationsAdminPage() {
  const { user } = useFirebaseAuth();
  const { addTeam, getTeamsForGame } = useTournament();
  const toast = useToast();
  const [registrations, setRegistrations] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    return subscribeToRegistrations(
      (data) => {
        setRegistrations(data);
        setLoadError('');
      },
      (error) => {
        console.error('Could not load registrations', error);
        setLoadError(error.message || 'Could not load registrations.');
        setRegistrations([]);
      }
    );
  }, []);

  const counts = useMemo(() => {
    const tally = { pending: 0, approved: 0, rejected: 0 };
    (registrations || []).forEach((registration) => {
      const key = registration.status || 'pending';
      tally[key] = (tally[key] || 0) + 1;
    });
    return tally;
  }, [registrations]);

  const visible = useMemo(
    () =>
      (registrations || []).filter(
        (registration) => (registration.status || 'pending') === tab
      ),
    [registrations, tab]
  );

  const handleApprove = async (registration) => {
    const gameTeams = getTeamsForGame(registration.game);

    // Rulebook: 12 teams per title (2 groups × 6).
    if (gameTeams.length >= MAX_TEAMS_PER_GAME) {
      toast.error(
        `${gameShort(registration.game)} already has ${MAX_TEAMS_PER_GAME} teams — the rulebook caps each title at 12 (2 groups of 6).`
      );
      return;
    }

    // One team per department per title.
    const duplicate = gameTeams.find(
      (team) =>
        (registration.department && team.department === registration.department) ||
        team.name === registration.teamName ||
        team.tag === registration.tag
    );
    if (duplicate) {
      toast.error(`${duplicate.name} (${duplicate.tag}) is already registered for this title.`);
      return;
    }

    // Slot into the smaller group; both groups cap at 6 per the rulebook.
    const countA = gameTeams.filter((team) => (team.group || 'A') === 'A').length;
    const countB = gameTeams.filter((team) => team.group === 'B').length;
    const group =
      countA <= countB && countA < TEAMS_PER_GROUP
        ? 'A'
        : countB < TEAMS_PER_GROUP
          ? 'B'
          : null;
    if (!group) {
      toast.error('Both groups are full for this title.');
      return;
    }

    setBusyId(registration.id);
    try {
      const players = (registration.roster || []).map((player) => ({
        id: createPlayerId(),
        name: player.name,
        role: player.role || '',
        customRole: player.customRole || '',
        ign: player.ign || '',
        studentNumber: player.studentNumber || '',
        photo: player.photo || null,
        active: true,
      }));

      addTeam({
        id: registration.id,
        name: registration.teamName,
        tag: registration.tag,
        game: registration.game,
        group,
        seed: 0,
        logo: registration.logo || null,
        photo: registration.teamPhoto || null,
        department: registration.department,
        registrationId: registration.id,
        players,
      });

      await updateRegistrationStatus(registration.id, 'approved', {
        reviewedBy: user?.uid || '',
        assignedGroup: group,
      });
      toast.success(
        `${registration.teamName} approved into Group ${group} (${gameShort(registration.game)}). Regenerate the schedule if it was already published.`
      );
    } catch (error) {
      console.error('Could not approve registration', error);
      toast.error(error.message || 'Could not approve this registration.');
    } finally {
      setBusyId('');
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await updateRegistrationStatus(rejectTarget.id, 'rejected', {
        reviewedBy: user?.uid || '',
      });
      toast.success(`${rejectTarget.teamName} marked as rejected.`);
    } catch (error) {
      console.error('Could not reject registration', error);
      toast.error(error.message || 'Could not reject this registration.');
    } finally {
      setBusyId('');
      setRejectTarget(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6 sm:py-7 animate-fadeIn">
      <ConfirmModal
        isOpen={Boolean(rejectTarget)}
        title="Reject registration?"
        message={`This marks ${rejectTarget?.teamName} (${rejectTarget?.tag}) as rejected. The OIC will need to submit again with corrected details.`}
        confirmText="Reject registration"
        isDestructive
        onConfirm={handleRejectConfirm}
        onCancel={() => setRejectTarget(null)}
      />

      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#252a31] bg-[#101317] p-4 md:flex-row md:items-center">
        <div>
          <div className="mb-1.5 flex items-center gap-2.5">
            <span className="rounded-md border border-[#35495d] bg-[#172431] p-2 text-sky-300">
              <ClipboardList className="h-5 w-5" />
            </span>
            <h1 className="text-lg font-extrabold text-slate-100 sm:text-xl">
              OIC Registrations
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Verify enrollment, OIC status, and Discord membership before approving. Approving adds
            the team to the tournament.
          </p>
        </div>
        <Link
          to="/manage-teams"
          className="shrink-0 rounded-md border border-slate-700 bg-slate-900/80 px-4 py-2 text-center text-[11px] font-bold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
        >
          Open Team Management
        </Link>
      </div>

      {!isFirebaseConfigured && (
        <p className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Firebase is not configured — registrations cannot load.
        </p>
      )}
      {loadError && (
        <p className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {loadError} Make sure the updated firestore.rules (with the registrations collection) are
          deployed and your account is an organizer.
        </p>
      )}

      {/* Status tabs */}
      <div className="flex items-center gap-2 rounded-lg border border-[#252a31] bg-[#101317] p-2">
        {STATUS_TABS.map((statusTab) => {
          const Icon = statusTab.icon;
          const active = tab === statusTab.id;
          return (
            <button
              key={statusTab.id}
              type="button"
              onClick={() => setTab(statusTab.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition-all ${
                active
                  ? 'border border-[#36506a] bg-[#1a2732] text-sky-200'
                  : 'bg-[#090b0e] text-slate-500 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>
                {statusTab.label} ({counts[statusTab.id] || 0})
              </span>
            </button>
          );
        })}
      </div>

      {/* List */}
      {registrations === null ? (
        <div role="status" className="grid min-h-[30vh] place-items-center text-sm text-slate-400">
          Loading registrations…
        </div>
      ) : visible.length === 0 ? (
        <div className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/40 py-16 text-center backdrop-blur-md">
          <ClipboardList className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No {tab} registrations</h3>
          <p className="mx-auto max-w-sm text-xs text-slate-400">
            {tab === 'pending'
              ? 'New OIC submissions will appear here for verification.'
              : `Registrations you mark as ${tab} will be listed here.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((registration) => (
            <RegistrationCard
              key={registration.id}
              registration={registration}
              busy={busyId === registration.id}
              onApprove={handleApprove}
              onReject={setRejectTarget}
            />
          ))}
        </div>
      )}
    </div>
  );
}
