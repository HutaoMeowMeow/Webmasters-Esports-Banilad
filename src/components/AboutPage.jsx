'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  GraduationCap,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { useCourses } from '../hooks/useCourses';
import { gameShort } from '../modules/games';
import { ABOUT_PILLARS, ABOUT_TIMELINE, SOCIAL_URLS } from '../modules/siteContent';
import PageHero, { HeroAction } from './ui/PageHero';

export default function AboutPage() {
  const { allTeams, tournament } = useTournament();
  const { courses } = useCourses();
  const totalPlayers = allTeams.reduce(
    (sum, team) => sum + (team.players || []).filter((player) => player.active !== false).length,
    0
  );
  const mlbbCount = allTeams.filter((team) => (team.game || 'mlbb') === 'mlbb').length;
  const valCount = allTeams.filter((team) => team.game === 'valorant').length;

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Info · About the Organization"
        title="WEBMASTERS"
        accent="ESPORTS BANILAD"
        description="The official esports organization of University of Cebu – Banilad. We bring students together through competitive gaming, teamwork, school spirit and esports."
        actions={
          <>
            <HeroAction to="/teams">EXPLORE TEAMS</HeroAction>
            <HeroAction to="/standings" variant="ghost">
              MATCH CENTER
            </HeroAction>
          </>
        }
      />

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        <section className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="esports-card p-6 sm:p-8">
            <p className="esports-eyebrow">Who we are</p>
            <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">COMPETE. CONQUER. REPRESENT.</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-400">
              <p>
                WEBMASTERS Esports Banilad organizes the campus intramurals for Mobile Legends: Bang
                Bang and Valorant, giving every college a stage to compete under its own banner.
              </p>
              <p>
                Every squad registers through the official form, is verified by organizers and enters a
                public tournament hub with live schedules, standings, brackets, rosters and match
                results. {tournament?.name ? `The current season is ${tournament.name}.` : 'Tournament details are published by organizers as the season is set up.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3" aria-label="Live organization numbers">
            {[
              { icon: Users, label: 'Teams', value: allTeams.length, hint: `${mlbbCount} MLBB · ${valCount} Valorant` },
              { icon: GraduationCap, label: 'Courses', value: courses.length || '—', hint: 'In the course directory' },
              { icon: Trophy, label: 'Players', value: totalPlayers, hint: 'Active roster entries' },
              { icon: CalendarDays, label: 'Titles', value: 2, hint: 'MLBB & Valorant' },
            ].map((item) => (
              <div key={item.label} className="esports-card p-4">
                <item.icon className="h-4 w-4 text-[#7fb3ff]" />
                <p className="mt-3 font-mono text-2xl font-black text-white">{item.value}</p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">{item.label}</p>
                <p className="mt-1 text-[10px] text-slate-500">{item.hint}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="esports-eyebrow">What we stand for</p>
          <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">OUR PILLARS</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {ABOUT_PILLARS.map((pillar) => (
              <article key={pillar.title} className="esports-card relative overflow-hidden p-6">
                <div className="absolute inset-x-0 top-0 h-0.5 bg-[#1e63ff]" aria-hidden="true" />
                <ShieldCheck className="h-5 w-5 text-[#7fb3ff]" />
                <h3 className="mt-4 font-display text-base font-black tracking-[0.16em] text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{pillar.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          {['mlbb', 'valorant'].map((game) => (
            <article key={game} className="esports-card p-6">
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#7fb3ff]">
                Official title
              </p>
              <h3 className="mt-2 font-display text-3xl font-black text-white">
                {game === 'mlbb' ? 'MLBB' : 'VALORANT'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {game === 'mlbb'
                  ? 'Mobile Legends: Bang Bang — fast rotations, objective control and explosive teamfights.'
                  : 'Valorant — disciplined executes, sharp utility usage and ice-cold retakes.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/teams"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/12 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:border-[#1e63ff] hover:text-white"
                >
                  <Users className="h-3.5 w-3.5" /> {gameShort(game)} teams
                </Link>
                <Link
                  href="/standings"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/12 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:border-[#1e63ff] hover:text-white"
                >
                  <Swords className="h-3.5 w-3.5" /> Matches
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section>
          <p className="esports-eyebrow">Season structure</p>
          <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">THE ROAD TO CHAMPIONSHIP</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ABOUT_TIMELINE.map((step) => (
              <article key={step.step} className="esports-card p-5">
                <span className="font-mono text-[11px] font-black text-[#7fb3ff]">{step.step}</span>
                <h3 className="mt-2 font-display text-sm font-black tracking-[0.12em] text-white">{step.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{step.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="esports-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="esports-eyebrow">University of Cebu – Banilad</p>
            <h2 className="esports-h2 mt-1 text-lg sm:text-xl">READY TO REPRESENT YOUR COURSE?</h2>
            <p className="mt-1 text-xs text-slate-400">
              Explore the official rosters and follow the intramurals channels for announcements and fixtures.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/teams"
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
            >
              EXPLORE TEAMS <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={SOCIAL_URLS.discord}
              target="_blank"
              rel="noreferrer"
              className="esports-btn inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-slate-200 hover:border-[#1e63ff] hover:text-white"
            >
              JOIN DISCORD
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
