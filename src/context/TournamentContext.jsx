'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, isSupabaseReady } from '../lib/supabase';
import { useSupabaseAuth } from './SupabaseAuthContext';
import { generateGroupStage } from '../modules/roundRobinGenerator';
import { scheduleTimeSlots } from '../modules/timeScheduler';
import { computeStandings } from '../modules/standingsEngine';
import { resolveSchedule } from '../modules/teamHelpers';
import { DEFAULT_GAME, emptyGameMap, isValidGame } from '../modules/games';
import { SAMPLE_TOURNAMENT, SAMPLE_TEAMS, SAMPLE_SCORING_CONFIG } from '../modules/sampleData';
import { tournamentService } from '../services/tournamentService';
import { describeCloudError, stableStringify } from '../services/accessService';

const TournamentContext = createContext();

const LOCAL_KEY = 'mlbbTournament';

const pickDefined = (value) =>
  Object.fromEntries(Object.entries(value || {}).filter(([, item]) => item !== undefined));

const readLocalState = () => {
  if (typeof window === 'undefined') return null;
  try {
    const serialized = localStorage.getItem(LOCAL_KEY);
    return serialized ? JSON.parse(serialized) : null;
  } catch (error) {
    console.warn('Could not read local tournament cache', error);
    return null;
  }
};

const writeLocalState = (state) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Could not save local tournament cache', error);
  }
};

const clearLocalState = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(LOCAL_KEY);
  } catch (error) {
    console.warn('Could not clear local tournament cache', error);
  }
};

const emptyScheduleMap = () => emptyGameMap(() => []);
const emptyResultMap = () => emptyGameMap(() => ({}));
const emptyMetaMap = () => emptyGameMap(() => ({}));

const buildScheduleFromTeams = (teams, gameId) => {
  const gameTeams = teams.filter((team) => (team.game || DEFAULT_GAME) === gameId);
  if (gameTeams.length < 2) return [];
  return generateGroupStage(gameTeams).map((round, roundIndex) =>
    round.map((match, matchIndex) => ({
      id: `${gameId}-${match.teamAId}-${match.teamBId}-${roundIndex}`,
      teamAId: match.teamAId,
      teamBId: match.teamBId,
      group: match.group || 'A',
      roundIndex,
      stage: `Group ${match.group || 'A'} · Round ${roundIndex + 1}`,
      status: 'upcoming',
      scheduledAt: null,
      venue: '',
      bestOf: 'BO1',
    }))
  );
};

const attachResultsToSchedules = (matches, results) => {
  const schedulesByGame = emptyScheduleMap();
  const resultsByGame = emptyResultMap();
  const metaByGame = emptyMetaMap();

  matches.forEach((match) => {
    schedulesByGame[match.game] = [...(schedulesByGame[match.game] || []), match];
    const result = results.get(match.id) || null;
    if (result) {
      resultsByGame[match.game] = { ...(resultsByGame[match.game] || {}), [match.id]: result };
    }
    metaByGame[match.game] = {
      ...(metaByGame[match.game] || {}),
      [match.id]: {
        status: match.status,
        scheduledAt: match.scheduledAt,
        venue: match.venue,
        stage: match.stage,
        bestOf: match.bestOf,
      },
    };
  });

  Object.keys(schedulesByGame).forEach((game) => {
    const rounds = [];
    (schedulesByGame[game] || []).forEach((match) => {
      const index = Number.isInteger(match.roundIndex) ? match.roundIndex : 0;
      if (!rounds[index]) rounds[index] = [];
      rounds[index].push(match);
    });
    schedulesByGame[game] = rounds;
  });

  return { schedulesByGame, resultsByGame, metaByGame };
};

const buildDemoState = () => {
  const mlbbTeams = SAMPLE_TEAMS.filter((team) => team.game === 'mlbb');
  const valTeams = SAMPLE_TEAMS.filter((team) => team.game === 'valorant');
  const mlbbSchedule = generateGroupStage(mlbbTeams);
  const valSchedule = generateGroupStage(valTeams);

  const matches = [];
  const results = new Map();

  const pushRound = (rounds, gameId) => {
    rounds.forEach((round, roundIndex) =>
      round.forEach((match) => {
        matches.push({
          id: `${gameId}-${match.teamAId}-${match.teamBId}-${roundIndex}`,
          game: gameId,
          teamAId: match.teamAId,
          teamBId: match.teamBId,
          group: match.group || 'A',
          roundIndex,
          stage: `Group ${match.group || 'A'} · Round ${roundIndex + 1}`,
          status: 'upcoming',
          scheduledAt: null,
          venue: '',
          bestOf: 'BO1',
        });
      })
    );
  };
  pushRound(mlbbSchedule, 'mlbb');
  pushRound(valSchedule, 'valorant');

  const demoResults = {
    mlbb: [
      { matchId: 'mlbb-ccs-cba-0', winnerTeamId: 'mlbb-ccs', teamAScore: 18, teamBScore: 6, notes: 'Dominant early push by CCS' },
      { matchId: 'mlbb-coe-cas-0', winnerTeamId: 'mlbb-coe', teamAScore: 12, teamBScore: 19, notes: 'Late teamfight turnaround' },
    ],
    valorant: [
      { matchId: 'valorant-ccs-coe-0', winnerTeamId: 'valorant-ccs', teamAScore: 13, teamBScore: 7, notes: 'Ascent map control by CCS' },
    ],
  };
  Object.values(demoResults).flat().forEach((result) => results.set(result.matchId, result));

  const { schedulesByGame, resultsByGame, metaByGame } = attachResultsToSchedules(matches, results);

  return {
    tournament: {
      id: 'demo',
      name: SAMPLE_TOURNAMENT.name,
      description: SAMPLE_TOURNAMENT.organizer,
      season: '2026',
      status: 'ongoing',
      startDate: SAMPLE_TOURNAMENT.date,
    },
    teams: SAMPLE_TEAMS.map((team) => ({ ...team, players: [] })),
    schedulesByGame,
    resultsByGame,
    metaByGame,
    activeGame: DEFAULT_GAME,
    scoringConfig: SAMPLE_SCORING_CONFIG,
    lossPoints: 0,
    tournamentStartTime: new Date('2026-10-15T09:00:00'),
    roundDurationMinutes: 25,
    breakDurationMinutes: 10,
    numberOfLobbies: 2,
  };
};

export const TournamentProvider = ({ children }) => {
  const { user } = useSupabaseAuth();
  const [tournament, setTournament] = useState(null);
  const [allTeams, setAllTeams] = useState([]);
  const [schedulesByGame, setSchedulesByGame] = useState(emptyScheduleMap);
  const [matchResultsByGame, setMatchResultsByGame] = useState(emptyResultMap);
  const [matchMetaByGame, setMatchMetaByGame] = useState(emptyMetaMap);
  const [activeGame, setActiveGameState] = useState(DEFAULT_GAME);
  const [scoringConfig, setScoringConfig] = useState([]);
  const [lossPoints, setLossPoints] = useState(0);
  const [tournamentStartTime, setTournamentStartTime] = useState(null);
  const [roundDurationMinutes, setRoundDurationMinutes] = useState(20);
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(5);
  const [numberOfLobbies, setNumberOfLobbies] = useState(1);
  const [hydrated, setHydrated] = useState(false);
  const [cloudReady, setCloudReady] = useState(!isSupabaseReady());
  const [cloudRecordExists, setCloudRecordExists] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(isSupabaseReady() ? 'loading' : 'local');
  const [cloudError, setCloudError] = useState('');
  const [cloudWritesBlocked, setCloudWritesBlocked] = useState(false);
  const remoteDataRef = useRef(null);
  const writesBlockedRef = useRef(false);
  const hydratedRef = useRef(false);
  const hasHydratedFromSupabase = useRef(false);

  const setWritesBlocked = useCallback((blocked) => {
    writesBlockedRef.current = blocked;
    setCloudWritesBlocked(blocked);
  }, []);

  const setActiveGame = useCallback((gameId) => {
    if (isValidGame(gameId)) setActiveGameState(gameId);
  }, []);

  const collectState = useCallback(() => ({
    tournament,
    teams: allTeams,
    schedulesByGame,
    resultsByGame: matchResultsByGame,
    matchMetaByGame,
    activeGame,
    scoringConfig,
    lossPoints,
    tournamentStartTime: tournamentStartTime ? tournamentStartTime.toISOString() : null,
    roundDurationMinutes,
    breakDurationMinutes,
    numberOfLobbies,
  }), [
    tournament, allTeams, schedulesByGame, matchResultsByGame, matchMetaByGame, activeGame,
    scoringConfig, lossPoints, tournamentStartTime, roundDurationMinutes, breakDurationMinutes, numberOfLobbies,
  ]);

  const applyState = useCallback((state) => {
    setTournament(state.tournament || null);
    setAllTeams(state.teams || []);
    setSchedulesByGame(state.schedulesByGame || emptyScheduleMap());
    setMatchResultsByGame(state.resultsByGame || state.matchResultsByGame || emptyResultMap());
    setMatchMetaByGame(state.matchMetaByGame || emptyMetaMap());
    setActiveGameState(isValidGame(state.activeGame) ? state.activeGame : DEFAULT_GAME);
    setScoringConfig(Array.isArray(state.scoringConfig) ? state.scoringConfig : []);
    setLossPoints(Number.isFinite(state.lossPoints) ? state.lossPoints : 0);
    setTournamentStartTime(state.tournamentStartTime ? new Date(state.tournamentStartTime) : null);
    setRoundDurationMinutes(Number.isFinite(state.roundDurationMinutes) ? state.roundDurationMinutes : 20);
    setBreakDurationMinutes(Number.isFinite(state.breakDurationMinutes) ? state.breakDurationMinutes : 5);
    setNumberOfLobbies(Number.isFinite(state.numberOfLobbies) ? state.numberOfLobbies : 1);
  }, []);

  const refreshFromDatabase = useCallback(async () => {
    if (!supabase) return false;
    const { data: tournamentRow, error: tournamentError } = await supabase
      .from('tournaments')
      .select('*')
      .order('start_date', { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();
    if (tournamentError) throw tournamentError;
    if (!tournamentRow) return false;

    const detail = await tournamentService.getTournamentDetail(tournamentRow.id);
    const { schedulesByGame, resultsByGame, metaByGame } = attachResultsToSchedules(
      detail.matches,
      detail.results
    );

    applyState({
      tournament: {
        id: tournamentRow.id,
        name: tournamentRow.name,
        description: tournamentRow.description ?? '',
        season: tournamentRow.season ?? '',
        status: tournamentRow.status ?? 'registration',
        startDate: tournamentRow.start_date ?? null,
      },
      teams: detail.teams,
      schedulesByGame,
      resultsByGame,
      metaByGame,
      activeGame: DEFAULT_GAME,
      scoringConfig: [],
      lossPoints: 0,
      tournamentStartTime: null,
      roundDurationMinutes: 20,
      breakDurationMinutes: 5,
      numberOfLobbies: 1,
    });
    setCloudRecordExists(true);
    remoteDataRef.current = stableStringify(collectState());
    return true;
  }, [applyState, collectState]);

  // Initial load: Supabase first, local cache only as fallback.
  useEffect(() => {
    if (hydratedRef.current) return undefined;
    hydratedRef.current = true;
    let cancelled = false;

    if (!isSupabaseReady() || !supabase) {
      setHydrated(true);
      setCloudReady(true);
      const local = readLocalState();
      if (local) applyState(local);
      setCloudStatus('local');
      return undefined;
    }

    (async () => {
      try {
        const loaded = await refreshFromDatabase();
        if (cancelled) return;
        if (loaded) {
          setHydrated(true);
          setCloudReady(true);
          setCloudStatus('synced');
          hasHydratedFromSupabase.current = true;
        } else {
          const local = readLocalState();
          if (local) applyState(local);
          setHydrated(true);
          setCloudReady(true);
          setCloudStatus('local');
          setCloudError('No tournament found in Supabase. Load demo data or set up a tournament.');
        }
      } catch (error) {
        if (cancelled) return;
        console.error('Could not load tournament from Supabase', error);
        const local = readLocalState();
        if (local) applyState(local);
        setHydrated(true);
        setCloudReady(true);
        setCloudStatus('error');
        setCloudError(describeCloudError(error));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshFromDatabase, applyState]);

  // Local mirror so a network outage does not lose organizer work.
  useEffect(() => {
    if (!hydrated) return;
    if (!hasHydratedFromSupabase.current && (cloudStatus === 'local' || cloudStatus === 'error')) {
      writeLocalState(collectState());
    }
  }, [hydrated, cloudStatus, collectState]);

  // Realtime: refresh the tournament view on any tournament/team/match/result change.
  useEffect(() => {
    if (!isSupabaseReady() || !supabase || !hydrated) return undefined;
    let cancelled = false;

    const channel = supabase
      .channel('tournament-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, () => {
        if (!cancelled) refreshFromDatabase().catch((error) => {
          console.error('Realtime refresh failed', error);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => {
        if (!cancelled) refreshFromDatabase().catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        if (!cancelled) refreshFromDatabase().catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_results' }, () => {
        if (!cancelled) refreshFromDatabase().catch(() => {});
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [hydrated, refreshFromDatabase]);

  // Organizer write guard.
  useEffect(() => {
    if (!isSupabaseReady() || !user) {
      setWritesBlocked(false);
      return undefined;
    }
    let cancelled = false;
    supabase
      .rpc('is_organizer')
      .then(({ data, error }) => {
        if (cancelled) return;
        const authorized = !error && data === true;
        if (!authorized) {
          setWritesBlocked(true);
          setCloudStatus('local');
          setCloudError(
            error
              ? 'Could not verify organizer access, so cloud saves are disabled. Tournament data is stored on this device only.'
              : 'This account is not registered as an organizer, so cloud saves are disabled. Tournament data is stored on this device only.'
          );
        }
      })
      .catch(() => {
        if (cancelled) return;
        setWritesBlocked(true);
        setCloudStatus('local');
        setCloudError(
          'Could not verify organizer access, so cloud saves are disabled. Tournament data is stored on this device only.'
        );
      });
    return () => {
      cancelled = true;
    };
  }, [user, setWritesBlocked]);

  const teams = useMemo(
    () => allTeams.filter((team) => (team.game || DEFAULT_GAME) === activeGame),
    [allTeams, activeGame]
  );

  const schedule = useMemo(() => schedulesByGame[activeGame] || [], [schedulesByGame, activeGame]);
  const matchResults = useMemo(() => matchResultsByGame[activeGame] || {}, [matchResultsByGame, activeGame]);
  const resolvedSchedule = useMemo(() => resolveSchedule(schedule, allTeams), [schedule, allTeams]);
  const standings = useMemo(
    () => computeStandings(teams, schedule, matchResults, activeGame),
    [teams, schedule, matchResults, activeGame]
  );

  const scheduledTimeSlots = useMemo(() => {
    if (!tournamentStartTime || schedule.length === 0) return [];
    return scheduleTimeSlots(
      tournamentStartTime, roundDurationMinutes, breakDurationMinutes, numberOfLobbies, schedule
    );
  }, [tournamentStartTime, schedule, roundDurationMinutes, breakDurationMinutes, numberOfLobbies]);

  const canWriteCloud = Boolean(isSupabaseReady() && supabase && user && !cloudWritesBlocked);

  const getTeamsForGame = useCallback(
    (gameId) => allTeams.filter((team) => (team.game || DEFAULT_GAME) === gameId),
    [allTeams]
  );

  const getScheduleForGame = useCallback(
    (gameId) => resolveSchedule(schedulesByGame[gameId] || [], allTeams),
    [schedulesByGame, allTeams]
  );

  const getMatchResultsForGame = useCallback(
    (gameId) => matchResultsByGame[gameId] || {},
    [matchResultsByGame]
  );

  const getStandingsForGame = useCallback(
    (gameId) => {
      const gameTeams = allTeams.filter((team) => (team.game || DEFAULT_GAME) === gameId);
      const gameSchedule = schedulesByGame[gameId] || [];
      const gameResults = matchResultsByGame[gameId] || {};
      return computeStandings(gameTeams, gameSchedule, gameResults, gameId);
    },
    [allTeams, schedulesByGame, matchResultsByGame]
  );

  const rebuildAffectedGames = (updatedTeams, gameIds) => {
    const games = [...new Set(gameIds.filter(Boolean))];
    setSchedulesByGame((prev) => {
      let next = prev;
      const clearedGames = [];
      games.forEach((gameId) => {
        const existing = next[gameId] || [];
        if (!existing.length) return;
        const remaining = updatedTeams.filter((team) => (team.game || DEFAULT_GAME) === gameId);
        next = { ...next, [gameId]: remaining.length >= 2 ? buildScheduleFromTeams(remaining, gameId) : [] };
        clearedGames.push(gameId);
      });
      if (clearedGames.length) {
        setMatchResultsByGame((prevResults) => {
          let results = prevResults;
          clearedGames.forEach((gameId) => {
            results = { ...results, [gameId]: {} };
          });
          return results;
        });
        setMatchMetaByGame((prevMeta) => {
          let meta = prevMeta;
          clearedGames.forEach((gameId) => {
            meta = { ...meta, [gameId]: {} };
          });
          return meta;
        });
      }
      return next;
    });
  };

  const updateTournament = (newTournament) => {
    setTournament(newTournament);
  };

  const addTeam = (team) => {
    const game = isValidGame(team.game) ? team.game : activeGame;
    const optimistic = { ...team, game, players: team.players || [] };
    setAllTeams((prev) => [...prev, optimistic]);

    if (canWriteCloud && tournament?.id) {
      tournamentService
        .createTeam({
          tournamentId: tournament.id,
          courseId: team.courseId ?? null,
          game,
          name: team.name,
          logo: team.logo ?? null,
          group: team.group || 'A',
        })
        .then((saved) => {
          setAllTeams((prev) => prev.map((item) => (item.id === team.id ? { ...item, ...saved } : item)));
        })
        .catch((error) => {
          console.error('Could not save team', error);
          setCloudError(describeCloudError(error));
          setCloudStatus('error');
        });
    }
  };

  const updateTeam = (updatedTeam) => {
    const existing = allTeams.find((team) => team.id === updatedTeam.id);
    const nextGame = isValidGame(updatedTeam.game) ? updatedTeam.game : existing?.game || activeGame;
    const prevGame = existing?.game || activeGame;
    const updatedTeams = allTeams.map((team) =>
      team.id === updatedTeam.id ? { ...team, ...updatedTeam, game: nextGame } : team
    );
    setAllTeams(updatedTeams);

    if (prevGame !== nextGame) rebuildAffectedGames(updatedTeams, [prevGame, nextGame]);

    if (canWriteCloud && existing && tournament?.id) {
      tournamentService
        .updateTeam(existing.id, {
          name: updatedTeam.name,
          game: nextGame,
          group: updatedTeam.group || 'A',
          logo: updatedTeam.logo ?? null,
          courseId: updatedTeam.courseId ?? null,
        })
        .catch((error) => {
          console.error('Could not update team', error);
          setCloudError(describeCloudError(error));
          setCloudStatus('error');
        });
    }
  };

  const deleteTeams = (teamIds) => {
    const ids = [...teamIds];
    const teamIdSet = new Set(ids);
    setAllTeams((prev) => {
      const removed = prev.filter((team) => teamIdSet.has(team.id));
      const updatedTeams = prev.filter((team) => !teamIdSet.has(team.id));
      rebuildAffectedGames(updatedTeams, removed.map((team) => team.game || activeGame));
      return updatedTeams;
    });

    if (canWriteCloud) {
      tournamentService.deleteTeams(ids).catch((error) => {
        console.error('Could not delete teams', error);
        setCloudError(describeCloudError(error));
        setCloudStatus('error');
      });
    }
  };

  const deleteTeam = (teamId) => deleteTeams([teamId]);

  const clearActiveGameSchedule = () => {
    setSchedulesByGame((prev) => ({ ...prev, [activeGame]: [] }));
    setMatchResultsByGame((prev) => ({ ...prev, [activeGame]: {} }));
    setMatchMetaByGame((prev) => ({ ...prev, [activeGame]: {} }));
  };

  const generateSchedule = () => {
    if (teams.length < 2) {
      alert(`Need at least 2 ${activeGame.toUpperCase()} teams to generate a schedule.`);
      return;
    }
    const generated = buildScheduleFromTeams(teams, activeGame);
    setSchedulesByGame((prev) => ({ ...prev, [activeGame]: generated }));
    setMatchResultsByGame((prev) => ({ ...prev, [activeGame]: {} }));
    setMatchMetaByGame((prev) => ({ ...prev, [activeGame]: {} }));

    if (canWriteCloud && tournament?.id) {
      (async () => {
        const { error: deleteError } = await supabase.from('matches').delete().eq('game_id', activeGame);
        if (deleteError) {
          console.error('Could not clear game matches', deleteError);
          setCloudError(deleteError.message);
          return;
        }
        const { error: insertError } = await supabase.from('matches').insert(
          generated.map((match) => ({
            id: match.id,
            tournament_id: tournament.id,
            game_id: activeGame,
            team_a_id: match.teamAId,
            team_b_id: match.teamBId,
            group_name: match.group,
            round_index: match.roundIndex,
            stage: match.stage,
            status: 'upcoming',
          }))
        );
        if (insertError) {
          console.error('Could not persist schedule', insertError);
          setCloudError(insertError.message);
          setCloudStatus('error');
        }
      })();
    }
  };

  const regenerateSchedule = () => generateSchedule();

  const resetTournament = () => {
    setTournament(null);
    setAllTeams([]);
    setSchedulesByGame(emptyScheduleMap());
    setMatchResultsByGame(emptyResultMap());
    setMatchMetaByGame(emptyMetaMap());
    setActiveGameState(DEFAULT_GAME);
    setScoringConfig([]);
    setLossPoints(0);
    setTournamentStartTime(null);
    setRoundDurationMinutes(20);
    setBreakDurationMinutes(5);
    setNumberOfLobbies(1);
    clearLocalState();
  };

  const seedSampleData = () => {
    applyState(buildDemoState());
    setCloudRecordExists(true);
  };

  const getMatchMetaForGame = useCallback((gameId) => matchMetaByGame[gameId] || {}, [matchMetaByGame]);

  const setMatchMeta = (gameId, matchId, meta) => {
    if (!gameId || !matchId) return;
    setMatchMetaByGame((prev) => ({
      ...prev,
      [gameId]: {
        ...(prev[gameId] || {}),
        [matchId]: { ...(prev[gameId]?.[matchId] || {}), ...pickDefined(meta) },
      },
    }));

    if (canWriteCloud && tournament?.id) {
      supabase
        .from('matches')
        .update({
          status: meta.status,
          scheduled_at: meta.scheduledAt || null,
          venue: meta.venue ?? null,
          stage: meta.stage ?? null,
          best_of: meta.bestOf ?? null,
        })
        .eq('id', matchId)
        .then(({ error }) => {
          if (error) {
            console.error('Could not save match metadata', error);
            setCloudError(error.message);
          }
        });
    }
  };

  const deleteMatchMeta = (gameId, matchId) => {
    setMatchMetaByGame((prev) => {
      const nextGame = { ...(prev[gameId] || {}) };
      delete nextGame[matchId];
      return { ...prev, [gameId]: nextGame };
    });
    if (canWriteCloud) {
      supabase.from('matches').delete().eq('id', matchId).then(({ error }) => {
        if (error) console.error('Could not delete match', error);
      });
    }
  };

  const addMatch = (gameId, match) => {
    if (!gameId || !match?.teamAId || !match?.teamBId) return null;
    const matchId = match.id || `match-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const roundIndex = Number.isInteger(match.roundIndex) ? match.roundIndex : -1;

    setSchedulesByGame((prev) => {
      const rounds = [...(prev[gameId] || [])];
      const targetRound = roundIndex >= 0 ? roundIndex : Math.max(0, rounds.length - 1);
      while (rounds.length <= targetRound) rounds.push([]);
      rounds[targetRound] = [
        ...rounds[targetRound],
        {
          id: matchId,
          teamAId: match.teamAId,
          teamBId: match.teamBId,
          group: match.group || 'A',
          roundIndex: targetRound,
          stage: match.stage || 'Group Stage',
          status: match.status || 'upcoming',
          scheduledAt: match.scheduledAt || null,
          venue: match.venue || '',
          bestOf: match.bestOf || 'BO1',
        },
      ];
      return { ...prev, [gameId]: rounds };
    });

    setMatchMeta(gameId, matchId, pickDefined({
      status: match.status || 'upcoming',
      scheduledAt: match.scheduledAt || null,
      venue: match.venue || '',
      stage: match.stage || '',
      bestOf: match.bestOf || 'BO1',
    }));

    if (canWriteCloud && tournament?.id) {
      tournamentService
        .upsertMatch({
          id: matchId,
          tournamentId: tournament.id,
          game: gameId,
          teamAId: match.teamAId,
          teamBId: match.teamBId,
          group: match.group || 'A',
          roundIndex: roundIndex >= 0 ? roundIndex : 0,
          stage: match.stage || 'Group Stage',
          scheduledAt: match.scheduledAt || null,
          venue: match.venue || '',
          bestOf: match.bestOf || 'BO1',
          status: match.status || 'upcoming',
        })
        .catch((error) => {
          console.error('Could not save match', error);
          setCloudError(describeCloudError(error));
          setCloudStatus('error');
        });
    }

    return matchId;
  };

  const updateMatch = (gameId, matchId, patch) => {
    if (!gameId || !matchId) return;
    const { roundIndex, status, scheduledAt, venue, stage, bestOf, teamAId, teamBId, group } = patch;

    if (teamAId !== undefined || teamBId !== undefined || group !== undefined || Number.isInteger(roundIndex)) {
      setSchedulesByGame((prev) => {
        const rounds = [...(prev[gameId] || [])];
        let located = null;
        rounds.forEach((round, index) => {
          const matchIndex = (round || []).findIndex((item) => item.id === matchId);
          if (matchIndex >= 0) located = { index, matchIndex };
        });
        if (!located) return prev;

        const current = rounds[located.index][located.matchIndex];
        const updated = {
          ...current,
          ...(teamAId !== undefined ? { teamAId } : {}),
          ...(teamBId !== undefined ? { teamBId } : {}),
          ...(group !== undefined ? { group } : {}),
          ...(stage !== undefined ? { stage } : {}),
        };

        if (Number.isInteger(roundIndex) && roundIndex !== located.index) {
          rounds[located.index] = rounds[located.index].filter((item) => item.id !== matchId);
          while (rounds.length <= roundIndex) rounds.push([]);
          rounds[roundIndex] = [...rounds[roundIndex], updated];
        } else {
          rounds[located.index] = rounds[located.index].map((item) =>
            item.id === matchId ? updated : item
          );
        }
        return { ...prev, [gameId]: rounds };
      });
    }

    setMatchMeta(gameId, matchId, pickDefined({ status, scheduledAt, venue, stage, bestOf }));
  };

  const deleteMatch = (gameId, matchId) => {
    if (!gameId || !matchId) return;
    setSchedulesByGame((prev) => ({
      ...prev,
      [gameId]: (prev[gameId] || []).map((round) =>
        (round || []).filter((match) => match.id !== matchId)
      ),
    }));
    setMatchResultsByGame((prev) => {
      const nextGame = { ...(prev[gameId] || {}) };
      delete nextGame[matchId];
      return { ...prev, [gameId]: nextGame };
    });
    deleteMatchMeta(gameId, matchId);
  };

  const updateMatchResult = (matchId, result) => {
    setMatchResultsByGame((prev) => ({
      ...prev,
      [activeGame]: {
        ...(prev[activeGame] || {}),
        [matchId]: result,
      },
    }));
    setMatchMetaByGame((prev) => ({
      ...prev,
      [activeGame]: {
        ...(prev[activeGame] || {}),
        [matchId]: { ...(prev[activeGame]?.[matchId] || {}), status: 'completed' },
      },
    }));

    if (canWriteCloud) {
      const winnerTeamId = result.winnerTeamId || null;
      const teamAScore = result.teamAScore ?? result.killsA ?? result.roundsA ?? 0;
      const teamBScore = result.teamBScore ?? result.killsB ?? result.roundsB ?? 0;
      tournamentService
        .saveMatchResult(
          matchId,
          {
            teamAScore,
            teamBScore,
            winnerTeamId,
            notes: result.notes ?? result.resultNotes ?? null,
          },
          user?.id
        )
        .catch((error) => {
          console.error('Could not save match result', error);
          setCloudError(describeCloudError(error));
          setCloudStatus('error');
        });
    }
  };

  const deleteMatchResult = (matchId) => {
    setMatchResultsByGame((prev) => {
      const nextGame = { ...(prev[activeGame] || {}) };
      delete nextGame[matchId];
      return { ...prev, [activeGame]: nextGame };
    });
    if (canWriteCloud) {
      tournamentService.deleteMatchResult(matchId).catch((error) => {
        console.error('Could not delete match result', error);
        setCloudError(describeCloudError(error));
        setCloudStatus('error');
      });
    }
  };

  const updateScoringConfig = (newConfig, newLossPoints) => {
    setScoringConfig(newConfig);
    setLossPoints(newLossPoints);
  };

  const retryCloudSync = useCallback(() => {
    if (!isSupabaseReady()) return;
    setWritesBlocked(false);
    setCloudError('');
    setCloudStatus('loading');
    refreshFromDatabase().catch((error) => {
      setCloudError(describeCloudError(error));
      setCloudStatus('error');
    });
  }, [setWritesBlocked, refreshFromDatabase]);

  const value = useMemo(
    () => ({
      tournament,
      updateTournament,
      activeGame,
      setActiveGame,
      allTeams,
      teams,
      addTeam,
      updateTeam,
      deleteTeam,
      deleteTeams,
      schedule: resolvedSchedule,
      rawSchedule: schedule,
      generateSchedule,
      regenerateSchedule,
      matchResults,
      updateMatchResult,
      deleteMatchResult,
      matchMetaByGame,
      getMatchMetaForGame,
      setMatchMeta,
      deleteMatchMeta,
      addMatch,
      updateMatch,
      deleteMatch,
      standings,
      scheduledTimeSlots,
      scoringConfig,
      lossPoints,
      setScoringConfig,
      setLossPoints,
      updateScoringConfig,
      tournamentStartTime,
      setTournamentStartTimeFunc: setTournamentStartTime,
      roundDurationMinutes,
      setRoundDuration: setRoundDurationMinutes,
      breakDurationMinutes,
      setBreakDuration: setBreakDurationMinutes,
      numberOfLobbies,
      setNumberOfLobbiesFunc: setNumberOfLobbies,
      resetTournament,
      seedSampleData,
      clearActiveGameSchedule,
      getTeamsForGame,
      getScheduleForGame,
      getMatchResultsForGame,
      getStandingsForGame,
      cloudStatus,
      cloudError,
      retryCloudSync,
    }),
    [
      tournament, activeGame, allTeams, teams, schedule, resolvedSchedule, matchResults,
      matchMetaByGame, standings, scheduledTimeSlots, scoringConfig, lossPoints,
      tournamentStartTime, roundDurationMinutes, breakDurationMinutes, numberOfLobbies,
      cloudStatus, cloudError, refreshFromDatabase,
    ]
  );

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
};

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) {
    throw new Error('useTournament must be used within a TournamentProvider');
  }
  return context;
};