'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Search,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { gameShort } from '../../modules/games';
import {
  MATCH_STATUS_LABELS,
  formatMatchDateTime,
  resolveMatchStatus,
} from '../../modules/matchStatus';
import StatusBadge from '../ui/StatusBadge';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import { useToast } from '../ui/Toast';

const pad = (value) => String(value).padStart(2, '0');

const toLocalInput = (value) => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const fromLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
};

const emptyForm = (roundNumber = 1) => ({
  id: null,
  roundNumber,
  teamAId: '',
  teamBId: '',
  group: 'A',
  stage: 'Group Stage',
  status: 'upcoming',
  scheduledAt: '',
  venue: '',
  bestOf: 'BO1',
});

export default function MatchManagementPage() {
  const {
    allTeams,
    activeGame: contextGame,
    getTeamsForGame,
    getScheduleForGame,
    getMatchResultsForGame,
    getMatchMetaForGame,
    addMatch,
    updateMatch,
    deleteMatch,
  } = useTournament();
  const toast = useToast();
  const [game, setGame] = useState(contextGame || 'mlbb');
  const [form, setForm] = useState(() => emptyForm(1));
  const [formError, setFormError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const gameTeams = useMemo(() => getTeamsForGame(game), [getTeamsForGame, game]);
  const schedule = useMemo(() => getScheduleForGame(game), [getScheduleForGame, game]);
  const results = useMemo(() => getMatchResultsForGame(game), [getMatchResultsForGame, game]);
  const meta = useMemo(() => getMatchMetaForGame(game), [getMatchMetaForGame, game]);

  const rows = useMemo(() => {
    const list = [];
    schedule.forEach((round, roundIndex) => {
      (round || []).forEach((match) => {
        const matchMeta = meta[match.id] || {};
        const result = results[match.id] || null;
        list.push({
          ...match,
          roundIndex,
          roundNumber: roundIndex + 1,
          matchMeta,
          result,
          status: resolveMatchStatus(match, result, matchMeta),
        });
      });
    });
    return list;
  }, [schedule, meta, results]);

  const filtered = rows.filter((row) => {
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return [
      row.teamA?.name,
      row.teamA?.tag,
      row.teamB?.name,
      row.teamB?.tag,
      row.matchMeta?.venue,
      row.matchMeta?.stage,
      row.group ? `group ${row.group}` : '',
    ].some((value) => String(value || '').toLowerCase().includes(term));
  });

  const startCreate = () => {
    setForm(emptyForm(Math.max(1, schedule.length || 1)));
    setFormError('');
  };

  const startEdit = (row) => {
    const when = row.matchMeta?.scheduledAt
      ? row.matchMeta.scheduledAt
      : null;
    setForm({
      id: row.id,
      roundNumber: row.roundNumber,
      teamAId: row.teamAId || row.teamA?.id || '',
      teamBId: row.teamBId || row.teamB?.id || '',
      group: row.group || row.matchMeta?.group || 'A',
      stage: row.matchMeta?.stage || row.stage || `Group ${row.group || 'A'}`,
      status: row.status === 'completed' ? 'upcoming' : row.status,
      scheduledAt: toLocalInput(when),
      venue: row.matchMeta?.venue || '',
      bestOf: row.matchMeta?.bestOf || 'BO1',
    });
    setFormError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.teamAId || !form.teamBId) {
      setFormError('Select both teams for this match.');
      return;
    }
    if (form.teamAId === form.teamBId) {
      setFormError('A team cannot play itself. Choose two different teams.');
      return;
    }
    const roundNumber = Math.max(1, Number(form.roundNumber) || 1);
    const payload = {
      teamAId: form.teamAId,
      teamBId: form.teamBId,
      group: form.group || 'A',
      roundIndex: roundNumber - 1,
      stage: form.stage.trim() || `Group ${form.group || 'A'}`,
      status: form.status,
      scheduledAt: fromLocalInput(form.scheduledAt),
      venue: form.venue.trim(),
      bestOf: form.bestOf || 'BO1',
    };

    const editingRow = form.id ? rows.find((row) => row.id === form.id) : null;
    const editingResult = form.id ? results[form.id] : null;

    if (form.id) {
      if (
        editingResult?.winnerTeamId &&
        (payload.teamAId !== (editingRow?.teamAId || editingRow?.teamA?.id) ||
          payload.teamBId !== (editingRow?.teamBId || editingRow?.teamB?.id))
      ) {
        setFormError(
          'This match already has a verified result. Clear the result in Match Control Room before changing the teams.'
        );
        return;
      }
      updateMatch(game, form.id, payload);
      toast.success('Match updated.');
    } else {
      addMatch(game, { ...payload, id: form.id || undefined });
      toast.success('Match added to the schedule.');
    }
    setFormError('');
    setForm(emptyForm(roundNumber));
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteMatch(game, deleteTarget.id);
    if (form.id === deleteTarget.id) {
      setForm(emptyForm(1));
    }
    toast.success('Match removed from the schedule.');
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[color:var(--wm-cyan)]">
            Competition
          </p>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight text-white">MATCH MANAGEMENT</h1>
          <p className="mt-1 text-xs text-slate-400">
            Add fixtures, set statuses (Upcoming, Ongoing, Postponed) and schedule details. Completed
            results are verified in the Match Control Room.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#060d1c] p-1" role="group" aria-label="Choose game">
          {['mlbb', 'valorant'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setGame(item);
                setForm(emptyForm(1));
                setFormError('');
              }}
              aria-pressed={game === item}
              className={`rounded-md px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                game === item
                  ? 'bg-[rgba(30,99,255,0.2)] text-white ring-1 ring-inset ring-[rgba(30,99,255,0.5)]'
                  : 'text-slate-500 hover:text-white'
              }`}
            >
              {gameShort(item)}
            </button>
          ))}
        </div>
      </header>

      {!allTeams.length && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
          No teams are registered yet. Approve registrations or add teams before creating fixtures.
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="esports-card h-fit space-y-4 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              {form.id ? 'Edit match' : 'Add match'}
            </h2>
            {form.id && (
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400 hover:text-white"
              >
                <X className="h-3 w-3" /> Cancel edit
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Team A
              </span>
              <select
                value={form.teamAId}
                onChange={(event) => setForm((prev) => ({ ...prev, teamAId: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              >
                <option value="">Select team</option>
                {gameTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} (#{team.tag})
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Team B
              </span>
              <select
                value={form.teamBId}
                onChange={(event) => setForm((prev) => ({ ...prev, teamBId: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              >
                <option value="">Select team</option>
                {gameTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} (#{team.tag})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Round
              </span>
              <input
                type="number"
                min={1}
                value={form.roundNumber}
                onChange={(event) => setForm((prev) => ({ ...prev, roundNumber: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Group / Stage
              </span>
              <select
                value={form.group}
                onChange={(event) => setForm((prev) => ({ ...prev, group: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              >
                <option value="A">Group A</option>
                <option value="B">Group B</option>
                <option value="Playoffs">Playoffs</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Stage label
              </span>
              <input
                value={form.stage}
                onChange={(event) => setForm((prev) => ({ ...prev, stage: event.target.value }))}
                placeholder="Group A · Week 1"
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Format
              </span>
              <select
                value={form.bestOf}
                onChange={(event) => setForm((prev) => ({ ...prev, bestOf: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              >
                <option value="BO1">Best of 1</option>
                <option value="BO3">Best of 3</option>
                <option value="BO5">Best of 5</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Status
            </span>
            <select
              value={form.status}
              onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
              disabled={Boolean(form.id && results[form.id]?.winnerTeamId)}
              className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500 disabled:opacity-60"
            >
              {['upcoming', 'ongoing', 'postponed'].map((status) => (
                <option key={status} value={status}>
                  {MATCH_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            {form.id && results[form.id]?.winnerTeamId && (
              <span className="mt-1.5 block text-[10px] text-emerald-300">
                Final status is derived from the verified match result.
              </span>
            )}
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Date &amp; time
              </span>
              <input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(event) => setForm((prev) => ({ ...prev, scheduledAt: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Venue
              </span>
              <input
                value={form.venue}
                onChange={(event) => setForm((prev) => ({ ...prev, venue: event.target.value }))}
                placeholder="UC Banilad Arena"
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              />
            </label>
          </div>

          {formError && (
            <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-200">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={gameTeams.length < 2}
            className="esports-btn inline-flex w-full items-center justify-center gap-2 bg-[#1e63ff] px-4 py-3 text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {form.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {form.id ? 'UPDATE MATCH' : 'ADD MATCH'}
          </button>
          <p className="text-center text-[10px] text-slate-500">
            Need score entry? Use the{' '}
            <Link href="/admin/control-room" className="font-bold text-[#8ed8ff] hover:text-white">
              Match Control Room
            </Link>
            .
          </p>
        </form>

        <section className="min-w-0 space-y-3">
          <div className="esports-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search teams, stage or venue"
                aria-label="Search matches"
                className="w-full rounded-md border border-[#303640] bg-[#101317] py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-sky-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
              {['all', 'upcoming', 'ongoing', 'completed', 'postponed'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  aria-pressed={statusFilter === status}
                  className={`rounded-md border px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                    statusFilter === status
                      ? 'border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.16)] text-white'
                      : 'border-[#303640] bg-[#101317] text-slate-500 hover:text-white'
                  }`}
                >
                  {status === 'all' ? 'All' : MATCH_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </div>

          {filtered.length ? (
            <ul className="space-y-2.5">
              {filtered.map((row) => {
                const when = formatMatchDateTime(
                  row.matchMeta?.scheduledAt || null,
                  { withYear: true }
                );
                const isEditing = form.id === row.id;
                return (
                  <li
                    key={row.id}
                    className={`esports-card p-4 ${
                      isEditing ? 'border-[rgba(30,99,255,0.6)]' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                        <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-slate-300">
                          R{row.roundNumber}
                        </span>
                        <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5">
                          {row.group ? `Group ${row.group}` : row.matchMeta?.stage || 'Stage'}
                        </span>
                        <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5">
                          {row.matchMeta?.bestOf || 'BO1'}
                        </span>
                        {row.result?.winnerTeamId && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Result recorded
                          </span>
                        )}
                      </div>
                      <StatusBadge status={row.status} />
                    </div>

                    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        {row.teamA?.logo ? (
                          <img src={row.teamA.logo} alt="" className="h-8 w-8 shrink-0 rounded-md border border-white/10 object-cover" />
                        ) : (
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-[#0b1220] text-[9px] font-bold text-[#8ed8ff]">
                            {row.teamA?.tag?.slice(0, 2) || 'TBD'}
                          </span>
                        )}
                        <span className={`truncate text-xs font-bold ${row.result?.winnerTeamId === row.teamA?.id ? 'text-emerald-300' : 'text-white'}`}>
                          {row.teamA?.name || 'TBD'}
                        </span>
                      </div>
                      <span className="font-display text-[10px] font-black tracking-widest text-slate-600">VS</span>
                      <div className="flex min-w-0 items-center justify-end gap-2 text-right">
                        <span className={`truncate text-xs font-bold ${row.result?.winnerTeamId === row.teamB?.id ? 'text-emerald-300' : 'text-white'}`}>
                          {row.teamB?.name || 'TBD'}
                        </span>
                        {row.teamB?.logo ? (
                          <img src={row.teamB.logo} alt="" className="h-8 w-8 shrink-0 rounded-md border border-white/10 object-cover" />
                        ) : (
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-[#0b1220] text-[9px] font-bold text-[#8ed8ff]">
                            {row.teamB?.tag?.slice(0, 2) || 'TBD'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="h-3 w-3 text-[#7fb3ff]" />
                          {when ? `${when.date} · ${when.time}` : 'Not scheduled'}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3 w-3 text-[#7fb3ff]" />
                          {row.matchMeta?.venue || 'Venue TBD'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="esports-card">
              <EmptyState
                icon={Swords}
                heading={rows.length ? 'NO MATCHES MATCH THESE FILTERS' : `NO ${gameShort(game)} FIXTURES YET`}
                description={
                  rows.length
                    ? 'Try another status filter or search term.'
                    : 'Add a match with the form or generate a round-robin schedule from Schedules.'
                }
              />
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Match"
        message="Remove this fixture, its schedule details and any recorded result for it? This cannot be undone."
        confirmText="Delete Match"
        isDestructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
