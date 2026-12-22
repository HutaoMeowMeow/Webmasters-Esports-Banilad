'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ChevronRight,
  Gamepad2,
  Search,
  Shield,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { gameShort } from '../modules/games';
import EmptyState from './ui/EmptyState';

const TEAM_GAMES = [
  { id: 'all', label: 'All games', Icon: Users },
  { id: 'mlbb', label: gameShort('mlbb'), Icon: Gamepad2 },
  { id: 'valorant', label: gameShort('valorant'), Icon: Gamepad2 },
];

const PlayerAvatar = ({ player, className = 'h-9 w-9' }) =>
  player.photo ? (
    <img
      src={player.photo}
      alt=""
      className={`${className} shrink-0 rounded-full border border-[#39414c] object-cover`}
    />
  ) : (
    <span
      className={`${className} grid shrink-0 place-items-center rounded-full border border-[#39414c] bg-[#171b21] text-[10px] font-bold text-slate-300`}
      aria-hidden="true"
    >
      {player.name?.slice(0, 2).toUpperCase() || 'PL'}
    </span>
  );

const TeamCard = ({ team, query }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const activePlayers = (team.players || []).filter((player) => player.active !== false);
  const term = query.trim().toLowerCase();
  const matchesSearch =
    !term ||
    team.name.toLowerCase().includes(term) ||
    activePlayers.some(
      (player) =>
        player.name.toLowerCase().includes(term) ||
        (player.ign || '').toLowerCase().includes(term)
    );

  if (!matchesSearch) return null;

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-xl border border-[#252a31] bg-[#101317]/90 transition duration-300 hover:-translate-y-1 hover:border-[#5d9bd0] hover:shadow-[0_18px_45px_rgba(0,0,0,0.35)]"
      data-team={team.id}
      style={{ '--team-accent': team.color || '#5d9bd0' }}
    >
      <header className="flex items-start gap-3 border-b border-white/10 bg-black/20 p-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#343a43] bg-[#0b1220]">
          {team.logo && !imageFailed ? (
            <img
              src={team.logo}
              alt={`${team.name} logo`}
              className="h-full w-full object-contain p-1.5"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className="font-display text-sm font-black text-[#8ed8ff]">
              {team.tag?.slice(0, 3) || 'TE'}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-[rgba(77,205,255,0.25)] bg-[rgba(77,205,255,0.08)] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#8ed8ff]">
              {gameShort(team.game)}
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-400">
              Group {team.group || 'A'}
            </span>
          </div>
          <h2 className="mt-1.5 truncate font-display text-base font-black tracking-tight text-white">
            {team.name}
          </h2>
          <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500">
            #{team.tag || 'TEAM'} · {activePlayers.length} {activePlayers.length === 1 ? 'member' : 'members'}
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 pt-3">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">Roster</p>
          <Link
            href={`/team/${team.id}`}
            className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[#8ed8ff] transition hover:text-white"
          >
            Team profile <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        <ul className="mt-1.5 space-y-1 overflow-y-auto px-2 pb-2" aria-label={`${team.name} members`}>
          {activePlayers.length ? (
            activePlayers.map((player) => (
              <li key={player.id}>
                <Link
                  href={`/player/${player.id}`}
                  className="flex items-center gap-2.5 rounded-md px-1.5 py-1.5 transition hover:bg-white/[0.05]"
                >
                  <PlayerAvatar player={player} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold text-slate-200">
                      {player.name}
                    </span>
                    <span className="block truncate text-[9px] text-slate-500">
                      {player.ign ? `${player.ign} · ` : ''}
                      {player.role === 'Sub'
                        ? `Sub · ${player.customRole || 'Substitute'}`
                        : player.role || 'Role not set'}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                </Link>
              </li>
            ))
          ) : (
            <li className="px-1.5 py-3 text-center text-[10px] text-slate-500">
              No roster members listed yet.
            </li>
          )}
        </ul>
        {activePlayers.length > 4 && (
          <p className="border-t border-white/[0.06] px-4 py-1.5 text-[9px] text-slate-600">
            Showing the full roster — scroll within the team card.
          </p>
        )}
      </div>
    </article>
  );
};

export default function TeamsPage() {
  const { allTeams } = useTournament();
  const [query, setQuery] = useState('');
  const [selectedGame, setSelectedGame] = useState('all');

  const teams = useMemo(() => {
    return [...allTeams]
      .sort((a, b) => {
        const gameOrder = (team) => (team.game === 'valorant' ? 1 : 0);
        if (gameOrder(a) !== gameOrder(b)) return gameOrder(a) - gameOrder(b);
        return a.name.localeCompare(b.name);
      })
      .map((team) => ({ ...team, players: team.players || [] }));
  }, [allTeams]);

  const filteredTeams = teams.filter((team) => {
    if (selectedGame !== 'all' && (team.game || 'mlbb') !== selectedGame) return false;
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      team.name.toLowerCase().includes(term) ||
      (team.tag || '').toLowerCase().includes(term) ||
      (team.players || []).some(
        (player) =>
          player.name.toLowerCase().includes(term) || (player.ign || '').toLowerCase().includes(term)
      )
    );
  });

  const totalPlayers = teams.reduce(
    (sum, team) => sum + (team.players || []).filter((player) => player.active !== false).length,
    0
  );

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <header className="relative overflow-hidden border-b border-[rgba(77,205,255,0.22)] bg-[#050814]">
        <div className="wm-grid-overlay absolute inset-0 opacity-25" aria-hidden="true" />
        <div className="wm-glow-radial absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[color:var(--wm-cyan)]">
            Active Rosters · UC Banilad Intramurals
          </p>
          <h1 className="mt-2 font-display text-3xl font-black text-white sm:text-4xl">
            TEAMS
          </h1>
          <p className="mt-3 max-w-2xl font-body-wm text-sm leading-relaxed text-[color:var(--wm-body)]">
            Every department squad and the players inside it. Browse a team for its full roster,
            then open a player profile for their details.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-300">
              {teams.length} teams
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-300">
              {totalPlayers} players
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-0 basis-full sm:basis-auto sm:flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search teams or players"
              aria-label="Search teams or players"
              className="w-full rounded-md border border-[#303640] bg-[#101317] py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-sky-500"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter teams by game">
            {TEAM_GAMES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedGame(id)}
                aria-pressed={selectedGame === id}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2.5 text-[10px] font-bold transition ${
                  selectedGame === id
                    ? 'border-[#36506a] bg-[#1a2732] text-sky-200'
                    : 'border-[#303640] bg-[#101317] text-slate-500 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-[9px] font-semibold uppercase tracking-widest text-[#72a9d6]">
          {filteredTeams.length} teams · {filteredTeams.reduce((sum, team) => sum + (team.players || []).filter((player) => player.active !== false).length, 0)} players
        </p>

        {filteredTeams.length ? (
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredTeams.map((team) => (
              <TeamCard key={team.id} team={team} query={query} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            heading="NO TEAMS MATCH THIS FILTER"
            description="Try a different game filter or a broader search term."
            actionTo="/standings"
            actionLabel="OPEN MATCH CENTER"
          />
        )}

        <section className="mt-10" aria-labelledby="player-notes-title">
          <h2
            id="player-notes-title"
            className="font-display text-xs font-black uppercase tracking-[0.2em] text-white"
          >
            ABOUT THIS VIEW
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="esports-card flex items-start gap-3 p-4">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-[#7fb3ff]" />
              <div className="text-[11px] leading-relaxed text-slate-400">
                <p className="font-bold text-white">Team-first layout</p>
                <p className="mt-1">
                  Each team is a card that lists its own members, so department affiliation is
                  never ambiguous.
                </p>
              </div>
            </div>
            <div className="esports-card flex items-start gap-3 p-4">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#7fb3ff]" />
              <div className="text-[11px] leading-relaxed text-slate-400">
                <p className="font-bold text-white">Live from the database</p>
                <p className="mt-1">
                  Teams and rosters come from the existing Supabase tournament data. Archived
                  players stay in the roster but are not counted.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function PlayerProfilePage() {
  const { playerId } = useParams();
  const { allTeams } = useTournament();
  const players = allTeams.flatMap((team) =>
    (team.players || []).map((player) => ({ ...player, team }))
  );
  const player = players.find((entry) => entry.id === playerId);

  if (!player) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={UserRound}
          heading="PLAYER NOT FOUND"
          description="This player may have been removed, archived or the link is incorrect."
          actionTo="/teams"
          actionLabel="BACK TO TEAMS"
        />
      </div>
    );
  }

  const active = player.active !== false;

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/teams"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All teams
        </Link>

        <section className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-[#252a31] bg-[#101317] p-5 sm:p-6">
          <PlayerAvatar player={player} className="h-20 w-20 text-lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-2xl font-black text-white">{player.name}</h1>
              {!active && (
                <span className="rounded border border-[#343a43] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  Archived
                </span>
              )}
            </div>
            <Link
              href={`/team/${player.team.id}`}
              className="mt-1 inline-flex items-center gap-1.5 text-xs text-sky-300 transition hover:text-sky-200"
            >
              <Shield className="h-3.5 w-3.5" /> {player.team.name} · {gameShort(player.team.game)}
            </Link>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {player.role === 'Sub' ? `Sub · ${player.customRole || 'Substitute'}` : player.role || 'Role not set'}
              {player.ign ? ` · IGN ${player.ign}` : ''}
            </p>
          </div>
        </section>

        <section className="mt-6" aria-labelledby="roster-context">
          <h2
            id="roster-context"
            className="font-display text-xs font-black uppercase tracking-[0.2em] text-white"
          >
            TEAM ROSTER
          </h2>
          <ul className="mt-3 divide-y divide-[#242830] rounded-xl border border-[#252a31] bg-[#101317]">
            {(player.team.players || [])
              .filter((member) => member.active !== false)
              .map((member) => (
                <li key={member.id}>
                  <Link
                    href={`/player/${member.id}`}
                    className={`flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.04] ${
                      member.id === player.id ? 'bg-[rgba(30,99,255,0.12)]' : ''
                    }`}
                  >
                    <PlayerAvatar player={member} className="h-9 w-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-200">
                        {member.name}
                        {member.id === player.id && (
                          <span className="ml-2 text-[9px] font-bold uppercase tracking-wider text-[#8ed8ff]">
                            You are viewing
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[10px] text-slate-500">
                        {member.role === 'Sub'
                          ? `Sub · ${member.customRole || 'Substitute'}`
                          : member.role || 'Role not set'}
                      </span>
                    </span>
                    {member.id === player.id && <Trophy className="h-4 w-4 text-[#8ed8ff]" />}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  );
}