'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Newspaper,
  Swords,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useTournament } from '../../context/TournamentContext';
import { useCourses } from '../../hooks/useCourses';
import { useAnnouncements } from '../../hooks/useAnnouncements';
import { isSupabaseReady } from '../../lib/supabase';
import { registrationService } from '../../services/registrationService';
import {
  MATCH_STATUS_LABELS,
  collectMatches,
  formatMatchDateTime,
  summarizeMatchStatuses,
} from '../../modules/matchStatus';
import { gameShort } from '../../modules/games';

function StatTile({ icon: Icon, label, value, hint, to }) {
  const inner = (
    <>
      <span className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
        <Icon className="h-3.5 w-3.5 text-[#7fb3ff]" /> {label}
      </span>
      <span className="mt-2 block font-mono text-3xl font-black leading-none text-white">{value}</span>
      {hint && <span className="mt-2 block text-[10px] text-slate-500">{hint}</span>}
    </>
  );
  return to ? (
    <Link href={to} className="esports-card block p-4 transition hover:border-[rgba(30,99,255,0.45)]">
      {inner}
    </Link>
  ) : (
    <div className="esports-card p-4">{inner}</div>
  );
}

export default function AdminDashboardPage() {
  const {
    allTeams,
    getScheduleForGame,
    getMatchResultsForGame,
    getMatchMetaForGame,
  } = useTournament();
  const { courses } = useCourses();
  const { announcements } = useAnnouncements({ publishedOnly: false });
  const [registrations, setRegistrations] = useState([]);
  const [regError, setRegError] = useState('');

  useEffect(() => {
    if (!isSupabaseReady()) return undefined;
    return registrationService.subscribeToRegistrations(
      (items) => {
        setRegistrations(items);
        setRegError('');
      },
      (error) => {
        console.error('Could not load registrations', error);
        setRegError(error?.message || 'Could not load registrations.');
      }
    );
  }, []);

  const matches = useMemo(() => {
    const rows = [];
    ['mlbb', 'valorant'].forEach((game) => {
      rows.push(
        ...collectMatches({
          game,
          schedule: getScheduleForGame(game),
          results: getMatchResultsForGame(game),
          meta: getMatchMetaForGame(game),
        })
      );
    });
    return rows;
  }, [getScheduleForGame, getMatchResultsForGame, getMatchMetaForGame]);

  const statusSummary = useMemo(() => summarizeMatchStatuses(matches), [matches]);
  const totalPlayers = allTeams.reduce(
    (sum, team) => sum + (team.players || []).filter((player) => player.active !== false).length,
    0
  );
  const pendingRegs = registrations.filter((item) => item.status === 'pending');
  const publishedNews = announcements.filter((item) => item.published !== false).length;
  const teamCounts = useMemo(
    () => ({
      mlbb: allTeams.filter((team) => (team.game || 'mlbb') === 'mlbb').length,
      valorant: allTeams.filter((team) => team.game === 'valorant').length,
    }),
    [allTeams]
  );
  const nextMatches = matches
    .filter((match) => match.status === 'upcoming' || match.status === 'ongoing')
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[color:var(--wm-cyan)]">
            Organizer Dashboard
          </p>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
            OVERVIEW
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Live totals from the tournament document, courses directory and newsroom.
          </p>
        </div>
        <Link
          href="/admin/matches"
          className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-4 py-2.5 text-white hover:bg-[#1d4ed8]"
        >
          <Swords className="h-4 w-4" /> MANAGE MATCHES
        </Link>
      </header>

      {!isSupabaseReady() && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Supabase is not connected. You are viewing local device data only; courses, news and
          registrations require a Supabase connection.
        </p>
      )}
      {regError && (
        <p className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {regError}
        </p>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key statistics">
        <StatTile
          icon={Users}
          label="Teams"
          value={allTeams.length}
          hint={`${teamCounts.mlbb} MLBB · ${teamCounts.valorant} Valorant`}
          to="/manage-teams"
        />
        <StatTile
          icon={TrendingUp}
          label="Active players"
          value={totalPlayers}
          hint="Across every registered roster"
          to="/teams"
        />
        <StatTile
          icon={GraduationCap}
          label="Courses"
          value={courses.length}
          hint="Published in the course directory"
          to="/admin/courses"
        />
        <StatTile
          icon={ClipboardList}
          label="Pending registrations"
          value={pendingRegs.length}
          hint={`${registrations.length} total submissions`}
          to="/registrations"
        />
        <StatTile
          icon={Swords}
          label="Matches"
          value={statusSummary.total}
          hint={`${statusSummary.completed} completed · ${statusSummary.upcoming} upcoming`}
          to="/admin/matches"
        />
        <StatTile
          icon={CalendarClock}
          label="Live / ongoing"
          value={statusSummary.ongoing}
          hint={`${statusSummary.postponed} postponed fixtures`}
          to="/admin/matches"
        />
        <StatTile
          icon={Newspaper}
          label="News posts"
          value={announcements.length}
          hint={`${publishedNews} published · ${announcements.length - publishedNews} drafts`}
          to="/admin/news"
        />
        <StatTile
          icon={CheckCircle2}
          label="Match completion"
          value={`${statusSummary.total ? Math.round((statusSummary.completed / statusSummary.total) * 100) : 0}%`}
          hint="Verified final results"
          to="/admin/control-room"
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="esports-card p-5">
          <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
            Match status breakdown
          </h2>
          <div className="mt-4 space-y-3">
            {['upcoming', 'ongoing', 'completed', 'postponed'].map((status) => {
              const count = statusSummary[status] || 0;
              const percent = statusSummary.total ? Math.round((count / statusSummary.total) * 100) : 0;
              const barColor = {
                upcoming: 'bg-sky-400',
                ongoing: 'bg-amber-400',
                completed: 'bg-emerald-400',
                postponed: 'bg-rose-400',
              }[status];
              return (
                <div key={status}>
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                    <span className="text-slate-400">{MATCH_STATUS_LABELS[status]}</span>
                    <span className="font-mono text-slate-300">
                      {count} <span className="text-slate-600">({percent}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-4">
            <Link href="/admin/news" className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
              Publish news
            </Link>
            <Link href="/admin/courses" className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
              Edit courses
            </Link>
            <Link href="/admin/sponsors" className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
              Manage sponsors
            </Link>
            <Link href="/schedule" className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
              Generate schedule
            </Link>
            <Link href="/access" className="rounded-md border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
              Manage access
            </Link>
          </div>
        </section>

        <section className="esports-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              Next on the schedule
            </h2>
            <Link href="/admin/matches" className="text-[10px] font-bold uppercase text-[#8ed8ff] hover:text-white">
              View all
            </Link>
          </div>
          {nextMatches.length ? (
            <ul className="mt-3 divide-y divide-white/[0.06]">
              {nextMatches.map((match) => {
                const when = formatMatchDateTime(match.scheduledAt, { withYear: true });
                return (
                  <li key={`${match.game}-${match.id}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-white">
                        {match.teamA?.name || 'TBD'} <span className="text-slate-600">vs</span>{' '}
                        {match.teamB?.name || 'TBD'}
                      </p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-wider text-slate-500">
                        {gameShort(match.game)} · {match.stage || `Round ${match.roundNumber}`}
                        {when ? ` · ${when.date} ${when.time}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-400">
                      {MATCH_STATUS_LABELS[match.status]}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-md border border-dashed border-white/10 px-3 py-5 text-center text-[11px] text-slate-500">
              No upcoming fixtures. Generate a schedule or add a match in Match Management.
            </p>
          )}
        </section>
      </div>

      <section className="esports-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
            Pending registration queue
          </h2>
          <Link href="/registrations" className="text-[10px] font-bold uppercase text-[#8ed8ff] hover:text-white">
            Review all
          </Link>
        </div>
        {pendingRegs.length ? (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {pendingRegs.slice(0, 4).map((registration) => (
              <li
                key={registration.id}
                className="flex items-center justify-between gap-3 rounded-md border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white">{registration.teamName}</p>
                  <p className="mt-0.5 truncate text-[9px] uppercase tracking-wider text-slate-500">
                    {registration.department} · {gameShort(registration.game)}
                  </p>
                </div>
                <span className="shrink-0 rounded border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-200">
                  Pending
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-white/10 px-3 py-5 text-center text-[11px] text-slate-500">
            No registrations awaiting review.
          </p>
        )}
      </section>
    </div>
  );
}
