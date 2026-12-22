'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ChevronRight, GraduationCap, Shield, Users } from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { useCourses } from '../hooks/useCourses';
import { buildCourseDirectory, findCourseByKey } from '../modules/courseHelpers';
import { gameShort } from '../modules/games';
import EmptyState from './ui/EmptyState';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const { allTeams } = useTournament();
  const { courses, loading } = useCourses();
  const directory = useMemo(() => buildCourseDirectory(courses, allTeams), [courses, allTeams]);
  const course = findCourseByKey(directory, courseId);

  if (loading && !course) {
    return (
      <div role="status" className="grid min-h-[50vh] place-items-center bg-[#02040d] text-sm text-slate-400">
        Loading course…
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={GraduationCap}
          heading="COURSE NOT FOUND"
          description="This course may have been removed, or the link is incorrect."
          actionTo="/courses"
          actionLabel="BACK TO COURSES"
        />
      </div>
    );
  }

  const players = course.teams.flatMap((team) =>
    (team.players || [])
      .filter((player) => player.active !== false)
      .map((player) => ({ ...player, team }))
  );

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <header className="relative overflow-hidden border-b border-[rgba(77,205,255,0.22)] bg-[#050814]">
        <div className="wm-grid-overlay absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="wm-glow-radial absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All courses
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-5">
            {course.logo ? (
              <img
                src={course.logo}
                alt=""
                className="h-20 w-20 rounded-xl border border-white/10 bg-[#0b1220] object-cover"
              />
            ) : (
              <span className="grid h-20 w-20 place-items-center rounded-xl border border-[rgba(77,205,255,0.3)] bg-[#0b1a2c] font-display text-lg font-black text-[#8ed8ff]">
                {(course.abbr || course.name).slice(0, 4).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#7fb3ff]">
                {course.abbr || 'UCB'} · University of Cebu Banilad
              </p>
              <h1 className="mt-1 font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                {course.name}
              </h1>
              {course.description && (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                  {course.description}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 text-[10px] font-bold uppercase tracking-wider">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-300">
              {course.teams.length} teams
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-300">
              {players.length} players
            </span>
            {Object.entries(course.games).map(([game, count]) => (
              <span
                key={game}
                className="rounded-full border border-[rgba(77,205,255,0.25)] bg-[rgba(77,205,255,0.08)] px-3 py-1.5 text-[#8ed8ff]"
              >
                {gameShort(game)} · {count}
              </span>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8">
        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-sm font-black tracking-[0.16em] text-white">
              PARTICIPATING TEAMS
            </h2>
            <Link href="/teams" className="text-[10px] font-bold uppercase text-slate-400 hover:text-white">
              All teams
            </Link>
          </div>
          {course.teams.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {course.teams.map((team) => (
                <Link
                  key={team.id}
                  href={`/team/${team.id}`}
                  className="esports-card group flex items-center gap-3 p-4"
                >
                  {team.logo ? (
                    <img
                      src={team.logo}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-lg border border-white/10 object-cover"
                    />
                  ) : (
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#0b1220] font-display text-xs font-black text-[#8ed8ff]">
                      {team.tag?.slice(0, 3) || 'TM'}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-white">{team.name}</span>
                    <span className="mt-1 block text-[10px] uppercase tracking-wider text-slate-500">
                      #{team.tag} · {gameShort(team.game)} · Group {team.group || 'A'}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-white" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Shield}
              heading="NO TEAMS YET"
              description="This course has no registered squad for the current intramurals."
              actionTo="/teams"
              actionLabel="EXPLORE TEAMS"
            />
          )}
        </section>

        <aside className="min-w-0">
          <div className="esports-card p-5">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
              <Users className="h-4 w-4 text-[#7fb3ff]" />
              <h2 className="font-display text-xs font-black tracking-[0.16em] text-white">
                COURSE ROSTER
              </h2>
            </div>
            {players.length ? (
              <ul className="mt-3 max-h-[28rem] space-y-1 overflow-y-auto pr-1">
                {players.map((player) => (
                  <li key={`${player.team.id}-${player.id}`}>
                    <Link
                      href={`/player/${player.id}`}
                      className="flex items-center gap-2 rounded-md px-2 py-2 transition hover:bg-white/[0.04]"
                    >
                      {player.photo ? (
                        <img
                          src={player.photo}
                          alt=""
                          className="h-8 w-8 shrink-0 rounded-full border border-white/10 object-cover"
                        />
                      ) : (
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-[#0b1220] text-[9px] font-bold text-slate-300">
                          {player.name?.slice(0, 2).toUpperCase() || 'PL'}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-slate-200">
                          {player.name}
                        </span>
                        <span className="block truncate text-[9px] text-slate-500">
                          {player.ign ? `${player.ign} · ` : ''}
                          {gameShort(player.team.game)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[11px] text-slate-500">No players registered yet.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
