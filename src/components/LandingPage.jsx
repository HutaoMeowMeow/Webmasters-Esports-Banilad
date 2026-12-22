'use client';

import { useEffect, useMemo, useRef } from 'react';
import { ArrowUpRight, CalendarDays, ChevronDown, ChevronRight, Crown, Flag, Gamepad2, Handshake, Megaphone, Newspaper, Swords, Trophy, Users } from 'lucide-react';
import Link from 'next/link';
import { useTournament } from '../context/TournamentContext';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { gameShort } from '../modules/games';
import { getNextUpcomingMatch } from '../modules/tournamentStatus';
import { FAQ_ITEMS } from '../modules/siteContent';
import { collectMatches, formatMatchDateTime } from '../modules/matchStatus';
import AnnouncementCard from './ui/AnnouncementCard';
import StatusBadge from './ui/StatusBadge';
import Countdown from './ui/Countdown';
import SocialLinks from './ui/SocialLinks';

const ROAD = [
  { n: '01', title: 'GROUP STAGE', desc: 'Departments battle within groups to seed the playoffs.' },
  { n: '02', title: 'PLAYOFFS', desc: 'Top squads advance to elimination rounds.' },
  { n: '03', title: 'GRAND FINALS', desc: 'The last two teams meet on the main stage.' },
  { n: '04', title: 'CHAMPION', desc: 'One team lifts the intramurals crown per title.' },
];

const PILLARS = [
  { title: 'COMPETE', desc: 'Competitive gaming and organized tournaments.', icon: Swords },
  { title: 'CONNECT', desc: 'Bringing students and teams together.', icon: Users },
  { title: 'REPRESENT', desc: 'Representing University of Cebu – Banilad.', icon: Flag },
];

function scrollToSection(sectionId) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function formatMatchDate(d) {
  if (!d) return null;
  try {
    const date = new Date(d);
    return {
      day: date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }).toUpperCase(),
      time: date.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }).toUpperCase(),
    };
  } catch {
    return null;
  }
}

export default function LandingPage() {
  const {
    activeGame,
    allTeams,
    getScheduleForGame,
    getMatchResultsForGame,
    getMatchMetaForGame,
    getStandingsForGame,
    scheduledTimeSlots,
    tournamentStartTime,
  } = useTournament();
  const { announcements } = useAnnouncements();
  const pageRef = useRef(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;
    const targets = [...page.querySelectorAll('[data-scroll-reveal]')];
    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add('is-visible');
            obs.unobserve(e.target);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -48px 0px' }
      );
      targets.forEach((t) => observer.observe(t));
      page.classList.add('has-scroll-reveal');
      return () => {
        observer.disconnect();
        page.classList.remove('has-scroll-reveal');
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sectionId = params.get('section');
    if (!sectionId) return undefined;
    const frame = window.requestAnimationFrame(() => {
      scrollToSection(sectionId);
      params.delete('section');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const featured = useMemo(() => {
    const mlbbSchedule = getScheduleForGame('mlbb') || [];
    const valSchedule = getScheduleForGame('valorant') || [];
    const mlbbResults = getMatchResultsForGame('mlbb') || {};
    const valResults = getMatchResultsForGame('valorant') || {};
    const next = getNextUpcomingMatch({
      scheduleByGame: { mlbb: mlbbSchedule, valorant: valSchedule },
      resultsByGame: { mlbb: mlbbResults, valorant: valResults },
      timeSlotsByGame: { [activeGame]: scheduledTimeSlots || [] },
    });
    if (!next) return null;
    const tidA = next.match.teamAId ?? next.match.teamA?.id;
    const tidB = next.match.teamBId ?? next.match.teamB?.id;
    return {
      ...next,
      teamA: allTeams.find((t) => t.id === tidA) || next.match.teamA || null,
      teamB: allTeams.find((t) => t.id === tidB) || next.match.teamB || null,
    };
  }, [allTeams, getScheduleForGame, getMatchResultsForGame, scheduledTimeSlots, activeGame]);

  const upcomingMatches = useMemo(() => {
    const rows = [];
    ['mlbb', 'valorant'].forEach((game) => {
      const matches = collectMatches({
        game,
        schedule: getScheduleForGame(game) || [],
        results: getMatchResultsForGame(game) || {},
        meta: getMatchMetaForGame(game) || {},
        timeSlots: game === activeGame ? scheduledTimeSlots || [] : [],
      });
      rows.push(...matches.filter((item) => item.status === 'upcoming' || item.status === 'ongoing'));
    });
    return rows
      .sort((a, b) => {
        const aTime = a.scheduledAt ? a.scheduledAt.getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.scheduledAt ? b.scheduledAt.getTime() : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;
        return a.roundNumber - b.roundNumber;
      })
      .slice(0, 4);
  }, [
    activeGame,
    scheduledTimeSlots,
    getScheduleForGame,
    getMatchResultsForGame,
    getMatchMetaForGame,
  ]);

  const featuredTeams = useMemo(() => {
    const picks = [];
    ['mlbb', 'valorant'].forEach((game) => {
      const gameTeams = allTeams.filter((team) => (team.game || 'mlbb') === game);
      const standings = getStandingsForGame(game) || [];
      standings.slice(0, 2).forEach((row, index) => {
        const team = gameTeams.find((item) => item.id === row.teamId);
        if (!team) return;
        picks.push({ team, game, rank: index + 1, wins: row.wins, losses: row.losses, points: row.points });
      });
    });
    if (picks.length < 4) {
      allTeams.forEach((team) => {
        if (picks.length >= 4 || picks.some((pick) => pick.team.id === team.id)) return;
        picks.push({
          team,
          game: team.game || 'mlbb',
          rank: null,
          wins: null,
          losses: null,
          points: null,
        });
      });
    }
    return picks.slice(0, 4);
  }, [allTeams, getStandingsForGame]);

  const latestNews = announcements.slice(0, 3);

  const showCountdown = Boolean(featured?.startTime && new Date(featured.startTime).getTime() > Date.now());
  const dateParts = formatMatchDate(featured?.startTime || tournamentStartTime);

  return (
    <div ref={pageRef} className="landing-page bg-[#02040d] text-slate-100">
      {/* 1. HERO — layered championship composition */}
      <section className="hero-full relative flex min-h-[96vh] scroll-mt-24 items-center justify-center overflow-hidden border-b border-[rgba(148,163,184,0.14)]">
        <div className="hero-photo absolute inset-0" aria-hidden="true" />
        <div className="hero-atmosphere absolute inset-0" aria-hidden="true" />
        <div className="hero-diagonals absolute inset-0" aria-hidden="true" />
        <div className="hero-grid-drift wm-grid-overlay absolute inset-0 opacity-[0.16]" aria-hidden="true" />
        <div className="hero-beam left-[12%] hidden sm:block" aria-hidden="true" />
        <div className="hero-beam right-[14%] hidden sm:block" style={{ animationDelay: '-6s' }} aria-hidden="true" />
        <div className="hero-orb left-[8%] top-[18%] h-64 w-64 bg-[rgba(30,99,255,0.16)]" aria-hidden="true" />
        <div className="hero-orb bottom-[10%] right-[6%] h-72 w-72 bg-[rgba(77,163,255,0.1)]" style={{ animationDelay: '-7s' }} aria-hidden="true" />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 90% 60% at 50% 110%, rgba(0,0,0,0.7), transparent 60%)' }} aria-hidden="true" />
        {/* HUD corners */}
        <span className="hud-corner left-4 top-24 border-l border-t md:left-8" aria-hidden="true" />
        <span className="hud-corner right-4 top-24 border-r border-t md:right-8" aria-hidden="true" />
        <span className="hud-corner bottom-8 left-4 border-b border-l md:left-8" aria-hidden="true" />
        <span className="hud-corner bottom-8 right-4 border-b border-r md:right-8" aria-hidden="true" />
        <span className="absolute left-1/2 top-24 hidden -translate-x-1/2 items-center gap-3 font-display text-[9px] tracking-[0.4em] text-slate-500 md:flex" aria-hidden="true">
          <span className="h-px w-10 bg-[rgba(30,99,255,0.5)]" /> UC-BANILAD · SEASON 2026 <span className="h-px w-10 bg-[rgba(30,99,255,0.5)]" />
        </span>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-28 pt-20 text-center sm:px-6 sm:py-20">
          <p data-scroll-reveal className="esports-eyebrow mb-5">
            University of Cebu – Banilad
          </p>
          <div data-scroll-reveal className="mb-7 flex justify-center">
            <span className="relative inline-block">
              <img
                src="/images/logo/logo-optimized.png"
                alt="Webmasters Esports Banilad crest"
                className="block h-28 w-auto object-contain md:h-36 wm-crest-glow"
              />
              <span className="absolute -inset-4 -z-10 rounded-full bg-[rgba(30,99,255,0.14)] blur-3xl" aria-hidden="true" />
            </span>
          </div>
          <h1 data-scroll-reveal className="mx-auto w-full max-w-full whitespace-nowrap text-center font-display text-[clamp(1.75rem,10.5vw,4rem)] font-black leading-[0.88] tracking-tight sm:whitespace-nowrap sm:text-7xl md:text-8xl lg:text-[7.5rem]">
            <span className="wm-hero-title">WEBMASTERS</span>
          </h1>
          <p data-scroll-reveal className="hero-sub mt-3 font-display text-base font-extrabold tracking-[0.32em] text-[#e0e6ed] sm:text-2xl md:text-3xl">
            ESPORTS BANILAD
          </p>
          <p data-scroll-reveal className="mt-5 font-display text-[11px] tracking-[0.42em] text-[#9ec1ff] sm:text-xs">
            COMPETE. CONQUER. REPRESENT.
          </p>
          <p data-scroll-reveal className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            Official esports organization of
            <span className="block text-slate-300">the University of Cebu – Banilad.</span>
          </p>
          <div data-scroll-reveal className="cta-stack mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/teams"
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-7 py-3.5 text-white shadow-[0_10px_36px_-10px_rgba(30,99,255,0.7)] hover:bg-[#1d4ed8]"
            >
              <Users className="h-4 w-4" /> EXPLORE TEAMS
            </Link>
            <Link
              href="/teams"
              className="esports-btn inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-7 py-3.5 text-white backdrop-blur hover:border-[#1e63ff]"
            >
              EXPLORE TEAMS <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/standings"
              className="esports-btn inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-7 py-3.5 text-white backdrop-blur hover:border-[#1e63ff]"
            >
              <Gamepad2 className="h-4 w-4 text-[#7fb3ff]" /> MATCH CENTER
            </Link>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2" aria-hidden="true">
          <span className="font-display text-[9px] tracking-[0.36em] text-slate-500">SCROLL</span>
          <span className="scroll-cue-line" />
        </div>
      </section>

      {/* 3. TOURNAMENT 2026 feature strip */}
      <section className="relative overflow-hidden border-b border-[rgba(148,163,184,0.14)] bg-[#040918]">
        <div className="wm-grid-overlay absolute inset-0 opacity-10" aria-hidden="true" />
        <div className="absolute -left-10 top-0 h-full w-40 -skew-x-12 bg-[rgba(30,99,255,0.1)]" aria-hidden="true" />
        <div className="absolute -right-16 top-0 h-full w-64 -skew-x-12 bg-[rgba(30,99,255,0.06)]" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div data-scroll-reveal>
            <p className="font-display text-[10px] font-bold tracking-[0.34em] text-[#7fb3ff]">FEATURED EVENT</p>
            <h2 className="mt-2 font-display text-2xl font-black tracking-wide text-white sm:text-3xl md:text-4xl">
              WEBMASTERS <span className="text-[#1e63ff]">INTRAMURALS</span> 2026
            </h2>
            <p className="mt-2 font-body-wm text-sm tracking-[0.14em] text-slate-400">COMPETITIVE ESPORTS · UNIVERSITY OF CEBU – BANILAD</p>
          </div>
          <div data-scroll-reveal className="flex items-center gap-3">
            <span className="strip-diagonals bg-[rgba(0,229,255,0.1)] px-5 py-3 font-display text-sm font-black tracking-[0.2em] text-[#00e5ff]">
              MLBB
            </span>
            <span className="font-display text-xs text-slate-600">×</span>
            <span className="strip-diagonals bg-[rgba(255,70,85,0.1)] px-5 py-3 font-display text-sm font-black tracking-[0.2em] text-[#ff7080]">
              VALORANT
            </span>
          </div>
        </div>
      </section>

      {/* 4. FEATURED FIXTURE */}
      <section id="featured-match" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)]">
        <span className="giant-word absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[22vw] md:text-[11rem]" aria-hidden="true">
          COMPETE.
        </span>
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <p data-scroll-reveal className="esports-eyebrow">Spotlight</p>
          <h2 data-scroll-reveal className="esports-h2 mt-2 text-2xl sm:text-3xl">
            FEATURED FIXTURE
          </h2>
          <div data-scroll-reveal className="mt-8">
            {featured && featured.teamA && featured.teamB ? (
              <div className="esports-card relative overflow-hidden">
                <div className="absolute inset-y-0 left-0 w-1 bg-[#1e63ff]" aria-hidden="true" />
                <div className="wm-grid-overlay absolute inset-0 opacity-[0.07]" aria-hidden="true" />
                <div className="relative grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto_1fr_auto]">
                  <div className="flex items-center gap-4">
                    {featured.teamA.logo ? (
                      <img src={featured.teamA.logo} alt="" className="h-14 w-14 shrink-0 rounded-md border border-white/10 object-cover" />
                    ) : (
                      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04] font-display text-sm font-black text-white">
                        {(featured.teamA.tag || 'A').slice(0, 3)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-display text-[9px] tracking-[0.28em] text-[#7fb3ff]">{gameShort(featured.game)} · {featured.match.group ? `GROUP ${featured.match.group}` : `ROUND ${featured.roundNumber}`}</p>
                      <p className="mt-1 truncate font-display text-lg font-black text-white">{featured.teamA.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-4 lg:flex-col lg:gap-2">
                    <div className="text-center">
                      <p className="font-display text-3xl font-black tracking-[0.12em] text-white">VS</p>
                      {(dateParts || featured.roundNumber) && (
                        <p className="mt-1 whitespace-nowrap text-[11px] font-bold tracking-[0.18em] text-slate-400">
                          {dateParts ? `${dateParts.day} · ${dateParts.time}` : `ROUND ${featured.roundNumber}`}
                        </p>
                      )}
                    </div>
                    {showCountdown && (
                      <div className="hidden lg:block">
                        <Countdown target={featured.startTime} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4 lg:flex-row-reverse lg:text-right">
                    {featured.teamB.logo ? (
                      <img src={featured.teamB.logo} alt="" className="h-14 w-14 shrink-0 rounded-md border border-white/10 object-cover" />
                    ) : (
                      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04] font-display text-sm font-black text-white">
                        {(featured.teamB.tag || 'B').slice(0, 3)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[9px] tracking-[0.28em] text-slate-500 lg:text-right">AWAY</p>
                      <p className="mt-1 truncate font-display text-lg font-black text-white">{featured.teamB.name}</p>
                    </div>
                  </div>
                  <Link
                    href="/standings"
                    className="esports-btn inline-flex items-center justify-center gap-2 bg-[#1e63ff] px-5 py-3 text-white hover:bg-[#1d4ed8] lg:w-auto"
                  >
                    MATCH DETAILS <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
                {showCountdown && (
                  <div className="relative border-t border-white/5 px-6 py-4 lg:hidden">
                    <Countdown target={featured.startTime} />
                  </div>
                )}
              </div>
            ) : (
              <div className="esports-card relative overflow-hidden">
                <div className="absolute inset-y-0 left-0 w-1 bg-[#1e63ff]" aria-hidden="true" />
                <div className="relative flex flex-col items-center gap-3 px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
                  <div>
                    <p className="esports-eyebrow">Match Center</p>
                    <h3 className="esports-h2 mt-2 text-base tracking-[0.12em]">NO FIXTURES PUBLISHED YET</h3>
                    <p className="mt-1 max-w-md text-sm text-slate-400">Official match schedules will appear here once available.</p>
                  </div>
                  <Link
                    href="/standings"
                    className="esports-btn inline-flex shrink-0 items-center gap-2 border border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.1)] px-5 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
                  >
                    VIEW MATCH CENTER <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4b. UPCOMING MATCHES — live fixtures across both titles */}
      <section id="upcoming" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)] bg-[#040918]">
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div data-scroll-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="esports-eyebrow">Fixtures</p>
              <h2 className="esports-h2 mt-2 text-2xl sm:text-3xl">UPCOMING MATCHES</h2>
              <p className="mt-2 max-w-lg text-sm text-slate-400">
                Every scheduled fixture from the live tournament schedule. Results are only marked
                final after organizer verification.
              </p>
            </div>
            <Link
              href="/standings"
              className="esports-btn inline-flex items-center gap-2 border border-white/15 px-4 py-2.5 text-slate-200 hover:border-[#1e63ff] hover:text-white"
            >
              MATCH CENTER <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {upcomingMatches.length ? (
            <div data-scroll-reveal className="mt-8 grid gap-4 md:grid-cols-2">
              {upcomingMatches.map((match) => {
                const when = formatMatchDateTime(match.scheduledAt, { withYear: true });
                return (
                  <article key={`${match.game}-${match.id}`} className="esports-card p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">
                        <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-1 text-[#8ed8ff]">
                          {gameShort(match.game)}
                        </span>
                        <span>{match.stage || `Round ${match.roundNumber}`}</span>
                        {match.bestOf && <span>· {match.bestOf}</span>}
                      </div>
                      <StatusBadge status={match.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {match.teamA?.logo ? (
                          <img src={match.teamA.logo} alt="" className="h-9 w-9 shrink-0 rounded-md border border-white/10 object-cover" />
                        ) : (
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04] font-display text-[10px] font-black text-white">
                            {match.teamA?.tag?.slice(0, 2) || 'TBD'}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-white">{match.teamA?.name || 'TBD'}</span>
                          <span className="block text-[9px] uppercase tracking-wider text-slate-500">#{match.teamA?.tag || '---'}</span>
                        </span>
                      </div>
                      <span className="font-display text-xs font-black tracking-[0.2em] text-slate-600">VS</span>
                      <div className="flex min-w-0 items-center justify-end gap-2.5 text-right">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-bold text-white">{match.teamB?.name || 'TBD'}</span>
                          <span className="block text-[9px] uppercase tracking-wider text-slate-500">#{match.teamB?.tag || '---'}</span>
                        </span>
                        {match.teamB?.logo ? (
                          <img src={match.teamB.logo} alt="" className="h-9 w-9 shrink-0 rounded-md border border-white/10 object-cover" />
                        ) : (
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04] font-display text-[10px] font-black text-white">
                            {match.teamB?.tag?.slice(0, 2) || 'TBD'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-[#7fb3ff]" />
                        {when ? `${when.date} · ${when.time}` : `Round ${match.roundNumber}`}
                      </span>
                      <span>{match.venue || 'Venue TBD'}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div data-scroll-reveal className="esports-card mt-8 flex flex-col items-center gap-3 px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <p className="esports-eyebrow">Match Center</p>
                <h3 className="esports-h2 mt-2 text-base tracking-[0.12em]">NO UPCOMING FIXTURES</h3>
                <p className="mt-1 max-w-md text-sm text-slate-400">
                  Fixtures appear here as soon as organizers publish the schedule.
                </p>
              </div>
              <Link
                href="/intramurals/schedule"
                className="esports-btn inline-flex shrink-0 items-center gap-2 border border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.1)] px-5 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
              >
                VIEW SCHEDULE <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5. OUR GAMES — large feature tiles */}
      <section id="games" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)] bg-[#040918]">
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <p data-scroll-reveal className="esports-eyebrow">Titles</p>
          <h2 data-scroll-reveal className="esports-h2 mt-2 text-2xl sm:text-4xl">
            OUR GAMES
          </h2>
          <p data-scroll-reveal className="mt-2 max-w-lg text-sm text-slate-400">
            Two disciplines. One stage. Every match feeds the same Match Center.
          </p>
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <article data-scroll-reveal className="game-panel game-panel-mlbb group border border-[rgba(0,229,255,0.18)]">
              <div className="game-texture" aria-hidden="true" />
              <span className="game-giant" aria-hidden="true">ML</span>
              <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#00e5ff] to-transparent opacity-70" aria-hidden="true" />
              <div className="relative p-7 sm:p-9">
                <p className="font-display text-[10px] font-bold tracking-[0.34em] text-[#00e5ff]">FEATURED TITLE · 5V5</p>
                <h3 className="mt-3 font-display text-4xl font-black leading-none text-white sm:text-5xl">MLBB</h3>
                <p className="mt-2 font-display text-xs tracking-[0.3em] text-slate-300">MOBILE LEGENDS: BANG BANG</p>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">Fast rotations, objective control and explosive teamfights on the campus stage.</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Link href="/standings" className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]">
                    VIEW MATCHES <ChevronRight className="h-4 w-4" />
                  </Link>
                  <Link href="/teams" className="esports-btn inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-slate-200 hover:border-[#00e5ff] hover:text-white">
                    TEAMS
                  </Link>
                </div>
              </div>
            </article>
            <article data-scroll-reveal className="game-panel game-panel-valorant group border border-[rgba(255,70,85,0.2)]">
              <div className="game-texture" aria-hidden="true" />
              <span className="game-giant" aria-hidden="true">VAL</span>
              <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#ff4655] to-transparent opacity-70" aria-hidden="true" />
              <div className="relative p-7 sm:p-9">
                <p className="font-display text-[10px] font-bold tracking-[0.34em] text-[#ff7080]">FEATURED TITLE · TACTICAL 5V5</p>
                <h3 className="mt-3 font-display text-4xl font-black leading-none text-white sm:text-5xl">VALORANT</h3>
                <p className="mt-2 font-display text-xs tracking-[0.3em] text-slate-300">PRECISION · UTILITY · CLUTCH</p>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">Disciplined executes, sharp utility usage and ice-cold retakes.</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Link href="/standings" className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]">
                    VIEW MATCHES <ChevronRight className="h-4 w-4" />
                  </Link>
                  <Link href="/teams" className="esports-btn inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-slate-200 hover:border-[#ff4655] hover:text-white">
                    TEAMS
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 5b. FEATURED TEAMS — top squads from live standings */}
      <section id="featured-teams" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)]">
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div data-scroll-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="esports-eyebrow">Squads to watch</p>
              <h2 className="esports-h2 mt-2 text-2xl sm:text-3xl">FEATURED TEAMS</h2>
              <p className="mt-2 max-w-lg text-sm text-slate-400">
                The top-ranked programs from the live standings, with every roster verified by
                organizers.
              </p>
            </div>
            <Link
              href="/teams"
              className="esports-btn inline-flex items-center gap-2 border border-white/15 px-4 py-2.5 text-slate-200 hover:border-[#1e63ff] hover:text-white"
            >
              EXPLORE ALL TEAMS <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {featuredTeams.length ? (
            <div data-scroll-reveal className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredTeams.map((pick) => {
                const team = pick.team;
                const activeRoster = (team.players || []).filter((player) => player.active !== false);
                return (
                  <Link
                    key={team.id}
                    href={`/team/${team.id}`}
                    className="esports-card group relative flex flex-col overflow-hidden p-5 transition hover:border-[rgba(30,99,255,0.5)]"
                  >
                    <div className="absolute inset-x-0 top-0 h-0.5 bg-[#1e63ff]" aria-hidden="true" />
                    <div className="flex items-start justify-between gap-2">
                      {team.logo ? (
                        <img
                          src={team.logo}
                          alt=""
                          className="h-14 w-14 rounded-lg border border-white/10 bg-[#0b1220] object-cover"
                        />
                      ) : (
                        <span className="grid h-14 w-14 place-items-center rounded-lg border border-white/10 bg-[#0b1220] font-display text-xs font-black text-[#8ed8ff]">
                          {team.tag?.slice(0, 3) || 'TM'}
                        </span>
                      )}
                      <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-1 font-display text-[9px] font-bold uppercase tracking-[0.16em] text-[#8ed8ff]">
                        {gameShort(pick.game)}
                      </span>
                    </div>
                    <h3 className="mt-4 truncate font-display text-base font-black text-white">{team.name}</h3>
                    <p className="mt-0.5 truncate text-[10px] uppercase tracking-wider text-slate-500">
                      #{team.tag} · {team.department || 'UC Banilad'}
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3 text-center">
                      <span>
                        <span className="block font-mono text-sm font-black text-white">
                          {pick.wins ?? '—'}
                        </span>
                        <span className="block text-[8px] font-bold uppercase tracking-wider text-slate-500">Wins</span>
                      </span>
                      <span>
                        <span className="block font-mono text-sm font-black text-white">
                          {pick.points ?? '—'}
                        </span>
                        <span className="block text-[8px] font-bold uppercase tracking-wider text-slate-500">Points</span>
                      </span>
                      <span>
                        <span className="block font-mono text-sm font-black text-white">
                          {activeRoster.length}
                        </span>
                        <span className="block text-[8px] font-bold uppercase tracking-wider text-slate-500">Roster</span>
                      </span>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] transition group-hover:text-white">
                      View team <ChevronRight className="h-3 w-3" />
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div data-scroll-reveal className="esports-card mt-8 flex flex-col items-center gap-3 px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <p className="esports-eyebrow">Rosters</p>
                <h3 className="esports-h2 mt-2 text-base tracking-[0.12em]">TEAMS ARE BEING VERIFIED</h3>
                <p className="mt-1 max-w-md text-sm text-slate-400">
                  Approved squads will be featured here as soon as registrations are finalized.
                </p>
              </div>
              <Link
                href="/teams"
                className="esports-btn inline-flex shrink-0 items-center gap-2 border border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.1)] px-5 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
              >
                VIEW TEAMS <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. TOURNAMENT CENTER — compact */}
      <section id="hub" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)]">
        <span className="giant-word absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[20vw] md:text-[10rem]" aria-hidden="true">
          ARENA
        </span>
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <p data-scroll-reveal className="esports-eyebrow text-center">Navigation</p>
          <h2 data-scroll-reveal className="esports-h2 mt-2 text-center text-2xl sm:text-3xl">
            TOURNAMENT CENTER
          </h2>
          <p data-scroll-reveal className="mt-2 text-center font-display text-[10px] tracking-[0.34em] text-slate-500">
            FOLLOW THE COMPETITION
          </p>
          <div className="mt-8 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { to: '/intramurals/schedule', label: 'MATCHES', desc: 'Upcoming and completed games.', icon: Swords },
              { to: '/intramurals/standings', label: 'STANDINGS', desc: 'Track team rankings.', icon: Trophy },
              { to: '/intramurals/bracket', label: 'BRACKET', desc: 'Follow the playoff journey.', icon: Gamepad2 },
              { to: '/teams', label: 'TEAMS', desc: 'Explore competing squads.', icon: Users },
              { to: '/sponsors', label: 'SPONSORS', desc: 'Meet our official partners.', icon: Handshake },
            ].map((item) => (
              <Link key={item.label} href={item.to} data-scroll-reveal className="esports-card group p-4">
                <item.icon className="h-5 w-5 text-[#7fb3ff] transition group-hover:scale-110" />
                <p className="mt-3 font-display text-xs font-black tracking-[0.16em] text-white">{item.label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. ROAD TO CHAMPIONSHIP */}
      <section className="relative overflow-hidden border-b border-[rgba(148,163,184,0.14)] bg-[#040918]">
        <div className="wm-grid-overlay absolute inset-0 opacity-[0.07]" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <p data-scroll-reveal className="esports-eyebrow">Format</p>
          <h2 data-scroll-reveal className="esports-h2 mt-2 text-2xl sm:text-3xl">
            THE ROAD TO CHAMPIONSHIP
          </h2>
          <div data-scroll-reveal className="road-line relative mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
            {ROAD.map((s) => (
              <div key={s.n} className="relative pl-12 md:pl-0 md:pt-12">
                <span className="absolute left-0 top-0 grid h-11 w-11 place-items-center rounded-md border border-[rgba(30,99,255,0.4)] bg-[rgba(30,99,255,0.08)] font-display text-xs font-black text-white md:left-0 md:top-0">
                  {s.n}
                </span>
                <p className="font-display text-sm font-black tracking-[0.14em] text-white">{s.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8+9. CONQUER break + WHY WEBMASTERS */}
      <section id="about" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)]">
        <span className="giant-word absolute -bottom-6 left-0 whitespace-nowrap text-[24vw] md:text-[12rem]" aria-hidden="true">
          CONQUER.
        </span>
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <p data-scroll-reveal className="esports-eyebrow">Organization</p>
          <h2 data-scroll-reveal className="esports-h2 mt-2 max-w-xl text-2xl sm:text-3xl">
            BUILT FOR CAMPUS COMPETITION
          </h2>
          <p data-scroll-reveal className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
            WEBMASTERS Esports Banilad brings students together through competitive gaming, teamwork, school spirit, and esports.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PILLARS.map((p) => (
              <article key={p.title} data-scroll-reveal className="esports-card relative overflow-hidden p-6">
                <div className="absolute inset-x-0 top-0 h-0.5 bg-[#1e63ff]" aria-hidden="true" />
                <p.icon className="h-6 w-6 text-[#7fb3ff]" />
                <h3 className="mt-4 font-display text-base font-black tracking-[0.16em] text-white">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 9b. LATEST NEWS — live announcements feed */}
      <section id="news" className="relative scroll-mt-24 overflow-hidden border-b border-[rgba(148,163,184,0.14)] bg-[#040918]">
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div data-scroll-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="esports-eyebrow">Newsroom</p>
              <h2 className="esports-h2 mt-2 text-2xl sm:text-3xl">LATEST NEWS</h2>
              <p className="mt-2 max-w-lg text-sm text-slate-400">
                Official announcements, schedule updates and stories from the intramurals.
              </p>
            </div>
            <Link
              href="/news"
              className="esports-btn inline-flex items-center gap-2 border border-white/15 px-4 py-2.5 text-slate-200 hover:border-[#1e63ff] hover:text-white"
            >
              ALL NEWS <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {latestNews.length ? (
            <div data-scroll-reveal className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {latestNews.map((announcement) => (
                <AnnouncementCard key={announcement.id} announcement={announcement} />
              ))}
            </div>
          ) : (
            <div data-scroll-reveal className="esports-card mt-8 flex flex-col items-center gap-3 px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
              <div className="flex items-start gap-3 text-left">
                <Newspaper className="mt-1 h-5 w-5 shrink-0 text-[#7fb3ff]" />
                <div>
                  <p className="esports-eyebrow">Newsroom</p>
                  <h3 className="esports-h2 mt-2 text-base tracking-[0.12em]">NO ANNOUNCEMENTS YET</h3>
                  <p className="mt-1 max-w-md text-sm text-slate-400">
                    Official updates will appear here once organizers publish them.
                  </p>
                </div>
              </div>
              <Link
                href="/news"
                className="esports-btn inline-flex shrink-0 items-center gap-2 border border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.1)] px-5 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
              >
                <Megaphone className="h-4 w-4" /> VISIT NEWS
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 10. HALL OF CHAMPIONS placeholder banner */}
      <section className="relative overflow-hidden border-b border-[rgba(148,163,184,0.14)] bg-[#040918]">
        <div className="hero-atmosphere absolute inset-0" aria-hidden="true" />
        <span className="giant-word absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[18vw] md:text-[10rem]" aria-hidden="true">
          REPRESENT.
        </span>
        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <Crown data-scroll-reveal className="mx-auto h-8 w-8 text-[#7fb3ff]" />
          <p data-scroll-reveal className="esports-eyebrow mt-4">Legacy</p>
          <h2 data-scroll-reveal className="esports-h2 mt-2 text-2xl sm:text-4xl">
            HALL OF CHAMPIONS
          </h2>
          <p data-scroll-reveal className="mt-3 font-display text-xs tracking-[0.3em] text-slate-300">
            LEGENDS WILL BE MADE HERE.
          </p>
          <p data-scroll-reveal className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Championship history will appear here.
          </p>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-b border-[rgba(148,163,184,0.14)]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-[0.7fr_1.3fr] lg:px-8">
          <div data-scroll-reveal>
            <p className="esports-eyebrow">Need to know</p>
            <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">FAQ</h2>
            <Link
              href="/faq"
              className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] hover:text-white"
            >
              All questions &amp; answers <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div data-scroll-reveal className="esports-card divide-y divide-white/5 px-5">
            {FAQ_ITEMS.map((item) => (
              <details key={item.question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-200 marker:hidden">
                  {item.question}
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#7fb3ff] transition group-open:rotate-180" />
                </summary>
                <p className="max-w-2xl pt-3 text-xs leading-relaxed text-slate-400">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-24">
        <div data-scroll-reveal className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <p className="esports-eyebrow">Contact</p>
            <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">ENTER THE ARENA</h2>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
              <CalendarDays className="h-3.5 w-3.5" /> Follow official channels for fixtures and results.
            </p>
          </div>
          <SocialLinks className="flex-wrap" />
        </div>
      </section>

      {/* 11. FOOTER */}
      <footer className="relative overflow-hidden border-t border-[rgba(148,163,184,0.14)] bg-[#02040d]">
        <span className="giant-word absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap text-[26vw] md:text-[13rem]" aria-hidden="true">
          WEBMASTERS
        </span>
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr] lg:px-8">
          <div>
            <p className="font-display text-base font-black tracking-[0.18em] text-white">WEBMASTERS</p>
            <p className="font-display text-[11px] font-bold tracking-[0.3em] text-[#7fb3ff]">ESPORTS BANILAD</p>
            <p className="mt-3 font-display text-[10px] tracking-[0.24em] text-slate-400">COMPETE. CONQUER. REPRESENT.</p>
            <p className="mt-3 text-xs text-slate-500">University of Cebu – Banilad</p>
            <p className="mt-1 text-[11px] text-slate-600">© 2026 WEBMASTERS ESPORTS BANILAD</p>
          </div>
          <nav className="flex flex-wrap items-start gap-x-5 gap-y-2 text-xs font-semibold text-slate-400" aria-label="Footer navigation">
            <Link href="/" className="hover:text-white">HOME</Link>
            <Link href="/standings" className="hover:text-white">MATCHES</Link>
            <Link href="/teams" className="hover:text-white">TEAMS</Link>
            <Link href="/intramurals" className="hover:text-white">INTRAMURALS</Link>
            <Link href="/courses" className="hover:text-white">COURSES</Link>
            <Link href="/sponsors" className="hover:text-white">SPONSORS</Link>
            <Link href="/news" className="hover:text-white">NEWS</Link>
            <Link href="/rules" className="hover:text-white">RULES</Link>
            <Link href="/about" className="hover:text-white">ABOUT</Link>
            <Link href="/faq" className="hover:text-white">FAQ</Link>
            <Link href="/contact" className="hover:text-white">CONTACT</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
