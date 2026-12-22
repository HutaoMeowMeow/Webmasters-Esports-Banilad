'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ChevronRight, GraduationCap, Search, Shield, Users } from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { useCourses } from '../hooks/useCourses';
import { buildCourseDirectory, courseGameSummary } from '../modules/courseHelpers';
import { gameShort } from '../modules/games';
import PageHero from './ui/PageHero';
import EmptyState from './ui/EmptyState';

function CourseMark({ course, className = 'h-14 w-14' }) {
  return course.logo ? (
    <img
      src={course.logo}
      alt=""
      className={`${className} shrink-0 rounded-lg border border-white/10 bg-[#0b1220] object-cover`}
    />
  ) : (
    <span
      className={`${className} grid shrink-0 place-items-center rounded-lg border border-[rgba(77,205,255,0.25)] bg-[#0b1a2c] font-display text-xs font-black tracking-wider text-[#8ed8ff]`}
    >
      {(course.abbr || course.name || 'UC').slice(0, 4).toUpperCase()}
    </span>
  );
}

export default function CoursesPage() {
  const { allTeams } = useTournament();
  const { courses, loading, error, configured } = useCourses();
  const [query, setQuery] = useState('');

  const directory = useMemo(
    () => buildCourseDirectory(courses, allTeams),
    [courses, allTeams]
  );

  const filtered = directory.filter((course) => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      course.name.toLowerCase().includes(term) ||
      (course.abbr || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Community · Participating Courses"
        title="UC BANILAD"
        accent="COURSES"
        description="Every college competing in the WEBMASTERS ESPORTS BANILAD Intramurals. Course pages track registered squads, active players and title participation from live tournament data."
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {!configured && (
          <p className="mb-5 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Supabase is not connected. Course records cannot be loaded, but departments from locally
            registered teams are still shown below.
          </p>
        )}
        {error && (
          <p className="mb-5 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a course or abbreviation"
              aria-label="Search courses"
              className="w-full rounded-md border border-[#303640] bg-[#101317] py-2.5 pl-9 pr-3 text-xs text-white outline-none transition focus:border-sky-500"
            />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#72a9d6]">
            {filtered.length} {filtered.length === 1 ? 'course' : 'courses'} ·{' '}
            {allTeams.length} {allTeams.length === 1 ? 'team' : 'teams'}
          </p>
        </div>

        {loading ? (
          <div role="status" className="grid min-h-[30vh] place-items-center text-sm text-slate-400">
            Loading course directory…
          </div>
        ) : filtered.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => (
              <article key={course.key} className="esports-card group flex flex-col overflow-hidden">
                <div className="relative flex items-center gap-4 border-b border-white/[0.07] bg-[#060d1c] p-5">
                  <div className="wm-grid-overlay absolute inset-0 opacity-15" aria-hidden="true" />
                  <CourseMark course={course} />
                  <div className="relative min-w-0">
                    <p className="font-display text-[9px] font-bold uppercase tracking-[0.24em] text-[#7fb3ff]">
                      {course.abbr || 'UCB'}
                    </p>
                    <h2 className="mt-1 line-clamp-2 font-display text-sm font-black leading-tight text-white">
                      {course.name}
                    </h2>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="grid grid-cols-2 gap-2">
                    <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                      <span className="block font-mono text-lg font-black text-white">
                        {course.teams.length}
                      </span>
                      <span className="mt-0.5 block text-[8px] font-bold uppercase tracking-wider text-slate-500">
                        Teams
                      </span>
                    </span>
                    <span className="rounded-md border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                      <span className="block font-mono text-lg font-black text-white">
                        {course.players}
                      </span>
                      <span className="mt-0.5 block text-[8px] font-bold uppercase tracking-wider text-slate-500">
                        Players
                      </span>
                    </span>
                  </div>

                  {course.teams.length ? (
                    <ul className="mt-4 space-y-1.5">
                      {course.teams.slice(0, 3).map((team) => (
                        <li key={team.id} className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-300">
                            <Shield className="h-3 w-3 shrink-0 text-[#7fb3ff]" />
                            <span className="truncate">{team.name}</span>
                          </span>
                          <span className="shrink-0 text-[9px] font-bold uppercase text-slate-500">
                            {gameShort(team.game)}
                          </span>
                        </li>
                      ))}
                      {course.teams.length > 3 && (
                        <li className="text-[10px] text-slate-500">
                          +{course.teams.length - 3} more squads
                        </li>
                      )}
                    </ul>
                  ) : (
                    <p className="mt-4 rounded-md border border-dashed border-white/10 px-3 py-3 text-[10px] text-slate-500">
                      No team registered for this course yet.
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                      {courseGameSummary(course) || 'Awaiting entries'}
                    </span>
                    <Link
                      href={`/courses/${encodeURIComponent(course.key)}`}
                      className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] transition hover:text-white"
                    >
                      Course page <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={GraduationCap}
            heading="NO COURSES TO DISPLAY YET"
            description="Courses appear when organizers publish the course directory or when teams register under a department."
            actionTo="/teams"
            actionLabel="EXPLORE TEAMS"
          />
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#7fb3ff]" /> Course participation updates live
          </span>
          <Link href="/teams" className="hover:text-white">
            Browse all teams
          </Link>
          <Link href="/teams" className="hover:text-white">
            Join a team
          </Link>
        </div>
      </div>
    </div>
  );
}
